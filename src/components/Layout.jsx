import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Home, Bot, FileText, BrainCircuit, Calendar, Sparkles } from 'lucide-react';
import Sidebar from './Sidebar';

export default function Layout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { path: '/dashboard', icon: Home, label: 'Home' },
    { path: '/library', icon: FileText, label: 'Library' },
    { path: '/ai', icon: Bot, label: 'AI Chat' },
    { path: '/planner', icon: Calendar, label: 'Planner' },
  ];

  return (
    <div className="flex h-screen bg-background text-textPrimary overflow-hidden">
      {/* Desktop Sidebar */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden relative z-10">
        <main className="flex-1 overflow-y-auto scrollbar-hide relative pb-20 md:pb-0 bg-background">
          <div className="h-full relative z-10">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 px-4 pb-4 pt-2 bg-white border-t border-border">
        <div className="flex justify-between items-center px-2 py-2">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className="relative flex flex-col items-center justify-center w-14 h-12"
              >
                <div className="relative z-10 flex flex-col items-center">
                  <Icon 
                    size={20} 
                    strokeWidth={isActive ? 2.5 : 2} 
                    className={`${isActive ? 'text-primary' : 'text-textSecondary'} transition-colors`} 
                  />
                  <span className={`text-[10px] mt-1 font-medium transition-colors ${isActive ? 'text-primary' : 'text-textSecondary'}`}>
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
