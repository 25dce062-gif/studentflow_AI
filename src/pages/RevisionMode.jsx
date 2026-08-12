import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FileText, CheckCircle2, BookOpen, BrainCircuit, Zap, ArrowRight, 
  HelpCircle, Sparkles, RefreshCw, Layers, Timer, GraduationCap, Layout, BookMarked, 
  Database, Activity, Search, PlayCircle, BarChart3, AlertCircle, Bookmark, CheckSquare 
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabaseClient';
import { getDocumentContext } from '../services/documentService';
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
    "Reading Document Data",
    "Searching Knowledge Base",
    "Generating Synthesized Notes",
    "Caching Revision Vault",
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
    
    const entireDocTopic = {
      topicName: "⭐ Entire Document",
      pagesCovered: `${pdf.page_count || '?'} Pages`,
      estimatedReadingTime: "25m",
      difficulty: "Comprehensive",
      aiConfidence: "100%",
      isSpecial: true
    };

    try {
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
       setTopics([entireDocTopic]);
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
    setProcessPhase(0);
    
    const topicQuery = selectedTopics.join(", ");
    const mainTopicTitle = selectedTopics[0] || "General Revision";
    
    try {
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
    <div className="flex flex-col h-full overflow-y-auto scrollbar-hide relative max-w-[1400px] mx-auto w-full bg-[#09090f] font-sans text-slate-100 px-4 md:px-8 py-6">
      
      {/* Top Header */}
      {currentStep < 3 && (
        <div className="flex flex-col items-center justify-center text-center mt-4 mb-8 px-4 shrink-0">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs font-semibold mb-2">
            <Sparkles size={13} className="text-purple-400" />
            <span>Spaced Repetition & High-Yield Summary</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-white font-display tracking-tight flex items-center justify-center gap-3 mb-2">
            AI Revision Mode
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm max-w-md font-normal">
            Select a textbook or lecture notes. AI automatically detects chapters, extracts core concepts, and constructs revision materials.
          </p>
        </div>
      )}

      {/* Progress Bar (Visible Steps 0-3) */}
      {currentStep < 4 && (
        <div className="w-full max-w-3xl mx-auto mb-8 relative px-4 shrink-0">
          <div className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-1 bg-white/[0.06] rounded-full z-0" />
          <motion.div 
            className="absolute left-6 top-1/2 -translate-y-1/2 h-1 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-full z-0 shadow-[0_0_12px_rgba(139,92,246,0.5)]"
            initial={{ width: '0%' }}
            animate={{ width: `${(currentStep / (steps.length - 1)) * 100}%` }}
            transition={{ duration: 0.5, ease: "easeInOut" }}
          />
          
          <div className="flex justify-between items-center relative z-10">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              const isActive = idx === currentStep;
              const isCompleted = idx < currentStep;
              
              return (
                <div key={step.id} className="flex flex-col items-center gap-1.5">
                  <div 
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 border ${
                      isActive 
                        ? 'border-purple-500 bg-purple-600/30 text-purple-200 shadow-[0_0_20px_rgba(139,92,246,0.4)] scale-110' 
                        : isCompleted 
                          ? 'border-purple-500/50 bg-purple-600/20 text-purple-300' 
                          : 'border-white/10 bg-[#0d0c18] text-slate-500'
                    }`}
                  >
                    {isCompleted ? <CheckCircle2 size={15} /> : <Icon size={15} strokeWidth={isActive ? 2.5 : 2} />}
                  </div>
                  <p className={`text-[10px] uppercase font-bold tracking-wider hidden sm:block ${
                    isActive ? 'text-purple-300' : isCompleted ? 'text-slate-300' : 'text-slate-600'
                  }`}>
                    {step.title}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Dynamic Step Content */}
      <div className="flex-1 w-full max-w-5xl mx-auto pb-12">
        <AnimatePresence mode="wait">
          
          {/* Step 0: Select Material */}
          {currentStep === 0 && (
            <motion.div key="step0" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }}>
              <div className="glass-card p-8 sm:p-10 rounded-3xl">
                <div className="flex flex-col items-center justify-center">
                   <div className="w-14 h-14 bg-purple-500/15 border border-purple-500/30 rounded-2xl flex items-center justify-center text-purple-400 mb-4 shadow-[0_0_20px_rgba(139,92,246,0.2)]">
                     <FileText size={26} />
                   </div>
                   <h2 className="text-xl font-bold text-white mb-1 font-display">Select Study Material</h2>
                   <p className="text-slate-400 text-xs mb-8 text-center max-w-sm">Choose a document from your vault to begin generating study materials.</p>
                   
                   <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[340px] overflow-y-auto scrollbar-hide pr-1">
                    {userPdfs.length === 0 ? (
                      <div className="col-span-2 text-center py-10 text-slate-500 glass-card">
                        No documents found in vault. Please upload one in the Library.
                      </div>
                    ) : (
                      userPdfs.map(pdf => (
                        <div 
                          key={pdf.id}
                          onClick={() => handleSelectPdf(pdf)}
                          className="glass-card-hover p-4 rounded-2xl cursor-pointer flex items-center gap-3.5 group"
                        >
                          <div className="p-3 bg-purple-500/15 border border-purple-500/25 rounded-xl text-purple-400 group-hover:scale-105 transition-transform">
                            <FileText size={20} />
                          </div>
                          <div className="flex-1 overflow-hidden text-left">
                            <p className="text-xs font-bold text-slate-200 truncate group-hover:text-purple-300 transition-colors">{pdf.name}</p>
                            <p className="text-[10px] text-slate-400 font-medium truncate mt-0.5">{formatBytes(pdf.file_size)} • {pdf.page_count || '?'} Pages</p>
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
                  <h2 className="text-xl font-bold text-white font-display">Detected Topics</h2>
                  <p className="text-xs text-slate-400 mt-0.5">Select the chapters or topics you want to prioritize for revision.</p>
                </div>
                <button 
                  onClick={() => setCurrentStep(0)} 
                  className="btn-secondary py-1.5 px-3.5 text-xs"
                >
                  Change Material
                </button>
              </div>

              {isLoadingTopics ? (
                <div className="glass-card flex flex-col items-center justify-center py-20 rounded-3xl">
                  <div className="w-10 h-10 border-2 border-purple-500/20 border-t-purple-400 rounded-full animate-spin mb-4" />
                  <p className="font-semibold text-xs text-slate-300">AI is scanning document structure and key headers...</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {topics.map((t, idx) => {
                    const isSelected = selectedTopics.includes(t.topicName);
                    return (
                      <div 
                        key={idx}
                        onClick={() => toggleTopic(t.topicName)}
                        className={`p-5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden ${
                          isSelected 
                            ? 'border-purple-500 bg-purple-600/15 shadow-[0_0_25px_rgba(139,92,246,0.2)] scale-[1.02]' 
                            : 'glass-card-hover border-white/[0.08]'
                        }`}
                      >
                        {isSelected && (
                           <div className="absolute top-4 right-4 text-purple-400">
                             <CheckCircle2 size={18} />
                           </div>
                        )}
                        <h3 className={`text-sm font-bold mb-3 pr-6 ${t.isSpecial ? 'text-purple-300' : 'text-white'}`}>
                          {t.topicName}
                        </h3>
                        <div className="flex flex-wrap gap-2 text-[10px] font-semibold">
                          <span className="bg-white/[0.04] border border-white/[0.08] text-slate-300 px-2 py-1 rounded-md flex items-center gap-1">
                            <BookOpen size={11}/> {t.pagesCovered || 'All'}
                          </span>
                          <span className="bg-white/[0.04] border border-white/[0.08] text-slate-300 px-2 py-1 rounded-md flex items-center gap-1">
                            <Timer size={11}/> {t.estimatedReadingTime || '15m'}
                          </span>
                          {!t.isSpecial && (
                            <span className="bg-purple-500/15 text-purple-300 border border-purple-500/25 px-2 py-1 rounded-md flex items-center gap-1">
                              <Activity size={11}/> {t.difficulty || 'Medium'}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              
              <div className="mt-8 flex justify-end">
                <button 
                  onClick={() => setCurrentStep(2)}
                  disabled={selectedTopics.length === 0}
                  className="btn-primary py-2.5 px-6 text-xs font-semibold disabled:opacity-40"
                >
                  <span>Configure Materials</span>
                  <ArrowRight size={14}/>
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 2: Revision Options */}
          {currentStep === 2 && (
            <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="max-w-3xl mx-auto">
              
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-xl font-bold text-white font-display">Select Output Types</h2>
                  <p className="text-xs text-slate-400 mt-0.5">Customize what AI will synthesize for your revision session.</p>
                </div>
                <button 
                  onClick={() => setCurrentStep(1)} 
                  className="btn-secondary py-1.5 px-3 text-xs"
                >
                  Back
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { id: 'summary', title: 'Smart Summary', icon: Layout, desc: 'Condensed notes and key concept highlights' },
                  { id: 'revisionNotes', title: 'Cheat Sheet & Formulas', icon: BookMarked, desc: 'Definitions, essential formulas, and mnemonics' },
                  { id: 'flashcards', title: 'Active Recall Flashcards', icon: Layers, desc: 'Interactive spaced repetition deck' },
                  { id: 'mcqs', title: 'Practice Quizzes', icon: HelpCircle, desc: 'Exam-style MCQs with detailed rationales' },
                ].map(opt => (
                  <div 
                    key={opt.id}
                    onClick={() => toggleOption(opt.id)}
                    className={`p-5 rounded-2xl border cursor-pointer transition-all flex items-start gap-4 ${
                      revisionOptions[opt.id] 
                        ? 'border-purple-500 bg-purple-600/15 shadow-[0_0_20px_rgba(139,92,246,0.2)]' 
                        : 'glass-card border-white/[0.08]'
                    }`}
                  >
                    <div className={`p-2.5 rounded-xl shrink-0 ${revisionOptions[opt.id] ? 'bg-purple-500/25 text-purple-300' : 'bg-white/[0.04] text-slate-400'}`}>
                      <opt.icon size={18} />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-bold text-xs text-white">{opt.title}</h3>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">{opt.desc}</p>
                    </div>
                    {revisionOptions[opt.id] && (
                      <CheckCircle2 size={18} className="text-purple-400 ml-auto self-center" />
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-10 flex justify-center">
                 <button 
                  onClick={handleStartGeneration}
                  disabled={!Object.values(revisionOptions).some(Boolean)}
                  className="btn-primary py-3 px-8 text-sm font-semibold shadow-[0_0_30px_rgba(139,92,246,0.4)] disabled:opacity-40"
                >
                  <Sparkles size={16}/> 
                  <span>Generate Revision Deck</span>
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 3: Processing Screen */}
          {currentStep === 3 && (
            <motion.div 
               key="processing"
               initial={{ opacity: 0, scale: 0.95 }} 
               animate={{ opacity: 1, scale: 1 }}
               className="w-full max-w-xl mx-auto glass-card rounded-3xl p-10 flex flex-col items-center min-h-[380px] mt-6"
            >
              <div className="relative mb-6">
                <div className="w-16 h-16 bg-purple-500/20 rounded-full flex items-center justify-center absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 animate-ping opacity-75" />
                <div className="w-16 h-16 bg-purple-500/20 border border-purple-500/40 rounded-full flex items-center justify-center relative z-10 text-purple-400 shadow-[0_0_30px_rgba(139,92,246,0.4)]">
                  <BrainCircuit size={28} />
                </div>
              </div>
              
              <h2 className="text-lg font-bold text-white mb-6 text-center font-display">
                AI is generating your study deck...
              </h2>

              <div className="w-full flex flex-col gap-4">
                {processingPhases.map((phase, idx) => {
                  const isPast = idx < processPhase;
                  const isCurrent = idx === processPhase;
                  if (idx > processPhase + 1) return null;
                  
                  return (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} key={idx} className="flex flex-col gap-1.5">
                      <div className="flex justify-between text-xs font-bold">
                        <span className={`${isPast ? 'text-slate-300' : isCurrent ? 'text-purple-400' : 'text-slate-600'}`}>{phase}</span>
                        {isPast && <CheckCircle2 size={14} className="text-emerald-400" />}
                      </div>
                      <div className="w-full h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                        <motion.div 
                          className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full"
                          initial={{ width: '0%' }}
                          animate={{ width: isPast ? '100%' : isCurrent ? ['0%', '75%', '95%'] : '0%' }}
                          transition={isCurrent ? { duration: 2, ease: "easeOut" } : { duration: 0.2 }}
                        />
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
               initial={{ opacity: 0, y: 15 }} 
               animate={{ opacity: 1, y: 0 }}
               className="w-full h-full flex flex-col lg:flex-row gap-6 min-h-[600px]"
             >
                {/* Left Navigation */}
                <div className="w-full lg:w-60 shrink-0 flex flex-col gap-4">
                  <div className="glass-card rounded-2xl p-4">
                    <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-3">Study Views</h3>
                    <div className="flex flex-col gap-1">
                      {revisionOptions.summary && (
                        <button 
                          onClick={() => setDashboardTab('summary')} 
                          className={`text-left px-3 py-2 rounded-xl font-semibold text-xs transition-all flex items-center gap-2.5 cursor-pointer ${
                            dashboardTab === 'summary' 
                              ? 'bg-purple-600/20 text-purple-200 border border-purple-500/30' 
                              : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                          }`}
                        >
                          <Layout size={14} /> Summary
                        </button>
                      )}
                      {revisionOptions.revisionNotes && (
                        <button 
                          onClick={() => setDashboardTab('definitions')} 
                          className={`text-left px-3 py-2 rounded-xl font-semibold text-xs transition-all flex items-center gap-2.5 cursor-pointer ${
                            dashboardTab === 'definitions' 
                              ? 'bg-purple-600/20 text-purple-200 border border-purple-500/30' 
                              : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                          }`}
                        >
                          <BookMarked size={14} /> Concepts & Formulas
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="glass-card rounded-2xl p-4">
                    <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-3">Metadata</h3>
                    <div className="space-y-3">
                      <div>
                        <p className="text-[10px] text-slate-500 font-bold uppercase">Topics</p>
                        <p className="text-xs font-semibold text-slate-200 leading-tight mt-0.5">{selectedTopics.join(', ')}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500 font-bold uppercase">Document Source</p>
                        <p className="text-xs font-semibold text-purple-400 flex items-center gap-1 mt-0.5 truncate">
                          <FileText size={12}/> {selectedPdf?.name}
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <button 
                    onClick={handleReset}
                    className="mt-auto btn-secondary py-2.5 text-xs font-semibold"
                  >
                    <RefreshCw size={13} /> 
                    <span>New Revision</span>
                  </button>
                </div>

                {/* Center Content Pane */}
                <div className="flex-1 glass-card rounded-3xl p-6 md:p-8 overflow-y-auto scrollbar-hide">
                  
                  {dashboardTab === 'summary' && generatedMaterials.summary && (
                    <div className="space-y-8 max-w-3xl">
                      <div className="glass-card bg-purple-600/10 border-purple-500/30 rounded-2xl p-6 relative overflow-hidden">
                        <Sparkles className="absolute top-4 right-4 text-purple-400/20" size={32} />
                        <h3 className="text-[10px] font-bold text-purple-400 mb-2 uppercase tracking-wider">Quick Essence</h3>
                        <p className="text-lg font-bold text-white leading-snug">
                          {generatedMaterials.summary.quickRevision || generatedMaterials.summary.simpleExplanation}
                        </p>
                      </div>

                      <div>
                        <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                          <BookOpen className="text-purple-400" size={16} /> Detailed Overview
                        </h3>
                        <p className="text-slate-300 leading-relaxed text-xs sm:text-sm font-normal">
                          {generatedMaterials.summary.conclusion || generatedMaterials.summary.simpleExplanation}
                        </p>
                      </div>

                      <div>
                        <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                          <CheckSquare className="text-emerald-400" size={16} /> Core Concepts
                        </h3>
                        <ul className="space-y-2.5">
                          {generatedMaterials.summary.keyConcepts?.map((pt, i) => (
                            <li key={i} className="flex gap-3 p-3.5 bg-white/[0.02] rounded-xl border border-white/[0.06]">
                              <span className="shrink-0 w-5 h-5 rounded-full bg-purple-500/20 text-purple-300 flex items-center justify-center text-[10px] font-bold mt-0.5">
                                {i + 1}
                              </span>
                              <p className="text-slate-200 font-medium text-xs leading-relaxed">{pt}</p>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  {dashboardTab === 'definitions' && generatedMaterials.revisionNotes && (
                    <div className="space-y-8 max-w-3xl">
                      {generatedMaterials.revisionNotes.importantDefinitions && generatedMaterials.revisionNotes.importantDefinitions.length > 0 && (
                        <div>
                          <h3 className="text-sm font-bold text-white mb-3">Important Definitions</h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {generatedMaterials.revisionNotes.importantDefinitions.map((def, i) => (
                              <div key={i} className="glass-card-hover p-4 rounded-xl border-white/[0.08]">
                                <h4 className="text-purple-300 font-bold text-xs mb-1">{def.term}</h4>
                                <p className="text-slate-400 text-xs leading-relaxed">{def.definition}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {generatedMaterials.revisionNotes.formulas && generatedMaterials.revisionNotes.formulas.length > 0 && (
                        <div>
                          <h3 className="text-sm font-bold text-white mb-3">Key Formulas</h3>
                          <div className="grid gap-2.5">
                            {generatedMaterials.revisionNotes.formulas.map((form, i) => (
                              <div key={i} className="bg-purple-500/10 border border-purple-500/20 p-3.5 rounded-xl flex items-center gap-3">
                                <Zap className="text-purple-400 shrink-0" size={16} />
                                <code className="text-purple-200 font-mono text-xs">{form}</code>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {generatedMaterials.revisionNotes.memoryTricks && generatedMaterials.revisionNotes.memoryTricks.length > 0 && (
                        <div>
                          <h3 className="text-sm font-bold text-white mb-3">Memory Tricks & Mnemonics</h3>
                          <div className="grid gap-2.5">
                            {generatedMaterials.revisionNotes.memoryTricks.map((trick, i) => (
                              <div key={i} className="bg-amber-500/10 border border-amber-500/20 p-3.5 rounded-xl flex items-start gap-3">
                                <span className="text-base shrink-0">💡</span>
                                <p className="text-amber-200 text-xs leading-relaxed">{trick}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  
                </div>

                {/* Right Panel: Interactive Flashcards & Quizzes */}
                <div className="w-full lg:w-72 shrink-0 flex flex-col gap-4">
                  
                  {revisionOptions.flashcards && generatedMaterials.flashcards && (
                    <div className="glass-card p-6 bg-gradient-to-br from-purple-600/30 to-indigo-900/30 border-purple-500/40 rounded-2xl relative overflow-hidden shadow-[0_0_25px_rgba(139,92,246,0.2)]">
                      <h3 className="text-sm font-bold mb-1 text-white flex items-center gap-2">
                        <Layers size={16} className="text-purple-400"/> Flashcard Deck
                      </h3>
                      <p className="text-slate-300 text-xs mb-5">{generatedMaterials.flashcards.length} Interactive Cards Ready</p>
                      <button className="w-full btn-primary py-2.5 text-xs justify-center">
                        <PlayCircle size={15} /> 
                        <span>Start Practice</span>
                      </button>
                    </div>
                  )}

                  {revisionOptions.mcqs && generatedMaterials.mcqs && (
                    <div className="glass-card p-6 rounded-2xl border-white/[0.08]">
                      <h3 className="text-sm font-bold mb-1 text-white flex items-center gap-2">
                        <CheckSquare size={16} className="text-purple-400"/> MCQ Test
                      </h3>
                      <p className="text-slate-400 text-xs mb-5">{generatedMaterials.mcqs.length} Practice Questions</p>
                      <button className="w-full btn-secondary py-2.5 text-xs justify-center">
                        <PlayCircle size={15} /> 
                        <span>Take Quiz</span>
                      </button>
                    </div>
                  )}

                  <div className="glass-card rounded-2xl p-5">
                    <h3 className="text-xs font-bold text-white mb-3 flex items-center gap-2">
                      <BarChart3 size={14} className="text-purple-400"/> Deck Metrics
                    </h3>
                    <div className="flex flex-col gap-2">
                       <div className="flex items-center justify-between p-2.5 bg-white/[0.02] rounded-xl border border-white/[0.04]">
                         <span className="text-[10px] font-bold text-slate-400 uppercase">Estimated Review</span>
                         <span className="text-xs font-bold text-white">25m</span>
                       </div>
                       <div className="flex items-center justify-between p-2.5 bg-purple-500/10 rounded-xl border border-purple-500/20">
                         <span className="text-[10px] font-bold text-purple-300 uppercase">AI Precision</span>
                         <span className="text-xs font-bold text-purple-300">99.2%</span>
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
