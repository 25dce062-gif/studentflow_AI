import React, { useState, useEffect } from 'react';
import { Search, Globe, FileText, Settings, BookOpen, Download, Heart, ExternalLink, Zap, ChevronRight, SlidersHorizontal, ArrowRight, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase';
import { collection, query, onSnapshot, where, orderBy } from 'firebase/firestore';

export default function SearchEngine() {
  const { currentUser } = useAuth();
  
  // Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [isSearching, setIsSearching] = useState(false);
  
  // Preferences State
  const [showPreferences, setShowPreferences] = useState(false);
  const [preferences, setPreferences] = useState({
    board: 'CBSE',
    class: 'Class 12',
    stream: 'Science'
  });

  // Data State
  const [internalDocs, setInternalDocs] = useState([]);
  const [filteredInternalDocs, setFilteredInternalDocs] = useState([]);
  const [internetQueries, setInternetQueries] = useState([]);

  // Fetch Internal Documents
  useEffect(() => {
    if (currentUser) {
      const q = query(collection(db, "documents"), where("isPublic", "==", true));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setInternalDocs(docs);
      });
      return () => unsubscribe();
    }
  }, [currentUser]);

  // Handle Search Logic
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredInternalDocs([]);
      setInternetQueries([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    
    // Simulate slight delay for cinematic effect
    const timeoutId = setTimeout(() => {
      const q = searchQuery.toLowerCase();
      
      // 1. Filter Internal Documents
      const internalMatches = internalDocs.filter(doc => {
        const meta = doc.metadata || {};
        const matchesQuery = 
          doc.name.toLowerCase().includes(q) ||
          (meta.subject && meta.subject.toLowerCase().includes(q)) ||
          (meta.chapter && meta.chapter.toLowerCase().includes(q)) ||
          (meta.tags && meta.tags.some(t => t.toLowerCase().includes(q))) ||
          (meta.topics && meta.topics.some(t => t.toLowerCase().includes(q)));
          
        if (!matchesQuery) return false;
        
        if (activeFilter === 'All') return true;
        if (activeFilter === 'PDFs') return true; // All are PDFs internally
        if (activeFilter === 'Notes' && meta.documentType === 'Notes') return true;
        if (activeFilter === 'MCQs' && meta.documentType === 'Question Bank') return true;
        if (activeFilter === 'PYQs' && (meta.tags?.includes('pyq') || meta.tags?.includes('previous year'))) return true;
        
        return activeFilter === 'All';
      });
      setFilteredInternalDocs(internalMatches);

      // 2. Generate Smart Internet Queries
      const baseTerms = `${preferences.class} ${preferences.board} ${searchQuery}`;
      
      let queries = [];
      if (activeFilter === 'All' || activeFilter === 'PDFs') {
        queries.push({ title: `${searchQuery} Full Chapter PDF`, searchStr: `${baseTerms} full chapter pdf ncert` });
        queries.push({ title: `${searchQuery} Revision Notes`, searchStr: `${baseTerms} revision notes pdf free download` });
      }
      if (activeFilter === 'All' || activeFilter === 'Notes') {
        queries.push({ title: `${searchQuery} Handwritten Notes`, searchStr: `${baseTerms} handwritten notes pdf best` });
        queries.push({ title: `${searchQuery} Topper Notes`, searchStr: `${baseTerms} topper notes pdf` });
      }
      if (activeFilter === 'All' || activeFilter === 'MCQs') {
        queries.push({ title: `${searchQuery} Chapterwise MCQs`, searchStr: `${baseTerms} chapterwise mcq questions pdf with answers` });
      }
      if (activeFilter === 'All' || activeFilter === 'PYQs') {
        queries.push({ title: `${searchQuery} Previous Year Questions`, searchStr: `${baseTerms} previous year questions pyq pdf solved` });
      }

      setInternetQueries(queries);
      setIsSearching(false);
    }, 400);

    return () => clearTimeout(timeoutId);
  }, [searchQuery, activeFilter, internalDocs, preferences]);

  const openGoogleSearch = (queryStr) => {
    const url = `https://www.google.com/search?q=${encodeURIComponent(queryStr)}`;
    window.open(url, '_blank');
  };

  const handleOpenInternal = (doc) => {
    window.open(doc.url, '_blank');
  };

  return (
    <div className="flex flex-col h-full relative max-w-6xl mx-auto w-full pt-6 px-4 md:px-8 pb-10 overflow-y-auto scrollbar-hide">
      
      {/* Settings Panel */}
      <AnimatePresence>
        {showPreferences && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-20 right-8 z-50 glass-card p-6 rounded-2xl border border-primary/40 shadow-[0_10px_40px_rgba(251,146,60,0.2)] w-80"
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-display font-semibold text-white flex items-center gap-2">
                <Settings size={18} className="text-primary" /> Personalization
              </h3>
              <button onClick={() => setShowPreferences(false)} className="text-white/40 hover:text-white">
                <X size={18} />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="text-xs text-white/50 uppercase tracking-wider mb-1 block">Class</label>
                <select 
                  value={preferences.class} 
                  onChange={e => setPreferences({...preferences, class: e.target.value})}
                  className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-sm text-white outline-none focus:border-primary/50"
                >
                  <option value="Class 10">Class 10</option>
                  <option value="Class 11">Class 11</option>
                  <option value="Class 12">Class 12</option>
                  <option value="JEE">JEE Mains/Adv</option>
                  <option value="NEET">NEET</option>
                  <option value="Undergraduate">Undergraduate</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-white/50 uppercase tracking-wider mb-1 block">Board / Authority</label>
                <select 
                  value={preferences.board} 
                  onChange={e => setPreferences({...preferences, board: e.target.value})}
                  className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-sm text-white outline-none focus:border-primary/50"
                >
                  <option value="CBSE">CBSE</option>
                  <option value="GSEB">GSEB</option>
                  <option value="ICSE">ICSE</option>
                  <option value="General">General</option>
                </select>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Search Area */}
      <div className={`transition-all duration-700 ease-in-out flex flex-col items-center ${searchQuery ? 'mt-0' : 'mt-[15vh]'}`}>
        
        <div className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-display font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary via-accent to-secondary mb-4 tracking-tight drop-shadow-[0_0_15px_rgba(251,146,60,0.5)]">
            Resource Finder
          </h1>
          <p className="text-white/60">Instantly search the community and the web for intelligent study materials.</p>
        </div>

        {/* Big Search Bar */}
        <div className="w-full max-w-3xl relative group z-20">
          <div className="absolute -inset-1 bg-gradient-to-r from-primary via-accent to-secondary rounded-[2rem] blur opacity-25 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>
          <div className="relative glass-card rounded-[2rem] border border-white/10 shadow-2xl flex items-center bg-black/60 overflow-hidden backdrop-blur-xl">
            <div className="pl-6 pr-2 py-4 flex items-center justify-center">
              <Search size={24} className="text-primary" />
            </div>
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for Optics, Integration, Physics Notes..."
              className="w-full bg-transparent border-none py-5 px-4 text-white text-lg md:text-xl outline-none focus:ring-0 placeholder-white/30 font-medium"
            />
            <button 
              onClick={() => setShowPreferences(!showPreferences)}
              className={`pr-6 pl-4 py-4 flex items-center justify-center transition-colors border-l border-white/5 ${showPreferences ? 'text-primary bg-primary/10' : 'text-white/40 hover:text-white'}`}
              title="Search Preferences"
            >
              <SlidersHorizontal size={20} />
            </button>
          </div>
        </div>

        {/* Quick Filters */}
        <div className="flex flex-wrap items-center justify-center gap-3 mt-8 max-w-3xl">
          {['All', 'PDFs', 'Notes', 'MCQs', 'PYQs'].map((filter) => (
            <button
              key={filter}
              onClick={() => setActiveFilter(filter)}
              className={`px-5 py-2 rounded-full text-sm font-medium transition-all border ${
                activeFilter === filter 
                  ? 'bg-primary/20 text-primary border-primary/50 shadow-[0_0_15px_rgba(251,146,60,0.3)]' 
                  : 'bg-white/5 text-white/60 border-white/10 hover:bg-white/10 hover:text-white'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {/* Results Area */}
      <AnimatePresence>
        {searchQuery && (
          <motion.div 
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full mt-12 grid grid-cols-1 lg:grid-cols-2 gap-8"
          >
            
            {/* Column 1: Internal Community Results */}
            <div className="flex flex-col gap-4">
              <h2 className="text-xl font-display font-semibold text-white flex items-center gap-2 pl-2 border-l-2 border-primary">
                <BookOpen size={20} className="text-primary" /> Community Documents
              </h2>
              
              <div className="space-y-4">
                {isSearching ? (
                   <div className="glass-card p-8 rounded-2xl border border-white/5 flex flex-col items-center justify-center opacity-70">
                     <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mb-3"></div>
                     <p className="text-sm text-primary/80">Scanning Internal Database...</p>
                   </div>
                ) : filteredInternalDocs.length === 0 ? (
                   <div className="glass-card p-8 rounded-2xl border border-white/5 border-dashed flex flex-col items-center justify-center text-center opacity-50">
                     <FileText size={32} className="text-white/30 mb-3" />
                     <p className="text-sm font-medium text-white/70 mb-1">No exact community matches found.</p>
                     <p className="text-xs text-white/40">Try checking the internet resources on the right.</p>
                   </div>
                ) : (
                  filteredInternalDocs.map(doc => (
                    <div key={doc.id} onClick={() => handleOpenInternal(doc)} className="glass-card p-5 rounded-2xl border border-white/10 hover:border-primary/50 hover:bg-white/5 cursor-pointer transition-all group flex flex-col relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-24 h-24 bg-primary/10 rounded-full blur-[40px] -mr-10 -mt-10 pointer-events-none"></div>
                      
                      <div className="flex justify-between items-start mb-2 relative z-10">
                        <h3 className="font-semibold text-white/90 text-sm group-hover:text-primary transition-colors">{doc.name}</h3>
                        <ExternalLink size={14} className="text-white/20 group-hover:text-primary transition-colors shrink-0" />
                      </div>
                      
                      <p className="text-xs text-white/50 mb-3 relative z-10">
                        {doc.metadata?.board} • {doc.metadata?.subject} • {doc.metadata?.chapter}
                      </p>
                      
                      <div className="flex items-center justify-between mt-auto relative z-10">
                        <div className="flex gap-2">
                          {doc.metadata?.documentType && <span className="bg-primary/20 text-primary px-2 py-0.5 rounded text-[10px]">{doc.metadata.documentType}</span>}
                        </div>
                        <div className="flex items-center gap-3 text-white/40 text-xs">
                          <span className="flex items-center gap-1"><Heart size={12} /> {doc.stats?.likes || 0}</span>
                          <span className="flex items-center gap-1"><Download size={12} /> {doc.stats?.downloads || 0}</span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Column 2: Smart Internet Search Generator */}
            <div className="flex flex-col gap-4">
              <h2 className="text-xl font-display font-semibold text-white flex items-center gap-2 pl-2 border-l-2 border-accent">
                <Globe size={20} className="text-accent" /> Smart Internet Search
              </h2>
              
              <div className="space-y-4">
                {isSearching ? (
                   <div className="glass-card p-8 rounded-2xl border border-white/5 flex flex-col items-center justify-center opacity-70">
                     <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mb-3"></div>
                     <p className="text-sm text-accent/80">Generating optimized search queries...</p>
                   </div>
                ) : internetQueries.length === 0 ? (
                   <div className="glass-card p-8 rounded-2xl border border-white/5 border-dashed flex flex-col items-center justify-center text-center opacity-50">
                     <Globe size={32} className="text-white/30 mb-3" />
                     <p className="text-sm text-white/50">Type to generate smart internet searches.</p>
                   </div>
                ) : (
                  internetQueries.map((queryObj, index) => (
                    <div key={index} onClick={() => openGoogleSearch(queryObj.searchStr)} className="glass-card p-5 rounded-2xl border border-white/5 hover:border-accent/40 bg-gradient-to-r hover:from-accent/10 hover:to-transparent cursor-pointer transition-all group flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-black/40 border border-white/10 flex items-center justify-center group-hover:scale-110 group-hover:border-accent/50 transition-all shadow-inner">
                          <Search size={16} className="text-white/40 group-hover:text-accent transition-colors" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-white/90 text-sm group-hover:text-white transition-colors">{queryObj.title}</h3>
                          <p className="text-[10px] text-white/40 font-mono mt-1 group-hover:text-accent/60 line-clamp-1 transition-colors">
                            google.com/search?q={queryObj.searchStr}
                          </p>
                        </div>
                      </div>
                      <ChevronRight size={18} className="text-white/20 group-hover:text-accent group-hover:translate-x-1 transition-all shrink-0" />
                    </div>
                  ))
                )}
                
                {/* Search Hint */}
                {!isSearching && internetQueries.length > 0 && (
                  <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-xl flex items-start gap-3 mt-4">
                    <Star size={16} className="text-blue-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-blue-300/80 leading-relaxed">
                      These smart queries are automatically injected with your preferences (<strong className="text-blue-400">{preferences.class} {preferences.board}</strong>) to find highly targeted free PDFs online. Click to search.
                    </p>
                  </div>
                )}
              </div>
            </div>

          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
