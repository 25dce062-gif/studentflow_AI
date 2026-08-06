import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';
import { BookOpen, Upload, Trash2, FileText, Search, Loader2, MoreVertical, Edit2, Download, Sparkles } from 'lucide-react';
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
        <div className="min-h-screen flex flex-col items-center justify-center p-8 bg-red-50 text-red-800 font-sans">
          <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-lg border border-red-200">
            <h2 className="text-2xl font-bold mb-4 text-red-700">Library Page Crash</h2>
            <p className="text-sm font-semibold mb-2">Error Message:</p>
            <pre className="bg-red-50 p-4 rounded-xl text-xs font-mono overflow-auto mb-6 text-red-900 border border-red-100 max-h-60">
              {this.state.error?.stack || this.state.error?.message || String(this.state.error)}
            </pre>
            <button 
              onClick={() => window.location.reload()} 
              className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-4 rounded-xl transition-all"
            >
              Reload Page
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
    setUploadStatus("Uploading PDF...");

    try {
      await uploadDocument(
        file, 
        currentUser.id, 
        (progress) => setUploadProgress(progress),
        (status) => setUploadStatus(status)
      );

      setUploadProgress(100);
      setUploadStatus("Completed");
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
      }, 2000);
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
    <div className="flex flex-col h-full bg-white dark:bg-darkBg font-sans text-gray-900 dark:text-slate-100 w-full max-w-[1600px] mx-auto px-4 sm:px-8 py-8 overflow-y-auto scrollbar-hide transition-colors duration-200">
      
      {/* Header Area */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-10">
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight flex items-center gap-3">
            <BookOpen className="text-blue-600 dark:text-blue-400" size={32} /> Library Vault
          </h1>
          <p className="text-gray-500 dark:text-slate-400 font-medium mt-2 max-w-lg">
            Upload your study materials. AI automatically organizes, summarizes, and generates insights for your entire curriculum.
          </p>
        </div>
        
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500" size={18} />
            <input 
              type="text" 
              placeholder="Search library..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-gray-50 dark:bg-darkSurface border border-gray-200 dark:border-darkBorder rounded-xl py-2.5 pl-10 pr-4 text-sm font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:bg-white dark:focus:bg-darkBg focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none"
            />
          </div>
          <input type="file" accept="application/pdf" className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
          <button 
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="shrink-0 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 shadow-sm transition-all cursor-pointer"
          >
            {isUploading ? <Loader2 className="animate-spin" size={18} /> : <Upload size={18} />}
            Upload PDF
          </button>
        </div>
      </div>

      {/* Uploading State Overlay Card */}
      <AnimatePresence>
        {isUploading && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
            className="w-full bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/60 rounded-[20px] p-6 mb-8 flex items-center gap-6 shadow-sm"
          >
            <div className="w-12 h-12 bg-white dark:bg-darkSurface rounded-xl flex items-center justify-center text-blue-600 dark:text-blue-400 shadow-sm shrink-0">
              <Sparkles className="animate-pulse" size={24} />
            </div>
            <div className="flex-1">
              <div className="flex justify-between items-end mb-2">
                <h3 className="font-bold text-gray-900 dark:text-slate-100">{uploadStatus}</h3>
                <span className="text-xs font-bold text-blue-600 dark:text-blue-400">{uploadProgress}%</span>
              </div>
              <div className="w-full h-2 bg-blue-100 dark:bg-blue-900/50 rounded-full overflow-hidden">
                <motion.div className="h-full bg-blue-600 dark:bg-blue-500 rounded-full" initial={{ width: 0 }} animate={{ width: `${uploadProgress}%` }} />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Document Grid */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="animate-spin text-gray-300 dark:text-slate-600" size={40} />
        </div>
      ) : filteredDocs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-20 h-20 bg-gray-50 dark:bg-darkSurface rounded-full flex items-center justify-center text-gray-300 dark:text-slate-600 mb-4">
            <BookOpen size={40} />
          </div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-slate-100 mb-2">No documents found</h2>
          <p className="text-gray-500 dark:text-slate-400">Upload a PDF to start building your AI Workspace.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-12">
          {filteredDocs.map((doc) => {
             return (
              <div 
                key={doc.id}
                className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder rounded-xl p-4 shadow-sm hover:shadow-md cursor-pointer transition-all flex flex-col group relative"
                onClick={() => navigate(`/workspace/${doc.id}`)}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <FileText size={20} />
                  </div>
                  
                  <div className="relative" onClick={(e) => e.stopPropagation()}>
                    <button 
                      onClick={() => setActiveMenuId(activeMenuId === doc.id ? null : doc.id)}
                      className="p-1.5 text-gray-400 dark:text-slate-500 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-slate-800 rounded-md transition-colors"
                    >
                      <MoreVertical size={18} />
                    </button>
                    
                    {activeMenuId === doc.id && (
                      <div className="absolute right-0 mt-1 w-36 bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder rounded-lg shadow-lg py-1 z-50">
                        <button onClick={() => navigate(`/workspace/${doc.id}`)} className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 flex items-center gap-2">
                          <BookOpen size={14}/> Open
                        </button>
                        <button className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 flex items-center gap-2" onClick={() => toast.error("Rename coming soon")}>
                          <Edit2 size={14}/> Rename
                        </button>
                        <button className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 flex items-center gap-2" onClick={() => toast.error("Download coming soon")}>
                          <Download size={14}/> Download
                        </button>
                        <button 
                          onClick={(e) => { setActiveMenuId(null); handleDelete(e, doc.id, doc.file_path); }} 
                          className="w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center gap-2"
                        >
                          <Trash2 size={14}/> Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex-1">
                  <h3 className="font-bold text-gray-900 dark:text-slate-100 text-sm leading-tight line-clamp-2 mb-1">{doc.name}</h3>
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-slate-400 font-medium mt-auto pt-2">
                    <span>{new Date(doc.created_at).toLocaleDateString()}</span>
                    <span>{formatBytes(doc.file_size)}</span>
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
