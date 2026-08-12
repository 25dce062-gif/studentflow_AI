import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';
import { BookOpen, Upload, Trash2, FileText, Search, Loader2, MoreVertical, Edit2, Download, Sparkles, Layers, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { uploadDocument } from '../services/documentService';

// Helper to format bytes
const formatBytes = (bytes) => {
  if (!bytes || bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

class LibraryErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error("Library page error caught:", error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center p-8 bg-[#09090f] text-slate-100 font-sans">
          <div className="max-w-md w-full glass-card p-8 rounded-2xl border-rose-500/30">
            <h2 className="text-xl font-bold mb-3 text-rose-400">Library Vault Encountered an Issue</h2>
            <p className="text-xs text-slate-400 mb-4">Error details:</p>
            <pre className="bg-black/50 p-4 rounded-xl text-xs font-mono overflow-auto mb-6 text-rose-300 border border-white/[0.08] max-h-60">
              {this.state.error?.stack || this.state.error?.message || String(this.state.error)}
            </pre>
            <button 
              onClick={() => window.location.reload()} 
              className="btn-primary w-full py-2.5"
            >
              Reload Library
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function Books() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  
  const [documents, setDocuments] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (currentUser) fetchDocuments();
  }, [currentUser]);

  const fetchDocuments = async () => {
    setIsLoading(true);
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
      toast.error("Failed to load documents.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || file.type !== 'application/pdf') {
      toast.error("Only PDF files are allowed.");
      return;
    }
    
    setIsUploading(true);
    setUploadProgress(10);
    setUploadStatus("Uploading PDF to Vector Vault...");

    try {
      await uploadDocument(
        file, 
        currentUser.id, 
        (progress) => setUploadProgress(progress),
        (status) => setUploadStatus(status)
      );

      setUploadProgress(100);
      setUploadStatus("Indexed & Ready");
      toast.success("Document successfully indexed!");
      
      await fetchDocuments();
    } catch (error) {
      console.error("Upload error:", error);
      toast.error(error.message || "Failed to process document.");
    } finally {
      setTimeout(() => {
        setIsUploading(false);
        setUploadProgress(0);
        setUploadStatus('');
      }, 1500);
    }
  };

  const handleDelete = async (e, id, filePath) => {
    e.stopPropagation();
    try {
      if (filePath) await supabase.storage.from('pdfs').remove([filePath]);
      await supabase.from('documents').delete().eq('id', id);
      toast.success("Document removed.");
      setDocuments(documents.filter(doc => doc.id !== id));
    } catch (error) {
      console.error("Delete error:", error);
      toast.error("Failed to delete document.");
    }
  };

  const filteredDocs = documents.filter(doc => {
    const search = searchQuery.toLowerCase();
    const dateStr = new Date(doc.created_at).toLocaleDateString().toLowerCase();
    return doc.name.toLowerCase().includes(search) || dateStr.includes(search);
  });
  
  const [activeMenuId, setActiveMenuId] = useState(null);

  return (
    <div className="flex flex-col h-full bg-[#09090f] font-sans text-slate-100 w-full max-w-[1600px] mx-auto px-4 sm:px-8 py-8 overflow-y-auto scrollbar-hide">
      
      {/* Header Area */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-8">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs font-semibold mb-2">
            <Sparkles size={13} className="text-purple-400" />
            <span>RAG Document Store</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white font-display flex items-center gap-3">
            <BookOpen className="text-purple-400" size={32} /> Library Vault
          </h1>
          <p className="text-slate-400 font-medium text-sm mt-1 max-w-lg">
            Upload textbooks, slides, and syllabus notes. AI semantically indexes and unlocks instant search & tutoring.
          </p>
        </div>
        
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
            <input 
              type="text" 
              placeholder="Search library..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field py-2.5 pl-10 text-xs"
            />
          </div>
          
          <input 
            type="file" 
            accept="application/pdf" 
            className="hidden" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
          />
          
          <button 
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="shrink-0 btn-primary py-2.5 px-5 text-xs font-semibold"
          >
            {isUploading ? <Loader2 className="animate-spin" size={16} /> : <Upload size={16} />}
            <span>Upload PDF</span>
          </button>
        </div>
      </div>

      {/* Uploading State Overlay Card */}
      <AnimatePresence>
        {isUploading && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }} 
            animate={{ opacity: 1, y: 0 }} 
            exit={{ opacity: 0, scale: 0.95 }}
            className="w-full glass-card border-purple-500/40 p-6 mb-8 flex items-center gap-5 shadow-[0_0_30px_rgba(139,92,246,0.2)]"
          >
            <div className="w-12 h-12 bg-purple-500/20 border border-purple-500/30 rounded-2xl flex items-center justify-center text-purple-400 shadow-sm shrink-0">
              <Sparkles className="animate-pulse" size={24} />
            </div>
            <div className="flex-1">
              <div className="flex justify-between items-end mb-2">
                <h3 className="font-bold text-sm text-white">{uploadStatus}</h3>
                <span className="text-xs font-bold text-purple-400">{uploadProgress}%</span>
              </div>
              <div className="w-full h-2 bg-white/[0.06] rounded-full overflow-hidden">
                <motion.div 
                  className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full" 
                  initial={{ width: 0 }} 
                  animate={{ width: `${uploadProgress}%` }} 
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Document Grid */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="animate-spin text-purple-400" size={36} />
        </div>
      ) : filteredDocs.length === 0 ? (
        <div className="glass-card flex flex-col items-center justify-center py-20 text-center max-w-lg mx-auto w-full">
          <div className="w-16 h-16 bg-purple-500/15 border border-purple-500/25 rounded-3xl flex items-center justify-center text-purple-400 mb-4 shadow-[0_0_20px_rgba(139,92,246,0.2)]">
            <BookOpen size={30} />
          </div>
          <h2 className="text-lg font-bold text-white mb-1">No documents in vault</h2>
          <p className="text-slate-400 text-xs max-w-xs mb-6">Upload a PDF textbook or lecture note to start your AI study session.</p>
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="btn-primary py-2.5 px-6 text-xs"
          >
            <Upload size={15} />
            <span>Upload Document</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-12">
          {filteredDocs.map((doc) => {
             return (
              <div 
                key={doc.id}
                onClick={() => navigate(`/workspace/${doc.id}`)}
                className="glass-card-hover p-5 rounded-2xl cursor-pointer flex flex-col group relative"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-11 h-11 rounded-2xl bg-purple-500/15 border border-purple-500/25 text-purple-400 flex items-center justify-center shrink-0 group-hover:scale-105 group-hover:bg-purple-500/25 group-hover:text-purple-300 transition-all">
                    <FileText size={22} />
                  </div>
                  
                  <div className="relative" onClick={(e) => e.stopPropagation()}>
                    <button 
                      onClick={() => setActiveMenuId(activeMenuId === doc.id ? null : doc.id)}
                      className="p-1.5 text-slate-400 hover:text-white hover:bg-white/[0.06] rounded-xl transition-colors"
                    >
                      <MoreVertical size={16} />
                    </button>
                    
                    {activeMenuId === doc.id && (
                      <div className="absolute right-0 mt-1 w-36 glass-panel border-white/[0.1] shadow-2xl py-1 z-50 rounded-xl overflow-hidden">
                        <button 
                          onClick={() => navigate(`/workspace/${doc.id}`)} 
                          className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.08] flex items-center gap-2"
                        >
                          <BookOpen size={13} className="text-purple-400"/> Open Study
                        </button>
                        <button 
                          onClick={(e) => { setActiveMenuId(null); handleDelete(e, doc.id, doc.file_path); }} 
                          className="w-full text-left px-3.5 py-2 text-xs font-medium text-rose-400 hover:bg-rose-500/15 flex items-center gap-2"
                        >
                          <Trash2 size={13}/> Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex-1">
                  <h3 className="font-bold text-white text-sm leading-snug line-clamp-2 mb-2 group-hover:text-purple-300 transition-colors">
                    {doc.name}
                  </h3>
                  
                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium pt-2 border-t border-white/[0.05]">
                    <span>{new Date(doc.created_at).toLocaleDateString()}</span>
                    <span className="px-2 py-0.5 rounded-md bg-white/[0.04] text-slate-300 border border-white/[0.06]">
                      {formatBytes(doc.file_size)}
                    </span>
                  </div>
                </div>
              </div>
             );
          })}
        </div>
      )}
    </div>
  );
}

export default function BooksWithErrorBoundary(props) {
  return (
    <LibraryErrorBoundary>
      <Books {...props} />
    </LibraryErrorBoundary>
  );
}
