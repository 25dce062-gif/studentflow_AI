import React from 'react';
import { 
  Home, 
  Bot, 
  FileText, 
  BrainCircuit, 
  Calendar, 
  LogOut, 
  Settings, 
  BookOpen, 
  Sparkles, 
  Activity, 
  Layers, 
  Target 
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser, logout } = useAuth();

  const navItems = [
    { path: '/dashboard', icon: Home, label: 'Dashboard' },
    { path: '/library', icon: BookOpen, label: 'Library' },
    { path: '/ai', icon: Bot, label: 'AI Tutor', glow: true },
    { path: '/revision', icon: Layers, label: 'Revision Mode' },
    { path: '/mcq', icon: BrainCircuit, label: 'MCQ Generator' },
    { path: '/focus', icon: Target, label: 'Focus Mode' },
    { path: '/planner', icon: Calendar, label: 'Study Planner' },
    { path: '/analytics', icon: Activity, label: 'Analytics' },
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
    <div className="hidden md:flex flex-col w-64 h-screen bg-[#09090f]/90 backdrop-blur-2xl border-r border-white/[0.07] z-30 sticky top-0 transition-all duration-300">
      
      {/* Brand Header */}
      <div className="p-6 flex items-center justify-between border-b border-white/[0.05]">
        <div 
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-3 cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-600 via-purple-500 to-indigo-600 flex items-center justify-center shadow-[0_0_20px_rgba(139,92,246,0.4)] group-hover:scale-105 transition-transform duration-300">
            <Sparkles size={18} className="text-white" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-white flex items-center gap-1.5 font-display">
              Student <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-indigo-400">AI</span>
            </h1>
            <p className="text-[10px] text-slate-400 font-medium tracking-wide uppercase">Companion</p>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto scrollbar-hide">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all duration-200 group relative cursor-pointer ${
                isActive 
                  ? 'bg-purple-600/15 text-purple-200 font-semibold border border-purple-500/30 shadow-[0_0_20px_rgba(139,92,246,0.18)]'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] border border-transparent'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`p-1.5 rounded-lg transition-colors ${
                  isActive 
                    ? 'bg-purple-600/30 text-purple-300' 
                    : 'text-slate-400 group-hover:text-purple-300 group-hover:bg-white/[0.04]'
                }`}>
                  <Icon size={17} />
                </div>
                <span className="text-xs font-medium tracking-wide">{item.label}</span>
              </div>

              {item.glow && !isActive && (
                <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-md bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  AI
                </span>
              )}

              {isActive && (
                <motion.div 
                  layoutId="activeIndicator"
                  className="w-1.5 h-1.5 rounded-full bg-purple-400 shadow-[0_0_8px_#8b5cf6]"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* User Profile Card & Actions */}
      <div className="p-4 border-t border-white/[0.06] bg-[#09090f]/60 backdrop-blur-xl mt-auto space-y-3">
        <div 
          onClick={() => navigate('/profile')}
          className="flex items-center gap-3 px-3 py-2.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] hover:border-purple-500/30 cursor-pointer transition-all duration-200 group"
        >
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-600 p-[1.5px] shrink-0 shadow-[0_0_12px_rgba(139,92,246,0.3)] group-hover:scale-105 transition-transform">
            <div className="w-full h-full bg-[#09090f] rounded-full flex items-center justify-center text-purple-200 font-bold text-xs">
              {currentUser?.email ? currentUser.email.charAt(0).toUpperCase() : 'S'}
            </div>
          </div>
          <div className="flex-1 overflow-hidden text-left">
            <p className="text-xs font-semibold text-slate-200 truncate group-hover:text-purple-300 transition-colors">
              {currentUser?.email?.split('@')[0] || 'Student'}
            </p>
            <p className="text-[10px] text-slate-400 font-medium">Pro Scholar</p>
          </div>
        </div>
        
        <div className="flex gap-2">
          <button 
            onClick={() => navigate('/profile')}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-slate-400 hover:text-slate-200 bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] hover:border-white/10 transition-all text-xs font-medium cursor-pointer"
          >
            <Settings size={14} />
            <span>Settings</span>
          </button>
          <button 
            onClick={handleLogout}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition-all text-xs font-medium cursor-pointer"
          >
            <LogOut size={14} />
            <span>Logout</span>
          </button>
        </div>
      </div>

    </div>
  );
}
