import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Sparkles, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import ParticleText from '../components/ParticleText';

export default function Splash() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // 2.5 second splash timer with progress animation
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 4;
      });
    }, 100);

    const timer = setTimeout(() => {
      if (currentUser) {
        navigate('/dashboard', { replace: true });
      } else {
        navigate('/login', { replace: true });
      }
    }, 2600);

    return () => {
      clearInterval(interval);
      clearTimeout(timer);
    };
  }, [currentUser, navigate]);

  const handleSkip = () => {
    if (currentUser) {
      navigate('/dashboard', { replace: true });
    } else {
      navigate('/login', { replace: true });
    }
  };

  return (
    <div 
      onClick={handleSkip}
      className="min-h-screen w-full bg-[#09090f] text-slate-100 flex flex-col items-center justify-center relative overflow-hidden cursor-pointer select-none"
    >
      {/* Background Ambient Radial Glows */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-purple-600/15 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-2/3 left-1/3 w-[450px] h-[300px] bg-indigo-600/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Main Container */}
      <div className="relative z-10 flex flex-col items-center text-center px-4 max-w-lg w-full">
        
        {/* Animated Brand Badge */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6 }}
          className="mb-4 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/25 text-purple-300 text-xs font-semibold backdrop-blur-md shadow-[0_0_20px_rgba(139,92,246,0.2)]"
        >
          <Sparkles size={14} className="text-purple-400" />
          <span>Student AI</span>
          <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />
        </motion.div>

        {/* Animated Logo Icon */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-purple-600 via-purple-500 to-indigo-600 p-0.5 shadow-[0_0_35px_rgba(139,92,246,0.4)] mb-6 flex items-center justify-center"
        >
          <div className="w-full h-full bg-[#09090f]/60 rounded-2xl flex items-center justify-center backdrop-blur-sm">
            <Sparkles size={30} className="text-white" />
          </div>
        </motion.div>

        {/* Particle / Title Display */}
        <motion.h1 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="text-4xl sm:text-5xl font-black tracking-tight text-white font-display mb-2"
        >
          Student <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-violet-300 to-indigo-400">AI</span>
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.4 }}
          className="text-sm sm:text-base text-slate-400 font-medium mb-8"
        >
          Your AI Study Companion
        </motion.p>

        {/* Progress Loading Bar */}
        <div className="w-48 h-1 bg-white/[0.08] rounded-full overflow-hidden mb-4">
          <motion.div 
            className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full shadow-[0_0_10px_rgba(139,92,246,0.8)]"
            style={{ width: `${progress}%` }}
            transition={{ ease: 'linear' }}
          />
        </div>

        <motion.span 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="text-[11px] text-slate-500 flex items-center gap-1"
        >
          <span>Initializing workspace</span>
          <span className="animate-pulse">...</span>
        </motion.span>
      </div>
    </div>
  );
}
