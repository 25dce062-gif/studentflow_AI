import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, Square, RefreshCcw, Coffee, Target, Trophy, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabaseClient';
import toast from 'react-hot-toast';

export default function FocusMode() {
  const { currentUser } = useAuth();
  
  // Timer settings (in seconds)
  const FOCUS_TIME = 25 * 60;
  const SHORT_BREAK = 5 * 60;
  
  const [timeLeft, setTimeLeft] = useState(FOCUS_TIME);
  const [isActive, setIsActive] = useState(false);
  const [mode, setMode] = useState('focus'); // 'focus' | 'break'
  
  // Stats
  const [sessionsCompleted, setSessionsCompleted] = useState(0);
  const [totalFocusTime, setTotalFocusTime] = useState(0);
  
  const timerRef = useRef(null);

  // Fetch past sessions
  useEffect(() => {
    if (!currentUser) return;
    const fetchStats = async () => {
      try {
        const { data, error } = await supabase
          .from('focus_sessions')
          .select('duration')
          .eq('user_id', currentUser.id)
          .order('created_at', { ascending: false });
          
        if (error) throw error;
        
        let totalTime = 0;
        let count = 0;
        data.forEach(session => {
          if (session.duration) {
             totalTime += session.duration;
             count++;
          }
        });
        setTotalFocusTime(totalTime);
        setSessionsCompleted(count);
      } catch (err) {
        console.error("Failed to fetch focus stats", err);
      }
    };
    fetchStats();
  }, [currentUser]);

  // Timer logic
  useEffect(() => {
    if (isActive && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (isActive && timeLeft === 0) {
      clearInterval(timerRef.current);
      handleSessionComplete();
    }
    
    return () => clearInterval(timerRef.current);
  }, [isActive, timeLeft]);

  const toggleTimer = () => {
    setIsActive(!isActive);
  };

  const resetTimer = () => {
    setIsActive(false);
    setTimeLeft(mode === 'focus' ? FOCUS_TIME : SHORT_BREAK);
  };

  const switchMode = (newMode) => {
    setIsActive(false);
    setMode(newMode);
    setTimeLeft(newMode === 'focus' ? FOCUS_TIME : SHORT_BREAK);
  };

  const handleSessionComplete = async () => {
    setIsActive(false);
    try {
      const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
      audio.play();
    } catch(e) {}

    if (mode === 'focus') {
      toast.success("Focus session complete! Take a break.");
      if (currentUser) {
        try {
          const { error } = await supabase
            .from('focus_sessions')
            .insert({
              user_id: currentUser.id,
              duration: FOCUS_TIME
            });
            
          if (error) throw error;
          
          setSessionsCompleted(prev => prev + 1);
          setTotalFocusTime(prev => prev + FOCUS_TIME);
        } catch(e) {
          console.error("Failed to save session", e);
        }
      }
      switchMode('break');
    } else {
      toast.success("Break over! Back to work.");
      switchMode('focus');
    }
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const progress = mode === 'focus' 
    ? ((FOCUS_TIME - timeLeft) / FOCUS_TIME) * 100 
    : ((SHORT_BREAK - timeLeft) / SHORT_BREAK) * 100;

  return (
    <div className="flex flex-col h-full relative max-w-5xl mx-auto w-full pt-8 px-4 md:px-8 pb-12 overflow-y-auto scrollbar-hide bg-white dark:bg-darkBg text-gray-900 dark:text-slate-100 transition-colors duration-200">
      
      <div className="relative z-10 flex flex-col md:flex-row items-start md:items-end justify-between gap-6 mb-10">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <div className="p-2 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-800">
              <Target size={24} />
            </div>
            Focus Mode
          </h1>
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-2 ml-1">Deep work. Zero distractions.</p>
        </div>
      </div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 w-full flex-1 min-h-0">
        
        {/* Main Timer Section */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <div className={`bg-white dark:bg-darkSurface border rounded-2xl p-8 md:p-12 flex flex-col items-center justify-center relative overflow-hidden flex-1 min-h-[500px] shadow-sm transition-colors duration-500 ${mode === 'focus' ? 'border-gray-200 dark:border-darkBorder' : 'border-green-200 dark:border-green-800'}`}>
             
             {/* Progress Circle Ring */}
             <div className="relative w-72 h-72 md:w-80 md:h-80 flex items-center justify-center mb-10">
                <svg className="absolute inset-0 w-full h-full -rotate-90">
                  <circle 
                    cx="50%" cy="50%" r="48%" 
                    className="stroke-gray-100 dark:stroke-slate-800 fill-transparent" 
                    strokeWidth="4" 
                  />
                  <motion.circle 
                    cx="50%" cy="50%" r="48%" 
                    className={`fill-transparent transition-colors duration-500 ${mode === 'focus' ? 'stroke-blue-600 dark:stroke-blue-500' : 'stroke-green-500 dark:stroke-green-400'}`} 
                    strokeWidth="4" 
                    strokeLinecap="round"
                    strokeDasharray="300%"
                    initial={{ strokeDashoffset: "300%" }}
                    animate={{ strokeDashoffset: `${300 - (progress * 3)}%` }}
                    transition={{ duration: 1, ease: "linear" }}
                  />
                </svg>
                
                <div className="text-center z-10">
                   <h2 className="text-6xl md:text-7xl font-bold tracking-tight mb-2 text-gray-900 dark:text-slate-100" style={{ fontVariantNumeric: 'tabular-nums' }}>
                     {formatTime(timeLeft)}
                   </h2>
                   <p className={`text-sm font-bold tracking-widest uppercase ${mode === 'focus' ? 'text-blue-600 dark:text-blue-400' : 'text-green-500 dark:text-green-400'}`}>
                     {mode === 'focus' ? 'Deep Work' : 'Short Break'}
                   </p>
                </div>
             </div>

             {/* Mode Switcher */}
             <div className="flex bg-gray-100 dark:bg-darkBg border border-gray-200 dark:border-darkBorder rounded-full p-1 mb-10">
                <button 
                  onClick={() => switchMode('focus')} 
                  className={`px-6 py-2 rounded-full text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${mode === 'focus' ? 'bg-white dark:bg-darkSurface text-blue-600 dark:text-blue-400 shadow-sm border border-gray-200 dark:border-darkBorder' : 'text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'}`}
                >
                  <Zap size={16} /> Focus
                </button>
                <button 
                  onClick={() => switchMode('break')} 
                  className={`px-6 py-2 rounded-full text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${mode === 'break' ? 'bg-white dark:bg-darkSurface text-green-600 dark:text-green-400 shadow-sm border border-gray-200 dark:border-darkBorder' : 'text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'}`}
                >
                  <Coffee size={16} /> Break
                </button>
             </div>

             {/* Controls */}
             <div className="flex items-center gap-6">
                <button 
                  onClick={resetTimer}
                  className="w-14 h-14 rounded-full bg-white dark:bg-darkBg border border-gray-200 dark:border-darkBorder flex items-center justify-center text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-darkSurfaceHover hover:text-gray-900 dark:hover:text-white transition-all shadow-sm cursor-pointer"
                  title="Reset Timer"
                >
                  <RefreshCcw size={20} />
                </button>
                <button 
                  onClick={toggleTimer}
                  className={`w-20 h-20 rounded-full flex items-center justify-center text-white shadow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer ${isActive ? 'bg-red-500 hover:bg-red-600' : 'bg-blue-600 hover:bg-blue-700'}`}
                  title={isActive ? "Pause" : "Start"}
                >
                  {isActive ? <Pause size={32} /> : <Play size={32} className="ml-1" />}
                </button>
                <button 
                  onClick={handleSessionComplete}
                  className="w-14 h-14 rounded-full bg-white dark:bg-darkBg border border-gray-200 dark:border-darkBorder flex items-center justify-center text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-darkSurfaceHover hover:text-gray-900 dark:hover:text-white transition-all shadow-sm cursor-pointer"
                  title="Complete Session"
                >
                  <Square size={18} />
                </button>
             </div>
          </div>
        </div>

        {/* Right Column - Stats */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder rounded-2xl p-6 flex flex-col shadow-sm">
            <h3 className="text-lg font-bold mb-6 flex items-center gap-2 text-gray-900 dark:text-slate-100">
              <Trophy size={20} className="text-blue-600 dark:text-blue-400" /> Session Analytics
            </h3>
            
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-gray-50 dark:bg-darkBg border border-gray-200 dark:border-darkBorder rounded-xl p-4 text-center">
                <p className="text-3xl font-extrabold text-gray-900 dark:text-slate-100 mb-1">{sessionsCompleted}</p>
                <p className="text-[10px] text-gray-500 dark:text-slate-400 uppercase tracking-wider font-bold">Sessions</p>
              </div>
              <div className="bg-gray-50 dark:bg-darkBg border border-gray-200 dark:border-darkBorder rounded-xl p-4 text-center">
                <p className="text-3xl font-extrabold text-gray-900 dark:text-slate-100 mb-1">{(totalFocusTime / 3600).toFixed(1)}</p>
                <p className="text-[10px] text-gray-500 dark:text-slate-400 uppercase tracking-wider font-bold">Hours Focused</p>
              </div>
            </div>

            <div className="mt-auto">
              <p className="text-sm text-gray-600 dark:text-slate-300 bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/60 p-4 rounded-xl leading-relaxed">
                <strong className="text-blue-600 dark:text-blue-400 block mb-1">Pro Tip:</strong> 
                The Pomodoro technique (25m focus, 5m break) helps maintain mental agility and prevents burnout. Stay hydrated during breaks!
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
