import React, { useState, useEffect, useRef } from 'react';
import { BookOpen, Upload, Search, ChevronRight, FileText, Sparkles, Zap, ArrowLeft, Bot, Maximize, X, User, LibraryBig, Wand2, PenTool, Lightbulb, Image as ImageIcon, AlertCircle, CheckCircle2, XCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { db, storage } from '../firebase';
import { collection, addDoc, query, onSnapshot, where, orderBy } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { analyzePdfMetadata, generateContextualStudyMaterial } from '../services/ai';
import toast from 'react-hot-toast';
import PdfWorker from '../workers/pdfWorker?worker';

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

export default function Books() {
  const { currentUser } = useAuth();
  
  const [userPdfs, setUserPdfs] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('All');
  
  // Viewer State
  const [activePdf, setActivePdf] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  // AI Sidebar State
  const [aiResult, setAiResult] = useState(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [activeAction, setActiveAction] = useState(null);

  // Advanced Upload State
  const [uploadQueue, setUploadQueue] = useState([]);
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (currentUser) {
      const userQ = query(collection(db, "documents"), where("uploaderId", "==", currentUser.uid));
      const unsubscribeUser = onSnapshot(userQ, (snapshot) => {
        let docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        docs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
        setUserPdfs(docs);
      });

      return () => {
        unsubscribeUser();
      };
    }
  }, [currentUser]);

  const extractPdfSnippet = (file) => {
    return new Promise((resolve) => {
      const worker = new PdfWorker();
      
      worker.onmessage = (e) => {
        if (e.data.success) {
          resolve(e.data.text);
        } else {
          console.error("Worker error:", e.data.error);
          resolve(""); // Fallback to empty string
        }
        worker.terminate();
      };

      worker.onerror = (err) => {
        console.error("Worker fatal error:", err);
        resolve("");
        worker.terminate();
      };

      file.arrayBuffer().then(buffer => {
        worker.postMessage({ arrayBuffer: buffer }, [buffer]); // transfer buffer
      }).catch(err => {
        console.error("ArrayBuffer read error:", err);
        resolve("");
        worker.terminate();
      });
    });
  };

  // --- Advanced Parallel Upload System ---

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragActive(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragActive(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileInput = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(Array.from(e.target.files));
      e.target.value = ''; // Reset input so same file can be selected again
    }
  };

  const processFiles = (files) => {
    if (!currentUser) return;
    
    const validFiles = [];
    
    files.forEach(file => {
      // Validation
      if (!['application/pdf', 'image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        toast.error(`Invalid file type: ${file.name}. Only PDFs & Images allowed.`, { style: { background: '#1f1f1f', color: '#fff', border: '1px solid rgba(255,255,255,0.1)' }});
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        toast.error(`${file.name} is too large. Max 50MB.`, { style: { background: '#1f1f1f', color: '#fff', border: '1px solid rgba(255,255,255,0.1)' }});
        return;
      }
      
      const id = Date.now().toString() + Math.random().toString(36).substring(7);
      validFiles.push({ id, file, name: file.name, type: file.type, size: file.size });
    });

    if (validFiles.length === 0) return;

    // Add to upload queue
    const initialQueueItems = validFiles.map(vf => ({
      id: vf.id,
      name: vf.name,
      type: vf.type,
      progress: 0,
      status: 'analyzing', // 'analyzing', 'uploading', 'success', 'error'
      errorMsg: ''
    }));

    setUploadQueue(prev => [...initialQueueItems, ...prev]);

    // Start parallel uploads
    Promise.all(validFiles.map(vf => uploadSingleFile(vf)));
  };

  const updateQueueItem = (id, updates) => {
    setUploadQueue(prev => prev.map(item => item.id === id ? { ...item, ...updates } : item));
  };

  const uploadSingleFile = async ({ id, file, name, type }) => {
    try {
      let metadata = null;
      
      // 1. Check Metadata Cache (has any user uploaded this exact file name?)
      const { getDocs, limit } = await import('firebase/firestore');
      try {
        const cacheQ = query(collection(db, "documents"), where("name", "==", name), limit(1));
        const cacheSnapshot = await getDocs(cacheQ);
        if (!cacheSnapshot.empty) {
          metadata = cacheSnapshot.docs[0].data().metadata;
          console.log("Cache hit for metadata! Skipping extraction.");
        }
      } catch (e) {
        console.error("Cache check failed:", e);
      }

      // 2. Perform Extraction if not cached
      if (!metadata) {
        metadata = { 
          board: "Unknown", class: "Unknown", subject: "Unknown", chapter: "Unknown", 
          topics: [], documentType: type.includes('image') ? "Image Note" : "Notes", tags: [] 
        };

        if (type === 'application/pdf') {
          const textSnippet = await extractPdfSnippet(file);
          if (textSnippet) {
            try {
              metadata = await analyzePdfMetadata(textSnippet);
            } catch (err) {
              console.warn("AI Metadata detection failed, using defaults.", err);
            }
          }
        }
      }

      console.log(`[Upload Init] Starting upload for: ${name}`);
      console.log(`[Upload Init] File size: ${file.size} bytes, Type: ${type}`);
      console.log(`[Upload Init] Storage Ref: documents/${currentUser.uid}/${Date.now()}_${name}`);
      
      updateQueueItem(id, { status: 'uploading', progress: 10 });

      // Upload to Firebase Storage
      const storageRef = ref(storage, `documents/${currentUser.uid}/${Date.now()}_${name}`);
      const uploadTask = uploadBytesResumable(storageRef, file);

      uploadTask.on('state_changed', 
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 90 + 10;
          console.log(`[Upload Progress] ${name} - ${snapshot.bytesTransferred} / ${snapshot.totalBytes} bytes (${Math.round(progress)}%)`);
          updateQueueItem(id, { progress });
        }, 
        (error) => {
          console.error(`[Upload Error] Failed to upload ${name}:`, error);
          console.error(`[Upload Error] Error Code: ${error.code}`);
          console.error(`[Upload Error] If you see a CORS error in the browser console, the preflight request failed on Firebase backend.`);
          updateQueueItem(id, { status: 'error', errorMsg: 'Failed to upload' });
        }, 
        async () => {
          console.log(`[Upload Success] ${name} uploaded to Firebase Storage successfully.`);
          // Save to Global Firestore Collection
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
          await addDoc(collection(db, "documents"), {
            uploaderId: currentUser.uid,
            uploaderEmail: currentUser.email,
            name: name,
            url: downloadURL,
            metadata,
            isPublic: false,
            uploadedAt: new Date().toISOString()
          });
          
          updateQueueItem(id, { status: 'success', progress: 100 });
          
          // Auto remove from queue after 3 seconds if success
          setTimeout(() => {
            setUploadQueue(prev => prev.filter(item => item.id !== id));
          }, 3000);
        }
      );
    } catch (error) {
      console.error("File processing error", error);
      updateQueueItem(id, { status: 'error', errorMsg: 'Processing failed' });
    }
  };

  const removeQueueItem = (id) => {
    setUploadQueue(prev => prev.filter(item => item.id !== id));
  };


  // --- AI Actions ---
  const runAiAction = async (actionType) => {
    if (!activePdf) return;
    setIsAiLoading(true);
    setActiveAction(actionType);
    setAiResult(null);
    
    try {
      const context = activePdf.metadata 
        ? `${activePdf.name} (${activePdf.metadata.subject}, ${activePdf.metadata.chapter}). Topics: ${activePdf.metadata.topics?.join(', ')}`
        : `${activePdf.name} (${activePdf.board}, ${activePdf.subject})`;

      const result = await generateContextualStudyMaterial(context, actionType);
      setAiResult({ type: actionType, data: result });
    } catch (err) {
      console.error("AI Action Error:", err);
      toast.error("Failed to generate AI content.", { style: { background: '#1f1f1f', color: '#fff' }});
    } finally {
      setIsAiLoading(false);
    }
  };

  // Search Filtering
  const filteredDocs = userPdfs.filter(doc => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    const meta = doc.metadata || {};
    return (
      doc.name.toLowerCase().includes(q) ||
      (meta.subject && meta.subject.toLowerCase().includes(q)) ||
      (meta.chapter && meta.chapter.toLowerCase().includes(q)) ||
      (meta.tags && meta.tags.some(t => t.toLowerCase().includes(q))) ||
      (meta.topics && meta.topics.some(t => t.toLowerCase().includes(q)))
    );
    
    if (subjectFilter !== 'All' && meta.subject !== subjectFilter) {
      return false;
    }
    
    return matchesSearch;
  });

  const uniqueSubjects = ['All', ...new Set(userPdfs.map(doc => doc.metadata?.subject).filter(Boolean))];

  if (activePdf) {
    return (
      <div className={`flex flex-col h-full relative w-full pt-6 px-4 md:px-8 pb-10 ${isFullscreen ? 'fixed inset-0 z-50 bg-[#0a0a0a] pt-0 px-0 pb-0' : 'max-w-7xl mx-auto overflow-y-auto scrollbar-hide'}`}>
        
        {/* Header */}
        {!isFullscreen && (
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={() => { setActivePdf(null); setAiResult(null); setActiveAction(null); }} className="w-10 h-10 bg-black/40 border border-white/10 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors shadow-lg">
                <ArrowLeft size={20} className="text-white" />
              </button>
              <div>
                <h1 className="text-2xl font-display font-bold text-white tracking-tight">{activePdf.name}</h1>
                <p className="text-primary/80 text-sm flex items-center gap-2 font-medium">
                  {activePdf.metadata ? `${activePdf.metadata.subject} • ${activePdf.metadata.chapter}` : 'Uncategorized'}
                  {activePdf.metadata?.documentType && <span className="bg-primary/20 text-primary px-2 py-0.5 rounded-md text-[10px] uppercase tracking-wider">{activePdf.metadata.documentType}</span>}
                </p>
              </div>
            </div>
            <button onClick={() => setIsFullscreen(true)} className="bg-white/5 border border-white/10 hover:border-primary/50 hover:bg-primary/10 text-white py-2 px-4 rounded-xl flex items-center gap-2 text-sm transition-all shadow-[0_0_15px_rgba(251,146,60,0.1)]">
              <Maximize size={16} className="text-primary" /> Fullscreen
            </button>
          </div>
        )}

        <div className={`flex-1 flex gap-6 ${isFullscreen ? 'h-full p-4' : 'min-h-[700px]'}`}>
          
          {/* PDF Viewer - Left Side */}
          <div className={`bg-black/60 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden relative shadow-2xl transition-all duration-300 ${isFullscreen ? 'w-full' : 'flex-[2]'}`}>
             {isFullscreen && (
               <button onClick={() => setIsFullscreen(false)} className="absolute top-4 right-4 z-10 w-10 h-10 bg-black/60 backdrop-blur-md rounded-full flex items-center justify-center hover:bg-white/10 transition-colors border border-white/10">
                 <X size={20} className="text-white" />
               </button>
             )}
             <div className="absolute inset-0 bg-gradient-to-r from-primary/10 to-accent/10 pointer-events-none rounded-3xl"></div>
             <iframe 
               src={activePdf.pdf || activePdf.url} 
               className="w-full h-full bg-white relative z-10 rounded-xl"
               title={activePdf.name}
             />
          </div>

          {/* AI Intelligence Sidebar - Right Side */}
          {!isFullscreen && (
            <div className="flex-1 flex flex-col gap-4 min-w-[300px] max-w-[420px]">
              <div className="bg-black/60 backdrop-blur-xl p-5 rounded-3xl border border-white/10 shadow-[0_0_30px_rgba(251,146,60,0.05)] relative overflow-hidden flex flex-col h-full">
                
                {/* Doctor Strange Magical Glows */}
                <div className="absolute top-0 right-0 w-40 h-40 bg-primary/20 rounded-full blur-[80px] -mr-10 -mt-10 pointer-events-none"></div>
                <div className="absolute bottom-0 left-0 w-40 h-40 bg-accent/20 rounded-full blur-[80px] -ml-10 -mb-10 pointer-events-none"></div>
                
                <h3 className="text-lg font-display font-semibold text-white mb-6 flex items-center gap-2 relative z-10">
                  <Wand2 size={20} className="text-primary animate-pulse" /> AI Study Assistant
                </h3>

                <div className="grid grid-cols-2 gap-3 relative z-10 mb-6">
                  <button onClick={() => runAiAction('mcq')} disabled={isAiLoading} className={`flex flex-col items-center justify-center gap-2 p-3 rounded-2xl border transition-all ${activeAction === 'mcq' ? 'bg-primary/20 border-primary shadow-[0_0_15px_rgba(251,146,60,0.3)]' : 'bg-white/5 border-white/10 hover:border-primary/50 hover:bg-white/10'}`}>
                    <Search size={18} className={activeAction === 'mcq' ? 'text-primary' : 'text-white/60'} />
                    <span className="text-xs font-medium text-white/90 text-center">Generate MCQs</span>
                  </button>

                  <button onClick={() => runAiAction('summarize')} disabled={isAiLoading} className={`flex flex-col items-center justify-center gap-2 p-3 rounded-2xl border transition-all ${activeAction === 'summarize' ? 'bg-primary/20 border-primary shadow-[0_0_15px_rgba(251,146,60,0.3)]' : 'bg-white/5 border-white/10 hover:border-primary/50 hover:bg-white/10'}`}>
                    <FileText size={18} className={activeAction === 'summarize' ? 'text-primary' : 'text-white/60'} />
                    <span className="text-xs font-medium text-white/90 text-center">Summarize Notes</span>
                  </button>

                  <button onClick={() => runAiAction('revision')} disabled={isAiLoading} className={`flex flex-col items-center justify-center gap-2 p-3 rounded-2xl border transition-all ${activeAction === 'revision' ? 'bg-primary/20 border-primary shadow-[0_0_15px_rgba(251,146,60,0.3)]' : 'bg-white/5 border-white/10 hover:border-primary/50 hover:bg-white/10'}`}>
                    <PenTool size={18} className={activeAction === 'revision' ? 'text-primary' : 'text-white/60'} />
                    <span className="text-xs font-medium text-white/90 text-center">Create Revision</span>
                  </button>

                  <button onClick={() => runAiAction('explain')} disabled={isAiLoading} className={`flex flex-col items-center justify-center gap-2 p-3 rounded-2xl border transition-all ${activeAction === 'explain' ? 'bg-primary/20 border-primary shadow-[0_0_15px_rgba(251,146,60,0.3)]' : 'bg-white/5 border-white/10 hover:border-primary/50 hover:bg-white/10'}`}>
                    <Lightbulb size={18} className={activeAction === 'explain' ? 'text-primary' : 'text-white/60'} />
                    <span className="text-xs font-medium text-white/90 text-center">Explain Difficult</span>
                  </button>
                </div>

                {/* AI Result Container */}
                <div className="flex-1 bg-black/40 backdrop-blur-md border border-white/5 rounded-2xl p-5 overflow-y-auto scrollbar-hide relative shadow-inner">
                  {isAiLoading && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center bg-black/50 backdrop-blur-sm z-20 rounded-2xl">
                       <div className="w-16 h-16 relative mb-4">
                         <div className="absolute inset-0 border-2 border-primary/20 rounded-full"></div>
                         <div className="absolute inset-0 border-2 border-primary rounded-full border-t-transparent animate-spin"></div>
                         <div className="absolute inset-0 flex items-center justify-center">
                           <Sparkles className="text-primary animate-pulse" size={20} />
                         </div>
                       </div>
                       <p className="text-sm text-primary/80 animate-pulse tracking-wide font-medium">Weaving Knowledge...</p>
                    </div>
                  )}

                  {!isAiLoading && !aiResult && (
                    <div className="h-full flex flex-col items-center justify-center opacity-40 text-center px-4">
                      <Bot size={40} className="mb-4 text-white/50" />
                      <p className="text-sm text-white/80 font-medium">Select an AI action above to unlock the magic within this document.</p>
                    </div>
                  )}

                  {!isAiLoading && aiResult && (
                    <AnimatePresence mode="wait">
                      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-5 pb-4">
                        
                        {aiResult.type === 'summarize' && (
                          <>
                            <h4 className="font-display font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent text-xl leading-tight">{aiResult.data.title}</h4>
                            <div className="bg-primary/10 border border-primary/20 p-4 rounded-2xl shadow-sm">
                               <p className="text-xs text-primary font-bold mb-2 uppercase tracking-wider flex items-center gap-1"><Zap size={14}/> Simple Explanation</p>
                               <p className="text-sm text-white/90 leading-relaxed">{aiResult.data.simpleExplanation}</p>
                            </div>
                            <div>
                              <p className="text-xs text-white/50 font-bold mb-3 uppercase tracking-wider">Important Points</p>
                              <ul className="space-y-3">
                                {aiResult.data.importantPoints.map((pt, i) => (
                                  <li key={i} className="text-sm text-white/80 flex items-start gap-3 bg-white/5 p-3 rounded-xl border border-white/5">
                                    <span className="text-primary mt-0.5">•</span> <span>{pt}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </>
                        )}

                        {aiResult.type === 'mcq' && (
                          <>
                            <h4 className="font-display font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent text-xl leading-tight mb-4">Practice Quiz</h4>
                            {aiResult.data.questions.map((q, i) => (
                              <div key={i} className="space-y-3 bg-white/5 p-4 rounded-2xl border border-white/5">
                                <p className="text-sm font-medium text-white">{i + 1}. {q.question}</p>
                                <div className="space-y-2">
                                  {q.options.map((opt, j) => (
                                    <div key={j} className={`p-3 text-sm rounded-xl border transition-all ${j === q.correctAnswerIndex ? 'bg-green-500/10 border-green-500/30 text-green-400 font-medium shadow-[0_0_10px_rgba(34,197,94,0.1)]' : 'bg-black/30 border-white/5 text-white/60'}`}>
                                      {String.fromCharCode(65 + j)}. {opt}
                                    </div>
                                  ))}
                                </div>
                                <p className="text-[11px] text-white/50 italic mt-2 bg-black/40 p-2 rounded-lg border border-white/5">💡 {q.explanation}</p>
                              </div>
                            ))}
                          </>
                        )}

                        {aiResult.type === 'revision' && (
                          <>
                            <h4 className="font-display font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent text-xl leading-tight">{aiResult.data.title}</h4>
                            
                            {aiResult.data.formulasOrRules && aiResult.data.formulasOrRules.length > 0 && (
                              <div className="bg-white/5 border border-white/10 p-4 rounded-2xl">
                                <p className="text-xs text-white/50 font-bold mb-3 uppercase tracking-wider">Formulas / Rules</p>
                                <ul className="space-y-2">
                                  {aiResult.data.formulasOrRules.map((rule, i) => (
                                    <li key={i} className="text-sm text-primary/90 flex items-start gap-2"><Sparkles size={14} className="mt-0.5 shrink-0" /> {rule}</li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {aiResult.data.keyDefinitions && aiResult.data.keyDefinitions.length > 0 && (
                              <div>
                                <p className="text-xs text-white/50 font-bold mb-3 uppercase tracking-wider">Key Definitions</p>
                                <div className="space-y-3">
                                  {aiResult.data.keyDefinitions.map((def, i) => (
                                    <div key={i} className="bg-black/40 p-3 rounded-xl border border-white/5">
                                      <span className="font-bold text-white text-sm">{def.term}: </span>
                                      <span className="text-sm text-white/70">{def.definition}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {aiResult.data.examTips && aiResult.data.examTips.length > 0 && (
                              <div className="bg-accent/10 border border-accent/20 p-4 rounded-2xl shadow-sm">
                                 <p className="text-xs text-accent font-bold mb-2 uppercase tracking-wider flex items-center gap-1"><Lightbulb size={14}/> Exam Tips</p>
                                 <ul className="space-y-1">
                                   {aiResult.data.examTips.map((tip, i) => (
                                     <li key={i} className="text-sm text-white/90">• {tip}</li>
                                   ))}
                                 </ul>
                              </div>
                            )}
                          </>
                        )}

                        {aiResult.type === 'explain' && (
                          <>
                            <h4 className="font-display font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent text-xl leading-tight">{aiResult.data.title}</h4>
                            
                            <div className="bg-primary/10 border border-primary/30 p-4 rounded-2xl shadow-[0_0_15px_rgba(251,146,60,0.15)]">
                               <p className="text-xs text-primary font-bold mb-2 uppercase tracking-wider flex items-center gap-1"><Wand2 size={14}/> Magical Analogy</p>
                               <p className="text-sm text-white/90 italic leading-relaxed">"{aiResult.data.analogy}"</p>
                            </div>

                            <div>
                              <p className="text-xs text-white/50 font-bold mb-3 uppercase tracking-wider mt-4">Step-by-Step Breakdown</p>
                              <div className="space-y-3 pl-2 border-l-2 border-white/10">
                                {aiResult.data.stepByStepBreakdown.map((step, i) => (
                                  <div key={i} className="relative pl-4">
                                    <div className="absolute -left-[21px] top-1 w-3 h-3 bg-black border-2 border-primary rounded-full"></div>
                                    <p className="text-sm text-white/80">{step}</p>
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div className="bg-white/5 border border-white/10 p-4 rounded-2xl mt-4">
                              <p className="text-xs text-white/50 font-bold mb-1 uppercase tracking-wider">Why It Matters</p>
                              <p className="text-sm text-white/80">{aiResult.data.whyItMatters}</p>
                            </div>
                          </>
                        )}
                        
                      </motion.div>
                    </AnimatePresence>
                  )}
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    );
  }

  // --- Main Library View ---
  return (
    <div className="flex flex-col h-full relative max-w-6xl mx-auto w-full pt-8 px-4 md:px-8 pb-12 overflow-y-auto scrollbar-hide">
      
      {/* Background Cinematic Effects */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-[20%] left-[10%] w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[10%] right-[10%] w-[600px] h-[600px] bg-accent/5 rounded-full blur-[150px]"></div>
      </div>
      
      {/* Header */}
      <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div>
          <h1 className="text-4xl font-display font-bold text-white tracking-tight flex items-center gap-3">
            <div className="p-3 bg-black/40 rounded-2xl border border-white/10 shadow-[0_0_20px_rgba(255,255,255,0.05)] backdrop-blur-md">
              <LibraryBig size={28} className="text-primary" />
            </div>
            My AI Library
          </h1>
          <p className="text-white/50 text-sm mt-3 ml-2 font-medium">Your personal, intelligent study vault.</p>
        </div>

        <div className="relative w-full md:w-[350px]">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search size={18} className="text-white/40" />
          </div>
          <input 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search your notes, subjects, chapters..."
            className="w-full bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl py-3.5 pl-11 pr-4 text-white text-sm outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all shadow-inner placeholder:text-white/30"
          />
        </div>
      </div>

      {/* Subject Filter Chips */}
      <div className="relative z-10 flex flex-wrap gap-2 mb-8">
        {uniqueSubjects.map(subject => (
          <button 
            key={subject}
            onClick={() => setSubjectFilter(subject)}
            className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all border ${subjectFilter === subject ? 'bg-primary/20 text-primary border-primary shadow-[0_0_10px_rgba(6,182,212,0.3)]' : 'bg-black/40 text-white/60 border-white/10 hover:bg-white/10 hover:text-white'}`}
          >
            {subject}
          </button>
        ))}
      </div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 w-full flex-1 min-h-0">
        
        {/* Left Column - User Documents Grid */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-display font-semibold text-white/90 flex items-center gap-2">
              <BookOpen size={20} className="text-primary" /> Uploaded Notes
            </h2>
            <span className="text-xs font-medium text-white/40 bg-white/5 px-3 py-1 rounded-full border border-white/10">{filteredDocs.length} Documents</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {filteredDocs.length === 0 ? (
              <div className="col-span-1 sm:col-span-2 bg-black/20 backdrop-blur-md p-12 flex flex-col items-center justify-center text-center border border-white/5 border-dashed rounded-3xl">
                <FileText size={40} className="mb-4 text-white/20" />
                <p className="text-white/60 font-medium mb-1">No documents found.</p>
                <p className="text-white/40 text-sm">Upload your first PDF to see the magic happen.</p>
              </div>
            ) : (
              filteredDocs.map(doc => (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  key={doc.id} 
                  onClick={() => setActivePdf(doc)} 
                  className="bg-black/40 backdrop-blur-xl p-5 rounded-3xl border border-white/10 hover:border-primary/40 cursor-pointer transition-all hover:bg-white/5 hover:shadow-[0_0_25px_rgba(251,146,60,0.1)] group relative overflow-hidden flex flex-col min-h-[160px]"
                >
                  <div className="absolute top-0 right-0 w-24 h-24 bg-primary/10 rounded-full blur-[40px] -mr-10 -mt-10 pointer-events-none group-hover:bg-primary/20 transition-colors"></div>
                  
                  <div className="flex justify-between items-start mb-4 relative z-10">
                    <div className="w-10 h-10 rounded-2xl bg-white/5 flex items-center justify-center border border-white/10 shrink-0 group-hover:scale-110 transition-transform">
                      {doc.type && doc.type.includes('image') ? <ImageIcon size={20} className="text-accent/80" /> : <FileText size={20} className="text-primary/80" />}
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-white/40 font-medium uppercase tracking-wider">{new Date(doc.uploadedAt).toLocaleDateString()}</p>
                    </div>
                  </div>

                  <h3 className="font-semibold text-white/90 text-base mb-1 group-hover:text-white line-clamp-1 leading-tight">{doc.name}</h3>
                  <p className="text-xs text-primary/80 font-medium mb-4">{doc.metadata?.subject} • {doc.metadata?.chapter}</p>
                  
                  <div className="flex flex-wrap gap-2 mt-auto relative z-10">
                    {doc.metadata?.documentType && (
                      <span className="bg-white/5 text-white/60 px-2 py-1 rounded-md text-[10px] border border-white/10">{doc.metadata.documentType}</span>
                    )}
                    {doc.metadata?.topics?.slice(0, 2).map(topic => (
                      <span key={topic} className="bg-primary/10 text-primary/90 px-2 py-1 rounded-md text-[10px] border border-primary/20">{topic}</span>
                    ))}
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>

        {/* Right Column - Upload Zone */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          
          {/* Advanced Drag & Drop Zone */}
          <div 
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`bg-black/40 backdrop-blur-xl p-8 rounded-[2rem] border transition-all duration-300 relative overflow-hidden flex flex-col items-center text-center group ${isDragActive ? 'border-primary shadow-[0_0_50px_rgba(251,146,60,0.3)] bg-primary/10 scale-[1.02]' : 'border-primary/30 shadow-[0_0_40px_rgba(251,146,60,0.1)] hover:border-primary/50'}`}
          >
            {/* Cinematic Upload Glow */}
            <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-accent/5 pointer-events-none"></div>
            
            <div className={`w-20 h-20 rounded-full border flex items-center justify-center mb-6 relative z-10 transition-all duration-500 ${isDragActive ? 'bg-primary/20 border-primary scale-125' : 'bg-black/60 border-primary/30 group-hover:scale-110 group-hover:border-primary shadow-[0_0_20px_rgba(251,146,60,0.2)]'}`}>
              <Upload size={30} className={`transition-colors ${isDragActive ? 'text-white' : 'text-primary'}`} />
              {isDragActive && <div className="absolute inset-0 rounded-full border border-primary animate-ping opacity-50"></div>}
            </div>
            
            <h3 className="text-xl font-display font-bold text-white mb-3 relative z-10">{isDragActive ? 'Drop files here!' : 'Add to Vault'}</h3>
            <p className="text-sm text-white/60 mb-8 relative z-10 leading-relaxed">Drag & drop multiple PDFs or images, or click to browse. Max 50MB per file.</p>
            
            <label className="w-full relative z-10 group/btn">
              <input type="file" accept=".pdf,image/jpeg,image/png,image/webp" multiple className="hidden" onChange={handleFileInput} ref={fileInputRef} />
              <div className="w-full py-4 rounded-2xl font-semibold transition-all cursor-pointer flex items-center justify-center gap-2 bg-primary text-black hover:bg-primary/90 hover:scale-[1.02] active:scale-95 shadow-[0_0_20px_rgba(251,146,60,0.3)]">
                <Upload size={18} /> Select Files
              </div>
            </label>
          </div>
          
          {/* Realtime Upload Progress Queue */}
          <AnimatePresence>
            {uploadQueue.length > 0 && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="flex flex-col gap-3"
              >
                {uploadQueue.map(item => (
                  <motion.div 
                    key={item.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="bg-black/60 backdrop-blur-md border border-white/10 rounded-2xl p-4 shadow-lg overflow-hidden relative"
                  >
                     {/* Progress Background */}
                     {item.status !== 'error' && (
                       <div 
                         className="absolute top-0 left-0 bottom-0 bg-primary/10 transition-all duration-300 ease-out"
                         style={{ width: `${item.progress}%` }}
                       />
                     )}

                     <div className="relative z-10 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 overflow-hidden flex-1">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${item.status === 'error' ? 'bg-red-500/20 text-red-400' : 'bg-white/5 text-white/60'}`}>
                            {item.type.includes('image') ? <ImageIcon size={14} /> : <FileText size={14} />}
                          </div>
                          <div className="overflow-hidden flex-1">
                            <p className="text-sm font-medium text-white truncate pr-4">{item.name}</p>
                            <div className="flex items-center gap-2 mt-1">
                              {item.status === 'analyzing' && <p className="text-[10px] text-primary flex items-center gap-1"><Sparkles size={10} className="animate-spin" /> AI Analyzing...</p>}
                              {item.status === 'uploading' && <p className="text-[10px] text-white/50">Uploading {Math.round(item.progress)}%</p>}
                              {item.status === 'success' && <p className="text-[10px] text-green-400 font-medium">Success</p>}
                              {item.status === 'error' && <p className="text-[10px] text-red-400 font-medium">{item.errorMsg}</p>}
                            </div>
                          </div>
                        </div>

                        {/* Status Icon */}
                        <div className="shrink-0">
                          {item.status === 'analyzing' || item.status === 'uploading' ? (
                            <div className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                          ) : item.status === 'success' ? (
                            <CheckCircle2 size={20} className="text-green-500" />
                          ) : (
                            <button onClick={() => removeQueueItem(item.id)} className="text-white/40 hover:text-white"><XCircle size={20} /></button>
                          )}
                        </div>
                     </div>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </div>
    </div>
  );
}
