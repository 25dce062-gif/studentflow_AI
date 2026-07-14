import React, { useState } from 'react';
import { FileText, Upload, Sparkles, File as FileIcon, ArrowRight, BookOpen, Key, Lightbulb, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { generateSummary } from '../services/ai';
import * as pdfjsLib from 'pdfjs-dist';

// Use a reliable CDN for the worker to avoid Vite bundling issues
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.mjs`;

export default function NotesSummarizer() {
  const [inputText, setInputText] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [summaryData, setSummaryData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const extractTextFromPdf = async (file) => {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      let fullText = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map(item => item.str).join(' ');
        fullText += pageText + '\n\n';
      }
      return fullText;
    } catch (err) {
      console.error("PDF Extraction Error:", err);
      throw new Error("Failed to extract text from the uploaded PDF.");
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.type !== 'application/pdf') {
      setError("Please upload a valid PDF document.");
      return;
    }
    setSelectedFile(file);
    setError(null);
    setIsLoading(true);
    setSummaryData(null);
    try {
      const text = await extractTextFromPdf(file);
      if (!text.trim()) throw new Error("No readable text found in PDF.");
      setInputText("PDF Content Extracted. Ready to summarize.");
      const result = await generateSummary(text);
      setSummaryData(result);
    } catch (err) {
      setError(err.message);
      setSelectedFile(null);
      setInputText('');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTextSummarize = async () => {
    if (!inputText.trim() || selectedFile) return;
    setIsLoading(true);
    setError(null);
    setSummaryData(null);
    try {
      const result = await generateSummary(inputText);
      setSummaryData(result);
    } catch (err) {
      setError(err.message || "Failed to generate summary.");
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setInputText('');
    setSelectedFile(null);
    setSummaryData(null);
    setError(null);
  };

  return (
    <div className="flex flex-col h-full relative max-w-7xl mx-auto w-full pt-6 px-4 md:px-8 pb-10 overflow-y-auto scrollbar-hide">
      
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-white tracking-tight flex items-center gap-3">
          <div className="p-2 bg-primary/20 rounded-xl text-primary border border-primary/30 shadow-[0_0_15px_rgba(251,146,60,0.3)]">
            <FileText size={24} />
          </div>
          Notes Summarizer
        </h1>
        <p className="text-white/50 text-sm mt-2 ml-1">Distill long documents into structured cinematic insights.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full flex-1 min-h-[600px]">
        
        {/* Input Section */}
        <div className="lg:col-span-4 glass-card p-6 rounded-3xl flex flex-col border border-white/5 shadow-2xl relative overflow-hidden h-fit">
          <div className="absolute top-0 right-0 w-40 h-40 bg-primary/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none"></div>
          
          <h2 className="font-display font-semibold text-xl mb-4 text-white flex items-center justify-between z-10">
            Source Material
            {selectedFile && <span className="text-xs bg-green-500/20 text-green-400 px-3 py-1 rounded-full border border-green-500/30">PDF Active</span>}
          </h2>

          <AnimatePresence mode="wait">
            {!selectedFile ? (
              <motion.textarea
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Paste your extensive notes, articles, or transcripts here..."
                className="input-field flex-1 min-h-[250px] resize-none mb-6 z-10"
              />
            ) : (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 min-h-[250px] w-full bg-black/40 border border-white/10 rounded-2xl p-6 flex flex-col items-center justify-center mb-6 relative z-10 overflow-hidden shadow-inner"
              >
                <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mb-4 border border-white/10 shadow-lg">
                  <FileIcon size={32} className="text-primary" />
                </div>
                <p className="font-medium text-center text-white truncate w-full px-4">{selectedFile.name}</p>
                <p className="text-xs text-white/40 mt-2 bg-white/5 px-3 py-1 rounded-full">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                <button onClick={resetForm} className="mt-6 text-sm text-red-400 hover:text-red-300 transition-colors bg-red-500/10 px-4 py-2 rounded-lg">Remove Document</button>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex flex-col gap-3 z-10">
            <label className="w-full cursor-pointer bg-white/5 hover:bg-white/10 border border-white/10 p-4 rounded-xl flex justify-center items-center gap-2 transition-colors group">
              <Upload size={18} className="text-white/60 group-hover:-translate-y-1 transition-transform" />
              <span className="text-sm font-medium text-white/80 group-hover:text-white transition-colors">Upload PDF</span>
              <input type="file" accept=".pdf" className="hidden" onChange={handleFileUpload} />
            </label>
            
            <button
              onClick={handleTextSummarize}
              disabled={isLoading || (!inputText.trim() && !selectedFile)}
              className="w-full btn-primary flex justify-center items-center gap-2 group"
            >
              {isLoading ? (
                <div className="w-5 h-5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
              ) : (
                <>
                  <Sparkles size={18} className="text-white/80 group-hover:text-white" />
                  Analyze Document
                </>
              )}
            </button>
          </div>
          {error && <p className="text-red-400 text-xs mt-4 text-center z-10 bg-red-500/10 p-2 rounded-lg">{error}</p>}
        </div>

        {/* Output Section (Structured Dashboard) */}
        <div className="lg:col-span-8 flex flex-col relative overflow-hidden min-h-[500px]">
          
          {!summaryData && !isLoading && (
            <div className="absolute inset-0 glass-card rounded-3xl flex flex-col items-center justify-center text-center p-8 opacity-60 border border-white/5">
              <div className="w-24 h-24 border border-white/10 rounded-full flex items-center justify-center mb-6 bg-black/20 shadow-inner">
                <FileText size={40} className="text-white/40" />
              </div>
              <h3 className="text-xl font-display font-semibold text-white/70 mb-2">Awaiting Analysis</h3>
              <p className="text-sm text-white/40 max-w-sm">The AI will extract structured insights, key concepts, and actionable revision points from your text.</p>
            </div>
          )}
          
          {isLoading && !summaryData && (
             <div className="absolute inset-0 glass-card rounded-3xl flex flex-col items-center justify-center border border-primary/20 shadow-[0_0_50px_rgba(251,146,60,0.1)]">
               <div className="w-24 h-24 relative mb-6">
                 <div className="absolute inset-0 border-4 border-primary/20 rounded-full"></div>
                 <div className="absolute inset-0 border-4 border-primary rounded-full border-t-transparent animate-spin"></div>
                 <div className="absolute inset-0 flex items-center justify-center">
                   <Sparkles className="text-primary animate-pulse" size={32} />
                 </div>
               </div>
               <h3 className="text-xl font-display font-semibold text-white mb-2">Extracting Knowledge</h3>
               <p className="text-sm text-primary/80 animate-pulse">Structuring data...</p>
             </div>
          )}

          {summaryData && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-6 w-full h-full">
              
              {/* Title & Simple Explanation */}
              <div className="glass-card p-6 md:p-8 rounded-3xl border border-primary/30 shadow-[0_10px_40px_rgba(251,146,60,0.15)] relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-[80px] -mr-20 -mt-20 pointer-events-none"></div>
                
                <h2 className="text-2xl md:text-3xl font-display font-bold text-white mb-4 relative z-10">{summaryData.title}</h2>
                <div className="flex gap-4 items-start relative z-10 bg-black/40 p-5 rounded-2xl border border-white/5">
                  <div className="p-3 bg-accent/20 rounded-xl text-accent shrink-0">
                    <Lightbulb size={24} />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-accent mb-1 uppercase tracking-wider">ELI5 Summary</h4>
                    <p className="text-white/90 leading-relaxed">{summaryData.simpleExplanation}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Key Concepts */}
                <div className="glass-card p-6 rounded-3xl border border-white/10 flex flex-col h-full">
                  <h3 className="text-lg font-display font-semibold text-white mb-4 flex items-center gap-2">
                    <Key size={18} className="text-primary" /> Key Concepts
                  </h3>
                  <div className="flex flex-wrap gap-2 flex-1">
                    {summaryData.keyConcepts.map((concept, i) => (
                      <span key={i} className="bg-primary/10 border border-primary/20 text-primary px-3 py-1.5 rounded-lg text-sm font-medium h-fit">
                        {concept}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Quick Revision */}
                <div className="glass-card p-6 rounded-3xl border border-secondary/30 bg-gradient-to-br from-secondary/10 to-transparent flex flex-col h-full">
                  <h3 className="text-lg font-display font-semibold text-white mb-4 flex items-center gap-2">
                    <BookOpen size={18} className="text-secondary" /> Quick Revision
                  </h3>
                  <p className="text-white/80 leading-relaxed text-sm flex-1">{summaryData.quickRevision}</p>
                </div>
              </div>

              {/* Important Points */}
              <div className="glass-card p-6 md:p-8 rounded-3xl border border-white/5 flex flex-col">
                <h3 className="text-xl font-display font-semibold text-white mb-6 flex items-center gap-2">
                  <CheckCircle2 size={22} className="text-green-400" /> Important Points
                </h3>
                <div className="space-y-4">
                  {summaryData.importantPoints.map((point, i) => (
                    <div key={i} className="flex gap-4 items-start bg-black/30 p-4 rounded-xl border border-white/5 hover:border-white/10 transition-colors">
                      <div className="w-6 h-6 rounded-full bg-white/5 text-white/50 flex items-center justify-center shrink-0 text-xs font-bold font-mono">
                        {i + 1}
                      </div>
                      <p className="text-white/80 text-sm md:text-base leading-relaxed">{point}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Conclusion */}
              <div className="p-6 rounded-3xl bg-white/5 border border-white/10 text-center">
                <p className="text-white/70 italic text-sm md:text-base">"{summaryData.conclusion}"</p>
              </div>

            </motion.div>
          )}
        </div>

      </div>
    </div>
  );
}
