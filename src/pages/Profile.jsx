import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { User, LogOut, Settings, Award, Clock, Target, Moon, Sun, Shield, BookOpen } from 'lucide-react';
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
    <div className="flex flex-col h-full relative max-w-4xl mx-auto w-full pt-8 px-4 md:px-8 pb-12 overflow-y-auto scrollbar-hide bg-white dark:bg-darkBg text-gray-900 dark:text-slate-100 transition-colors duration-200">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Profile & Settings</h1>
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">Manage your account preferences</p>
        </div>
      </div>

      {/* Profile Header */}
      <div className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder p-8 rounded-2xl mb-8 flex flex-col items-center text-center shadow-sm">
        <div className="w-24 h-24 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 p-1 mb-4 shadow-md">
          <div className="w-full h-full bg-white dark:bg-darkBg rounded-xl flex items-center justify-center overflow-hidden">
            {currentUser?.photoURL ? (
              <img src={currentUser.photoURL} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <User size={44} className="text-blue-600 dark:text-blue-400" />
            )}
          </div>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100">{currentUser?.displayName || currentUser?.user_metadata?.full_name || 'StudyFlow Scholar'}</h2>
        <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">{currentUser?.email || 'scholar@studyflow.ai'}</p>
        
        <div className="mt-4 px-4 py-1.5 bg-blue-50 dark:bg-blue-950/60 rounded-full text-xs font-bold flex items-center gap-2 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-800">
          <Award size={14} /> Level 12 Scholar • StudyFlow Pro
        </div>
      </div>

      {/* Stats */}
      <h3 className="text-lg font-bold mb-4 text-gray-900 dark:text-slate-100">Study Statistics</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
        <div className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder p-5 rounded-2xl flex items-center gap-4 shadow-sm">
          <div className="bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-800 w-12 h-12 rounded-xl flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
            <Clock size={22} />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-gray-900 dark:text-slate-100">124h</div>
            <div className="text-xs text-gray-500 dark:text-slate-400 font-bold uppercase tracking-wider">Total Study Time</div>
          </div>
        </div>
        
        <div className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder p-5 rounded-2xl flex items-center gap-4 shadow-sm">
          <div className="bg-green-50 dark:bg-green-950/60 border border-green-100 dark:border-green-800 w-12 h-12 rounded-xl flex items-center justify-center text-green-600 dark:text-green-400 shrink-0">
            <Target size={22} />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-gray-900 dark:text-slate-100">85%</div>
            <div className="text-xs text-gray-500 dark:text-slate-400 font-bold uppercase tracking-wider">Goals Completed</div>
          </div>
        </div>
      </div>

      {/* Settings Options */}
      <h3 className="text-lg font-bold mb-4 text-gray-900 dark:text-slate-100">Preferences</h3>
      <div className="space-y-3">
        {/* Dark Mode Toggle */}
        <button 
          onClick={toggleTheme}
          className="w-full bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder p-4 rounded-xl flex items-center justify-between hover:bg-gray-50 dark:hover:bg-darkSurfaceHover transition-all shadow-sm cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              {isDark ? <Moon size={20} /> : <Sun size={20} />}
            </div>
            <div className="text-left">
              <span className="font-bold text-gray-900 dark:text-slate-100 text-sm block">Dark Mode</span>
              <span className="text-xs text-gray-500 dark:text-slate-400">{isDark ? "Dark theme active" : "Light theme active"}</span>
            </div>
          </div>
          <div className={`w-12 h-7 rounded-full p-1 transition-colors ${isDark ? 'bg-blue-600' : 'bg-gray-300'}`}>
            <div className={`w-5 h-5 bg-white rounded-full transition-transform ${isDark ? 'translate-x-5' : 'translate-x-0'}`} />
          </div>
        </button>
        
        {/* Logout */}
        <button 
          onClick={handleLogout}
          className="w-full bg-white dark:bg-darkSurface border border-red-200 dark:border-red-900/50 p-4 rounded-xl flex items-center justify-between text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-all shadow-sm cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400">
              <LogOut size={20} />
            </div>
            <span className="font-bold text-sm">Log Out</span>
          </div>
        </button>
      </div>
    </div>
  );
}
