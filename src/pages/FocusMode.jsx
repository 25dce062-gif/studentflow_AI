import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, Square, RefreshCcw, Coffee, Target, Trophy, Clock, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp, query, where, getDocs, orderBy } from 'firebase/firestore';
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
        const q = query(
          collection(db, 'focusSessions'), 
          where('userId', '==', currentUser.uid),
          orderBy('timestamp', 'desc')
        );
        const snapshot = await getDocs(q);
        
        let totalTime = 0;
        let count = 0;
        snapshot.docs.forEach(doc => {
          const data = doc.data();
          if (data.type === 'focus' && data.duration) {
             totalTime += data.duration;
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
    // Play sound notification
    try {
      const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
      audio.play();
    } catch(e) {}

    if (mode === 'focus') {
      toast.success("Focus session complete! Take a break.");
      // Save session
      if (currentUser) {
        try {
          await addDoc(collection(db, 'focusSessions'), {
            userId: currentUser.uid,
            type: 'focus',
            duration: FOCUS_TIME,
            timestamp: serverTimestamp()
          });
          setSessionsCompleted(prev => prev + 1);
          setTotalFocusTime(prev => prev + FOCUS_TIME);
        } catch(e) {
          console.error("Failed to save session", e);
        }
      }
      switchMode('break');
    } else {
      toast("Break over! Back to work.", { icon: '🎯' });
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
    <div className="flex flex-col h-full relative max-w-5xl mx-auto w-full pt-8 px-4 md:px-8 pb-12 overflow-y-auto scrollbar-hide">
      
      {/* Background glow */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className={`absolute top-[20%] left-[20%] w-[400px] h-[400px] rounded-full blur-[120px] transition-colors duration-1000 ${mode === 'focus' ? 'bg-primary/10' : 'bg-green-500/10'}`}></div>
      </div>

      <div className="relative z-10 flex flex-col md:flex-row items-start md:items-end justify-between gap-6 mb-10">
        <div>
          <h1 className="text-4xl font-display font-bold text-white tracking-tight flex items-center gap-3">
            <div className="p-3 bg-black/40 rounded-2xl border border-white/10 shadow-[0_0_20px_rgba(255,255,255,0.05)] backdrop-blur-md">
              <Target size={28} className="text-primary" />
            </div>
            Focus Mode
          </h1>
          <p className="text-white/50 text-sm mt-3 ml-2 font-medium">Deep work. Zero distractions.</p>
        </div>
      </div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 w-full flex-1 min-h-0">
        
        {/* Main Timer Section */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <div className="glass-card p-8 md:p-12 flex flex-col items-center justify-center relative overflow-hidden flex-1 min-h-[500px]">
             
             {/* Progress Circle Ring */}
             <div className="relative w-72 h-72 md:w-80 md:h-80 flex items-center justify-center mb-10">
                <svg className="absolute inset-0 w-full h-full -rotate-90">
                  <circle 
                    cx="50%" cy="50%" r="48%" 
                    className="stroke-white/5 fill-transparent" 
                    strokeWidth="4" 
                  />
                  <motion.circle 
                    cx="50%" cy="50%" r="48%" 
                    className={`fill-transparent transition-colors duration-1000 ${mode === 'focus' ? 'stroke-primary' : 'stroke-green-500'}`} 
                    strokeWidth="4" 
                    strokeLinecap="round"
                    strokeDasharray="300%"
                    initial={{ strokeDashoffset: "300%" }}
                    animate={{ strokeDashoffset: `${300 - (progress * 3)}%` }}
                    transition={{ duration: 1, ease: "linear" }}
                  />
                </svg>
                
                <div className="text-center z-10">
                   <h2 className="text-6xl md:text-7xl font-display font-bold text-white tracking-tighter mb-2" style={{ fontVariantNumeric: 'tabular-nums' }}>
                     {formatTime(timeLeft)}
                   </h2>
                   <p className={`text-sm font-medium tracking-widest uppercase ${mode === 'focus' ? 'text-primary' : 'text-green-400'}`}>
                     {mode === 'focus' ? 'Deep Work' : 'Short Break'}
                   </p>
                </div>
             </div>

             {/* Mode Switcher */}
             <div className="flex bg-black/40 backdrop-blur-md border border-white/10 rounded-full p-1 mb-10">
                <button 
                  onClick={() => switchMode('focus')} 
                  className={`px-6 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${mode === 'focus' ? 'bg-white/10 text-white shadow-md' : 'text-white/50 hover:text-white'}`}
                >
                  <Zap size={16} className={mode === 'focus' ? 'text-primary' : ''} /> Focus
                </button>
                <button 
                  onClick={() => switchMode('break')} 
                  className={`px-6 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${mode === 'break' ? 'bg-white/10 text-white shadow-md' : 'text-white/50 hover:text-white'}`}
                >
                  <Coffee size={16} className={mode === 'break' ? 'text-green-400' : ''} /> Break
                </button>
             </div>

             {/* Controls */}
             <div className="flex items-center gap-6">
                <button 
                  onClick={resetTimer}
                  className="w-14 h-14 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition-all shadow-lg"
                >
                  <RefreshCcw size={20} />
                </button>
                <button 
                  onClick={toggleTimer}
                  className={`w-20 h-20 rounded-full flex items-center justify-center text-white shadow-[0_0_30px_rgba(6,182,212,0.3)] transition-transform hover:scale-105 active:scale-95 ${isActive ? 'bg-red-500/80 hover:bg-red-500' : 'bg-primary hover:bg-primary/90'}`}
                >
                  {isActive ? <Pause size={32} /> : <Play size={32} className="ml-1" />}
                </button>
                <button 
                  onClick={handleSessionComplete}
                  className="w-14 h-14 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition-all shadow-lg"
                >
                  <Square size={18} />
                </button>
             </div>
          </div>
        </div>

        {/* Right Column - Stats */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className="glass-card p-6 flex flex-col">
            <h3 className="text-lg font-display font-semibold text-white mb-6 flex items-center gap-2">
              <Trophy size={20} className="text-accent" /> Session Analytics
            </h3>
            
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-black/40 border border-white/5 rounded-2xl p-4 text-center">
                <p className="text-3xl font-bold text-white mb-1">{sessionsCompleted}</p>
                <p className="text-xs text-white/50 uppercase tracking-wider font-medium">Sessions</p>
              </div>
              <div className="bg-black/40 border border-white/5 rounded-2xl p-4 text-center">
                <p className="text-3xl font-bold text-white mb-1">{(totalFocusTime / 3600).toFixed(1)}</p>
                <p className="text-xs text-white/50 uppercase tracking-wider font-medium">Hours Focused</p>
              </div>
            </div>

            <div className="mt-auto">
              <p className="text-sm text-white/70 bg-primary/10 border border-primary/20 p-4 rounded-xl leading-relaxed">
                <strong className="text-primary block mb-1">Pro Tip:</strong> 
                The Pomodoro technique (25m focus, 5m break) helps maintain mental agility and prevents burnout. Stay hydrated during breaks!
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
