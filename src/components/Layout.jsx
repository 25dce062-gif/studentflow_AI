import React, { Suspense } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Home, Bot, FileText, BrainCircuit, Calendar, Sparkles } from 'lucide-react';
import Sidebar from './Sidebar';
import { motion, AnimatePresence } from 'framer-motion';
import { Canvas } from '@react-three/fiber';
import { Sparkles as DreiSparkles } from '@react-three/drei';

const GlobalCinematicBackground = () => (
  <div className="absolute inset-0 z-0 bg-[#030610] pointer-events-none overflow-hidden">
    <Canvas dpr={[1, 1.5]} gl={{ antialias: false }} camera={{ position: [0, 0, 5], fov: 50 }}>
      <fog attach="fog" args={['#030610', 5, 25]} />
      <ambientLight intensity={0.5} color="#1e3a8a" />
      <Suspense fallback={null}>
        {/* Foreground embers */}
        <DreiSparkles count={30} scale={15} size={2} speed={0.4} opacity={0.3} color="#fb923c" />
        {/* Floating ash */}
        <DreiSparkles count={50} scale={20} size={1} speed={0.1} opacity={0.1} color="#000000" />
        {/* Ambient magical dust */}
        <DreiSparkles count={80} scale={25} size={1.5} speed={0.2} opacity={0.15} color="#60a5fa" />
      </Suspense>
    </Canvas>
    {/* Very subtle radial glow in the center to mimic volumetric light */}
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary/5 rounded-full blur-[120px] pointer-events-none mix-blend-screen"></div>
  </div>
);

export default function Layout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { path: '/dashboard', icon: Home, label: 'Home' },
    { path: '/summarizer', icon: FileText, label: 'Summarizer' },
    { path: '/ai', icon: Bot, label: 'AI Tutor' },
    { path: '/mcq', icon: BrainCircuit, label: 'MCQs' },
    { path: '/planner', icon: Calendar, label: 'Planner' },
  ];

  return (
    <div className="flex h-screen bg-[#030610] text-white overflow-hidden relative">
      <GlobalCinematicBackground />

      {/* Desktop Sidebar */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden relative z-10">
        <main className="flex-1 overflow-y-auto scrollbar-hide relative pb-20 md:pb-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, filter: 'blur(10px)', scale: 0.98 }}
              animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }}
              exit={{ opacity: 0, filter: 'blur(10px)', scale: 1.02 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="h-full relative z-10"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 px-4 pb-4 pt-2 bg-gradient-to-t from-background via-background to-transparent">
        <div className="glass-card flex justify-between items-center px-2 py-2 rounded-2xl shadow-[0_-10px_40px_rgba(0,0,0,0.3)]">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className="relative flex flex-col items-center justify-center w-14 h-12"
              >
                {isActive && (
                  <motion.div 
                    layoutId="mobile-nav-active"
                    className="absolute inset-0 bg-primary/20 rounded-xl"
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
                <div className="relative z-10 flex flex-col items-center">
                  <Icon 
                    size={20} 
                    strokeWidth={isActive ? 2.5 : 2} 
                    className={`${isActive ? 'text-primary drop-shadow-[0_0_8px_rgba(59,130,246,0.8)]' : 'text-white/60'} transition-colors`} 
                  />
                  {isActive && item.path === '/ai' && (
                    <Sparkles size={8} className="absolute -top-1 -right-2 text-accent animate-pulse" />
                  )}
                  <span className={`text-[9px] mt-1 font-medium transition-colors ${isActive ? 'text-white' : 'text-white/60'}`}>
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
