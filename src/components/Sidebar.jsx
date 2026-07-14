import React from 'react';
import { Home, Bot, FileText, BrainCircuit, Calendar, LogOut, Settings, BookOpen, Search } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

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
    <div className="hidden md:flex flex-col w-64 h-screen bg-surface border-r border-border z-10 sticky top-0">
      <div className="p-6">
        <h1 className="text-xl font-display font-bold text-textPrimary flex items-center gap-2">
          <div className="w-7 h-7 rounded bg-primary flex items-center justify-center">
            <span className="text-white text-sm font-bold">S</span>
          </div>
          StudyFlow
        </h1>
      </div>

      <nav className="flex-1 px-4 space-y-1 overflow-y-auto scrollbar-hide mt-2">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors group ${
                isActive 
                  ? 'bg-blue-50 text-primary' 
                  : 'text-textSecondary hover:bg-gray-100 hover:text-textPrimary'
              }`}
            >
              <Icon size={18} className={isActive ? 'text-primary' : 'text-textSecondary group-hover:text-textPrimary'} />
              <span className="font-medium text-sm">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-border mt-auto">
        <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-gray-50 border border-border mb-3 cursor-pointer hover:bg-gray-100 transition-colors">
          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white font-bold text-sm">
            {currentUser?.email ? currentUser.email.charAt(0).toUpperCase() : 'U'}
          </div>
          <div className="flex-1 overflow-hidden text-left">
            <p className="text-sm font-medium text-textPrimary truncate">{currentUser?.email || 'User'}</p>
            <p className="text-xs text-textSecondary">Pro Plan</p>
          </div>
        </div>
        
        <div className="flex gap-2">
          <button 
            onClick={() => navigate('/profile')}
            className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-textSecondary hover:text-textPrimary hover:bg-gray-100 transition-colors text-sm font-medium"
          >
            <Settings size={16} />
            <span>Settings</span>
          </button>
          <button 
            onClick={handleLogout}
            className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-red-500 hover:bg-red-50 transition-colors text-sm font-medium"
          >
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </div>
  );
}
