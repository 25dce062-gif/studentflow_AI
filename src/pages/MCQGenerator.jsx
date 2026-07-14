import React, { useState } from 'react';
import { BookOpen, CheckCircle, XCircle, BrainCircuit, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { generateMCQs } from '../services/ai';
import { semanticSearch } from '../services/documentService';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function MCQGenerator() {
  const { currentUser } = useAuth();
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState(10);
  const [difficulty, setDifficulty] = useState('Medium');
  const [isLoading, setIsLoading] = useState(false);
  const [mcqs, setMcqs] = useState([]);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [showResults, setShowResults] = useState(false);
  const [error, setError] = useState(null);

  const handleGenerate = async () => {
    if (!topic.trim()) return;
    setIsLoading(true);
    setError(null);
    setShowResults(false);
    setSelectedAnswers({});
    setMcqs([]);
    try {
      // Fetch context from uploaded documents
      const searchResults = await semanticSearch(topic, currentUser.id, 8);
      let context = "";
      if (searchResults && searchResults.length > 0) {
          context = searchResults.map(r => `[Page ${r.page_number || '?'}]\n${r.content}`).join("\n\n");
      } else {
          toast("No relevant documents found for this topic. Using general knowledge.", { icon: '⚠️' });
      }

      const generated = await generateMCQs(topic, count, difficulty, context);
      setMcqs(generated);
    } catch (err) {
      setError(err.message || "Failed to generate MCQs. Please try again.");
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

  return (
    <div className="flex flex-col h-full relative max-w-4xl mx-auto w-full pt-6 px-4 md:px-8 pb-10 overflow-y-auto scrollbar-hide">
      
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-white tracking-tight flex items-center gap-3">
          <div className="p-2 bg-secondary/20 rounded-xl text-secondary border border-secondary/30 shadow-[0_0_15px_rgba(139,92,246,0.3)]">
            <BrainCircuit size={24} />
          </div>
          MCQ Generator
        </h1>
        <p className="text-white/50 text-sm mt-2 ml-1">Generate custom multiple choice questions for any topic using AI.</p>
      </div>

      {!mcqs.length && !isLoading && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-8 rounded-3xl max-w-xl mx-auto w-full mt-4 border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
          <div className="mb-6">
            <label className="block text-sm font-medium text-white/80 mb-2 ml-1">What do you want to test?</label>
            <input 
              type="text" 
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Operating Systems, Thermodynamics..."
              className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 text-white outline-none focus:border-secondary/50 focus:ring-1 focus:ring-secondary/50 transition-all placeholder-white/20"
            />
          </div>
          
          <div className="mb-8">
            <label className="block text-sm font-medium text-white/80 mb-2 ml-1">Number of Questions</label>
            <div className="flex gap-3">
              {[5, 10, 20, 50].map(num => (
                <button
                  key={num}
                  onClick={() => setCount(num)}
                  className={`flex-1 py-3 rounded-2xl border transition-all font-medium ${
                    count === num 
                      ? 'bg-secondary/20 border-secondary text-secondary shadow-[0_0_15px_rgba(139,92,246,0.2)]' 
                      : 'border-white/5 text-white/40 hover:bg-white/5 hover:text-white/80'
                  }`}
                >
                  {num}
                </button>
              ))}
            </div>
          </div>
          
          <div className="mb-8">
            <label className="block text-sm font-medium text-white/80 mb-2 ml-1">Difficulty</label>
            <div className="flex gap-3">
              {['Easy', 'Medium', 'Hard'].map(lvl => (
                <button
                  key={lvl}
                  onClick={() => setDifficulty(lvl)}
                  className={`flex-1 py-3 rounded-2xl border transition-all font-medium ${
                    difficulty === lvl 
                      ? 'bg-blue-500/20 border-blue-500 text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.2)]' 
                      : 'border-white/5 text-white/40 hover:bg-white/5 hover:text-white/80'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          {error && <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">{error}</div>}

          <button
            onClick={handleGenerate}
            disabled={!topic.trim()}
            className="w-full bg-secondary text-white py-4 rounded-2xl font-bold text-lg hover:bg-secondary/90 disabled:opacity-50 transition-all shadow-[0_0_20px_rgba(139,92,246,0.4)] flex justify-center items-center gap-2 group"
          >
            Generate Test <ChevronRight className="group-hover:translate-x-1 transition-transform" />
          </button>
        </motion.div>
      )}

      {isLoading && (
        <div className="flex flex-col items-center justify-center h-64 w-full">
          <div className="relative w-20 h-20 mb-6">
            <div className="absolute inset-0 rounded-full border-4 border-secondary/20"></div>
            <div className="absolute inset-0 rounded-full border-4 border-secondary border-t-transparent animate-spin"></div>
            <div className="absolute inset-0 flex items-center justify-center text-secondary/50 animate-pulse">
               <BrainCircuit size={24} />
            </div>
          </div>
          <p className="text-secondary font-medium text-lg tracking-wide">Synthesizing Questions...</p>
        </div>
      )}

      {mcqs.length > 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-3xl mx-auto w-full">
          <div className="flex justify-between items-center mb-8 glass-card p-6 rounded-2xl border border-white/10 sticky top-0 z-20 backdrop-blur-2xl bg-surface/80">
            <div>
              <p className="text-xs text-secondary font-semibold uppercase tracking-wider mb-1">Topic</p>
              <h2 className="font-display font-bold text-2xl text-white">{topic}</h2>
            </div>
            {showResults ? (
              <div className="text-right">
                <p className="font-display font-bold text-3xl text-white">
                  {calculateScore()} <span className="text-white/30 text-xl">/ {mcqs.length}</span>
                </p>
                <p className="text-xs text-green-400 font-medium">Final Score</p>
              </div>
            ) : (
              <button 
                onClick={() => setShowResults(true)}
                className="px-6 py-3 bg-secondary text-white rounded-xl font-medium shadow-[0_0_15px_rgba(139,92,246,0.3)] hover:bg-secondary/90 transition-colors"
              >
                Submit Test
              </button>
            )}
          </div>

          <div className="space-y-6">
            {mcqs.map((q, qIdx) => (
              <motion.div 
                key={qIdx}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: qIdx * 0.05 }}
                className="glass-card p-6 sm:p-8 rounded-3xl border border-white/5"
              >
                <p className="font-medium text-lg text-white mb-2 flex gap-4 leading-relaxed">
                  <span className="text-secondary font-bold font-display">{qIdx + 1}.</span>
                  {q.question}
                </p>
                {q.referencePage && q.referencePage !== "N/A" && (
                   <p className="text-xs text-secondary/70 ml-8 mb-6 font-medium tracking-wide">
                     Reference: Page {q.referencePage}
                   </p>
                )}
                <div className="space-y-3 pl-0 sm:pl-8">
                  {q.options.map((opt, oIdx) => {
                    const isSelected = selectedAnswers[qIdx] === oIdx;
                    const isCorrect = q.correctAnswerIndex === oIdx;
                    
                    let bgClass = "bg-black/20 border-white/5 hover:bg-white/5 hover:border-white/10";
                    let icon = null;
                    
                    if (isSelected && !showResults) {
                      bgClass = "bg-secondary/20 border-secondary text-white shadow-[0_0_10px_rgba(139,92,246,0.1)]";
                    } else if (showResults) {
                      if (isCorrect) {
                        bgClass = "bg-green-500/20 border-green-500 text-green-400";
                        icon = <CheckCircle size={18} />;
                      } else if (isSelected && !isCorrect) {
                        bgClass = "bg-red-500/20 border-red-500 text-red-400";
                        icon = <XCircle size={18} />;
                      } else {
                        bgClass = "opacity-40 border-white/5";
                      }
                    }

                    return (
                      <button
                        key={oIdx}
                        onClick={() => handleSelectOption(qIdx, oIdx)}
                        disabled={showResults}
                        className={`w-full text-left p-4 rounded-2xl border transition-all flex justify-between items-center text-white/80 ${bgClass}`}
                      >
                        <span className="text-sm md:text-base">{opt}</span>
                        {icon}
                      </button>
                    );
                  })}
                </div>
                
                {showResults && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-6 pl-0 sm:pl-8">
                    <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                      <p className="text-sm text-white/80"><span className="font-semibold text-secondary mb-1 block">Explanation</span> {q.explanation}</p>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            ))}
          </div>
          
          {showResults && (
            <div className="mt-12 flex justify-center pb-8">
              <button 
                onClick={() => { setMcqs([]); setTopic(''); }}
                className="px-8 py-4 bg-white/10 text-white rounded-2xl hover:bg-white/20 transition-colors font-medium border border-white/5"
              >
                Create New Test
              </button>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
