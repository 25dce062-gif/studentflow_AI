import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, ChevronRight, CheckCircle2, BookOpen, BrainCircuit, Zap, ArrowRight, PlayCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabaseClient';
import { semanticSearch } from '../services/documentService';
import { generateContextualStudyMaterial } from '../services/ai';
import toast from 'react-hot-toast';

export default function RevisionMode() {
  const { currentUser } = useAuth();
  
  const [userPdfs, setUserPdfs] = useState([]);
  const [selectedPdf, setSelectedPdf] = useState(null);
  const [topic, setTopic] = useState('');
  
  // Pipeline state
  const [currentStep, setCurrentStep] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [revisionData, setRevisionData] = useState(null);
  
  const steps = [
    { id: 'select', title: 'Select Material', icon: FileText },
    { id: 'summary', title: 'Chapter Summary', icon: Zap },
    { id: 'definitions', title: 'Key Definitions & Formulas', icon: BrainCircuit },
    { id: 'flashcards', title: 'Flashcards & MCQs', icon: CheckCircle2 }
  ];

  useEffect(() => {
    if (!currentUser) return;
    const fetchDocs = async () => {
      const { data, error } = await supabase.from('documents').select('*').eq('user_id', currentUser.id);
      if (!error && data) setUserPdfs(data);
    };
    fetchDocs();
  }, [currentUser]);

  const handleStartRevision = async () => {
    if (!selectedPdf || !topic.trim()) return;
    setCurrentStep(1);
    setIsProcessing(true);
    
    try {
       // 1. Semantic Search across selected PDF
       const searchResults = await semanticSearch(topic, currentUser.id, 8, selectedPdf.id);
       let context = "";
       if (searchResults && searchResults.length > 0) {
           context = searchResults.map(r => `[Page ${r.page_number || '?'}]\n${r.content}`).join("\n\n");
       } else {
           toast.error("No relevant content found in the document for this topic.");
           setCurrentStep(0);
           setIsProcessing(false);
           return;
       }
       
       // 2. Generate Revision Content
       const generated = await generateContextualStudyMaterial(context, "revision");
       setRevisionData(generated);
       setIsProcessing(false);
    } catch (err) {
       console.error(err);
       toast.error("Failed to generate revision materials.");
       setCurrentStep(0);
       setIsProcessing(false);
    }
  };

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      toast.success("Revision Complete!");
      setCurrentStep(0);
      setSelectedPdf(null);
      setTopic('');
      setRevisionData(null);
    }
  };

  return (
    <div className="flex flex-col h-full relative max-w-6xl mx-auto w-full pt-8 px-4 md:px-8 pb-12 overflow-y-auto scrollbar-hide">
      
      <div className="relative z-10 flex flex-col md:flex-row items-start md:items-end justify-between gap-6 mb-10">
        <div>
          <h1 className="text-4xl font-display font-bold text-white tracking-tight flex items-center gap-3">
            <div className="p-3 bg-black/40 rounded-2xl border border-white/10 shadow-[0_0_20px_rgba(255,255,255,0.05)] backdrop-blur-md">
              <BookOpen size={28} className="text-blue-500" />
            </div>
            One-Click Revision
          </h1>
          <p className="text-white/50 text-sm mt-3 ml-2 font-medium">Generate comprehensive revision notes directly from your PDFs.</p>
        </div>
      </div>

      {/* Stepper UI */}
      <div className="w-full flex items-center justify-between mb-12 relative">
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-[2px] bg-white/5 z-0"></div>
        <div 
          className="absolute left-0 top-1/2 -translate-y-1/2 h-[2px] bg-blue-500 transition-all duration-500 z-0 shadow-[0_0_10px_rgba(59,130,246,0.5)]"
          style={{ width: `${(currentStep / (steps.length - 1)) * 100}%` }}
        ></div>
        
        {steps.map((step, idx) => {
          const Icon = step.icon;
          const isActive = idx === currentStep;
          const isCompleted = idx < currentStep;
          
          return (
            <div key={step.id} className="relative z-10 flex flex-col items-center">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 border-2 ${
                isActive ? 'bg-blue-600 border-blue-500 text-white shadow-[0_0_20px_rgba(59,130,246,0.4)] scale-110' : 
                isCompleted ? 'bg-blue-500/20 border-blue-500 text-blue-400' : 
                'bg-black/60 border-white/10 text-white/30'
              }`}>
                <Icon size={20} />
              </div>
              <p className={`absolute -bottom-7 w-24 text-center text-xs font-medium tracking-wide ${
                isActive ? 'text-blue-400' : isCompleted ? 'text-white/80' : 'text-white/30'
              }`}>
                {step.title}
              </p>
            </div>
          );
        })}
      </div>

      <div className="flex-1 mt-6">
        <AnimatePresence mode="wait">
          
          {/* Step 0: Select Document & Topic */}
          {currentStep === 0 && (
            <motion.div 
              key="step0"
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
              className="glass-card p-8 flex flex-col items-center justify-center min-h-[400px] border border-white/10 rounded-3xl"
            >
              <h2 className="text-2xl font-display font-semibold text-white mb-6">Select a Document to Revise</h2>
              
              <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[300px] overflow-y-auto scrollbar-hide p-2 mb-8">
                {userPdfs.length === 0 ? (
                  <div className="col-span-2 text-center py-10 text-white/40">No documents found in your library.</div>
                ) : (
                  userPdfs.map(pdf => (
                    <div 
                      key={pdf.id}
                      onClick={() => setSelectedPdf(pdf)}
                      className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                        selectedPdf?.id === pdf.id 
                          ? 'bg-blue-500/20 border-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.2)]' 
                          : 'bg-black/40 border-white/5 hover:border-white/20 hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <FileText size={20} className={selectedPdf?.id === pdf.id ? 'text-blue-400' : 'text-white/40'} />
                        <div className="flex-1 overflow-hidden">
                          <p className="text-sm font-medium text-white truncate">{pdf.name}</p>
                          <p className="text-xs text-white/50 truncate">{pdf.category || 'Document'}</p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {selectedPdf && (
                 <div className="w-full max-w-2xl mb-8">
                   <label className="block text-sm font-medium text-white/80 mb-2 ml-1">Which chapter or topic do you want to revise?</label>
                   <input 
                     type="text" 
                     value={topic}
                     onChange={(e) => setTopic(e.target.value)}
                     placeholder="e.g. Chapter 4, Thermodynamics, Cell Biology..."
                     className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 text-white outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 transition-all placeholder-white/20"
                   />
                 </div>
              )}
              
              <button 
                onClick={handleStartRevision}
                disabled={!selectedPdf || !topic.trim()}
                className={`mt-4 px-8 py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-[0_0_20px_rgba(37,99,235,0.4)] flex items-center gap-2 ${(!selectedPdf || !topic.trim()) ? 'opacity-50 cursor-not-allowed shadow-none hover:bg-blue-600' : ''}`}
              >
                Generate Revision Flow <ArrowRight size={18} />
              </button>
            </motion.div>
          )}

          {/* Steps 1-3: AI Results */}
          {currentStep > 0 && (
             <motion.div 
               key={`step${currentStep}`}
               initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
               className="glass-card p-8 min-h-[500px] flex flex-col relative overflow-hidden border border-white/10 rounded-3xl"
             >
                {isProcessing ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#050810]/80 backdrop-blur-sm z-20">
                     <div className="w-16 h-16 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mb-4"></div>
                     <p className="text-blue-400 font-medium animate-pulse tracking-widest uppercase text-sm">Synthesizing Document...</p>
                  </div>
                ) : revisionData && (
                  <>
                    <div className="flex justify-between items-center mb-6">
                      <h2 className="text-2xl font-display font-bold text-white flex items-center gap-2">
                        <Wand2 className="text-blue-400" /> {steps[currentStep].title}
                      </h2>
                      <span className="text-xs bg-white/10 text-white/60 px-3 py-1 rounded-full border border-white/5">
                        {selectedPdf?.name}
                      </span>
                    </div>

                    <div className="flex-1 bg-black/40 rounded-2xl border border-white/5 p-6 overflow-y-auto scrollbar-hide">
                      {/* Step 1: Summary */}
                      {currentStep === 1 && (
                        <div className="prose prose-invert max-w-none text-sm text-white/80 leading-relaxed">
                          <div className="mb-8 p-6 bg-blue-500/10 border border-blue-500/20 rounded-2xl">
                             <h3 className="text-xl text-blue-300 mb-3 font-semibold">One Line Essence</h3>
                             <p className="text-lg text-white">"{revisionData.oneLineRevision}"</p>
                          </div>
                          
                          <h3 className="text-xl text-white mb-4 font-semibold">Chapter Summary</h3>
                          <p className="text-white/70 text-base">{revisionData.chapterSummary}</p>
                          
                          <h3 className="text-xl text-white mt-8 mb-4 font-semibold">Key Points</h3>
                          <ul className="list-disc pl-5 mt-2 space-y-2 text-blue-200">
                            {revisionData.keyPoints?.map((pt, i) => <li key={i}>{pt}</li>)}
                          </ul>
                        </div>
                      )}
                      
                      {/* Step 2: Definitions & Formulas */}
                      {currentStep === 2 && (
                        <div className="space-y-8">
                           <div>
                             <h3 className="text-xl text-white mb-4 font-semibold">Important Definitions</h3>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {revisionData.importantDefinitions?.map((def, i) => (
                                  <div key={i} className="bg-white/5 border border-white/10 p-4 rounded-xl hover:bg-white/10 transition-colors">
                                    <h4 className="text-blue-300 font-semibold mb-2">{def.term}</h4>
                                    <p className="text-sm text-white/70">{def.definition}</p>
                                  </div>
                                ))}
                             </div>
                           </div>
                           
                           {revisionData.formulas?.length > 0 && (
                             <div>
                               <h3 className="text-xl text-white mb-4 font-semibold">Formulas</h3>
                               <div className="flex flex-col gap-3">
                                 {revisionData.formulas.map((form, i) => (
                                   <div key={i} className="bg-purple-500/10 border border-purple-500/20 p-4 rounded-xl">
                                     <code className="text-purple-300 font-mono text-sm">{form}</code>
                                   </div>
                                 ))}
                               </div>
                             </div>
                           )}

                           {revisionData.memoryTricks?.length > 0 && (
                             <div>
                               <h3 className="text-xl text-white mb-4 font-semibold">Memory Tricks</h3>
                               <div className="flex flex-col gap-3">
                                 {revisionData.memoryTricks.map((trick, i) => (
                                   <div key={i} className="bg-orange-500/10 border border-orange-500/20 p-4 rounded-xl text-orange-200 text-sm">
                                     💡 {trick}
                                   </div>
                                 ))}
                               </div>
                             </div>
                           )}
                        </div>
                      )}
                      
                      {/* Step 3: Flashcards & Top Questions */}
                      {currentStep === 3 && (
                        <div className="space-y-8">
                           <div>
                             <h3 className="text-xl text-white mb-4 font-semibold">Flashcards</h3>
                             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                               {revisionData.flashcards?.map((card, i) => (
                                 <div key={i} className="group perspective">
                                   <div className="relative preserve-3d group-hover:my-rotate-y-180 w-full h-40 duration-700">
                                     <div className="absolute backface-hidden border-2 border-white/10 w-full h-full bg-black/40 rounded-xl p-6 flex flex-col items-center justify-center text-center">
                                       <span className="text-xs text-blue-400 absolute top-3 right-4">{card.difficulty}</span>
                                       <p className="text-white font-medium">{card.front}</p>
                                       <p className="text-xs text-white/30 absolute bottom-3">Hover to reveal</p>
                                     </div>
                                     <div className="absolute my-rotate-y-180 backface-hidden border-2 border-blue-500/30 w-full h-full bg-blue-500/10 rounded-xl p-6 flex flex-col items-center justify-center text-center overflow-y-auto">
                                       <p className="text-white/90 text-sm">{card.back}</p>
                                     </div>
                                   </div>
                                 </div>
                               ))}
                             </div>
                           </div>

                           <div>
                             <h3 className="text-xl text-white mb-4 font-semibold">Top 20 Revision Questions</h3>
                             <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                               <ul className="space-y-3">
                                 {revisionData.top20Questions?.map((q, i) => (
                                   <li key={i} className="flex gap-3 text-sm text-white/70">
                                     <span className="text-blue-500 font-bold">{i + 1}.</span> {q}
                                   </li>
                                 ))}
                               </ul>
                             </div>
                           </div>
                        </div>
                      )}
                    </div>

                    <div className="mt-8 flex justify-end">
                      <button onClick={nextStep} className="px-8 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all flex items-center gap-2 shadow-[0_0_15px_rgba(37,99,235,0.4)]">
                        {currentStep === steps.length - 1 ? 'Finish Revision' : 'Next Step'} <ChevronRight size={18} />
                      </button>
                    </div>
                  </>
                )}
             </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
