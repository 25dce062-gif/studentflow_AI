import React, { useState, useEffect } from 'react';
import { Calendar as CalendarIcon, CheckCircle, Circle, Play, Pause, RotateCcw, Plus, Trash2, Sparkles, Clock, Target, Settings2, Coffee, Zap, BookOpen } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase';
import { collection, addDoc, query, onSnapshot, deleteDoc, doc, updateDoc, where } from 'firebase/firestore';
import { generatePlannerSchedule } from '../services/ai';

export default function Planner() {
  const { currentUser } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [newTask, setNewTask] = useState('');
  
  // AI Timeline State
  const [aiSchedule, setAiSchedule] = useState(null);
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Advanced Timer State
  const [totalTime, setTotalTime] = useState(25 * 60);
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [timerMode, setTimerMode] = useState('pomodoro'); // pomodoro, focus, revision, custom
  const [customMinutes, setCustomMinutes] = useState('');

  // Fetch Tasks
  useEffect(() => {
    if (!currentUser) return;
    const q = query(collection(db, "planner"), where("userId", "==", currentUser.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const loadedTasks = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setTasks(loadedTasks.sort((a, b) => b.createdAt - a.createdAt));
    });
    return () => unsubscribe();
  }, [currentUser]);

  // Timer Logic
  useEffect(() => {
    let interval = null;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => setTimeLeft(t => t - 1), 1000);
    } else if (isActive && timeLeft === 0) {
      setIsActive(false);
      // Play sound effect (optional)
      try {
        const audio = new Audio('/complete.mp3');
        audio.play().catch(e => {});
      } catch (e) {}
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft]);

  const setTimerPreset = (minutes, mode) => {
    setTotalTime(minutes * 60);
    setTimeLeft(minutes * 60);
    setTimerMode(mode);
    setIsActive(false);
  };

  const setCustomTimer = (e) => {
    e.preventDefault();
    const mins = parseInt(customMinutes);
    if (!isNaN(mins) && mins > 0) {
      setTimerPreset(mins, 'custom');
      setCustomMinutes('');
    }
  };

  const toggleTimer = () => setIsActive(!isActive);
  const resetTimer = () => {
    setIsActive(false);
    setTimeLeft(totalTime);
  };

  const formatTime = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const progressPercentage = ((totalTime - timeLeft) / totalTime) * 100;
  const strokeDashoffset = 283 - (283 * progressPercentage) / 100; // 283 is approx circumference of r=45

  const addTask = async (e) => {
    e.preventDefault();
    if (!newTask.trim() || !currentUser) return;
    await addDoc(collection(db, "planner"), {
      userId: currentUser.uid,
      title: newTask.trim(),
      completed: false,
      createdAt: new Date()
    });
    setNewTask('');
  };

  const toggleTask = async (id, currentStatus) => {
    await updateDoc(doc(db, "planner", id), { completed: !currentStatus });
  };

  const deleteTask = async (id) => {
    await deleteDoc(doc(db, "planner", id));
  };

  const getAiSuggestions = async () => {
    if (tasks.length === 0) return;
    setIsAiLoading(true);
    try {
      const taskList = tasks.map(t => t.title).join(", ");
      const schedule = await generatePlannerSchedule(taskList);
      setAiSchedule(schedule);
    } catch (err) {
      console.error(err);
      alert("Failed to generate schedule.");
    } finally {
      setIsAiLoading(false);
    }
  };

  const taskProgress = tasks.length > 0 ? Math.round((tasks.filter(t => t.completed).length / tasks.length) * 100) : 0;

  return (
    <div className="flex flex-col h-full relative max-w-7xl mx-auto w-full pt-6 px-4 md:px-8 pb-10 overflow-y-auto scrollbar-hide">
      
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-white tracking-tight flex items-center gap-3">
          <div className="p-2 bg-primary/20 rounded-xl text-primary border border-primary/30 shadow-[0_0_15px_rgba(251,146,60,0.3)]">
            <CalendarIcon size={24} />
          </div>
          Study Planner
        </h1>
        <p className="text-white/50 text-sm mt-2 ml-1">Organize your time and let AI build your perfect timeline.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full flex-1 min-h-0">
        
        {/* LEFT COLUMN: Tasks & AI Timeline */}
        <div className="lg:col-span-7 flex flex-col gap-6 overflow-hidden">
          
          <div className="glass-card p-6 rounded-3xl border border-white/5 shadow-xl relative overflow-hidden flex flex-col h-1/2">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-display font-semibold text-white flex items-center gap-2">
                <Target size={20} className="text-primary" /> Today's Goals
              </h2>
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-white/60">{taskProgress}% Done</span>
                <div className="w-24 h-2 bg-black/40 rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${taskProgress}%` }}></div>
                </div>
              </div>
            </div>
            
            <form onSubmit={addTask} className="mb-6 flex gap-3 relative z-10">
              <input 
                type="text" 
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                placeholder="Add a new study goal..."
                className="input-field"
              />
              <button type="submit" disabled={!newTask.trim()} className="btn-primary flex items-center justify-center min-w-[50px]">
                <Plus size={20} />
              </button>
            </form>

            <div className="space-y-3 overflow-y-auto scrollbar-hide flex-1 pb-4 relative z-10 pr-2">
              <AnimatePresence>
                {tasks.map((task) => (
                  <motion.div 
                    key={task.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className={`p-4 rounded-2xl flex items-center gap-4 transition-all border ${
                      task.completed ? 'bg-white/5 border-transparent opacity-50' : 'bg-black/30 border-white/10 hover:border-primary/40'
                    }`}
                  >
                    <button onClick={() => toggleTask(task.id, task.completed)} className="focus:outline-none shrink-0 group">
                      {task.completed ? (
                        <CheckCircle className="text-green-400" size={24} />
                      ) : (
                        <Circle className="text-white/30 group-hover:text-primary transition-colors" size={24} />
                      )}
                    </button>
                    <span className={`flex-1 text-sm md:text-base ${task.completed ? 'line-through text-white/40' : 'text-white/90'}`}>
                      {task.title}
                    </span>
                    <button onClick={() => deleteTask(task.id)} className="text-white/20 hover:text-red-400 transition-colors p-2 rounded-lg hover:bg-red-400/10">
                      <Trash2 size={18} />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
              {tasks.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full text-white/30 min-h-[100px]">
                  <p className="text-sm">Your goal list is empty.</p>
                </div>
              )}
            </div>
          </div>

          {/* AI Timeline */}
          <div className="glass-card p-6 rounded-3xl border border-white/5 bg-gradient-to-br from-black/40 to-black/20 shadow-2xl relative overflow-hidden flex flex-col flex-1 min-h-[300px]">
             <div className="absolute top-0 right-0 w-64 h-64 bg-accent/5 rounded-full blur-[80px] -mr-20 -mt-20 pointer-events-none"></div>
             
             <div className="flex justify-between items-center mb-6 relative z-10">
              <h2 className="text-lg font-display font-semibold text-white flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center border border-accent/30">
                  <Sparkles size={16} className="text-accent" />
                </div>
                AI Timeline
              </h2>
              <button 
                onClick={getAiSuggestions}
                disabled={isAiLoading || tasks.length === 0}
                className="btn-primary py-2 px-4 text-sm"
              >
                {isAiLoading ? 'Generating...' : 'Generate Timeline'}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto scrollbar-hide relative z-10">
               {!aiSchedule && !isAiLoading && (
                 <div className="h-full flex flex-col items-center justify-center text-center opacity-50 p-4">
                    <CalendarIcon size={32} className="mb-3" />
                    <p className="text-sm">Click generate to let the AI organize your goals into a structured timeline.</p>
                 </div>
               )}

               {isAiLoading && (
                 <div className="h-full flex flex-col items-center justify-center">
                    <div className="flex gap-2">
                      <span className="w-3 h-3 rounded-full bg-accent animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-3 h-3 rounded-full bg-accent animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-3 h-3 rounded-full bg-accent animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                 </div>
               )}

               {aiSchedule && (
                 <div className="space-y-4">
                    {aiSchedule.schedule.map((event, i) => (
                      <div key={i} className="flex gap-4 items-start">
                        <div className="flex flex-col items-center">
                          <div className={`w-3 h-3 rounded-full mt-1.5 ${
                            event.type === 'break' ? 'bg-green-400 shadow-[0_0_10px_rgba(74,222,128,0.5)]' : 
                            event.type === 'revision' ? 'bg-secondary shadow-[0_0_10px_rgba(139,92,246,0.5)]' :
                            'bg-primary shadow-[0_0_10px_rgba(251,146,60,0.5)]'
                          }`}></div>
                          {i !== aiSchedule.schedule.length - 1 && (
                            <div className="w-0.5 h-full bg-white/10 mt-2 min-h-[40px]"></div>
                          )}
                        </div>
                        <div className="flex-1 bg-black/40 border border-white/10 p-4 rounded-2xl hover:border-white/20 transition-colors">
                          <div className="flex justify-between items-start mb-1">
                             <span className="text-xs font-mono text-accent">{event.timeSlot}</span>
                             <span className="text-xs bg-white/10 px-2 py-0.5 rounded-md text-white/70">{event.duration}</span>
                          </div>
                          <h4 className="font-semibold text-white mb-2">{event.task}</h4>
                          <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded-md ${
                            event.priority === 'High' ? 'bg-red-500/20 text-red-400' :
                            event.priority === 'Medium' ? 'bg-yellow-500/20 text-yellow-400' :
                            'bg-white/10 text-white/50'
                          }`}>
                            {event.priority} Priority
                          </span>
                        </div>
                      </div>
                    ))}
                    <div className="mt-6 p-4 rounded-2xl bg-accent/10 border border-accent/20 text-center">
                      <p className="text-sm text-accent italic">"{aiSchedule.dailyAdvice}"</p>
                    </div>
                 </div>
               )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Cinematic Timer */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className={`glass-card p-8 rounded-3xl text-center relative overflow-hidden border transition-all duration-1000 ${
            isActive && timerMode !== 'break' ? 'border-primary/50 shadow-[0_0_50px_rgba(251,146,60,0.15)]' : 'border-white/5 shadow-2xl'
          }`}>
            {/* Ambient Glow */}
            <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full blur-[100px] transition-colors duration-1000 ${
              isActive ? 'bg-primary/30' : 'bg-transparent'
            }`}></div>
            
            <h2 className="text-lg font-display font-semibold text-white mb-8 relative z-10 flex items-center justify-center gap-2">
              <Clock size={20} className="text-primary" /> Cinematic Timer
            </h2>

            {/* Circular Progress Timer */}
            <div className="relative w-64 h-64 mx-auto mb-8 flex items-center justify-center z-10">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                {/* Background Ring */}
                <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="4" />
                {/* Animated Progress Ring */}
                <circle 
                  cx="50" 
                  cy="50" 
                  r="45" 
                  fill="none" 
                  stroke={isActive ? "#fb923c" : "rgba(255,255,255,0.2)"}
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray="283"
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-1000 ease-linear"
                  style={{ filter: isActive ? 'drop-shadow(0 0 8px rgba(251,146,60,0.6))' : 'none' }}
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <div className={`text-5xl font-display font-bold tracking-tighter transition-colors ${isActive ? 'text-white' : 'text-white/80'}`}>
                  {formatTime(timeLeft)}
                </div>
                {timeLeft === 0 && (
                  <span className="text-sm font-medium text-green-400 mt-2 uppercase tracking-widest animate-pulse">Session Complete</span>
                )}
              </div>
            </div>

            {/* Controls */}
            <div className="flex justify-center gap-4 mb-10 relative z-10">
              <button 
                onClick={toggleTimer}
                disabled={timeLeft === 0}
                className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-all shadow-xl disabled:opacity-50 ${
                  isActive 
                    ? 'bg-white/10 text-white border border-white/20' 
                    : 'bg-gradient-to-br from-primary to-orange-600 text-white shadow-[0_0_20px_rgba(251,146,60,0.3)] hover:scale-105'
                }`}
              >
                {isActive ? <Pause fill="currentColor" size={28} /> : <Play fill="currentColor" size={28} className="ml-1" />}
              </button>
              <button 
                onClick={resetTimer}
                className="w-16 h-16 rounded-2xl bg-black/30 border border-white/10 text-white/60 flex items-center justify-center hover:bg-white/10 hover:text-white transition-colors"
                title="Reset Timer"
              >
                <RotateCcw size={24} />
              </button>
            </div>

            {/* Presets Grid */}
            <div className="grid grid-cols-2 gap-3 relative z-10">
              <button onClick={() => setTimerPreset(25, 'pomodoro')} className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1 transition-colors ${timerMode === 'pomodoro' ? 'bg-primary/20 border-primary/50 text-white' : 'bg-black/30 border-white/5 text-white/60 hover:bg-white/5'}`}>
                <Coffee size={16} /> <span className="text-xs font-medium">Pomodoro (25m)</span>
              </button>
              <button onClick={() => setTimerPreset(60, 'focus')} className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1 transition-colors ${timerMode === 'focus' ? 'bg-primary/20 border-primary/50 text-white' : 'bg-black/30 border-white/5 text-white/60 hover:bg-white/5'}`}>
                <Zap size={16} /> <span className="text-xs font-medium">Deep Focus (60m)</span>
              </button>
              <button onClick={() => setTimerPreset(15, 'revision')} className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1 transition-colors ${timerMode === 'revision' ? 'bg-primary/20 border-primary/50 text-white' : 'bg-black/30 border-white/5 text-white/60 hover:bg-white/5'}`}>
                <BookOpen size={16} /> <span className="text-xs font-medium">Revision (15m)</span>
              </button>
              
              {/* Custom Input */}
              <form onSubmit={setCustomTimer} className="relative flex items-stretch">
                <input 
                  type="number"
                  placeholder="Mins"
                  min="1"
                  max="999"
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(e.target.value)}
                  className={`w-full text-center text-sm rounded-xl border bg-black/30 transition-colors focus:outline-none ${timerMode === 'custom' ? 'border-primary/50 text-white' : 'border-white/5 text-white/60 focus:border-white/20'}`}
                />
                <button type="submit" disabled={!customMinutes} className="absolute right-0 inset-y-0 px-3 text-white/50 hover:text-white disabled:opacity-0 flex items-center justify-center">
                  <CheckCircle size={14} />
                </button>
              </form>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
