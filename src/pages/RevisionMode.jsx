import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, ChevronRight, CheckCircle2, Search, BrainCircuit, Wand2, Zap, ArrowRight, PlayCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import toast from 'react-hot-toast';

export default function RevisionMode() {
  const { currentUser } = useAuth();
  
  const [userPdfs, setUserPdfs] = useState([]);
  const [selectedPdf, setSelectedPdf] = useState(null);
  
  // Pipeline state
  const [currentStep, setCurrentStep] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const steps = [
    { id: 'select', title: 'Select Material', icon: FileText },
    { id: 'summary', title: 'Smart Summary', icon: Zap },
    { id: 'topics', title: 'Key Topics', icon: BrainCircuit },
    { id: 'mcqs', title: 'Quick Quiz', icon: CheckCircle2 }
  ];

  useEffect(() => {
    if (currentUser) {
      const userQ = query(collection(db, "documents"), where("uploaderId", "==", currentUser.uid));
      const unsubscribe = onSnapshot(userQ, (snapshot) => {
        let docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setUserPdfs(docs);
      });
      return () => unsubscribe();
    }
  }, [currentUser]);

  const handleStartRevision = () => {
    if (!selectedPdf) return;
    setCurrentStep(1);
    simulateProcessing();
  };

  const simulateProcessing = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
    }, 2500);
  };

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1);
      simulateProcessing();
    } else {
      toast.success("Revision Complete!");
      setCurrentStep(0);
      setSelectedPdf(null);
    }
  };

  return (
    <div className="flex flex-col h-full relative max-w-6xl mx-auto w-full pt-8 px-4 md:px-8 pb-12 overflow-y-auto scrollbar-hide">
      
      <div className="relative z-10 flex flex-col md:flex-row items-start md:items-end justify-between gap-6 mb-10">
        <div>
          <h1 className="text-4xl font-display font-bold text-white tracking-tight flex items-center gap-3">
            <div className="p-3 bg-black/40 rounded-2xl border border-white/10 shadow-[0_0_20px_rgba(255,255,255,0.05)] backdrop-blur-md">
              <PlayCircle size={28} className="text-primary" />
            </div>
            One-Click Revision
          </h1>
          <p className="text-white/50 text-sm mt-3 ml-2 font-medium">Fast-track your exam prep.</p>
        </div>
      </div>

      {/* Stepper UI */}
      <div className="w-full flex items-center justify-between mb-12 relative">
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-[2px] bg-white/5 z-0"></div>
        <div 
          className="absolute left-0 top-1/2 -translate-y-1/2 h-[2px] bg-primary transition-all duration-500 z-0 shadow-[0_0_10px_rgba(6,182,212,0.5)]"
          style={{ width: `${(currentStep / (steps.length - 1)) * 100}%` }}
        ></div>
        
        {steps.map((step, idx) => {
          const Icon = step.icon;
          const isActive = idx === currentStep;
          const isCompleted = idx < currentStep;
          
          return (
            <div key={step.id} className="relative z-10 flex flex-col items-center">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 border-2 ${
                isActive ? 'bg-primary border-primary text-white shadow-[0_0_20px_rgba(6,182,212,0.4)] scale-110' : 
                isCompleted ? 'bg-primary/20 border-primary text-primary' : 
                'bg-black/60 border-white/10 text-white/30'
              }`}>
                <Icon size={20} />
              </div>
              <p className={`absolute -bottom-7 w-24 text-center text-xs font-medium tracking-wide ${
                isActive ? 'text-primary' : isCompleted ? 'text-white/80' : 'text-white/30'
              }`}>
                {step.title}
              </p>
            </div>
          );
        })}
      </div>

      <div className="flex-1 mt-6">
        <AnimatePresence mode="wait">
          
          {/* Step 0: Select Document */}
          {currentStep === 0 && (
            <motion.div 
              key="step0"
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
              className="glass-card p-8 flex flex-col items-center justify-center min-h-[400px]"
            >
              <h2 className="text-2xl font-display font-semibold text-white mb-8">Select a Document to Revise</h2>
              
              <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[300px] overflow-y-auto scrollbar-hide p-2">
                {userPdfs.length === 0 ? (
                  <div className="col-span-2 text-center py-10 text-white/40">No documents found in your library.</div>
                ) : (
                  userPdfs.map(pdf => (
                    <div 
                      key={pdf.id}
                      onClick={() => setSelectedPdf(pdf)}
                      className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                        selectedPdf?.id === pdf.id 
                          ? 'bg-primary/10 border-primary shadow-[0_0_15px_rgba(6,182,212,0.2)]' 
                          : 'bg-black/40 border-white/5 hover:border-white/20 hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <FileText size={20} className={selectedPdf?.id === pdf.id ? 'text-primary' : 'text-white/40'} />
                        <div className="flex-1 overflow-hidden">
                          <p className="text-sm font-medium text-white truncate">{pdf.name}</p>
                          <p className="text-xs text-white/50 truncate">{pdf.metadata?.subject || 'Document'}</p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
              
              <button 
                onClick={handleStartRevision}
                disabled={!selectedPdf}
                className={`mt-10 btn-primary flex items-center gap-2 ${!selectedPdf ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                Generate Revision Flow <ArrowRight size={18} />
              </button>
            </motion.div>
          )}

          {/* Steps 1-3: Mock AI Processing/Results */}
          {currentStep > 0 && (
             <motion.div 
               key={`step${currentStep}`}
               initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
               className="glass-card p-8 min-h-[400px] flex flex-col relative overflow-hidden"
             >
                {isProcessing ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#050810]/80 backdrop-blur-sm z-20">
                     <div className="w-16 h-16 border-2 border-primary/20 border-t-primary rounded-full animate-spin mb-4"></div>
                     <p className="text-primary font-medium animate-pulse tracking-widest uppercase text-sm">Synthesizing Data...</p>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between items-center mb-6">
                      <h2 className="text-2xl font-display font-bold text-white flex items-center gap-2">
                        <Wand2 className="text-primary" /> {steps[currentStep].title}
                      </h2>
                      <span className="text-xs bg-white/10 text-white/60 px-3 py-1 rounded-full border border-white/5">
                        {selectedPdf?.name}
                      </span>
                    </div>

                    <div className="flex-1 bg-black/40 rounded-2xl border border-white/5 p-6 overflow-y-auto scrollbar-hide">
                      {/* Dynamic Content based on step */}
                      {currentStep === 1 && (
                        <div className="prose prose-invert max-w-none text-sm text-white/80 leading-relaxed">
                          <p className="text-lg text-white mb-4"><strong>Summary generated by AI:</strong></p>
                          <p>This document covers the fundamental principles of the selected topic. The author introduces key concepts such as system architecture, optimization techniques, and core algorithms.</p>
                          <p>Important highlights include:</p>
                          <ul className="list-disc pl-5 mt-2 space-y-2 text-primary/90">
                            <li>Understanding the base framework.</li>
                            <li>Applying transformations to data models.</li>
                            <li>Evaluating performance metrics.</li>
                          </ul>
                        </div>
                      )}
                      
                      {currentStep === 2 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                           {['Architecture', 'Optimization', 'Data Modeling', 'Performance Analysis'].map((topic, i) => (
                             <div key={i} className="bg-white/5 border border-white/10 p-4 rounded-xl hover:bg-white/10 transition-colors cursor-pointer">
                               <h4 className="text-white font-medium mb-1">{topic}</h4>
                               <p className="text-xs text-white/50">High priority topic based on exam patterns.</p>
                             </div>
                           ))}
                        </div>
                      )}
                      
                      {currentStep === 3 && (
                        <div className="space-y-4">
                           <div className="bg-white/5 border border-white/10 p-5 rounded-xl">
                             <p className="text-sm font-medium text-white mb-4">1. What is the primary function of the core architecture discussed?</p>
                             <div className="space-y-2">
                               {['Data Processing', 'UI Rendering', 'State Management', 'Network Routing'].map((opt, i) => (
                                 <button key={i} className="w-full text-left p-3 rounded-lg bg-black/40 border border-white/5 text-sm text-white/70 hover:bg-primary/20 hover:border-primary/50 transition-colors">
                                   {String.fromCharCode(65 + i)}. {opt}
                                 </button>
                               ))}
                             </div>
                           </div>
                        </div>
                      )}
                    </div>

                    <div className="mt-8 flex justify-end">
                      <button onClick={nextStep} className="btn-primary flex items-center gap-2">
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
