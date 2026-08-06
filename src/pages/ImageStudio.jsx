import React, { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, Download, Copy, RefreshCw, Bookmark, BookmarkCheck, Trash2, 
  Eye, Zap, Layers, Cpu, Heart, Globe, GitBranch, Network, Database, 
  HelpCircle, AlertCircle, CheckCircle2, ChevronRight, X, Maximize2, 
  Share2, ArrowUpRight, Palette, BookOpen, Compass, Search, Wand2, Terminal
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { 
  generateImage, 
  generateDiagram, 
  generateMindMap, 
  generateFlowchart, 
  uploadGeneratedImageToStorage, 
  getGeneratedImages, 
  deleteGeneratedImage, 
  copyImageToClipboard, 
  downloadImage 
} from '../services/imageService';

// Category presets
const CATEGORIES = [
  { id: 'all', label: 'All Presets', icon: Palette },
  { id: 'mindmap', label: 'Mind Map', icon: BookOpen, type: 'mindmap' },
  { id: 'flowchart', label: 'Flowchart', icon: GitBranch, type: 'flowchart' },
  { id: 'diagram', label: 'Diagram', icon: Layers, type: 'diagram' },
  { id: 'illustration', label: 'Illustration', icon: Wand2, type: 'image' },
  { id: 'cs', label: 'Computer Science', icon: Cpu, type: 'diagram' },
  { id: 'bio', label: 'Biology', icon: Heart, type: 'diagram' },
  { id: 'geo', label: 'Geography', icon: Globe, type: 'image' },
];

// Educational quick prompt cards
const EDUCATIONAL_PROMPTS = [
  {
    title: 'Binary Search Tree',
    category: 'cs',
    type: 'diagram',
    prompt: 'Draw a Binary Search Tree with balanced nodes, root value 50, left subtree values, and right subtree values, clearly labeled nodes and branch connections on clean background',
    tag: 'CS / Data Structures'
  },
  {
    title: 'ER Diagram for E-Commerce',
    category: 'cs',
    type: 'diagram',
    prompt: 'Draw an Entity-Relationship (ER) Diagram for an E-commerce system showing User, Order, Product, and Payment entities with primary keys and one-to-many relationship diamonds',
    tag: 'Database'
  },
  {
    title: 'Operating System Architecture',
    category: 'cs',
    type: 'diagram',
    prompt: 'Draw Operating System Architecture showing layered structure: User Applications, System Calls API, Kernel (Process, Memory, File System, I/O), and Hardware Drivers',
    tag: 'OS'
  },
  {
    title: 'Human Heart Anatomy',
    category: 'bio',
    type: 'diagram',
    prompt: 'Draw Human Heart anatomy cross-section showing left and right ventricles, atria, aorta, pulmonary arteries, and valves clearly labeled with blood flow indicators',
    tag: 'Biology'
  },
  {
    title: 'Solar System Orbits',
    category: 'geo',
    type: 'image',
    prompt: 'Draw the Solar System with labeled planetary orbits around the Sun: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune, asteroid belt, high detail space background',
    tag: 'Astronomy'
  },
  {
    title: 'Networking Topology',
    category: 'cs',
    type: 'diagram',
    prompt: 'Draw Networking Topologies comparison diagram: Star Topology, Mesh Topology, Bus Topology, and Ring Topology with central hub and workstation nodes labeled',
    tag: 'Networking'
  },
  {
    title: 'Mind Map for DBMS',
    category: 'mindmap',
    type: 'mindmap',
    prompt: 'Create a comprehensive Mind Map for Database Management Systems covering SQL, NoSQL, Normalization, ACID Properties, Indexing, and Transactions with colorful branches',
    tag: 'DBMS'
  },
  {
    title: 'Photosynthesis Process',
    category: 'bio',
    type: 'diagram',
    prompt: 'Generate an educational study diagram of Photosynthesis in a plant cell, showing light-dependent reactions, Calvin cycle, chloroplast, sunlight, CO2, H2O, and glucose output',
    tag: 'Biology'
  },
  {
    title: 'Sorting Algorithm Flowchart',
    category: 'flowchart',
    type: 'flowchart',
    prompt: 'Create a step-by-step logic flowchart for QuickSort and MergeSort algorithm partitioning with start, condition diamonds, swap steps, and base case return',
    tag: 'Algorithms'
  },
  {
    title: 'Water Cycle Diagram',
    category: 'geo',
    type: 'diagram',
    prompt: 'Draw a complete Water Cycle educational diagram with Evaporation, Condensation, Precipitation, Collection, Transpiration, and Runoff clearly illustrated over landscape',
    tag: 'Earth Science'
  }
];

// Generation phases for loading indicator
const GENERATION_STAGES = [
  'Initializing Puter.js AI model...',
  'Parsing educational context and topology...',
  'Structuring diagrams, nodes and labeled annotations...',
  'Synthesizing high-resolution graphics and textures...',
  'Finalizing image quality...'
];

export default function ImageStudio() {
  const { currentUser } = useAuth();

  const [prompt, setPrompt] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [generationType, setGenerationType] = useState('diagram'); // 'diagram' | 'mindmap' | 'flowchart' | 'image'
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStageIndex, setGenerationStageIndex] = useState(0);
  const [currentImage, setCurrentImage] = useState(null);
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);
  const [history, setHistory] = useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [lightboxImage, setLightboxImage] = useState(null);
  const [historySearch, setHistorySearch] = useState('');

  const promptInputRef = useRef(null);

  // Load history on mount
  useEffect(() => {
    loadUserHistory();
  }, [currentUser]);

  const loadUserHistory = async () => {
    if (!currentUser) {
      setIsLoadingHistory(false);
      return;
    }
    try {
      const items = await getGeneratedImages(currentUser.id);
      setHistory(items || []);
    } catch (err) {
      console.error("Failed to load user image history:", err);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  // Generation stage cycle effect
  useEffect(() => {
    let interval;
    if (isGenerating) {
      setGenerationStageIndex(0);
      interval = setInterval(() => {
        setGenerationStageIndex(prev => {
          if (prev < GENERATION_STAGES.length - 1) return prev + 1;
          return prev;
        });
      }, 3500);
    }
    return () => clearInterval(interval);
  }, [isGenerating]);

  // Handle generation
  const handleGenerate = async (customPrompt = null, customType = null) => {
    const targetPrompt = customPrompt || prompt;
    const targetType = customType || generationType;

    if (!targetPrompt.trim()) {
      toast.error('Please enter a prompt to generate an image.');
      promptInputRef.current?.focus();
      return;
    }

    setIsGenerating(true);
    setError(null);
    setIsSaved(false);

    try {
      let resultImage;
      if (targetType === 'mindmap') {
        resultImage = await generateMindMap(targetPrompt);
      } else if (targetType === 'flowchart') {
        resultImage = await generateFlowchart(targetPrompt);
      } else if (targetType === 'diagram') {
        resultImage = await generateDiagram(targetPrompt);
      } else {
        resultImage = await generateImage(targetPrompt);
      }

      setCurrentImage({
        src: resultImage,
        prompt: targetPrompt,
        type: targetType,
        createdAt: new Date().toISOString()
      });

      toast.success('Visual generated successfully! 🎨');

      // Auto-save to user library if authenticated
      if (currentUser) {
        try {
          await uploadGeneratedImageToStorage({
            imageSrc: resultImage,
            prompt: targetPrompt,
            userId: currentUser.id
          });
          setIsSaved(true);
          await loadUserHistory();
        } catch (saveErr) {
          console.warn("Auto-save to library failed:", saveErr);
        }
      }
    } catch (err) {
      console.error("Generation failed:", err);
      const friendlyMessage = err.message || 'We could not generate the image. Please try again with a revised prompt.';
      setError(friendlyMessage);
      toast.error(friendlyMessage);
    } finally {
      setIsGenerating(false);
    }
  };

  // Manual save to library
  const handleSaveToLibrary = async () => {
    if (!currentImage || !currentUser) {
      toast.error("Please log in to save images to your library.");
      return;
    }
    setIsSaving(true);
    try {
      await uploadGeneratedImageToStorage({
        imageSrc: currentImage.src,
        prompt: currentImage.prompt,
        userId: currentUser.id
      });
      setIsSaved(true);
      toast.success("Saved to your Library Vault!");
      await loadUserHistory();
    } catch (err) {
      toast.error("Failed to save image.");
    } finally {
      setIsSaving(false);
    }
  };

  // Copy image to clipboard
  const handleCopy = async (imgSrc) => {
    const target = imgSrc || currentImage?.src;
    if (!target) return;
    try {
      const res = await copyImageToClipboard(target);
      if (res.type === 'image') {
        toast.success("Image copied to clipboard!");
      } else {
        toast.success("Image link copied to clipboard!");
      }
    } catch (e) {
      toast.error("Could not copy to clipboard.");
    }
  };

  // Download image
  const handleDownload = (imgSrc, promptText) => {
    const targetSrc = imgSrc || currentImage?.src;
    const targetPrompt = promptText || currentImage?.prompt || 'studyflow-image';
    if (!targetSrc) return;
    downloadImage(targetSrc, targetPrompt);
    toast.success("Download started!");
  };

  // Delete image from history
  const handleDeleteFromHistory = async (e, item) => {
    e.stopPropagation();
    try {
      await deleteGeneratedImage(item.id, item.image_url, currentUser?.id);
      setHistory(prev => prev.filter(img => img.id !== item.id && img.image_url !== item.image_url));
      toast.success("Removed from history.");
    } catch (err) {
      toast.error("Failed to delete image.");
    }
  };

  // Apply prompt template
  const applyPromptTemplate = (template) => {
    setPrompt(template.prompt);
    setGenerationType(template.type);
    toast('Prompt template loaded! Click Generate to create.', { icon: '✨' });
    promptInputRef.current?.focus();
  };

  // Filtered prompt cards
  const filteredEducationalPrompts = activeCategory === 'all'
    ? EDUCATIONAL_PROMPTS
    : EDUCATIONAL_PROMPTS.filter(p => p.category === activeCategory);

  // Filtered history
  const filteredHistory = history.filter(item => 
    !historySearch || item.prompt?.toLowerCase().includes(historySearch.toLowerCase())
  );

  return (
    <div className="w-full h-full flex flex-col overflow-y-auto scrollbar-hide bg-[#fcfcfc] dark:bg-darkBg text-textPrimary dark:text-slate-100 font-sans transition-colors duration-200">
      
      {/* Lightbox Modal */}
      <AnimatePresence>
        {lightboxImage && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxImage(null)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 md:p-8"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-5xl w-full bg-surface dark:bg-darkSurface border border-border dark:border-darkBorder rounded-3xl overflow-hidden shadow-2xl flex flex-col"
            >
              <div className="flex items-center justify-between p-4 border-b border-border dark:border-darkBorder bg-surfaceHover dark:bg-darkSurfaceHover">
                <p className="font-semibold text-sm truncate max-w-xl text-textPrimary dark:text-slate-100">
                  {lightboxImage.prompt}
                </p>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => handleCopy(lightboxImage.src || lightboxImage.image_url)}
                    className="p-2 rounded-xl text-textSecondary dark:text-slate-400 hover:text-textPrimary dark:hover:text-white hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                    title="Copy Image"
                  >
                    <Copy size={18} />
                  </button>
                  <button 
                    onClick={() => handleDownload(lightboxImage.src || lightboxImage.image_url, lightboxImage.prompt)}
                    className="p-2 rounded-xl text-textSecondary dark:text-slate-400 hover:text-textPrimary dark:hover:text-white hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                    title="Download"
                  >
                    <Download size={18} />
                  </button>
                  <button 
                    onClick={() => setLightboxImage(null)}
                    className="p-2 rounded-xl text-textSecondary dark:text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>
              <div className="p-4 md:p-8 flex items-center justify-center bg-gray-950 max-h-[75vh] overflow-auto">
                <img 
                  src={lightboxImage.src || lightboxImage.image_url} 
                  alt={lightboxImage.prompt}
                  className="max-h-full max-w-full object-contain rounded-xl shadow-lg" 
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-[1500px] w-full mx-auto px-4 sm:px-8 py-8 flex flex-col gap-8">
        
        {/* Header Title Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-border dark:border-darkBorder">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300 flex items-center gap-1.5 border border-orange-200 dark:border-orange-800/60">
                <Zap size={13} className="text-orange-500 fill-orange-500" />
                Puter.js AI Engine
              </span>
              <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-primary dark:bg-blue-950/50 dark:text-blue-300">
                High-Resolution Visuals
              </span>
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight flex items-center gap-3">
              <span className="p-2 rounded-2xl bg-gradient-to-tr from-orange-500 to-amber-500 text-white shadow-md">
                <Palette size={26} />
              </span>
              AI Image Studio
            </h1>
            <p className="text-textSecondary dark:text-slate-400 text-sm md:text-base mt-2 max-w-2xl">
              Instantly synthesize educational diagrams, mind maps, flowcharts, and study illustrations powered by Puter.js AI.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button 
              onClick={() => {
                const randomPrompt = EDUCATIONAL_PROMPTS[Math.floor(Math.random() * EDUCATIONAL_PROMPTS.length)];
                applyPromptTemplate(randomPrompt);
              }}
              className="btn-secondary text-xs sm:text-sm flex items-center gap-2"
            >
              <Sparkles size={16} className="text-orange-500" />
              Surprise Me
            </button>
          </div>
        </div>

        {/* Studio Workspace: Left (Controls & Templates) | Right (Preview & Actions) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT COLUMN: Input, Style, and Quick Prompts (7 cols) */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            
            {/* Prompt Card */}
            <div className="glass-card p-5 sm:p-6 relative overflow-hidden border border-border dark:border-darkBorder bg-surface dark:bg-darkSurface shadow-soft">
              <div className="flex items-center justify-between mb-3">
                <label className="text-xs font-bold uppercase tracking-wider text-textSecondary dark:text-slate-400 flex items-center gap-1.5">
                  <Terminal size={14} className="text-orange-500" />
                  Describe Your Visual Concept
                </label>
                {prompt && (
                  <button 
                    onClick={() => setPrompt('')}
                    className="text-xs text-textSecondary hover:text-red-500 transition-colors"
                  >
                    Clear Prompt
                  </button>
                )}
              </div>

              {/* Textarea */}
              <div className="relative">
                <textarea
                  ref={promptInputRef}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                      e.preventDefault();
                      handleGenerate();
                    }
                  }}
                  placeholder="e.g. Draw Binary Tree with balanced nodes, Draw ER Diagram for Hospital Management, or Create a Mind Map for Operating System..."
                  rows={4}
                  className="w-full bg-white dark:bg-darkBg border border-border dark:border-darkBorder rounded-2xl p-4 text-sm md:text-base text-textPrimary dark:text-slate-100 placeholder-textSecondary/60 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 transition-all resize-none shadow-inner"
                />
                <div className="absolute right-3 bottom-3 text-[11px] text-textSecondary dark:text-slate-500 font-mono">
                  {prompt.length} chars
                </div>
              </div>

              {/* Mode Selector */}
              <div className="mt-4 pt-4 border-t border-border dark:border-darkBorder flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-semibold text-textSecondary dark:text-slate-400 mr-1">Style:</span>
                  {[
                    { id: 'diagram', label: 'Diagram', icon: Layers },
                    { id: 'mindmap', label: 'Mind Map', icon: BookOpen },
                    { id: 'flowchart', label: 'Flowchart', icon: GitBranch },
                    { id: 'image', label: 'Illustration', icon: Wand2 },
                  ].map((mode) => {
                    const Icon = mode.icon;
                    const isSelected = generationType === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setGenerationType(mode.id)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                          isSelected
                            ? 'bg-orange-500 text-white shadow-sm shadow-orange-500/20'
                            : 'bg-gray-100 dark:bg-darkSurfaceHover text-textSecondary dark:text-slate-400 hover:text-textPrimary dark:hover:text-white'
                        }`}
                      >
                        <Icon size={14} />
                        {mode.label}
                      </button>
                    );
                  })}
                </div>

                {/* Generate Button */}
                <button
                  type="button"
                  onClick={() => handleGenerate()}
                  disabled={isGenerating || !prompt.trim()}
                  className="btn-orange flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold shadow-md hover:shadow-glow-orange cursor-pointer transition-all"
                >
                  {isGenerating ? (
                    <>
                      <RefreshCw size={18} className="animate-spin" />
                      <span>Synthesizing...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={18} />
                      <span>Generate Visual</span>
                    </>
                  )}
                </button>
              </div>

              {/* Keyboard hint */}
              <div className="mt-3 flex items-center justify-between text-[11px] text-textSecondary dark:text-slate-500">
                <span>Tip: Press <kbd className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 font-mono">Ctrl + Enter</kbd> to generate</span>
                <span className="flex items-center gap-1">
                  <CheckCircle2 size={12} className="text-green-500" />
                  Puter txt2img API Ready
                </span>
              </div>
            </div>

            {/* Educational Prompt Presets & Categories */}
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base flex items-center gap-2 text-textPrimary dark:text-slate-100">
                  <Compass size={18} className="text-orange-500" />
                  Curated Educational Prompts
                </h3>
                <span className="text-xs text-textSecondary dark:text-slate-400">Click any card to load</span>
              </div>

              {/* Category Pills */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
                {CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const isActive = activeCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setActiveCategory(cat.id)}
                      className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                        isActive
                          ? 'bg-textPrimary text-white dark:bg-slate-100 dark:text-slate-900 shadow-sm'
                          : 'bg-surface dark:bg-darkSurface border border-border dark:border-darkBorder text-textSecondary dark:text-slate-400 hover:border-gray-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <Icon size={13} />
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              {/* Prompt Grid Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[360px] overflow-y-auto pr-1">
                {filteredEducationalPrompts.map((item, index) => (
                  <motion.div
                    key={index}
                    whileHover={{ y: -2 }}
                    onClick={() => applyPromptTemplate(item)}
                    className="p-3.5 rounded-2xl bg-surface dark:bg-darkSurface border border-border dark:border-darkBorder hover:border-orange-500/50 hover:bg-orange-50/20 dark:hover:bg-orange-950/20 cursor-pointer transition-all flex flex-col justify-between group shadow-sm"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[11px] font-bold text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/60 px-2 py-0.5 rounded-md border border-orange-200/60 dark:border-orange-800/40">
                          {item.tag}
                        </span>
                        <ArrowUpRight size={14} className="text-textSecondary opacity-0 group-hover:opacity-100 group-hover:text-orange-500 transition-all" />
                      </div>
                      <h4 className="font-bold text-sm text-textPrimary dark:text-slate-100 line-clamp-1">
                        {item.title}
                      </h4>
                      <p className="text-xs text-textSecondary dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                        {item.prompt}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-[11px] text-textSecondary dark:text-slate-500">
                      <span className="capitalize">{item.type}</span>
                      <span className="text-orange-600 dark:text-orange-400 font-semibold group-hover:underline">Use Preset →</span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

          </div>

          {/* RIGHT COLUMN: Output Showcase, Loading State & Actions (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            
            {/* Main Image Showcase Card */}
            <div className="glass-card p-5 sm:p-6 bg-surface dark:bg-darkSurface border border-border dark:border-darkBorder rounded-3xl shadow-soft flex flex-col">
              
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-base flex items-center gap-2 text-textPrimary dark:text-slate-100">
                  <Eye size={18} className="text-primary" />
                  Visual Canvas
                </h3>
                {currentImage && (
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-green-50 text-green-700 dark:bg-green-950/50 dark:text-green-300 border border-green-200 dark:border-green-800">
                    Ready
                  </span>
                )}
              </div>

              {/* Display Area: Loading or Preview or Empty state */}
              <div className="w-full aspect-square bg-gray-900/5 dark:bg-black/40 border border-dashed border-border dark:border-darkBorder rounded-2xl overflow-hidden relative flex items-center justify-center">
                
                {/* 1. Loading State Animation */}
                {isGenerating && (
                  <div className="absolute inset-0 z-20 bg-surface/95 dark:bg-darkSurface/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
                    <div className="relative mb-6">
                      <div className="w-20 h-20 rounded-full border-4 border-orange-500/20 border-t-orange-500 animate-spin" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Sparkles size={28} className="text-orange-500 animate-pulse" />
                      </div>
                    </div>
                    <h4 className="font-bold text-base text-textPrimary dark:text-slate-100 mb-1">
                      Generating with Puter.js
                    </h4>
                    <p className="text-xs text-orange-600 dark:text-orange-400 font-medium animate-pulse min-h-[20px]">
                      {GENERATION_STAGES[generationStageIndex]}
                    </p>
                    <div className="w-48 h-1.5 bg-gray-200 dark:bg-slate-800 rounded-full mt-4 overflow-hidden">
                      <motion.div 
                        className="h-full bg-gradient-to-r from-orange-500 to-amber-500 rounded-full"
                        animate={{ 
                          width: `${((generationStageIndex + 1) / GENERATION_STAGES.length) * 100}%` 
                        }}
                        transition={{ duration: 0.5 }}
                      />
                    </div>
                  </div>
                )}

                {/* 2. Error Display */}
                {!isGenerating && error && (
                  <div className="p-6 text-center flex flex-col items-center justify-center">
                    <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-950/50 text-red-500 flex items-center justify-center mb-3">
                      <AlertCircle size={24} />
                    </div>
                    <h4 className="font-bold text-sm text-red-600 dark:text-red-400 mb-1">Generation Notice</h4>
                    <p className="text-xs text-textSecondary dark:text-slate-400 max-w-xs">{error}</p>
                    <button 
                      onClick={() => handleGenerate()} 
                      className="mt-4 px-4 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold transition-all shadow-sm"
                    >
                      Try Again
                    </button>
                  </div>
                )}

                {/* 3. Generated Image Preview */}
                {!isGenerating && !error && currentImage && (
                  <div className="relative w-full h-full group">
                    <img 
                      src={currentImage.src} 
                      alt={currentImage.prompt}
                      className="w-full h-full object-contain p-2 rounded-2xl transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl flex items-center justify-center gap-2">
                      <button 
                        onClick={() => setLightboxImage(currentImage)}
                        className="p-2.5 rounded-xl bg-white text-gray-900 font-semibold shadow-lg hover:scale-105 transition-transform flex items-center gap-1.5 text-xs"
                      >
                        <Maximize2 size={16} /> Expand
                      </button>
                    </div>
                  </div>
                )}

                {/* 4. Empty State Placeholder */}
                {!isGenerating && !error && !currentImage && (
                  <div className="p-6 text-center flex flex-col items-center justify-center text-textSecondary dark:text-slate-500">
                    <div className="w-16 h-16 rounded-2xl bg-orange-50 dark:bg-orange-950/30 text-orange-500 flex items-center justify-center mb-3">
                      <Wand2 size={30} />
                    </div>
                    <h4 className="font-bold text-sm text-textPrimary dark:text-slate-200 mb-1">Canvas is Empty</h4>
                    <p className="text-xs max-w-xs">
                      Enter an educational prompt or pick a preset to synthesize high-resolution diagrams and mind maps.
                    </p>
                  </div>
                )}

              </div>

              {/* Action Toolbar (When image is present) */}
              {currentImage && !isGenerating && (
                <div className="mt-4 flex flex-col gap-3">
                  <p className="text-xs text-textSecondary dark:text-slate-400 italic line-clamp-1">
                    "{currentImage.prompt}"
                  </p>
                  
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <button 
                      onClick={() => handleDownload()}
                      className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-surfaceHover dark:bg-darkSurfaceHover border border-border dark:border-darkBorder text-textPrimary dark:text-slate-100 hover:bg-gray-100 dark:hover:bg-slate-800 text-xs font-bold transition-all"
                      title="Download PNG"
                    >
                      <Download size={15} className="text-blue-500" />
                      <span>Download</span>
                    </button>

                    <button 
                      onClick={() => handleCopy()}
                      className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-surfaceHover dark:bg-darkSurfaceHover border border-border dark:border-darkBorder text-textPrimary dark:text-slate-100 hover:bg-gray-100 dark:hover:bg-slate-800 text-xs font-bold transition-all"
                      title="Copy to Clipboard"
                    >
                      <Copy size={15} className="text-purple-500" />
                      <span>Copy</span>
                    </button>

                    <button 
                      onClick={() => handleGenerate()}
                      className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-surfaceHover dark:bg-darkSurfaceHover border border-border dark:border-darkBorder text-textPrimary dark:text-slate-100 hover:bg-gray-100 dark:hover:bg-slate-800 text-xs font-bold transition-all"
                      title="Regenerate with same prompt"
                    >
                      <RefreshCw size={15} className="text-amber-500" />
                      <span>Redo</span>
                    </button>

                    <button 
                      onClick={handleSaveToLibrary}
                      disabled={isSaved || isSaving}
                      className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs font-bold transition-all ${
                        isSaved 
                          ? 'bg-green-50 text-green-700 border-green-200 dark:bg-green-950/50 dark:text-green-300 dark:border-green-800' 
                          : 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800 hover:bg-orange-100'
                      }`}
                    >
                      {isSaved ? (
                        <>
                          <BookmarkCheck size={15} />
                          <span>Saved</span>
                        </>
                      ) : (
                        <>
                          <Bookmark size={15} />
                          <span>{isSaving ? 'Saving...' : 'Save Vault'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

            </div>

            {/* Prompt & Visual History Drawer */}
            <div className="glass-card p-5 bg-surface dark:bg-darkSurface border border-border dark:border-darkBorder rounded-3xl shadow-soft flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-sm flex items-center gap-2 text-textPrimary dark:text-slate-100">
                  <Bookmark size={16} className="text-orange-500" />
                  Generation History ({history.length})
                </h3>
                {history.length > 0 && (
                  <div className="relative w-36">
                    <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-textSecondary" />
                    <input 
                      type="text" 
                      placeholder="Search history..."
                      value={historySearch}
                      onChange={(e) => setHistorySearch(e.target.value)}
                      className="w-full bg-gray-50 dark:bg-darkBg border border-border dark:border-darkBorder rounded-lg pl-7 pr-2 py-1 text-[11px] outline-none"
                    />
                  </div>
                )}
              </div>

              {isLoadingHistory ? (
                <div className="py-8 text-center text-xs text-textSecondary dark:text-slate-500">
                  Loading history...
                </div>
              ) : filteredHistory.length === 0 ? (
                <div className="py-6 text-center text-xs text-textSecondary dark:text-slate-500">
                  No previous generations found.
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 max-h-[220px] overflow-y-auto pr-1">
                  {filteredHistory.map((item, index) => (
                    <div 
                      key={item.id || index}
                      onClick={() => {
                        setCurrentImage({
                          src: item.image_url,
                          prompt: item.prompt,
                          createdAt: item.created_at
                        });
                        setPrompt(item.prompt);
                        setIsSaved(true);
                      }}
                      className="group relative aspect-square rounded-xl overflow-hidden bg-gray-100 dark:bg-slate-800 border border-border dark:border-darkBorder hover:border-orange-500 cursor-pointer shadow-sm transition-all"
                    >
                      <img 
                        src={item.image_url} 
                        alt={item.prompt}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform" 
                      />
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 p-1">
                        <button 
                          onClick={(e) => { e.stopPropagation(); setLightboxImage(item); }}
                          className="p-1 rounded-md bg-white text-gray-900 hover:scale-110 transition-transform"
                          title="Zoom"
                        >
                          <Maximize2 size={12} />
                        </button>
                        <button 
                          onClick={(e) => handleDeleteFromHistory(e, item)}
                          className="p-1 rounded-md bg-red-500 text-white hover:scale-110 transition-transform"
                          title="Delete"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
