import React, { useState } from 'react';
import { FileText, Upload, Sparkles, File as FileIcon, ArrowRight, BookOpen, Key, Lightbulb, CheckCircle2, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { generateSummary } from '../services/ai';
import * as pdfjsLib from 'pdfjs-dist';

// Use CDN worker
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
      setInputText("PDF Content Extracted. Ready to synthesize.");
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
    <div className="flex flex-col h-full relative max-w-7xl mx-auto w-full pt-8 px-4 md:px-8 pb-12 overflow-y-auto scrollbar-hide bg-[#09090f] text-slate-100">
      
      {/* Header */}
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs font-semibold mb-2">
          <Sparkles size={13} className="text-purple-400" />
          <span>Cognitive Distillation</span>
        </div>
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white font-display flex items-center gap-3">
          <div className="p-2 bg-purple-500/15 border border-purple-500/25 rounded-2xl text-purple-400">
            <FileText size={24} />
          </div>
          Notes Summarizer
        </h1>
        <p className="text-slate-400 text-xs sm:text-sm mt-1">Distill long textbooks, papers, and lecture transcripts into high-yield summaries.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full flex-1 min-h-[550px]">
        
        {/* Input Section */}
        <div className="lg:col-span-4 glass-card p-6 rounded-3xl flex flex-col h-fit">
          <h2 className="font-bold text-sm mb-4 flex items-center justify-between text-white font-display">
            <span>Source Material</span>
            {selectedFile && <span className="text-[10px] bg-purple-500/20 text-purple-300 px-2.5 py-0.5 rounded-full border border-purple-500/30 font-bold">PDF Loaded</span>}
          </h2>

          <AnimatePresence mode="wait">
            {!selectedFile ? (
              <motion.textarea
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Paste raw notes, research abstracts, or transcript content here..."
                className="input-field p-4 text-xs flex-1 min-h-[220px] resize-none mb-4"
              />
            ) : (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 min-h-[220px] w-full bg-white/[0.02] border border-white/[0.08] rounded-2xl p-6 flex flex-col items-center justify-center mb-4"
              >
                <div className="w-12 h-12 rounded-xl bg-purple-500/15 border border-purple-500/25 flex items-center justify-center mb-3 text-purple-400">
                  <FileIcon size={24} />
                </div>
                <p className="font-bold text-center text-white truncate w-full px-3 text-xs">{selectedFile.name}</p>
                <p className="text-[10px] text-slate-400 mt-1 font-mono">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                <button onClick={resetForm} className="mt-3 text-[11px] font-bold text-rose-400 hover:underline cursor-pointer">Remove Document</button>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex flex-col gap-2.5">
            <label className="w-full cursor-pointer btn-secondary py-2.5 px-4 text-xs font-semibold flex justify-center items-center gap-2">
              <Upload size={14} className="text-purple-400" />
              <span>Upload PDF Document</span>
              <input type="file" accept=".pdf" className="hidden" onChange={handleFileUpload} />
            </label>
            
            <button
              onClick={handleTextSummarize}
              disabled={isLoading || (!inputText.trim() && !selectedFile)}
              className="btn-primary py-3 px-4 text-xs font-semibold disabled:opacity-40"
            >
              {isLoading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <>
                  <Sparkles size={14} />
                  <span>Synthesize & Summarize</span>
                </>
              )}
            </button>
          </div>
          {error && <p className="text-rose-300 text-xs mt-3 text-center bg-rose-500/15 p-2.5 rounded-xl border border-rose-500/25">{error}</p>}
        </div>

        {/* Output Section */}
        <div className="lg:col-span-8 flex flex-col min-h-[480px]">
          
          {!summaryData && !isLoading && (
            <div className="glass-card rounded-3xl flex flex-col items-center justify-center text-center p-12 h-full">
              <div className="w-16 h-16 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center mb-4 text-purple-400">
                <FileText size={30} />
              </div>
              <h3 className="text-sm font-bold text-white mb-1 font-display">Awaiting Document</h3>
              <p className="text-xs text-slate-400 max-w-sm">Provide notes or a PDF on the left. The AI will extract structured key takeaways, mental models, and revision anchors.</p>
            </div>
          )}
          
          {isLoading && !summaryData && (
             <div className="glass-card rounded-3xl flex flex-col items-center justify-center h-full p-12">
               <Loader2 className="w-10 h-10 text-purple-400 animate-spin mb-4" />
               <h3 className="text-sm font-bold text-white mb-1 font-display">Synthesizing Notes</h3>
               <p className="text-xs text-purple-300 font-medium">Extracting core concepts and mental summaries...</p>
             </div>
          )}

          {summaryData && (
            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="space-y-5 w-full">
              
              {/* Title & Simple Explanation */}
              <div className="glass-card p-6 md:p-8 rounded-3xl">
                <h2 className="text-xl font-bold text-white mb-4 font-display">{summaryData.title}</h2>
                <div className="flex gap-4 items-start bg-purple-500/10 border border-purple-500/20 p-4.5 rounded-2xl">
                  <div className="p-2 bg-purple-500/20 rounded-xl text-purple-300 shrink-0">
                    <Lightbulb size={20} />
                  </div>
                  <div>
                    <h4 className="text-[10px] font-bold text-purple-300 mb-1 uppercase tracking-wider">Executive Overview</h4>
                    <p className="text-slate-200 leading-relaxed text-xs sm:text-sm">{summaryData.simpleExplanation}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Key Concepts */}
                <div className="glass-card p-6 rounded-3xl flex flex-col">
                  <h3 className="text-xs font-bold text-slate-300 mb-3.5 flex items-center gap-2 uppercase tracking-wider font-display">
                    <Key size={14} className="text-purple-400" /> Key Concepts
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {summaryData.keyConcepts.map((concept, i) => (
                      <span key={i} className="bg-purple-500/15 border border-purple-500/25 text-purple-200 px-3 py-1 rounded-xl text-[11px] font-bold">
                        {concept}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Quick Revision */}
                <div className="glass-card p-6 rounded-3xl flex flex-col">
                  <h3 className="text-xs font-bold text-slate-300 mb-3.5 flex items-center gap-2 uppercase tracking-wider font-display">
                    <BookOpen size={14} className="text-purple-400" /> Quick Revision
                  </h3>
                  <p className="text-slate-300 leading-relaxed text-xs">{summaryData.quickRevision}</p>
                </div>
              </div>

              {/* Important Points */}
              <div className="glass-card p-6 md:p-8 rounded-3xl">
                <h3 className="text-xs font-bold text-slate-300 mb-4 flex items-center gap-2 uppercase tracking-wider font-display">
                  <CheckCircle2 size={16} className="text-emerald-400" /> High-Yield Points
                </h3>
                <div className="space-y-2.5">
                  {summaryData.importantPoints.map((point, i) => (
                    <div key={i} className="flex gap-3 items-start bg-white/[0.02] p-3.5 rounded-xl border border-white/[0.06]">
                      <div className="w-5 h-5 rounded-full bg-purple-500/20 text-purple-300 flex items-center justify-center shrink-0 text-[10px] font-bold font-mono mt-0.5 border border-purple-500/30">
                        {i + 1}
                      </div>
                      <p className="text-slate-200 text-xs sm:text-sm leading-relaxed">{point}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Conclusion */}
              {summaryData.conclusion && (
                <div className="p-4 rounded-2xl glass-card text-center">
                  <p className="text-slate-400 italic text-xs">"{summaryData.conclusion}"</p>
                </div>
              )}

            </motion.div>
          )}
        </div>

      </div>
    </div>
  );
}
