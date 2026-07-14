import React, { useState, useEffect } from 'react';
import { BookOpen, Search, FileText, Trash2, Edit2, Download, Image as ImageIcon, ExternalLink, Filter, MoreVertical, X, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabaseClient';
import { getDocuments, deleteDocument, updateDocument } from '../services/documentService';
import DocumentUpload from '../components/DocumentUpload';
import toast from 'react-hot-toast';

export default function Books() {
  const { currentUser } = useAuth();
  
  const [userPdfs, setUserPdfs] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  
  // Editing state
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  
  // Filter state
  const [activeFilter, setActiveFilter] = useState('All');

  const fetchDocs = async () => {
    if (!currentUser) return;
    try {
      const data = await getDocuments(currentUser.id);
      setUserPdfs(data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load documents');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!currentUser) return;
    fetchDocs();
    
    const subscription = supabase.channel('books_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'documents', filter: `user_id=eq.${currentUser.id}` }, fetchDocs)
      .subscribe();
      
    return () => {
      subscription.unsubscribe();
    };
  }, [currentUser]);

  const handleDelete = async (e, id, storagePath) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this document?")) return;
    
    try {
      // The storagePath in DB is 'documents/userId/...'.
      // We need to pass the bucket path which is 'userId/...'
      const bucketPath = storagePath ? storagePath.replace('documents/', '') : null;
      await deleteDocument(id, bucketPath);
      toast.success('Document deleted');
    } catch (error) {
      console.error(error);
      toast.error(error.message || 'Failed to delete');
    }
  };

  const handleStartEdit = (e, doc) => {
    e.stopPropagation();
    setEditingId(doc.id);
    setEditName(doc.name);
  };

  const handleSaveEdit = async (e, id) => {
    e.stopPropagation();
    if (!editName.trim()) return;
    try {
      await updateDocument(id, { name: editName });
      setEditingId(null);
      toast.success('Renamed successfully');
    } catch (error) {
      toast.error('Failed to rename');
    }
  };

  const filteredDocs = userPdfs.filter(doc => {
    const q = searchQuery.toLowerCase();
    const matchesQuery = (doc.name || '').toLowerCase().includes(q) || (doc.extracted_text || '').toLowerCase().includes(q);
    if (!matchesQuery) return false;
    
    if (activeFilter === 'PDFs') return doc.file_type === 'application/pdf';
    if (activeFilter === 'Images') return doc.file_type?.includes('image');
    
    return true;
  });

  return (
    <div className="flex flex-col h-full relative max-w-6xl mx-auto w-full pt-8 px-4 md:px-8 pb-12 overflow-y-auto scrollbar-hide">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-textPrimary tracking-tight">Library</h1>
          <p className="text-textSecondary text-sm mt-1">Manage your study materials and documents.</p>
        </div>

        <div className="relative w-full md:w-80">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search size={16} className="text-textSecondary" />
          </div>
          <input 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search documents..."
            className="input-field pl-9 py-2 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full flex-1 min-h-0">
        
        {/* Left Column - Library Table */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              {['All', 'PDFs', 'Images'].map(filter => (
                <button 
                  key={filter}
                  onClick={() => setActiveFilter(filter)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    activeFilter === filter 
                      ? 'bg-primary/10 text-primary' 
                      : 'text-textSecondary hover:bg-gray-100'
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>
            <span className="text-xs font-medium text-textSecondary bg-gray-50 px-2 py-1 rounded-md border border-border">{filteredDocs.length} items</span>
          </div>

          <div className="glass-card overflow-hidden">
             <table className="w-full text-left text-sm">
               <thead className="bg-gray-50 border-b border-border">
                 <tr>
                   <th className="px-4 py-3 font-semibold text-textSecondary">Name</th>
                   <th className="px-4 py-3 font-semibold text-textSecondary w-24 hidden md:table-cell">Size</th>
                   <th className="px-4 py-3 font-semibold text-textSecondary w-32 hidden sm:table-cell">Date</th>
                   <th className="px-4 py-3 font-semibold text-textSecondary w-16 text-center">Actions</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-border">
                 {isLoading ? (
                   [1, 2, 3].map(i => (
                     <tr key={i} className="animate-pulse">
                       <td className="px-4 py-4">
                         <div className="flex items-center gap-3">
                           <div className="w-8 h-8 bg-gray-200 rounded"></div>
                           <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                         </div>
                       </td>
                       <td className="px-4 py-4 hidden md:table-cell"><div className="h-4 bg-gray-200 rounded w-full"></div></td>
                       <td className="px-4 py-4 hidden sm:table-cell"><div className="h-4 bg-gray-200 rounded w-full"></div></td>
                       <td className="px-4 py-4"></td>
                     </tr>
                   ))
                 ) : filteredDocs.length === 0 ? (
                   <tr>
                     <td colSpan={4} className="px-4 py-12 text-center">
                       <FileText size={32} className="mx-auto text-gray-300 mb-3" />
                       <p className="text-textSecondary font-medium">No documents found.</p>
                     </td>
                   </tr>
                 ) : (
                   filteredDocs.map(doc => (
                     <tr key={doc.id} className="hover:bg-gray-50 group transition-colors">
                       <td className="px-4 py-3">
                         <div className="flex items-center gap-3">
                           <div className={`w-8 h-8 rounded flex items-center justify-center shrink-0 ${doc.file_type?.includes('image') ? 'bg-purple-50 text-purple-600' : 'bg-red-50 text-red-600'}`}>
                             {doc.file_type?.includes('image') ? <ImageIcon size={16} /> : <FileText size={16} />}
                           </div>
                           
                           {editingId === doc.id ? (
                             <div className="flex items-center gap-2 flex-1">
                               <input 
                                 type="text" 
                                 value={editName} 
                                 onChange={(e) => setEditName(e.target.value)}
                                 className="input-field py-1 px-2 text-sm flex-1"
                                 autoFocus
                               />
                               <button onClick={(e) => handleSaveEdit(e, doc.id)} className="text-green-600 hover:bg-green-50 p-1 rounded"><Check size={16}/></button>
                               <button onClick={() => setEditingId(null)} className="text-textSecondary hover:bg-gray-100 p-1 rounded"><X size={16}/></button>
                             </div>
                           ) : (
                             <a href={doc.file_url} target="_blank" rel="noreferrer" className="font-medium text-textPrimary hover:text-primary transition-colors flex items-center gap-2 truncate">
                               {doc.name}
                               <ExternalLink size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                             </a>
                           )}
                         </div>
                       </td>
                       <td className="px-4 py-3 text-textSecondary hidden md:table-cell">
                         {doc.file_size ? (doc.file_size / 1024 / 1024).toFixed(1) + ' MB' : '-'}
                       </td>
                       <td className="px-4 py-3 text-textSecondary hidden sm:table-cell">
                         {new Date(doc.created_at).toLocaleDateString()}
                       </td>
                       <td className="px-4 py-3">
                         <div className="flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                           <button onClick={(e) => handleStartEdit(e, doc)} className="p-1.5 text-textSecondary hover:text-primary hover:bg-blue-50 rounded" title="Rename">
                             <Edit2 size={16} />
                           </button>
                           <button onClick={(e) => handleDelete(e, doc.id, doc.storage_path)} className="p-1.5 text-textSecondary hover:text-red-500 hover:bg-red-50 rounded" title="Delete">
                             <Trash2 size={16} />
                           </button>
                         </div>
                       </td>
                     </tr>
                   ))
                 )}
               </tbody>
             </table>
          </div>
        </div>

        {/* Right Column - Upload Zone */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <DocumentUpload onUploadSuccess={fetchDocs} />
        </div>
      </div>
    </div>
  );
}
