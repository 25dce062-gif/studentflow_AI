import React, { useState, useEffect } from 'react';
import { BookOpen, CheckCircle, XCircle, BrainCircuit, ChevronRight, FileText, Download, Save, PlayCircle, Loader2 } from 'lucide-react';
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
          toast("No relevant documents found for this topic. Using general knowledge.", { icon: '⚠️' });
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
    <div className="flex flex-col h-full bg-white dark:bg-darkBg font-sans text-gray-900 dark:text-slate-100 w-full max-w-[1600px] mx-auto px-4 sm:px-8 py-8 overflow-y-auto scrollbar-hide transition-colors duration-200">
      
      {/* Header Area */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-10">
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight flex items-center gap-3">
            <BrainCircuit className="text-blue-600 dark:text-blue-400" size={32} /> MCQ Generator
          </h1>
          <p className="text-gray-500 dark:text-slate-400 font-medium mt-2 max-w-lg">
            Generate exam-ready multiple choice questions from your study materials.
          </p>
        </div>
        
        <div className="flex items-center gap-3 w-full md:w-auto">
          <button 
            onClick={handleGenerate}
            disabled={isLoading || !topic.trim()}
            className="shrink-0 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isLoading ? <Loader2 className="animate-spin" size={18} /> : <BrainCircuit size={18} />}
            Generate Questions
          </button>
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-20">
        
        {/* Left Column: Generator Controls */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder rounded-2xl p-6 shadow-sm">
            <h3 className="font-bold text-gray-900 dark:text-slate-100 mb-6 text-lg">Generator Settings</h3>
            
            <div className="space-y-5">
              {/* PDF Selection */}
              <div>
                <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Source Material</label>
                <div className="relative">
                  <FileText className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500" size={18} />
                  <select 
                    value={selectedDocument}
                    onChange={(e) => setSelectedDocument(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-darkBg border border-gray-200 dark:border-darkBorder rounded-xl py-2.5 pl-10 pr-4 text-sm font-medium text-gray-900 dark:text-slate-100 focus:bg-white dark:focus:bg-darkBg focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none appearance-none"
                  >
                    <option value="all">Search Entire Library</option>
                    {documents.map(doc => (
                      <option key={doc.id} value={doc.id}>{doc.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Topic */}
              <div>
                <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Topic or Focus Area</label>
                <input 
                  type="text" 
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Photosynthesis, Newton's Laws"
                  className="w-full bg-gray-50 dark:bg-darkBg border border-gray-200 dark:border-darkBorder rounded-xl py-2.5 px-4 text-sm font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:bg-white dark:focus:bg-darkBg focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none"
                />
              </div>

              {/* Question Type */}
              <div>
                <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Question Type</label>
                <select 
                  value={questionType}
                  onChange={(e) => setQuestionType(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-darkBg border border-gray-200 dark:border-darkBorder rounded-xl py-2.5 px-4 text-sm font-medium text-gray-900 dark:text-slate-100 focus:bg-white dark:focus:bg-darkBg focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none"
                >
                  <option value="MCQ">Multiple Choice (MCQ)</option>
                  <option value="True/False">True / False</option>
                  <option value="Fill in the Blanks">Fill in the Blanks</option>
                </select>
              </div>

              {/* Number of Questions */}
              <div>
                <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Number of Questions</label>
                <div className="grid grid-cols-4 gap-2">
                  {[5, 10, 20, 50].map(num => (
                    <button
                      key={num}
                      onClick={() => setCount(num)}
                      className={`py-2 rounded-xl border text-sm transition-all font-bold cursor-pointer ${
                        count === num 
                          ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-600 dark:border-blue-500 text-blue-700 dark:text-blue-400' 
                          : 'bg-white dark:bg-darkBg border-gray-200 dark:border-darkBorder text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-white'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>
              
              {/* Difficulty */}
              <div>
                <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Difficulty</label>
                <div className="grid grid-cols-3 gap-2">
                  {['Easy', 'Medium', 'Hard'].map(lvl => (
                    <button
                      key={lvl}
                      onClick={() => setDifficulty(lvl)}
                      className={`py-2 rounded-xl border text-sm transition-all font-bold cursor-pointer ${
                        difficulty === lvl 
                          ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-600 dark:border-blue-500 text-blue-700 dark:text-blue-400' 
                          : 'bg-white dark:bg-darkBg border-gray-200 dark:border-darkBorder text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-white'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 text-sm font-medium">
                  {error}
                </div>
              )}

            </div>
          </div>
        </div>

        {/* Right Column: Generated Questions */}
        <div className="lg:col-span-8">
          
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-64 w-full bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder rounded-2xl shadow-sm">
              <Loader2 className="animate-spin text-blue-600 dark:text-blue-400 mb-4" size={40} />
              <p className="text-gray-500 dark:text-slate-400 font-medium">Analyzing material and synthesizing questions...</p>
            </div>
          ) : mcqs.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[500px] w-full bg-gray-50 dark:bg-darkSurface border border-gray-200 dark:border-darkBorder border-dashed rounded-2xl text-center px-6">
              <div className="w-20 h-20 bg-white dark:bg-darkBg rounded-full flex items-center justify-center text-gray-300 dark:text-slate-600 mb-4 shadow-sm">
                <BrainCircuit size={40} />
              </div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-slate-100 mb-2">No Questions Generated Yet</h2>
              <p className="text-gray-500 dark:text-slate-400 max-w-sm">Configure your settings on the left and click generate to create custom questions based on your study materials.</p>
            </div>
          ) : (
            <div className="space-y-6">
              
              {/* Results Header (if test submitted) */}
              {showResults && (
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex justify-between items-center bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder p-6 rounded-2xl shadow-sm">
                  <div>
                    <h2 className="font-extrabold text-2xl text-gray-900 dark:text-slate-100">Quiz Results</h2>
                    <p className="text-sm text-gray-500 dark:text-slate-400 font-medium">Topic: {topic}</p>
                  </div>
                  <div className="text-right flex items-center gap-4">
                    <div>
                      <p className="font-extrabold text-3xl text-blue-600 dark:text-blue-400">
                        {calculateScore()} <span className="text-gray-400 dark:text-slate-500 text-xl">/ {mcqs.length}</span>
                      </p>
                      <p className="text-xs text-gray-500 dark:text-slate-400 font-bold uppercase tracking-wider">Final Score</p>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Question List */}
              {mcqs.map((q, qIdx) => (
                <motion.div 
                  key={qIdx}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: qIdx * 0.05 }}
                  className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder p-6 sm:p-8 rounded-2xl shadow-sm"
                >
                  <div className="flex justify-between items-start gap-4 mb-4">
                    <p className="font-bold text-lg text-gray-900 dark:text-slate-100 leading-relaxed flex-1">
                      <span className="text-blue-600 dark:text-blue-400 mr-2">{qIdx + 1}.</span>
                      {q.question}
                    </p>
                    
                    {/* Action buttons per question */}
                    <button 
                      className="text-gray-400 dark:text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors p-1.5 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-lg shrink-0 cursor-pointer" 
                      title="Save Question"
                      onClick={() => toast.success("Question saved to collection")}
                    >
                      <Save size={18} />
                    </button>
                  </div>
                  
                  {q.referencePage && q.referencePage !== "N/A" && (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-gray-100 dark:bg-slate-800 text-xs text-gray-600 dark:text-slate-300 font-bold mb-5 ml-6">
                      <FileText size={12} /> Ref: Page {q.referencePage}
                    </div>
                  )}

                  <div className="space-y-3 pl-0 sm:pl-6">
                    {q.options.map((opt, oIdx) => {
                      const isSelected = selectedAnswers[qIdx] === oIdx;
                      const isCorrect = q.correctAnswerIndex === oIdx;
                      
                      let bgClass = "bg-white dark:bg-darkBg border-gray-200 dark:border-darkBorder text-gray-700 dark:text-slate-200 hover:border-gray-300 dark:hover:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-800/60";
                      let icon = null;
                      
                      if (isSelected && !showResults) {
                        bgClass = "bg-blue-50 dark:bg-blue-950/60 border-blue-500 text-blue-800 dark:text-blue-300 ring-1 ring-blue-500";
                      } else if (showResults) {
                        if (isCorrect) {
                          bgClass = "bg-green-50 dark:bg-green-950/60 border-green-500 text-green-800 dark:text-green-300 ring-1 ring-green-500";
                          icon = <CheckCircle size={18} className="text-green-600 dark:text-green-400" />;
                        } else if (isSelected && !isCorrect) {
                          bgClass = "bg-red-50 dark:bg-red-950/60 border-red-500 text-red-800 dark:text-red-300 ring-1 ring-red-500";
                          icon = <XCircle size={18} className="text-red-600 dark:text-red-400" />;
                        } else {
                          bgClass = "opacity-50 border-gray-200 dark:border-darkBorder bg-gray-50 dark:bg-darkBg text-gray-500 dark:text-slate-500";
                        }
                      }

                      return (
                        <button
                          key={oIdx}
                          onClick={() => handleSelectOption(qIdx, oIdx)}
                          disabled={showResults}
                          className={`w-full text-left p-4 rounded-xl border transition-all flex justify-between items-center font-medium cursor-pointer ${bgClass}`}
                        >
                          <span className="text-sm md:text-base">{opt}</span>
                          {icon}
                        </button>
                      );
                    })}
                  </div>
                  
                  {/* Explain Answer Button */}
                  {showResults && (
                    <div className="mt-6 pl-0 sm:pl-6">
                      <button 
                        onClick={() => toggleExplanation(qIdx)}
                        className="text-sm font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-1 transition-colors mb-3 cursor-pointer"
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
                            <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-900/60 text-blue-900 dark:text-blue-200 text-sm leading-relaxed">
                              <span className="font-extrabold mr-1">Explanation:</span> 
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
        <div className="fixed bottom-0 left-0 right-0 md:left-[240px] bg-white dark:bg-darkSurface border-t border-gray-200 dark:border-darkBorder p-4 shadow-[0_-10px_40px_rgba(0,0,0,0.05)] z-40 flex justify-center transition-colors">
          <div className="flex flex-wrap items-center justify-center gap-3 w-full max-w-4xl mx-auto">
            
            <button 
              onClick={() => toast.success("All questions saved to collection")}
              className="px-5 py-2.5 bg-gray-100 dark:bg-darkBg hover:bg-gray-200 dark:hover:bg-slate-800 text-gray-700 dark:text-slate-200 rounded-xl font-bold flex items-center gap-2 transition-colors border border-gray-200 dark:border-darkBorder cursor-pointer"
            >
              <Save size={18} /> Save All
            </button>
            
            <button 
              onClick={() => toast.success("PDF export preparing...")}
              className="px-5 py-2.5 bg-gray-100 dark:bg-darkBg hover:bg-gray-200 dark:hover:bg-slate-800 text-gray-700 dark:text-slate-200 rounded-xl font-bold flex items-center gap-2 transition-colors border border-gray-200 dark:border-darkBorder cursor-pointer"
            >
              <Download size={18} /> Export PDF
            </button>
            
            {!showResults ? (
              <button 
                onClick={() => setShowResults(true)}
                className="px-8 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold flex items-center gap-2 transition-colors shadow-sm ml-auto sm:ml-4 cursor-pointer"
              >
                <CheckCircle size={18} /> Submit Quiz
              </button>
            ) : (
              <button 
                onClick={() => { setMcqs([]); setTopic(''); setShowResults(false); setSelectedAnswers({}); }}
                className="px-8 py-2.5 bg-gray-900 dark:bg-slate-800 hover:bg-black dark:hover:bg-slate-700 text-white rounded-xl font-bold flex items-center gap-2 transition-colors shadow-sm ml-auto sm:ml-4 cursor-pointer"
              >
                <PlayCircle size={18} /> Create New Quiz
              </button>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
