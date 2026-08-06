import React, { useState } from 'react';
import { Upload, Search, FileText, Star, Download, Folder, Cloud } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Notes() {
  const [searchQuery, setSearchQuery] = useState('');
  
  // Dummy data for visual representation
  const subjects = ['Mathematics', 'Physics', 'Computer Science', 'Literature'];
  const [notes, setNotes] = useState([
    { id: 1, title: 'Calculus Ch-1', subject: 'Mathematics', date: '2025-10-12', size: '2.4 MB', isFavorite: true },
    { id: 2, title: 'Quantum Mechanics', subject: 'Physics', date: '2025-10-15', size: '4.1 MB', isFavorite: false },
    { id: 3, title: 'Data Structures', subject: 'Computer Science', date: '2025-10-18', size: '1.8 MB', isFavorite: true },
    { id: 4, title: 'Shakespeare Analysis', subject: 'Literature', date: '2025-10-20', size: '3.2 MB', isFavorite: false }
  ]);

  const toggleFavorite = (id) => {
    setNotes(prev => prev.map(n => n.id === id ? { ...n, isFavorite: !n.isFavorite } : n));
  };

  return (
    <div className="flex flex-col h-full relative max-w-6xl mx-auto w-full pt-8 px-4 md:px-8 pb-12 overflow-y-auto scrollbar-hide bg-white dark:bg-darkBg text-gray-900 dark:text-slate-100 transition-colors duration-200">
      
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <div className="p-2 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-800">
              <FileText size={24} />
            </div>
            My Notes
          </h1>
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">Organize and access your study materials</p>
        </div>
        <button className="bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-xl shadow-sm transition-colors cursor-pointer flex items-center gap-2 text-sm font-bold">
          <Upload size={18} />
          <span className="hidden sm:inline">Upload Notes</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder rounded-2xl p-2 flex items-center gap-3 mb-8 shadow-sm">
        <Search size={20} className="text-gray-400 dark:text-slate-500 ml-2" />
        <input 
          type="text"
          placeholder="Search notes by title or subject..."
          className="bg-transparent border-none outline-none flex-1 p-2 text-sm text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Subjects Section */}
      <div className="mb-8">
        <h2 className="text-lg font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-slate-100">
          <Folder size={20} className="text-blue-600 dark:text-blue-400" /> Subjects
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {subjects.map((sub, idx) => (
            <motion.div 
              whileHover={{ y: -2 }}
              key={idx} 
              className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder p-5 rounded-2xl flex flex-col items-center justify-center text-center gap-3 cursor-pointer shadow-sm hover:border-blue-200 dark:hover:border-blue-800 transition-all"
            >
              <div className="bg-blue-50 dark:bg-blue-950/60 p-3.5 rounded-xl border border-blue-100 dark:border-blue-800 text-blue-600 dark:text-blue-400">
                <Folder size={24} />
              </div>
              <span className="text-sm font-bold text-gray-900 dark:text-slate-100">{sub}</span>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Recent Notes Section */}
      <div>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold flex items-center gap-2 text-gray-900 dark:text-slate-100">
            <FileText size={20} className="text-blue-600 dark:text-blue-400" /> Recent Notes
          </h2>
          <span className="flex items-center gap-1.5 text-xs text-green-600 dark:text-green-400 font-bold bg-green-50 dark:bg-green-950/40 border border-green-100 dark:border-green-900/60 px-3 py-1 rounded-full">
            <Cloud size={13} /> Synced to Supabase
          </span>
        </div>
        
        <div className="space-y-3">
          {notes.filter(n => n.title.toLowerCase().includes(searchQuery.toLowerCase()) || n.subject.toLowerCase().includes(searchQuery.toLowerCase())).map((note) => (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={note.id} 
              className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder p-4 rounded-xl flex items-center justify-between shadow-sm hover:border-blue-200 dark:hover:border-blue-800 transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-800 p-2.5 rounded-xl text-blue-600 dark:text-blue-400">
                  <FileText size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-gray-900 dark:text-slate-100">{note.title}</h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400">{note.subject} • {note.size} • {note.date}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => toggleFavorite(note.id)}
                  className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-darkSurfaceHover transition-colors cursor-pointer"
                >
                  <Star size={18} className={note.isFavorite ? "text-yellow-400 fill-yellow-400" : "text-gray-400 dark:text-slate-500"} />
                </button>
                <button className="bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-200 p-2 rounded-lg transition-colors cursor-pointer">
                  <Download size={16} />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
