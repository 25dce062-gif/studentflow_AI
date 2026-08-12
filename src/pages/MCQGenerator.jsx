import React, { useState, useEffect } from 'react';
import { BookOpen, CheckCircle, XCircle, BrainCircuit, ChevronRight, FileText, Download, Save, PlayCircle, Loader2, Sparkles, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { generateMCQs } from '../services/ai';
import { semanticSearch } from '../services/documentService';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabaseClient';
import toast from 'react-hot-toast';

export default function MCQGenerator() {
  const { currentUser } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [selectedDocument, setSelectedDocument] = useState('all');
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState(10);
  const [difficulty, setDifficulty] = useState('Medium');
  const [questionType, setQuestionType] = useState('MCQ');
  const [isLoading, setIsLoading] = useState(false);
  const [mcqs, setMcqs] = useState([]);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [showResults, setShowResults] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (currentUser) {
      fetchDocuments();
    }
  }, [currentUser]);

  const fetchDocuments = async () => {
    try {
      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .eq('user_id', currentUser.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setDocuments(data || []);
    } catch (error) {
      console.error("Error fetching documents:", error);
    }
  };

  const handleGenerate = async () => {
    if (!topic.trim()) {
      toast.error("Please enter a topic");
      return;
    }
    setIsLoading(true);
    setError(null);
    setShowResults(false);
    setSelectedAnswers({});
    setMcqs([]);
    
    try {
      const searchResults = await semanticSearch(topic, currentUser.id, 8);
      let context = "";
      if (searchResults && searchResults.length > 0) {
          context = searchResults.map(r => `[Page ${r.page_number || '?'}]\n${r.content}`).join("\n\n");
      } else {
          toast("No relevant documents found in vault. Using general curriculum knowledge.", { icon: '✨' });
      }

      const promptTopic = `${topic} (Type: ${questionType})`;
      const generated = await generateMCQs(promptTopic, count, difficulty, context);
      setMcqs(generated);
    } catch (err) {
      setError(err.message || "Failed to generate questions. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectOption = (questionIndex, optionIndex) => {
    if (showResults) return;
    setSelectedAnswers(prev => ({ ...prev, [questionIndex]: optionIndex }));
  };

  const calculateScore = () => {
    let score = 0;
    mcqs.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.correctAnswerIndex) score++;
    });
    return score;
  };

  const [expandedExplanation, setExpandedExplanation] = useState(null);

  const toggleExplanation = (idx) => {
    if (expandedExplanation === idx) setExpandedExplanation(null);
    else setExpandedExplanation(idx);
  };

  return (
    <div className="flex flex-col h-full bg-[#09090f] font-sans text-slate-100 w-full max-w-[1600px] mx-auto px-4 sm:px-8 py-8 overflow-y-auto scrollbar-hide">
      
      {/* Header Area */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-8">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs font-semibold mb-2">
            <Sparkles size={13} className="text-purple-400" />
            <span>AI Exam Preparation</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white font-display flex items-center gap-3">
            <BrainCircuit className="text-purple-400" size={32} /> MCQ Generator
          </h1>
          <p className="text-slate-400 font-medium text-xs sm:text-sm mt-1 max-w-lg">
            Generate exam-accurate multiple choice questions and quizzes straight from your uploaded materials.
          </p>
        </div>
        
        <div className="flex items-center gap-3 w-full md:w-auto">
          <button 
            onClick={handleGenerate}
            disabled={isLoading || !topic.trim()}
            className="shrink-0 btn-primary py-2.5 px-6 text-xs font-semibold disabled:opacity-40"
          >
            {isLoading ? <Loader2 className="animate-spin" size={16} /> : <BrainCircuit size={16} />}
            <span>Generate Questions</span>
          </button>
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-24">
        
        {/* Left Column: Generator Controls */}
        <div className="lg:col-span-4 space-y-6">
          <div className="glass-card rounded-2xl p-6">
            <h3 className="font-bold text-white mb-5 text-sm font-display flex items-center gap-2">
              <Sparkles size={16} className="text-purple-400"/> Generator Settings
            </h3>
            
            <div className="space-y-4">
              {/* PDF Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">Source Material</label>
                <div className="relative">
                  <FileText className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                  <select 
                    value={selectedDocument}
                    onChange={(e) => setSelectedDocument(e.target.value)}
                    className="input-field py-2.5 pl-10 text-xs appearance-none cursor-pointer"
                  >
                    <option value="all" className="bg-[#0e0d1b] text-slate-200">Search Entire Vault</option>
                    {documents.map(doc => (
                      <option key={doc.id} value={doc.id} className="bg-[#0e0d1b] text-slate-200">{doc.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Topic */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">Topic or Focus Area</label>
                <input 
                  type="text" 
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Photosynthesis, Newton's Laws, RDBMS"
                  className="input-field py-2.5 px-3 text-xs"
                />
              </div>

              {/* Question Type */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">Question Format</label>
                <select 
                  value={questionType}
                  onChange={(e) => setQuestionType(e.target.value)}
                  className="input-field py-2.5 px-3 text-xs appearance-none cursor-pointer"
                >
                  <option value="MCQ" className="bg-[#0e0d1b] text-slate-200">Multiple Choice (MCQ)</option>
                  <option value="True/False" className="bg-[#0e0d1b] text-slate-200">True / False</option>
                  <option value="Fill in the Blanks" className="bg-[#0e0d1b] text-slate-200">Fill in the Blanks</option>
                </select>
              </div>

              {/* Number of Questions */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">Question Count</label>
                <div className="grid grid-cols-4 gap-2">
                  {[5, 10, 20, 50].map(num => (
                    <button
                      key={num}
                      onClick={() => setCount(num)}
                      className={`py-2 rounded-xl border text-xs transition-all font-bold cursor-pointer ${
                        count === num 
                          ? 'bg-purple-600/20 border-purple-500 text-purple-200 shadow-[0_0_12px_rgba(139,92,246,0.2)]' 
                          : 'glass-card border-white/[0.08] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>
              
              {/* Difficulty */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">Difficulty Level</label>
                <div className="grid grid-cols-3 gap-2">
                  {['Easy', 'Medium', 'Hard'].map(lvl => (
                    <button
                      key={lvl}
                      onClick={() => setDifficulty(lvl)}
                      className={`py-2 rounded-xl border text-xs transition-all font-bold cursor-pointer ${
                        difficulty === lvl 
                          ? 'bg-purple-600/20 border-purple-500 text-purple-200 shadow-[0_0_12px_rgba(139,92,246,0.2)]' 
                          : 'glass-card border-white/[0.08] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-medium">
                  {error}
                </div>
              )}

            </div>
          </div>
        </div>

        {/* Right Column: Generated Questions */}
        <div className="lg:col-span-8">
          
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-72 w-full glass-card rounded-2xl">
              <Loader2 className="animate-spin text-purple-400 mb-3" size={36} />
              <p className="text-slate-400 text-xs font-medium">Analyzing material and synthesizing questions...</p>
            </div>
          ) : mcqs.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[460px] w-full glass-card rounded-2xl text-center px-6">
              <div className="w-16 h-16 bg-purple-500/15 border border-purple-500/25 rounded-2xl flex items-center justify-center text-purple-400 mb-4 shadow-[0_0_20px_rgba(139,92,246,0.2)]">
                <BrainCircuit size={32} />
              </div>
              <h2 className="text-base font-bold text-white mb-1">No Questions Generated Yet</h2>
              <p className="text-slate-400 text-xs max-w-sm">Configure your topic and preferences on the left to build a custom interactive exam deck.</p>
            </div>
          ) : (
            <div className="space-y-4">
              
              {/* Results Header */}
              {showResults && (
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="glass-card bg-purple-600/15 border-purple-500/40 p-6 rounded-2xl shadow-[0_0_25px_rgba(139,92,246,0.2)] flex justify-between items-center">
                  <div>
                    <h2 className="font-bold text-lg text-white">Quiz Completed</h2>
                    <p className="text-xs text-slate-400 mt-0.5">Topic: {topic}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-extrabold text-2xl text-purple-300">
                      {calculateScore()} <span className="text-slate-500 text-base">/ {mcqs.length}</span>
                    </p>
                    <p className="text-[10px] text-purple-400 font-bold uppercase tracking-wider">Final Score</p>
                  </div>
                </motion.div>
              )}

              {/* Question List */}
              {mcqs.map((q, qIdx) => (
                <motion.div 
                  key={qIdx}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: qIdx * 0.04 }}
                  className="glass-card p-6 rounded-2xl"
                >
                  <div className="flex justify-between items-start gap-4 mb-4">
                    <p className="font-bold text-sm text-white leading-relaxed flex-1">
                      <span className="text-purple-400 mr-2">{qIdx + 1}.</span>
                      {q.question}
                    </p>
                    
                    <button 
                      className="text-slate-500 hover:text-purple-300 p-1.5 rounded-lg hover:bg-white/[0.04] transition-colors cursor-pointer" 
                      title="Save Question"
                      onClick={() => toast.success("Question saved to collection")}
                    >
                      <Save size={15} />
                    </button>
                  </div>
                  
                  {q.referencePage && q.referencePage !== "N/A" && (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/[0.08] text-[10px] text-slate-300 font-bold mb-4 ml-5">
                      <FileText size={11} /> Ref: Page {q.referencePage}
                    </div>
                  )}

                  <div className="space-y-2.5 pl-0 sm:pl-5">
                    {q.options.map((opt, oIdx) => {
                      const isSelected = selectedAnswers[qIdx] === oIdx;
                      const isCorrect = q.correctAnswerIndex === oIdx;
                      
                      let bgClass = "glass-card-hover border-white/[0.08] text-slate-300";
                      let icon = null;
                      
                      if (isSelected && !showResults) {
                        bgClass = "bg-purple-600/20 border-purple-500 text-white shadow-[0_0_15px_rgba(139,92,246,0.2)]";
                      } else if (showResults) {
                        if (isCorrect) {
                          bgClass = "bg-emerald-500/20 border-emerald-500 text-emerald-200";
                          icon = <CheckCircle size={16} className="text-emerald-400" />;
                        } else if (isSelected && !isCorrect) {
                          bgClass = "bg-rose-500/20 border-rose-500 text-rose-200";
                          icon = <XCircle size={16} className="text-rose-400" />;
                        } else {
                          bgClass = "opacity-40 glass-card border-white/[0.04] text-slate-500";
                        }
                      }

                      return (
                        <button
                          key={oIdx}
                          onClick={() => handleSelectOption(qIdx, oIdx)}
                          disabled={showResults}
                          className={`w-full text-left p-3.5 rounded-xl border transition-all flex justify-between items-center text-xs font-medium cursor-pointer ${bgClass}`}
                        >
                          <span>{opt}</span>
                          {icon}
                        </button>
                      );
                    })}
                  </div>
                  
                  {/* Explain Answer Button */}
                  {showResults && (
                    <div className="mt-4 pl-0 sm:pl-5">
                      <button 
                        onClick={() => toggleExplanation(qIdx)}
                        className="text-xs font-bold text-purple-400 hover:text-purple-300 flex items-center gap-1 transition-colors mb-2 cursor-pointer"
                      >
                        {expandedExplanation === qIdx ? "Hide Explanation" : "Explain Answer"}
                      </button>
                      
                      <AnimatePresence>
                        {expandedExplanation === qIdx && (
                          <motion.div 
                            initial={{ opacity: 0, height: 0 }} 
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-200 text-xs leading-relaxed">
                              <span className="font-bold mr-1 text-purple-300">Explanation:</span> 
                              {q.explanation}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Sticky Bottom Action Bar */}
      {mcqs.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 md:left-[260px] bg-[#09090f]/90 backdrop-blur-xl border-t border-white/[0.08] p-3.5 z-40 flex justify-center">
          <div className="flex flex-wrap items-center justify-center gap-3 w-full max-w-4xl mx-auto">
            
            <button 
              onClick={() => toast.success("Saved to question bank")}
              className="btn-secondary py-2 px-4 text-xs font-semibold"
            >
              <Save size={14} /> 
              <span>Save All</span>
            </button>
            
            <button 
              onClick={() => toast.success("Exporting questions...")}
              className="btn-secondary py-2 px-4 text-xs font-semibold"
            >
              <Download size={14} /> 
              <span>Export PDF</span>
            </button>
            
            {!showResults ? (
              <button 
                onClick={() => setShowResults(true)}
                className="btn-primary py-2 px-6 text-xs font-semibold ml-auto"
              >
                <CheckCircle size={14} /> 
                <span>Submit Quiz</span>
              </button>
            ) : (
              <button 
                onClick={() => { setMcqs([]); setTopic(''); setShowResults(false); setSelectedAnswers({}); }}
                className="btn-primary py-2 px-6 text-xs font-semibold ml-auto"
              >
                <PlayCircle size={14} /> 
                <span>New Quiz</span>
              </button>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
