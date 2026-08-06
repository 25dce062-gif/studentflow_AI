import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FileText, CheckCircle2, BookOpen, BrainCircuit, Zap, ArrowRight, 
  HelpCircle, Sparkles, RefreshCw, Layers, Timer, GraduationCap, Layout, BookMarked, 
  Database, Activity, Search, PlayCircle, BarChart3, AlertCircle, Bookmark, CheckSquare
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabaseClient';
import { semanticSearch, getDocumentContext } from '../services/documentService';
import { generateContextualStudyMaterial, generateMCQs, generateSummary, detectDocumentTopics, generateRevisionSection } from '../services/ai';
import toast from 'react-hot-toast';

export default function RevisionMode() {
  const { currentUser } = useAuth();
  
  const [userPdfs, setUserPdfs] = useState([]);
  const [selectedPdf, setSelectedPdf] = useState(null);
  
  // Pipeline state
  const [currentStep, setCurrentStep] = useState(0);
  
  // Topics State
  const [topics, setTopics] = useState([]);
  const [isLoadingTopics, setIsLoadingTopics] = useState(false);
  const [selectedTopics, setSelectedTopics] = useState([]);
  
  // Revision Options State
  const [revisionOptions, setRevisionOptions] = useState({
    summary: true,
    flashcards: true,
    mcqs: true,
    revisionNotes: true
  });
  
  // Processing State
  const [isProcessing, setIsProcessing] = useState(false);
  const [processPhase, setProcessPhase] = useState(0);
  
  // Result State
  const [generatedMaterials, setGeneratedMaterials] = useState({
    summary: null,
    flashcards: null,
    mcqs: null,
    revisionNotes: null
  });
  const [dashboardTab, setDashboardTab] = useState('summary'); 
  
  const steps = [
    { id: 'select', title: 'Select Material', icon: FileText },
    { id: 'topics', title: 'Topics', icon: Layers },
    { id: 'options', title: 'Options', icon: CheckSquare },
    { id: 'generate', title: 'AI Generation', icon: Sparkles },
    { id: 'study', title: 'Dashboard', icon: Layout }
  ];

  const processingPhases = [
    "Reading PDF",
    "Searching Knowledge Base",
    "Generating Revision",
    "Saving Revision",
    "Completed"
  ];

  useEffect(() => {
    if (!currentUser) return;
    const fetchDocs = async () => {
      const { data, error } = await supabase.from('documents').select('*').eq('user_id', currentUser.id).order('created_at', { ascending: false });
      if (!error && data) setUserPdfs(data);
    };
    fetchDocs();
  }, [currentUser]);

  // Step 1: Handle PDF Selection & Topic Detection
  const handleSelectPdf = async (pdf) => {
    setSelectedPdf(pdf);
    setCurrentStep(1); 
    setIsLoadingTopics(true);
    setTopics([]);
    setSelectedTopics([]);
    
    // Always provide Entire Document as fallback/primary
    const entireDocTopic = {
      topicName: "⭐ Entire Document",
      pagesCovered: `${pdf.page_count || '?'} Pages`,
      estimatedReadingTime: "30m",
      difficulty: "Varies",
      aiConfidence: "100%",
      isSpecial: true
    };

    try {
      // 1. Try to fetch existing topics from documents metadata if we ever cache it
      // 2. Otherwise generate it live using extracted text (limited to first 5000 chars for speed)
      const { data: docData } = await supabase.from('documents').select('extracted_text').eq('id', pdf.id).maybeSingle();
      
      if (docData && docData.extracted_text) {
        const res = await detectDocumentTopics(docData.extracted_text);
        let detected = res.topics || [];
        if (!Array.isArray(detected)) detected = [];
        setTopics([entireDocTopic, ...detected]);
      } else {
        setTopics([entireDocTopic]);
      }
    } catch(err) {
       console.error("Topic detection error", err);
       setTopics([entireDocTopic]); // Intelligent fallback
    } finally {
       setIsLoadingTopics(false);
    }
  };

  const toggleTopic = (topicName) => {
    setSelectedTopics(prev => 
      prev.includes(topicName) ? prev.filter(t => t !== topicName) : [...prev, topicName]
    );
  };

  const toggleOption = (opt) => {
    setRevisionOptions(prev => ({ ...prev, [opt]: !prev[opt] }));
  };

  // Step 4: Handle Generation
  const handleStartGeneration = async () => {
    if (selectedTopics.length === 0) {
      toast.error("Please select at least one topic.");
      return;
    }
    
    setCurrentStep(3);
    setIsProcessing(true);
    setProcessPhase(0); // Reading PDF
    
    // Combine topics into a single query string for semantic search
    const topicQuery = selectedTopics.join(", ");
    const mainTopicTitle = selectedTopics[0] || "General Revision";
    
    try {
       // Phase 1: Context & Cache Check
       setProcessPhase(1);
       
       const [sumCache, revCache, mcqCache, flashCache] = await Promise.all([
         supabase.from('summaries').select('content').eq('document_id', selectedPdf.id).eq('topic', mainTopicTitle).maybeSingle(),
         supabase.from('revision_materials').select('content').eq('document_id', selectedPdf.id).eq('topic', mainTopicTitle).maybeSingle(),
         supabase.from('mcq_tests').select('questions').eq('document_id', selectedPdf.id).eq('topic', mainTopicTitle).maybeSingle(),
         supabase.from('flashcard_decks').select('cards').eq('document_id', selectedPdf.id).eq('topic', mainTopicTitle).maybeSingle()
       ]);
       
       const newMaterials = { 
         summary: sumCache.data?.content || null, 
         flashcards: flashCache.data?.cards || null, 
         mcqs: mcqCache.data?.questions || null, 
         revisionNotes: revCache.data?.content || null 
       };

       const needsSummary = revisionOptions.summary && !newMaterials.summary;
       const needsFlashcards = revisionOptions.flashcards && !newMaterials.flashcards;
       const needsMCQs = revisionOptions.mcqs && !newMaterials.mcqs;
       const needsRevision = revisionOptions.revisionNotes && !newMaterials.revisionNotes;

       let context = "";
       if (needsSummary || needsFlashcards || needsMCQs || needsRevision) {
         context = await getDocumentContext(selectedPdf.id, mainTopicTitle, currentUser.id);
       }
       
       // Phase 2: Generating Revision
       setProcessPhase(2);
       
       const genPromises = [];
       
       if (needsSummary) {
         genPromises.push((async () => {
           try { newMaterials.summary = await generateSummary(context); } 
           catch (e) { console.error("Summary failed", e); }
         })());
       }
       
       if (needsFlashcards) {
         genPromises.push((async () => {
           try { 
             const revData = await generateContextualStudyMaterial(context, "flashcards"); 
             newMaterials.flashcards = revData.flashcards || []; 
           } catch (e) { console.error("Flashcards failed", e); }
         })());
       }
       
       if (needsMCQs) {
         genPromises.push((async () => {
           try { newMaterials.mcqs = await generateMCQs(topicQuery, 5, 'Medium', context); } 
           catch (e) { console.error("MCQs failed", e); }
         })());
       }
       
       if (needsRevision) {
         const sections = [
           'Introduction', 
           'Important Concepts', 
           'Definitions', 
           'Formulas', 
           'Examples', 
           'Frequently Asked Questions', 
           'Exam Tips'
         ];
         let combinedRevision = {};
         let sectionFailures = 0;
         
         for (const section of sections) {
           try {
             const sectionData = await generateRevisionSection(context, section);
             combinedRevision = { ...combinedRevision, ...sectionData };
           } catch (e) {
             console.error(`Failed to generate section: ${section}`, e);
             sectionFailures++;
           }
         }
         
         if (sectionFailures === sections.length) {
            throw new Error("All revision sections failed to generate.");
         }
         newMaterials.revisionNotes = combinedRevision;
       }
       
       await Promise.all(genPromises);

       // Phase 3: Saving Revision
       setProcessPhase(3);
       
       if (needsSummary && newMaterials.summary) {
         await supabase.from('summaries').insert({ user_id: currentUser.id, document_id: selectedPdf.id, topic: mainTopicTitle, content: newMaterials.summary });
       }
       if (needsFlashcards && newMaterials.flashcards && newMaterials.flashcards.length > 0) {
         await supabase.from('flashcard_decks').insert({ user_id: currentUser.id, document_id: selectedPdf.id, topic: mainTopicTitle, cards: newMaterials.flashcards });
       }
       if (needsMCQs && newMaterials.mcqs && newMaterials.mcqs.length > 0) {
         await supabase.from('mcq_tests').insert({ user_id: currentUser.id, document_id: selectedPdf.id, topic: mainTopicTitle, questions: newMaterials.mcqs });
       }
       if (needsRevision && newMaterials.revisionNotes) {
         await supabase.from('revision_materials').insert({ user_id: currentUser.id, document_id: selectedPdf.id, topic: mainTopicTitle, content: newMaterials.revisionNotes });
       }

       setGeneratedMaterials(newMaterials);
       
       // Phase 4: Completed
       setProcessPhase(4);
       setTimeout(() => {
          setCurrentStep(4);
       }, 500);
       
    } catch (err) {
       console.error("Generation Error", err);
       toast.error(err.message || "An error occurred during generation.");
       setCurrentStep(1);
    } finally {
       setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setCurrentStep(0);
    setSelectedPdf(null);
    setSelectedTopics([]);
    setGeneratedMaterials({ summary: null, flashcards: null, mcqs: null, revisionNotes: null });
    setDashboardTab('summary');
  };

  const formatBytes = (bytes) => {
    if (!bytes || bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="flex flex-col h-[calc(100vh-80px)] overflow-hidden relative max-w-[1400px] mx-auto w-full bg-white dark:bg-darkBg font-sans text-gray-900 dark:text-slate-100 md:px-4 transition-colors duration-200">
      
      {/* Header (Only show on early steps to save space) */}
      {currentStep < 3 && (
        <div className="flex flex-col items-center justify-center text-center mt-6 mb-8 px-4 shrink-0">
          <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-slate-100 tracking-tight flex items-center justify-center gap-3 mb-2">
            AI Revision Planner
          </h1>
          <p className="text-gray-500 dark:text-slate-400 text-sm max-w-xl font-medium">
            Select a document and let our AI automatically detect chapters, extract topics, and generate your complete revision materials.
          </p>
        </div>
      )}

      {/* Horizontal Progress Bar (Only visible < Step 4) */}
      {currentStep < 4 && (
        <div className="w-full max-w-4xl mx-auto mb-8 relative px-4 shrink-0">
          <div className="absolute left-4 right-4 top-1/2 -translate-y-1/2 h-1 bg-gray-100 dark:bg-slate-800 rounded-full z-0"></div>
          <motion.div 
            className="absolute left-4 top-1/2 -translate-y-1/2 h-1 bg-blue-600 dark:bg-blue-500 rounded-full z-0"
            initial={{ width: '0%' }}
            animate={{ width: `${(currentStep / (steps.length - 1)) * 100}%` }}
            transition={{ duration: 0.5, ease: "easeInOut" }}
          ></motion.div>
          
          <div className="flex justify-between items-center relative z-10">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              const isActive = idx === currentStep;
              const isCompleted = idx < currentStep;
              
              return (
                <div key={step.id} className="flex flex-col items-center gap-2">
                  <motion.div 
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 border-2 bg-white dark:bg-darkSurface ${
                      isActive ? 'border-blue-600 dark:border-blue-500 text-blue-600 dark:text-blue-400 shadow-[0_0_0_4px_rgba(37,99,235,0.1)] scale-110' : 
                      isCompleted ? 'border-blue-600 dark:border-blue-500 text-blue-600 dark:text-blue-400' : 
                      'border-gray-200 dark:border-darkBorder text-gray-400 dark:text-slate-500'
                    }`}
                  >
                    {isCompleted ? <CheckCircle2 size={16} /> : <Icon size={16} strokeWidth={isActive ? 2.5 : 2} />}
                  </motion.div>
                  <p className={`text-[10px] uppercase font-bold tracking-wider hidden sm:block ${
                    isActive ? 'text-blue-600 dark:text-blue-400' : isCompleted ? 'text-gray-900 dark:text-slate-100' : 'text-gray-400 dark:text-slate-500'
                  }`}>
                    {step.title}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex-1 w-full max-w-6xl mx-auto overflow-y-auto scrollbar-hide px-4 pb-12">
        <AnimatePresence mode="wait">
          
          {/* Step 0: Select Material */}
          {currentStep === 0 && (
            <motion.div key="step0" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
              <div className="w-full bg-white dark:bg-darkSurface rounded-[24px] shadow-sm border border-gray-100 dark:border-darkBorder p-8">
                <div className="flex flex-col items-center justify-center">
                   <div className="w-16 h-16 bg-blue-50 dark:bg-blue-950/60 rounded-2xl flex items-center justify-center text-blue-600 dark:text-blue-400 mb-6">
                     <FileText size={32} />
                   </div>
                   <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100 mb-2">Select Material</h2>
                   <p className="text-gray-500 dark:text-slate-400 mb-8 text-center max-w-sm">Choose a document from your library to start.</p>
                   
                   <div className="w-full max-w-2xl grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[300px] overflow-y-auto pr-2 scrollbar-hide">
                    {userPdfs.length === 0 ? (
                      <div className="col-span-2 text-center py-6 text-gray-400 dark:text-slate-500 bg-gray-50 dark:bg-darkBg rounded-2xl border border-gray-100 dark:border-darkBorder">No documents found. Please upload one in the Library.</div>
                    ) : (
                      userPdfs.map(pdf => (
                        <div 
                          key={pdf.id}
                          onClick={() => handleSelectPdf(pdf)}
                          className="p-4 rounded-2xl border border-gray-200 dark:border-darkBorder bg-white dark:bg-darkBg hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-md cursor-pointer transition-all flex items-center gap-4 group"
                        >
                          <div className="p-3 bg-gray-50 dark:bg-darkSurface rounded-xl group-hover:bg-blue-50 dark:group-hover:bg-blue-950/60 text-gray-400 dark:text-slate-500 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                            <FileText size={24} />
                          </div>
                          <div className="flex-1 overflow-hidden">
                            <p className="text-sm font-bold text-gray-900 dark:text-slate-100 truncate">{pdf.name}</p>
                            <p className="text-xs text-gray-500 dark:text-slate-400 font-medium truncate mt-0.5">{formatBytes(pdf.file_size)} • {pdf.page_count || '?'} Pages</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Step 1: Select Topics */}
          {currentStep === 1 && (
            <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100">Detected Topics</h2>
                  <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">Select the chapters or topics you want to revise.</p>
                </div>
                <button onClick={() => setCurrentStep(0)} className="text-sm font-semibold text-gray-500 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white bg-gray-100 dark:bg-darkSurface hover:bg-gray-200 dark:hover:bg-slate-800 px-4 py-2 rounded-xl transition-colors cursor-pointer">
                  Change PDF
                </button>
              </div>

              {isLoadingTopics ? (
                <div className="flex flex-col items-center justify-center py-20">
                  <div className="w-12 h-12 border-4 border-gray-100 dark:border-slate-800 border-t-blue-600 dark:border-t-blue-400 rounded-full animate-spin mb-4"></div>
                  <p className="font-semibold text-gray-600 dark:text-slate-300">AI is analyzing document structure...</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {topics.map((t, idx) => {
                    const isSelected = selectedTopics.includes(t.topicName);
                    return (
                      <div 
                        key={idx}
                        onClick={() => toggleTopic(t.topicName)}
                        className={`p-5 rounded-2xl border-2 transition-all cursor-pointer relative overflow-hidden ${
                          isSelected 
                            ? 'border-blue-600 dark:border-blue-500 bg-blue-50/50 dark:bg-blue-950/40 shadow-md scale-[1.02]' 
                            : 'border-gray-200 dark:border-darkBorder bg-white dark:bg-darkSurface hover:border-gray-300 dark:hover:border-slate-700 hover:shadow-sm'
                        }`}
                      >
                        {isSelected && (
                           <div className="absolute top-4 right-4 text-blue-600 dark:text-blue-400">
                             <CheckCircle2 size={20} className="fill-blue-100 dark:fill-blue-950" />
                           </div>
                        )}
                        <h3 className={`text-lg font-bold mb-3 pr-8 ${t.isSpecial ? 'text-blue-700 dark:text-blue-400' : 'text-gray-900 dark:text-slate-100'}`}>
                          {t.topicName}
                        </h3>
                        <div className="flex flex-wrap gap-2 text-xs font-semibold">
                          <span className="bg-white dark:bg-darkBg border border-gray-200 dark:border-darkBorder text-gray-600 dark:text-slate-300 px-2.5 py-1 rounded-lg flex items-center gap-1.5">
                            <BookOpen size={12}/> {t.pagesCovered || 'Unknown'}
                          </span>
                          <span className="bg-white dark:bg-darkBg border border-gray-200 dark:border-darkBorder text-gray-600 dark:text-slate-300 px-2.5 py-1 rounded-lg flex items-center gap-1.5">
                            <Timer size={12}/> {t.estimatedReadingTime || '?'}
                          </span>
                          {!t.isSpecial && (
                            <span className={`px-2.5 py-1 rounded-lg flex items-center gap-1.5 ${
                              t.difficulty === 'Hard' ? 'bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-900/60' :
                              t.difficulty === 'Medium' ? 'bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 border border-orange-100 dark:border-orange-900/60' :
                              'bg-green-50 dark:bg-green-950/40 text-green-600 dark:text-green-400 border border-green-100 dark:border-green-900/60'
                            }`}>
                              <Activity size={12}/> {t.difficulty || 'Medium'}
                            </span>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
              
              <div className="mt-8 flex justify-end">
                <button 
                  onClick={() => setCurrentStep(2)}
                  disabled={selectedTopics.length === 0}
                  className={`px-8 py-3 rounded-xl font-bold flex items-center gap-2 transition-all cursor-pointer ${
                    selectedTopics.length > 0 
                      ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-md' 
                      : 'bg-gray-100 dark:bg-slate-800 text-gray-400 dark:text-slate-600 cursor-not-allowed'
                  }`}
                >
                  Next Step <ArrowRight size={18}/>
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 2: Revision Options */}
          {currentStep === 2 && (
            <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="max-w-4xl mx-auto">
              
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100">Revision Options</h2>
                  <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">What would you like AI to generate for the selected topics?</p>
                </div>
                <button onClick={() => setCurrentStep(1)} className="text-sm font-semibold text-gray-500 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white bg-gray-100 dark:bg-darkSurface hover:bg-gray-200 dark:hover:bg-slate-800 px-4 py-2 rounded-xl transition-colors cursor-pointer">
                  Back
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { id: 'summary', title: 'Smart Summary', icon: Layout, desc: 'Condensed notes and key concepts' },
                  { id: 'revisionNotes', title: 'Revision Cheat Sheet', icon: BookMarked, desc: 'Definitions, formulas, and tricks' },
                  { id: 'flashcards', title: 'Flashcards', icon: Layers, desc: 'Interactive spaced repetition cards' },
                  { id: 'mcqs', title: 'Multiple Choice Tests', icon: HelpCircle, desc: 'Exam-pattern MCQs with explanations' },
                ].map(opt => (
                  <div 
                    key={opt.id}
                    onClick={() => toggleOption(opt.id)}
                    className={`p-5 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-4 ${
                      revisionOptions[opt.id] 
                        ? 'border-blue-600 dark:border-blue-500 bg-blue-50/30 dark:bg-blue-950/40 shadow-sm' 
                        : 'border-gray-200 dark:border-darkBorder bg-white dark:bg-darkSurface hover:border-gray-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className={`p-3 rounded-xl shrink-0 ${revisionOptions[opt.id] ? 'bg-blue-600 dark:bg-blue-500 text-white' : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400'}`}>
                      <opt.icon size={20} />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 dark:text-slate-100">{opt.title}</h3>
                      <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">{opt.desc}</p>
                    </div>
                    {revisionOptions[opt.id] && (
                      <CheckCircle2 size={20} className="text-blue-600 dark:text-blue-400 ml-auto self-center" />
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-10 flex justify-center">
                 <button 
                  onClick={handleStartGeneration}
                  disabled={!Object.values(revisionOptions).some(Boolean)}
                  className={`px-10 py-4 text-lg rounded-2xl font-bold flex items-center gap-3 transition-all cursor-pointer ${
                    Object.values(revisionOptions).some(Boolean)
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:shadow-[0_8px_25px_rgba(37,99,235,0.3)] hover:scale-[1.02]' 
                      : 'bg-gray-100 dark:bg-slate-800 text-gray-400 dark:text-slate-600 cursor-not-allowed'
                  }`}
                >
                  <Sparkles size={22}/> Generate Learning Materials
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 3: Processing Screen */}
          {currentStep === 3 && (
            <motion.div 
               key="processing"
               initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
               className="w-full max-w-2xl mx-auto bg-white dark:bg-darkSurface rounded-[24px] shadow-sm border border-gray-100 dark:border-darkBorder p-10 flex flex-col items-center min-h-[400px] mt-10"
            >
              <div className="relative mb-8">
                <div className="w-20 h-20 bg-blue-50 dark:bg-blue-950/60 rounded-full flex items-center justify-center absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse"></div>
                <BrainCircuit size={40} className="text-blue-600 dark:text-blue-400 relative z-10" />
              </div>
              
              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100 mb-8 text-center">AI is crafting your material...</h2>

              <div className="w-full flex flex-col gap-5">
                {processingPhases.map((phase, idx) => {
                  const isPast = idx < processPhase;
                  const isCurrent = idx === processPhase;
                  if (idx > processPhase + 1) return null;
                  
                  return (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} key={idx} className="flex flex-col gap-2">
                      <div className="flex justify-between text-sm font-bold">
                        <span className={`${isPast ? 'text-gray-900 dark:text-slate-100' : isCurrent ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400 dark:text-slate-500'}`}>{phase}</span>
                        {isPast && <CheckCircle2 size={16} className="text-green-500" />}
                      </div>
                      <div className="w-full h-1.5 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <motion.div 
                          className="h-full bg-blue-500 rounded-full"
                          initial={{ width: '0%' }}
                          animate={{ width: isPast ? '100%' : isCurrent ? ['0%', '80%', '95%'] : '0%' }}
                          transition={isCurrent ? { duration: 2, ease: "easeOut" } : { duration: 0.2 }}
                        ></motion.div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* Step 4: Result Dashboard */}
          {currentStep === 4 && (
             <motion.div 
               key="dashboard"
               initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
               className="w-full h-full flex flex-col lg:flex-row gap-6 min-h-[700px]"
             >
                {/* Left Sidebar */}
                <div className="w-full lg:w-64 shrink-0 flex flex-col gap-4">
                  <div className="bg-gray-50/80 dark:bg-darkSurface rounded-[20px] border border-gray-200 dark:border-darkBorder p-5">
                    <h3 className="text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-4">Dashboard Views</h3>
                    <div className="flex flex-col gap-1">
                      {revisionOptions.summary && (
                        <button onClick={() => setDashboardTab('summary')} className={`text-left px-3 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-3 cursor-pointer ${dashboardTab === 'summary' ? 'bg-white dark:bg-darkSurfaceHover text-blue-700 dark:text-blue-400 shadow-sm border border-gray-200 dark:border-darkBorder' : 'text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800'}`}>
                          <Layout size={16} /> Summary
                        </button>
                      )}
                      {revisionOptions.revisionNotes && (
                        <button onClick={() => setDashboardTab('definitions')} className={`text-left px-3 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-3 cursor-pointer ${dashboardTab === 'definitions' ? 'bg-white dark:bg-darkSurfaceHover text-blue-700 dark:text-blue-400 shadow-sm border border-gray-200 dark:border-darkBorder' : 'text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800'}`}>
                          <BookMarked size={16} /> Concepts & Flow
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="bg-white dark:bg-darkSurface rounded-[20px] border border-gray-200 dark:border-darkBorder shadow-sm p-5">
                    <h3 className="text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-4">Metadata</h3>
                    <div className="space-y-4">
                      <div>
                        <p className="text-xs text-gray-400 dark:text-slate-500 mb-0.5 font-bold">Topics Covered</p>
                        <p className="text-sm font-bold text-gray-900 dark:text-slate-100 leading-tight">{selectedTopics.join(', ')}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400 dark:text-slate-500 mb-0.5 font-bold">Source</p>
                        <p className="text-sm font-bold text-blue-600 dark:text-blue-400 flex items-center gap-1"><FileText size={12}/> {selectedPdf?.name}</p>
                      </div>
                    </div>
                  </div>
                  
                  <button 
                    onClick={handleReset}
                    className="mt-auto px-4 py-3 bg-white dark:bg-darkSurface text-gray-700 dark:text-slate-200 font-bold rounded-xl border border-gray-200 dark:border-darkBorder shadow-sm hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RefreshCw size={16} /> Start New
                  </button>
                </div>

                {/* Center Content */}
                <div className="flex-1 bg-white dark:bg-darkSurface rounded-[24px] border border-gray-200 dark:border-darkBorder shadow-sm p-6 md:p-10 overflow-y-auto scrollbar-hide relative">
                  
                  {dashboardTab === 'summary' && generatedMaterials.summary && (
                    <div className="space-y-10 animate-fade-in max-w-3xl">
                      <div className="bg-gradient-to-br from-blue-50 to-white dark:from-blue-950/40 dark:to-darkSurface border border-blue-100 dark:border-blue-900/60 rounded-[24px] p-8 relative">
                        <Sparkles className="absolute top-6 right-6 text-blue-200/50 dark:text-blue-400/20" size={40} />
                        <h3 className="text-[11px] font-bold text-blue-600 dark:text-blue-400 mb-3 uppercase tracking-wider">Quick Essence</h3>
                        <p className="text-2xl font-extrabold text-gray-900 dark:text-slate-100 leading-tight">
                          {generatedMaterials.summary.quickRevision || generatedMaterials.summary.simpleExplanation}
                        </p>
                      </div>

                      <div>
                        <h3 className="text-xl font-bold text-gray-900 dark:text-slate-100 mb-4 flex items-center gap-2"><BookOpen className="text-blue-500" size={20} /> Detailed Overview</h3>
                        <p className="text-gray-600 dark:text-slate-300 leading-relaxed text-base">{generatedMaterials.summary.conclusion || generatedMaterials.summary.simpleExplanation}</p>
                      </div>

                      <div>
                        <h3 className="text-xl font-bold text-gray-900 dark:text-slate-100 mb-4 flex items-center gap-2"><CheckSquare className="text-green-500" size={20} /> Core Concepts</h3>
                        <ul className="space-y-3">
                          {generatedMaterials.summary.keyConcepts?.map((pt, i) => (
                            <li key={i} className="flex gap-4 p-4 bg-gray-50 dark:bg-darkBg rounded-2xl border border-gray-100 dark:border-darkBorder">
                              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 flex items-center justify-center text-xs font-bold mt-0.5">{i + 1}</span>
                              <p className="text-gray-700 dark:text-slate-200 font-semibold text-sm leading-relaxed">{pt}</p>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  {dashboardTab === 'definitions' && generatedMaterials.revisionNotes && (
                    <div className="space-y-10 animate-fade-in max-w-3xl">
                      {generatedMaterials.revisionNotes.importantDefinitions && generatedMaterials.revisionNotes.importantDefinitions.length > 0 && (
                        <div>
                          <h3 className="text-xl font-bold text-gray-900 dark:text-slate-100 mb-4">Important Definitions</h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {generatedMaterials.revisionNotes.importantDefinitions.map((def, i) => (
                              <div key={i} className="bg-white dark:bg-darkBg border border-gray-200 dark:border-darkBorder p-5 rounded-2xl hover:border-blue-300 dark:hover:border-blue-600 transition-colors shadow-sm">
                                <h4 className="text-gray-900 dark:text-slate-100 font-bold mb-2">{def.term}</h4>
                                <p className="text-gray-500 dark:text-slate-400 text-sm leading-relaxed">{def.definition}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {generatedMaterials.revisionNotes.formulas && generatedMaterials.revisionNotes.formulas.length > 0 && (
                        <div>
                          <h3 className="text-xl font-bold text-gray-900 dark:text-slate-100 mb-4">Key Formulas</h3>
                          <div className="grid gap-3">
                            {generatedMaterials.revisionNotes.formulas.map((form, i) => (
                              <div key={i} className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/60 p-4 rounded-xl flex items-center gap-4 shadow-sm">
                                <Zap className="text-indigo-500 shrink-0" size={20} />
                                <code className="text-indigo-900 dark:text-indigo-300 font-mono font-bold text-sm">{form}</code>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {generatedMaterials.revisionNotes.memoryTricks && generatedMaterials.revisionNotes.memoryTricks.length > 0 && (
                        <div>
                          <h3 className="text-xl font-bold text-gray-900 dark:text-slate-100 mb-4">Memory Tricks</h3>
                          <div className="grid gap-3">
                            {generatedMaterials.revisionNotes.memoryTricks.map((trick, i) => (
                              <div key={i} className="bg-orange-50 dark:bg-orange-950/40 border border-orange-100 dark:border-orange-900/60 p-4 rounded-xl flex items-start gap-4">
                                <span className="text-xl shrink-0 mt-0.5">💡</span>
                                <p className="text-orange-900 dark:text-orange-300 font-semibold text-sm">{trick}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  
                </div>

                {/* Right Panel */}
                <div className="w-full lg:w-80 shrink-0 flex flex-col gap-6">
                  
                  {/* Action Widgets */}
                  {revisionOptions.flashcards && generatedMaterials.flashcards && (
                    <div className="bg-blue-600 rounded-[24px] shadow-lg p-6 text-white relative overflow-hidden group">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-10 -mt-10 group-hover:scale-150 transition-transform duration-700"></div>
                      <h3 className="text-lg font-bold mb-1 relative z-10 flex items-center gap-2"><Layers size={20}/> Flashcards</h3>
                      <p className="text-blue-100 text-sm mb-6 font-medium relative z-10">{generatedMaterials.flashcards.length} Interactive Cards</p>
                      <button className="w-full py-3 bg-white text-blue-700 font-bold rounded-xl shadow hover:shadow-lg transition-all hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-2 relative z-10 cursor-pointer">
                        <PlayCircle size={18} /> Start Practice
                      </button>
                    </div>
                  )}

                  {revisionOptions.mcqs && generatedMaterials.mcqs && (
                    <div className="bg-gray-900 dark:bg-slate-900 rounded-[24px] shadow-lg p-6 text-white relative overflow-hidden group">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl -mr-10 -mt-10 group-hover:scale-150 transition-transform duration-700"></div>
                      <h3 className="text-lg font-bold mb-1 relative z-10 flex items-center gap-2"><CheckSquare size={20}/> MCQ Test</h3>
                      <p className="text-gray-300 text-sm mb-6 font-medium relative z-10">{generatedMaterials.mcqs.length} Questions Available</p>
                      <button className="w-full py-3 bg-white text-gray-900 font-bold rounded-xl shadow hover:shadow-lg transition-all hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-2 relative z-10 cursor-pointer">
                        <PlayCircle size={18} /> Take Quiz
                      </button>
                    </div>
                  )}

                  {/* Study Metrics */}
                  <div className="bg-white dark:bg-darkSurface rounded-[24px] border border-gray-200 dark:border-darkBorder shadow-sm p-6">
                    <h3 className="text-sm font-bold text-gray-900 dark:text-slate-100 mb-4 flex items-center gap-2"><BarChart3 size={16} className="text-blue-600 dark:text-blue-400"/> Metrics</h3>
                    <div className="flex flex-col gap-3">
                       <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-darkBg rounded-xl">
                         <span className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase">Estimated Time</span>
                         <span className="text-sm font-black text-gray-900 dark:text-slate-100">45m</span>
                       </div>
                       <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-950/40 rounded-xl border border-green-100 dark:border-green-900/60">
                         <span className="text-xs font-bold text-green-700 dark:text-green-400 uppercase">AI Confidence</span>
                         <span className="text-sm font-black text-green-700 dark:text-green-400">98%</span>
                       </div>
                    </div>
                  </div>

                </div>
             </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
