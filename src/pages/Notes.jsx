import React, { useState } from 'react';
import { Upload, Search, FileText, Star, Download, Folder, Cloud } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Notes() {
  const [searchQuery, setSearchQuery] = useState('');
  
  // Dummy data for visual representation until Firebase is linked
  const subjects = ['Mathematics', 'Physics', 'Computer Science', 'Literature'];
  const notes = [
    { id: 1, title: 'Calculus Ch-1', subject: 'Mathematics', date: '2023-10-12', size: '2.4 MB', isFavorite: true },
    { id: 2, title: 'Quantum Mechanics', subject: 'Physics', date: '2023-10-15', size: '4.1 MB', isFavorite: false },
    { id: 3, title: 'Data Structures', subject: 'Computer Science', date: '2023-10-18', size: '1.8 MB', isFavorite: true },
    { id: 4, title: 'Shakespeare Analysis', subject: 'Literature', date: '2023-10-20', size: '3.2 MB', isFavorite: false }
  ];

  return (
    <div className="page-container pb-24">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold gradient-text">My Notes</h1>
          <p className="text-gray-400 text-sm">Organize and access your study materials</p>
        </div>
        <button className="bg-gradient-primary p-3 rounded-full hover:opacity-90 transition-opacity">
          <Upload size={20} className="text-white" />
        </button>
      </div>

      <div className="glass-card rounded-2xl p-2 flex items-center gap-2 mb-8">
        <Search size={20} className="text-gray-400 ml-2" />
        <input 
          type="text"
          placeholder="Search notes by title or subject..."
          className="bg-transparent border-none outline-none flex-1 p-2 text-sm text-white"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="mb-8">
        <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
          <Folder size={20} className="text-primary" /> Subjects
        </h2>
        <div className="grid grid-cols-2 gap-4">
          {subjects.map((sub, idx) => (
            <motion.div 
              whileHover={{ scale: 1.02 }}
              key={idx} 
              className="glass-card p-4 rounded-2xl flex flex-col items-center justify-center text-center gap-2 cursor-pointer"
            >
              <div className="bg-primary/20 p-3 rounded-full">
                <Folder size={24} className="text-primary" />
              </div>
              <span className="text-sm font-semibold">{sub}</span>
            </motion.div>
          ))}
        </div>
      </div>

      <div>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <FileText size={20} className="text-primary" /> Recent Notes
          </h2>
          <div className="flex gap-2">
            <span className="flex items-center gap-1 text-xs text-gray-400 bg-white/5 px-2 py-1 rounded-full">
              <Cloud size={12} /> Synced
            </span>
          </div>
        </div>
        
        <div className="space-y-3">
          {notes.filter(n => n.title.toLowerCase().includes(searchQuery.toLowerCase())).map((note) => (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={note.id} 
              className="glass-card p-4 rounded-xl flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="bg-secondary/20 p-2 rounded-lg">
                  <FileText size={20} className="text-secondary" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm">{note.title}</h3>
                  <p className="text-xs text-gray-400">{note.subject} • {note.size}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button>
                  <Star size={18} className={note.isFavorite ? "text-yellow-400 fill-yellow-400" : "text-gray-400"} />
                </button>
                <button className="bg-white/10 p-2 rounded-lg hover:bg-white/20 transition-colors">
                  <Download size={16} className="text-white" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
