import React, { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle2, XCircle, X, Image as ImageIcon, RefreshCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { uploadDocument } from '../services/documentService';
import { useAuth } from '../context/AuthContext';

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

export default function DocumentUpload({ onUploadSuccess }) {
  const { currentUser } = useAuth();
  const [uploadQueue, setUploadQueue] = useState([]);
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragActive(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragActive(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileInput = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(Array.from(e.target.files));
      e.target.value = ''; 
    }
  };

  const updateQueueItem = (id, updates) => {
    setUploadQueue(prev => prev.map(item => item.id === id ? { ...item, ...updates } : item));
  };

  const processFiles = (files) => {
    if (!currentUser) return;
    
    const validFiles = [];
    
    files.forEach(file => {
      if (!['application/pdf', 'image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        console.error(`Invalid file type: ${file.name}`);
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        console.error(`${file.name} is too large. Max 50MB.`);
        return;
      }
      
      const id = Date.now().toString() + Math.random().toString(36).substring(7);
      validFiles.push({ id, file, name: file.name, type: file.type });
    });

    if (validFiles.length === 0) return;

    const initialQueueItems = validFiles.map(vf => ({
      id: vf.id,
      name: vf.name,
      type: vf.type,
      file: vf.file,
      progress: 0,
      status: 'starting', 
      statusText: 'Starting...',
      errorMsg: '',
      isCancelled: false
    }));

    setUploadQueue(prev => [...initialQueueItems, ...prev]);

    validFiles.forEach(vf => performUpload(vf));
  };

  const performUpload = async (queueItem) => {
    const { id, file, name, type } = queueItem;
    try {
      let isCancelled = false;
      
      const handleProgress = (progress) => {
        setUploadQueue(prev => {
          const item = prev.find(i => i.id === id);
          if (item?.isCancelled) isCancelled = true;
          return prev.map(i => i.id === id ? { ...i, progress } : i);
        });
      };
      
      const handleStatus = (statusText) => {
        updateQueueItem(id, { statusText });
      };

      if (isCancelled) return;

      updateQueueItem(id, { status: 'uploading' });
      
      await uploadDocument(file, currentUser.id, handleProgress, handleStatus);

      updateQueueItem(id, { status: 'success', statusText: 'Upload completed', progress: 100 });
      
      if (onUploadSuccess) onUploadSuccess();
      
      // Auto remove success after a few seconds
      setTimeout(() => {
        setUploadQueue(prev => prev.filter(item => item.id !== id));
      }, 5000);

    } catch (error) {
      console.error(`Upload error for ${name}:`, error);
      updateQueueItem(id, { 
        status: 'error', 
        statusText: 'Error',
        errorMsg: error.message || 'An unknown error occurred' 
      });
    }
  };

  const removeOrCancelQueueItem = (id) => {
    updateQueueItem(id, { isCancelled: true });
    setUploadQueue(prev => prev.filter(item => item.id !== id));
  };

  const retryUpload = (id) => {
    const item = uploadQueue.find(i => i.id === id);
    if (item) {
      updateQueueItem(id, { status: 'starting', errorMsg: '', isCancelled: false, progress: 0 });
      performUpload(item);
    }
  };

  return (
    <div className="flex flex-col gap-4 w-full">
      {/* Upload Zone */}
      <div 
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`bg-white border-2 border-dashed transition-all duration-200 rounded-xl p-8 flex flex-col items-center text-center ${isDragActive ? 'border-primary bg-blue-50/50' : 'border-border hover:bg-gray-50'}`}
      >
        <div className={`w-14 h-14 rounded-full flex items-center justify-center mb-4 transition-all duration-200 ${isDragActive ? 'bg-primary text-white' : 'bg-gray-100 text-textSecondary'}`}>
          <Upload size={24} />
        </div>
        
        <h3 className="text-lg font-semibold text-textPrimary mb-1">{isDragActive ? 'Drop files here!' : 'Click or drag files to upload'}</h3>
        <p className="text-sm text-textSecondary mb-6">Support for PDF and Images. Max 50MB per file.</p>
        
        <label className="cursor-pointer">
          <input type="file" accept=".pdf,image/jpeg,image/png,image/webp" multiple className="hidden" onChange={handleFileInput} ref={fileInputRef} />
          <div className="btn-secondary flex items-center gap-2 py-2 px-4 shadow-none">
            <Upload size={16} /> Select Files
          </div>
        </label>
      </div>
      
      {/* Realtime Upload Progress Queue */}
      <AnimatePresence>
        {uploadQueue.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="flex flex-col gap-2"
          >
            {uploadQueue.map(item => (
              <motion.div 
                key={item.id}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white border border-border rounded-lg p-3 shadow-sm overflow-hidden relative flex items-center justify-between gap-3"
              >
                 {/* Progress Background */}
                 {item.status !== 'error' && (
                   <div 
                     className="absolute top-0 left-0 bottom-0 bg-blue-50 transition-all duration-300 ease-out z-0"
                     style={{ width: `${item.progress}%` }}
                   />
                 )}

                 <div className="relative z-10 flex items-center gap-3 overflow-hidden flex-1">
                    <div className={`w-8 h-8 rounded bg-white flex items-center justify-center shrink-0 border border-border ${item.status === 'error' ? 'text-red-500' : 'text-primary'}`}>
                      {item.type.includes('image') ? <ImageIcon size={14} /> : <FileText size={14} />}
                    </div>
                    <div className="overflow-hidden flex-1">
                      <p className="text-sm font-medium text-textPrimary truncate">{item.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        {item.status === 'uploading' && <p className="text-[11px] text-textSecondary">{item.statusText} {Math.round(item.progress)}%</p>}
                        {item.status === 'success' && <p className="text-[11px] text-green-600 font-medium">Success - {item.statusText}</p>}
                        {item.status === 'error' && <p className="text-[11px] text-red-500 font-medium truncate">{item.errorMsg}</p>}
                      </div>
                    </div>
                 </div>

                 {/* Status Actions */}
                 <div className="relative z-10 shrink-0 flex items-center gap-2">
                    {item.status === 'uploading' || item.status === 'starting' ? (
                      <>
                        <div className="w-4 h-4 border-2 border-border border-t-primary rounded-full animate-spin" />
                        <button onClick={() => removeOrCancelQueueItem(item.id)} className="text-textSecondary hover:text-red-500 transition-colors ml-2" title="Cancel">
                          <X size={16} />
                        </button>
                      </>
                    ) : item.status === 'success' ? (
                      <CheckCircle2 size={18} className="text-green-500" />
                    ) : (
                      <>
                        <button onClick={() => retryUpload(item.id)} className="text-textSecondary hover:text-primary transition-colors" title="Retry">
                          <RefreshCcw size={16} />
                        </button>
                        <button onClick={() => removeOrCancelQueueItem(item.id)} className="text-textSecondary hover:text-textPrimary" title="Dismiss">
                          <XCircle size={16} />
                        </button>
                      </>
                    )}
                 </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
