import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Home, Bot, FileText, BrainCircuit, Calendar, Sparkles, Palette } from 'lucide-react';
import Sidebar from './Sidebar';

export default function Layout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { path: '/dashboard', icon: Home, label: 'Home' },
    { path: '/library', icon: FileText, label: 'Library' },
    { path: '/image-studio', icon: Palette, label: 'Studio', highlight: true },
    { path: '/ai', icon: Bot, label: 'AI Chat' },
    { path: '/revision', icon: Sparkles, label: 'Revision' },
  ];

  return (
    <div className="flex h-screen bg-background dark:bg-darkBg text-textPrimary dark:text-slate-100 overflow-hidden transition-colors duration-200">
      {/* Desktop Sidebar */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden relative z-10">
        <main className="flex-1 overflow-y-auto scrollbar-hide relative pb-20 md:pb-0 bg-background dark:bg-darkBg">
          <div className="h-full relative z-10">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 px-3 pb-3 pt-2 bg-white/90 dark:bg-darkSurface/90 backdrop-blur-md border-t border-border dark:border-darkBorder transition-colors">
        <div className="flex justify-around items-center px-1 py-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className="relative flex flex-col items-center justify-center w-14 h-12 rounded-xl transition-all"
              >
                <div className="relative z-10 flex flex-col items-center">
                  <Icon 
                    size={20} 
                    strokeWidth={isActive ? 2.5 : 2} 
                    className={`${
                      isActive 
                        ? item.highlight 
                          ? 'text-orange-500' 
                          : 'text-primary' 
                        : 'text-textSecondary dark:text-slate-400'
                    } transition-colors`} 
                  />
                  <span className={`text-[10px] mt-1 font-medium transition-colors ${
                    isActive 
                      ? item.highlight 
                        ? 'text-orange-500 font-bold' 
                        : 'text-primary font-bold' 
                      : 'text-textSecondary dark:text-slate-400'
                  }`}>
                    {item.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
