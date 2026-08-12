import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, Square, RefreshCcw, Coffee, Target, Trophy, Zap, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabaseClient';
import toast from 'react-hot-toast';

export default function FocusMode() {
  const { currentUser } = useAuth();
  
  const FOCUS_TIME = 25 * 60;
  const SHORT_BREAK = 5 * 60;
  
  const [timeLeft, setTimeLeft] = useState(FOCUS_TIME);
  const [isActive, setIsActive] = useState(false);
  const [mode, setMode] = useState('focus'); // 'focus' | 'break'
  
  const [sessionsCompleted, setSessionsCompleted] = useState(0);
  const [totalFocusTime, setTotalFocusTime] = useState(0);
  
  const timerRef = useRef(null);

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
      toast.success("Focus block completed! Take a 5 min break.");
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
      toast.success("Break over! Back into the flow.");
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
    <div className="flex flex-col h-full relative max-w-5xl mx-auto w-full pt-8 px-4 md:px-8 pb-12 overflow-y-auto scrollbar-hide bg-[#09090f] text-slate-100">
      
      <div className="relative z-10 flex flex-col md:flex-row items-start md:items-end justify-between gap-6 mb-8">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs font-semibold mb-2">
            <Sparkles size={13} className="text-purple-400" />
            <span>Deep Work State</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white font-display flex items-center gap-3">
            <div className="p-2 bg-purple-500/15 border border-purple-500/25 rounded-2xl text-purple-400">
              <Target size={24} />
            </div>
            Focus Mode
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">Deep, uninterrupted study flow with Pomodoro rhythm.</p>
        </div>
      </div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 w-full flex-1 min-h-0">
        
        {/* Main Timer Section */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <div className={`glass-card rounded-3xl p-8 md:p-12 flex flex-col items-center justify-center relative overflow-hidden flex-1 min-h-[480px] shadow-[0_0_40px_rgba(0,0,0,0.5)] transition-all ${
            mode === 'focus' ? 'border-purple-500/30' : 'border-emerald-500/30'
          }`}>
             
             {/* Progress Circle Ring */}
             <div className="relative w-64 h-64 md:w-72 md:h-72 flex items-center justify-center mb-8">
                <svg className="absolute inset-0 w-full h-full -rotate-90">
                  <circle 
                    cx="50%" cy="50%" r="46%" 
                    className="stroke-white/[0.05] fill-transparent" 
                    strokeWidth="5" 
                  />
                  <motion.circle 
                    cx="50%" cy="50%" r="46%" 
                    className={`fill-transparent transition-colors duration-500 ${
                      mode === 'focus' ? 'stroke-purple-500' : 'stroke-emerald-400'
                    }`} 
                    strokeWidth="5" 
                    strokeLinecap="round"
                    strokeDasharray="300%"
                    initial={{ strokeDashoffset: "300%" }}
                    animate={{ strokeDashoffset: `${300 - (progress * 3)}%` }}
                    transition={{ duration: 1, ease: "linear" }}
                  />
                </svg>
                
                <div className="text-center z-10">
                   <h2 className="text-5xl md:text-6xl font-black tracking-tight mb-2 text-white font-mono" style={{ fontVariantNumeric: 'tabular-nums' }}>
                     {formatTime(timeLeft)}
                   </h2>
                   <p className={`text-xs font-bold tracking-widest uppercase ${
                     mode === 'focus' ? 'text-purple-300' : 'text-emerald-300'
                   }`}>
                     {mode === 'focus' ? 'Deep Focus' : 'Recharge Break'}
                   </p>
                </div>
             </div>

             {/* Mode Switcher */}
             <div className="flex bg-white/[0.04] border border-white/[0.08] rounded-full p-1 mb-8">
                <button 
                  onClick={() => switchMode('focus')} 
                  className={`px-5 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                    mode === 'focus' 
                      ? 'bg-purple-600 text-white shadow-[0_0_15px_rgba(139,92,246,0.4)]' 
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Zap size={14} /> Focus
                </button>
                <button 
                  onClick={() => switchMode('break')} 
                  className={`px-5 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                    mode === 'break' 
                      ? 'bg-emerald-600 text-white shadow-[0_0_15px_rgba(16,185,129,0.4)]' 
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Coffee size={14} /> Break
                </button>
             </div>

             {/* Controls */}
             <div className="flex items-center gap-6">
                <button 
                  onClick={resetTimer}
                  className="w-12 h-12 rounded-full glass-card border-white/10 flex items-center justify-center text-slate-400 hover:text-white hover:border-purple-500/40 transition-all cursor-pointer"
                  title="Reset Timer"
                >
                  <RefreshCcw size={18} />
                </button>
                
                <button 
                  onClick={toggleTimer}
                  className={`w-18 h-18 rounded-full flex items-center justify-center text-white shadow-[0_0_30px_rgba(139,92,246,0.5)] hover:scale-105 active:scale-95 transition-all cursor-pointer ${
                    isActive 
                      ? 'bg-rose-600 shadow-[0_0_30px_rgba(244,63,94,0.5)]' 
                      : 'bg-gradient-to-r from-purple-600 to-indigo-600'
                  }`}
                  title={isActive ? "Pause" : "Start"}
                >
                  {isActive ? <Pause size={28} /> : <Play size={28} className="ml-1" />}
                </button>
                
                <button 
                  onClick={handleSessionComplete}
                  className="w-12 h-12 rounded-full glass-card border-white/10 flex items-center justify-center text-slate-400 hover:text-white hover:border-purple-500/40 transition-all cursor-pointer"
                  title="Complete Session"
                >
                  <Square size={16} />
                </button>
             </div>
          </div>
        </div>

        {/* Right Column - Stats */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className="glass-card rounded-3xl p-6 flex flex-col">
            <h3 className="text-sm font-bold mb-5 flex items-center gap-2 text-white font-display">
              <Trophy size={16} className="text-purple-400" /> Focus Analytics
            </h3>
            
            <div className="grid grid-cols-2 gap-3 mb-6">
              <div className="bg-white/[0.02] border border-white/[0.06] rounded-2xl p-4 text-center">
                <p className="text-2xl font-black text-white mb-0.5">{sessionsCompleted}</p>
                <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Sessions</p>
              </div>
              <div className="bg-white/[0.02] border border-white/[0.06] rounded-2xl p-4 text-center">
                <p className="text-2xl font-black text-purple-300 mb-0.5">{(totalFocusTime / 3600).toFixed(1)}</p>
                <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Hours Focused</p>
              </div>
            </div>

            <div className="mt-auto">
              <div className="text-xs text-slate-300 bg-purple-500/10 border border-purple-500/20 p-4 rounded-2xl leading-relaxed">
                <strong className="text-purple-300 block mb-1">Study Insight:</strong> 
                The 25-minute Pomodoro protocol prevents cognitive fatigue by giving the prefrontal cortex micro-recovery windows.
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
