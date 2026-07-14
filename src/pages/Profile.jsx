import React from 'react';
import { useAuth } from '../context/AuthContext';
import { User, LogOut, Settings, Award, Clock, Target, Moon, Sun } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Profile() {
  const { currentUser, logout } = useAuth();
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
    <div className="page-container pb-24">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold gradient-text">Profile</h1>
        <button className="p-2 glass-card rounded-full hover:bg-white/10">
          <Settings size={20} className="text-gray-400" />
        </button>
      </div>

      {/* Profile Header */}
      <div className="glass-card p-6 rounded-3xl mb-8 flex flex-col items-center text-center">
        <div className="w-24 h-24 rounded-full bg-gradient-primary p-1 mb-4">
          <div className="w-full h-full bg-slate-900 rounded-full flex items-center justify-center overflow-hidden">
            {currentUser?.photoURL ? (
              <img src={currentUser.photoURL} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <User size={40} className="text-primary" />
            )}
          </div>
        </div>
        <h2 className="text-xl font-bold">{currentUser?.displayName || 'Student'}</h2>
        <p className="text-gray-400 text-sm">{currentUser?.email || 'student@example.com'}</p>
        
        <div className="mt-4 inline-block px-4 py-1 bg-white/10 rounded-full text-xs font-semibold flex items-center gap-2 text-yellow-400 border border-yellow-400/20">
          <Award size={14} /> Level 12 Scholar
        </div>
      </div>

      {/* Stats */}
      <h3 className="font-bold mb-4">Study Statistics</h3>
      <div className="grid grid-cols-2 gap-4 mb-8">
        <div className="glass-card p-4 rounded-2xl flex flex-col gap-2">
          <div className="bg-primary/20 w-8 h-8 rounded-lg flex items-center justify-center">
            <Clock size={16} className="text-primary" />
          </div>
          <div>
            <div className="text-xl font-bold">124h</div>
            <div className="text-xs text-gray-400">Total Study Hours</div>
          </div>
        </div>
        <div className="glass-card p-4 rounded-2xl flex flex-col gap-2">
          <div className="bg-secondary/20 w-8 h-8 rounded-lg flex items-center justify-center">
            <Target size={16} className="text-secondary" />
          </div>
          <div>
            <div className="text-xl font-bold">85%</div>
            <div className="text-xs text-gray-400">Goals Completed</div>
          </div>
        </div>
      </div>

      {/* Settings Options */}
      <div className="space-y-3">
        <button className="w-full glass-card p-4 rounded-xl flex items-center justify-between hover:bg-white/5 transition-colors">
          <div className="flex items-center gap-3">
            <Moon size={20} className="text-primary" />
            <span>Dark Mode</span>
          </div>
          <div className="w-10 h-6 bg-primary rounded-full relative">
            <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full"></div>
          </div>
        </button>
        
        <button 
          onClick={handleLogout}
          className="w-full glass-card p-4 rounded-xl flex items-center justify-between text-red-400 hover:bg-red-500/10 transition-colors border border-red-500/20"
        >
          <div className="flex items-center gap-3">
            <LogOut size={20} />
            <span className="font-semibold">Log Out</span>
          </div>
        </button>
      </div>
    </div>
  );
}
