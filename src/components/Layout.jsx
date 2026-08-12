import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Home, Bot, BookOpen, Layers, Target, Activity } from 'lucide-react';
import Sidebar from './Sidebar';
import { motion } from 'framer-motion';

export default function Layout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();

  const mobileNavItems = [
    { path: '/dashboard', icon: Home, label: 'Home' },
    { path: '/library', icon: BookOpen, label: 'Library' },
    { path: '/ai', icon: Bot, label: 'AI Tutor' },
    { path: '/revision', icon: Layers, label: 'Revision' },
    { path: '/focus', icon: Target, label: 'Focus' },
  ];

  return (
    <div className="flex h-screen bg-[#09090f] text-slate-100 overflow-hidden selection:bg-purple-500/30 selection:text-purple-200">
      
      {/* Desktop Sidebar */}
      <Sidebar />

      {/* Main Content Area with Ambient Lighting */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden relative z-10">
        
        {/* Subtle Ambient Background Mesh */}
        <div className="absolute top-0 left-1/4 w-[500px] h-[300px] bg-purple-600/10 rounded-full blur-[120px] pointer-events-none -z-0" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[300px] bg-indigo-600/10 rounded-full blur-[120px] pointer-events-none -z-0" />

        <main className="flex-1 overflow-y-auto scrollbar-hide relative pb-20 md:pb-0 bg-transparent">
          <div className="h-full relative z-10">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Glass Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 px-3 pb-3 pt-2 bg-[#09090f]/85 backdrop-blur-xl border-t border-white/[0.08]">
        <div className="flex justify-around items-center px-1 py-1">
          {mobileNavItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className="relative flex flex-col items-center justify-center w-14 h-12 rounded-xl transition-all cursor-pointer group"
              >
                <div className="relative z-10 flex flex-col items-center">
                  <div className={`p-1 rounded-lg transition-colors ${
                    isActive 
                      ? 'text-purple-400' 
                      : 'text-slate-400 group-hover:text-slate-200'
                  }`}>
                    <Icon 
                      size={19} 
                      strokeWidth={isActive ? 2.5 : 2} 
                    />
                  </div>
                  <span className={`text-[10px] mt-0.5 font-medium transition-colors ${
                    isActive 
                      ? 'text-purple-300 font-semibold' 
                      : 'text-slate-400'
                  }`}>
                    {item.label}
                  </span>
                </div>
                {isActive && (
                  <motion.div 
                    layoutId="mobileActive"
                    className="absolute inset-0 bg-purple-600/15 rounded-xl border border-purple-500/30"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

    </div>
  );
}
