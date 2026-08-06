import React from 'react';
import { Home, Bot, FileText, BrainCircuit, Calendar, LogOut, Settings, BookOpen, Search, Palette, Sun, Moon, Sparkles } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const navItems = [
    { path: '/dashboard', icon: Home, label: 'Dashboard' },
    { path: '/library', icon: BookOpen, label: 'Library' },
    { path: '/ai', icon: Bot, label: 'AI Assistant' },
    { path: '/image-studio', icon: Palette, label: 'AI Image Studio', highlight: true },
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
    <div className="hidden md:flex flex-col w-64 h-screen bg-surface dark:bg-darkSurface border-r border-border dark:border-darkBorder z-10 sticky top-0 transition-colors duration-200">
      <div className="p-6 flex items-center justify-between">
        <h1 className="text-xl font-display font-bold text-textPrimary dark:text-slate-100 flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center shadow-sm">
            <span className="text-white text-sm font-bold">S</span>
          </div>
          StudyFlow
        </h1>

        {/* Dark Mode Toggle Button */}
        <button
          onClick={toggleTheme}
          aria-label="Toggle dark mode"
          className="p-2 rounded-xl text-textSecondary dark:text-slate-400 hover:text-textPrimary dark:hover:text-white hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          {isDark ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} className="text-slate-600" />}
        </button>
      </div>

      <nav className="flex-1 px-4 space-y-1 overflow-y-auto scrollbar-hide mt-1">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-all group ${
                isActive 
                  ? item.highlight
                    ? 'bg-orange-50 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 font-semibold shadow-sm'
                    : 'bg-blue-50 dark:bg-blue-950/50 text-primary dark:text-blue-400 font-semibold shadow-sm'
                  : 'text-textSecondary dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-800/80 hover:text-textPrimary dark:hover:text-slate-200'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon 
                  size={18} 
                  className={
                    isActive 
                      ? item.highlight 
                        ? 'text-orange-600 dark:text-orange-400' 
                        : 'text-primary dark:text-blue-400' 
                      : item.highlight
                        ? 'text-orange-500 group-hover:scale-110 transition-transform'
                        : 'text-textSecondary dark:text-slate-400 group-hover:text-textPrimary dark:group-hover:text-white'
                  } 
                />
                <span className="text-sm">{item.label}</span>
              </div>
              {item.highlight && !isActive && (
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-orange-100 dark:bg-orange-950/70 text-orange-600 dark:text-orange-300">
                  New
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-border dark:border-darkBorder mt-auto">
        <div 
          onClick={() => navigate('/profile')}
          className="flex items-center gap-3 px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-850 dark:bg-darkSurfaceHover border border-border dark:border-darkBorder mb-3 cursor-pointer hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
        >
          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white font-bold text-sm shadow-sm">
            {currentUser?.email ? currentUser.email.charAt(0).toUpperCase() : 'U'}
          </div>
          <div className="flex-1 overflow-hidden text-left">
            <p className="text-sm font-medium text-textPrimary dark:text-slate-200 truncate">{currentUser?.email || 'User'}</p>
            <p className="text-xs text-textSecondary dark:text-slate-400">Pro Student</p>
          </div>
        </div>
        
        <div className="flex gap-2">
          <button 
            onClick={() => navigate('/profile')}
            className="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-textSecondary dark:text-slate-400 hover:text-textPrimary dark:hover:text-white hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors text-xs font-semibold"
          >
            <Settings size={15} />
            <span>Settings</span>
          </button>
          <button 
            onClick={handleLogout}
            className="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors text-xs font-semibold"
          >
            <LogOut size={15} />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </div>
  );
}
