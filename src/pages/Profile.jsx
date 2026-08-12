import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { User, LogOut, Settings, Award, Clock, Target, Moon, Sun, Shield, BookOpen, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Profile() {
  const { currentUser, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error("Failed to log out", error);
    }
  };

  return (
    <div className="flex flex-col h-full relative max-w-4xl mx-auto w-full pt-8 px-4 md:px-8 pb-12 overflow-y-auto scrollbar-hide bg-[#09090f] text-slate-100">
      <div className="flex justify-between items-center mb-8">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs font-semibold mb-2">
            <Sparkles size={13} className="text-purple-400" />
            <span>Account Center</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white font-display">Profile & Settings</h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">Manage credentials, preferences, and study profile.</p>
        </div>
      </div>

      {/* Profile Header */}
      <div className="glass-card p-8 rounded-3xl mb-8 flex flex-col items-center text-center shadow-[0_0_40px_rgba(0,0,0,0.4)]">
        <div className="w-24 h-24 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 p-1 mb-4 shadow-[0_0_25px_rgba(139,92,246,0.3)]">
          <div className="w-full h-full bg-[#0d0c18] rounded-xl flex items-center justify-center overflow-hidden">
            {currentUser?.photoURL ? (
              <img src={currentUser.photoURL} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <User size={44} className="text-purple-400" />
            )}
          </div>
        </div>
        <h2 className="text-2xl font-bold text-white font-display">{currentUser?.displayName || currentUser?.user_metadata?.full_name || 'Student AI Scholar'}</h2>
        <p className="text-slate-400 text-xs mt-1 font-mono">{currentUser?.email || 'scholar@studentai.app'}</p>
        
        <div className="mt-4 px-4 py-1.5 bg-purple-500/10 border border-purple-500/25 rounded-full text-xs font-bold flex items-center gap-2 text-purple-300">
          <Award size={14} className="text-purple-400" /> Student AI Pro Tier
        </div>
      </div>

      {/* Stats */}
      <h3 className="text-sm font-bold mb-3 text-white uppercase tracking-wider font-display">Study Activity</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
        <div className="glass-card p-5 rounded-2xl flex items-center gap-4">
          <div className="bg-purple-500/15 border border-purple-500/25 w-12 h-12 rounded-xl flex items-center justify-center text-purple-400 shrink-0">
            <Clock size={20} />
          </div>
          <div>
            <div className="text-2xl font-black text-white">124h</div>
            <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Study Time</div>
          </div>
        </div>
        
        <div className="glass-card p-5 rounded-2xl flex items-center gap-4">
          <div className="bg-emerald-500/15 border border-emerald-500/25 w-12 h-12 rounded-xl flex items-center justify-center text-emerald-400 shrink-0">
            <Target size={20} />
          </div>
          <div>
            <div className="text-2xl font-black text-white">85%</div>
            <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Goals Completed</div>
          </div>
        </div>
      </div>

      {/* Settings Options */}
      <h3 className="text-sm font-bold mb-3 text-white uppercase tracking-wider font-display">Preferences</h3>
      <div className="space-y-3">
        {/* Theme Status */}
        <div className="glass-card p-4 rounded-2xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-500/15 text-purple-400 border border-purple-500/20">
              <Moon size={18} />
            </div>
            <div className="text-left">
              <span className="font-bold text-white text-xs block">Dark Futuristic Mode</span>
              <span className="text-[11px] text-slate-400">High-contrast neon dark system default</span>
            </div>
          </div>
          <div className="px-3 py-1 bg-purple-500/20 text-purple-300 text-[10px] font-bold uppercase tracking-wider rounded-full border border-purple-500/30">
            Active
          </div>
        </div>
        
        {/* Logout */}
        <button 
          onClick={handleLogout}
          className="w-full glass-card border-rose-500/20 hover:border-rose-500/40 p-4 rounded-2xl flex items-center justify-between text-rose-400 hover:bg-rose-500/10 transition-all cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-rose-500/15 text-rose-400 border border-rose-500/25">
              <LogOut size={18} />
            </div>
            <span className="font-bold text-xs">Sign Out of Student AI</span>
          </div>
        </button>
      </div>
    </div>
  );
}
