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
    <div className="flex flex-col h-full relative max-w-7xl mx-auto w-full pt-8 px-4 md:px-8 pb-12 overflow-y-auto scrollbar-hide bg-white dark:bg-darkBg text-gray-900 dark:text-slate-100 transition-colors duration-200">
      
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <div className="p-2 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-800">
            <FileText size={24} />
          </div>
          Notes Summarizer
        </h1>
        <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">Distill long documents into structured actionable insights.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full flex-1 min-h-[600px]">
        
        {/* Input Section */}
        <div className="lg:col-span-4 bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder p-6 rounded-2xl flex flex-col shadow-sm relative overflow-hidden h-fit">
          <h2 className="font-bold text-lg mb-4 flex items-center justify-between z-10 text-gray-900 dark:text-slate-100">
            Source Material
            {selectedFile && <span className="text-xs bg-green-50 dark:bg-green-950/40 text-green-600 dark:text-green-400 px-3 py-1 rounded-full border border-green-200 dark:border-green-800 font-bold">PDF Active</span>}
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
                className="w-full bg-gray-50 dark:bg-darkBg border border-gray-200 dark:border-darkBorder rounded-xl p-4 text-sm text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:bg-white dark:focus:bg-darkBg focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/40 outline-none transition-all flex-1 min-h-[220px] resize-none mb-6 z-10"
              />
            ) : (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 min-h-[220px] w-full bg-gray-50 dark:bg-darkBg border border-gray-200 dark:border-darkBorder rounded-xl p-6 flex flex-col items-center justify-center mb-6 relative z-10 overflow-hidden"
              >
                <div className="w-14 h-14 rounded-xl bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center mb-3 border border-blue-100 dark:border-blue-800 text-blue-600 dark:text-blue-400">
                  <FileIcon size={28} />
                </div>
                <p className="font-bold text-center text-gray-900 dark:text-slate-100 truncate w-full px-4 text-sm">{selectedFile.name}</p>
                <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                <button onClick={resetForm} className="mt-4 text-xs font-bold text-red-600 dark:text-red-400 hover:underline cursor-pointer">Remove Document</button>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex flex-col gap-3 z-10">
            <label className="w-full cursor-pointer bg-gray-50 dark:bg-darkBg hover:bg-gray-100 dark:hover:bg-darkSurfaceHover border border-gray-200 dark:border-darkBorder p-3.5 rounded-xl flex justify-center items-center gap-2 transition-colors group">
              <Upload size={18} className="text-gray-500 dark:text-slate-400 group-hover:-translate-y-0.5 transition-transform" />
              <span className="text-sm font-bold text-gray-700 dark:text-slate-200">Upload PDF</span>
              <input type="file" accept=".pdf" className="hidden" onChange={handleFileUpload} />
            </label>
            
            <button
              onClick={handleTextSummarize}
              disabled={isLoading || (!inputText.trim() && !selectedFile)}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 px-4 rounded-xl flex justify-center items-center gap-2 transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
            >
              {isLoading ? (
                <div className="w-5 h-5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
              ) : (
                <>
                  <Sparkles size={18} />
                  Analyze & Summarize
                </>
              )}
            </button>
          </div>
          {error && <p className="text-red-600 dark:text-red-400 text-xs mt-4 text-center z-10 bg-red-50 dark:bg-red-950/40 p-2.5 rounded-xl border border-red-200 dark:border-red-900/60">{error}</p>}
        </div>

        {/* Output Section */}
        <div className="lg:col-span-8 flex flex-col relative overflow-hidden min-h-[500px]">
          
          {!summaryData && !isLoading && (
            <div className="bg-gray-50 dark:bg-darkSurface border border-dashed border-gray-200 dark:border-darkBorder rounded-2xl flex flex-col items-center justify-center text-center p-12 h-full">
              <div className="w-16 h-16 rounded-2xl bg-white dark:bg-darkBg border border-gray-200 dark:border-darkBorder flex items-center justify-center mb-4 text-gray-400 dark:text-slate-500 shadow-sm">
                <FileText size={32} />
              </div>
              <h3 className="text-lg font-bold text-gray-700 dark:text-slate-200 mb-1">Awaiting Analysis</h3>
              <p className="text-sm text-gray-500 dark:text-slate-400 max-w-sm">The AI will extract structured insights, key concepts, and actionable revision points from your text.</p>
            </div>
          )}
          
          {isLoading && !summaryData && (
             <div className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder rounded-2xl flex flex-col items-center justify-center h-full p-12 shadow-sm">
               <div className="w-16 h-16 rounded-full border-4 border-blue-100 dark:border-blue-900 border-t-blue-600 dark:border-t-blue-400 animate-spin mb-4" />
               <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-1">Extracting Knowledge</h3>
               <p className="text-sm text-blue-600 dark:text-blue-400 font-medium">Generating structured summary...</p>
             </div>
          )}

          {summaryData && (
            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-6 w-full">
              
              {/* Title & Simple Explanation */}
              <div className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder p-6 md:p-8 rounded-2xl shadow-sm">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100 mb-4">{summaryData.title}</h2>
                <div className="flex gap-4 items-start bg-blue-50 dark:bg-blue-950/40 p-5 rounded-xl border border-blue-100 dark:border-blue-900/60">
                  <div className="p-2.5 bg-blue-100 dark:bg-blue-900/60 rounded-xl text-blue-600 dark:text-blue-400 shrink-0">
                    <Lightbulb size={22} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-blue-700 dark:text-blue-300 mb-1 uppercase tracking-wider">Summary Overview</h4>
                    <p className="text-gray-800 dark:text-slate-200 leading-relaxed text-sm">{summaryData.simpleExplanation}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Key Concepts */}
                <div className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder p-6 rounded-2xl shadow-sm flex flex-col">
                  <h3 className="text-base font-bold text-gray-900 dark:text-slate-100 mb-4 flex items-center gap-2">
                    <Key size={18} className="text-blue-600 dark:text-blue-400" /> Key Concepts
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {summaryData.keyConcepts.map((concept, i) => (
                      <span key={i} className="bg-blue-50 dark:bg-blue-950/50 border border-blue-100 dark:border-blue-800 text-blue-700 dark:text-blue-300 px-3 py-1.5 rounded-lg text-xs font-bold">
                        {concept}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Quick Revision */}
                <div className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder p-6 rounded-2xl shadow-sm flex flex-col">
                  <h3 className="text-base font-bold text-gray-900 dark:text-slate-100 mb-4 flex items-center gap-2">
                    <BookOpen size={18} className="text-indigo-600 dark:text-indigo-400" /> Quick Revision
                  </h3>
                  <p className="text-gray-700 dark:text-slate-300 leading-relaxed text-sm">{summaryData.quickRevision}</p>
                </div>
              </div>

              {/* Important Points */}
              <div className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder p-6 md:p-8 rounded-2xl shadow-sm">
                <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-4 flex items-center gap-2">
                  <CheckCircle2 size={20} className="text-green-600 dark:text-green-400" /> Important Points
                </h3>
                <div className="space-y-3">
                  {summaryData.importantPoints.map((point, i) => (
                    <div key={i} className="flex gap-3 items-start bg-gray-50 dark:bg-darkBg p-3.5 rounded-xl border border-gray-100 dark:border-darkBorder">
                      <div className="w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 text-xs font-bold font-mono mt-0.5">
                        {i + 1}
                      </div>
                      <p className="text-gray-800 dark:text-slate-200 text-sm leading-relaxed">{point}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Conclusion */}
              {summaryData.conclusion && (
                <div className="p-5 rounded-2xl bg-gray-50 dark:bg-darkBg border border-gray-200 dark:border-darkBorder text-center">
                  <p className="text-gray-600 dark:text-slate-400 italic text-sm">"{summaryData.conclusion}"</p>
                </div>
              )}

            </motion.div>
          )}
        </div>

      </div>
    </div>
  );
}
