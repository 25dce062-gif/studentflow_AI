import React from 'react';
import { Home, Bot, FileText, BrainCircuit, Calendar, LogOut, Settings, BookOpen, Search } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser, logout } = useAuth();

  const navItems = [
    { path: '/dashboard', icon: Home, label: 'Dashboard' },
    { path: '/search', icon: Search, label: 'Resource Finder' },
    { path: '/library', icon: BookOpen, label: 'Library' },
    { path: '/ai', icon: Bot, label: 'AI Assistant' },
    { path: '/revision', icon: FileText, label: 'Revision Mode' },
    { path: '/mcq', icon: BrainCircuit, label: 'MCQ Generator' },
    { path: '/focus', icon: Calendar, label: 'Focus Mode' },
    { path: '/analytics', icon: BrainCircuit, label: 'Analytics' },
  ];

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Failed to log out', error);
    }
  };

  return (
    <div className="hidden md:flex flex-col w-64 h-screen glass-card border-l-0 border-t-0 border-b-0 rounded-none z-10 sticky top-0">
      <div className="p-6">
        <h1 className="text-2xl font-display font-bold text-white flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-primary to-accent flex items-center justify-center shadow-[0_0_15px_rgba(59,130,246,0.5)]">
            <span className="text-white text-lg font-bold">S</span>
          </div>
          StudyFlow<span className="text-primary">.ai</span>
        </h1>
      </div>

      <nav className="flex-1 px-4 space-y-2 overflow-y-auto scrollbar-hide mt-4 relative z-10">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-500 relative group ${
                isActive 
                  ? 'text-white' 
                  : 'text-white/60 hover:text-white hover:bg-white/5 hover:shadow-[0_0_20px_rgba(251,146,60,0.15)]'
              }`}
            >
              {isActive && (
                <motion.div 
                  layoutId="sidebar-active"
                  className="absolute inset-0 bg-primary/10 rounded-xl border border-primary/40 shadow-[inset_0_0_20px_rgba(251,146,60,0.2)]"
                  initial={false}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
              <Icon size={20} className={`relative z-10 ${isActive ? 'text-primary drop-shadow-[0_0_10px_rgba(251,146,60,0.8)]' : 'group-hover:text-primary transition-colors'}`} />
              <span className="font-medium text-sm relative z-10 tracking-wide">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/5 mt-auto">
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-black/20 border border-white/5 mb-2 cursor-pointer hover:bg-white/5 transition-colors">
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-secondary to-primary flex items-center justify-center text-white font-bold text-lg shadow-[0_0_10px_rgba(139,92,246,0.3)]">
            {currentUser?.email ? currentUser.email.charAt(0).toUpperCase() : 'U'}
          </div>
          <div className="flex-1 overflow-hidden">
            <p className="text-sm font-medium text-white truncate">{currentUser?.email || 'User'}</p>
            <p className="text-xs text-white/50">Pro Plan</p>
          </div>
        </div>
        
        <div className="flex gap-2">
          <button 
            onClick={() => navigate('/profile')}
            className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-white/60 hover:text-white hover:bg-white/5 transition-colors text-sm"
          >
            <Settings size={16} />
            <span>Settings</span>
          </button>
          <button 
            onClick={handleLogout}
            className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-red-400/80 hover:text-red-400 hover:bg-red-400/10 transition-colors text-sm"
          >
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </div>
  );
}
