import React, { useState, useEffect } from 'react';
import { Calendar as CalendarIcon, CheckCircle, Circle, Play, Pause, RotateCcw, Plus, Trash2, Sparkles, Clock, Target, Coffee, Zap, BookOpen } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabaseClient';
import { generatePlannerSchedule } from '../services/ai';
import toast from 'react-hot-toast';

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
  const [timerMode, setTimerMode] = useState('pomodoro');
  const [customMinutes, setCustomMinutes] = useState('');

  // Fetch Tasks
  useEffect(() => {
    if (!currentUser) return;
    
    const fetchTasks = async () => {
      const { data, error } = await supabase
        .from('planner')
        .select('*')
        .eq('user_id', currentUser.id)
        .order('created_at', { ascending: false });
        
      if (!error && data) {
        setTasks(data.map(t => ({ id: t.id, title: t.task, completed: t.completed, createdAt: t.created_at })));
      }
    };
    
    fetchTasks();
    
    const subscription = supabase.channel('planner_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'planner', filter: `user_id=eq.${currentUser.id}` }, fetchTasks)
      .subscribe();
      
    return () => {
      subscription.unsubscribe();
    };
  }, [currentUser]);

  // Timer Logic
  useEffect(() => {
    let interval = null;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => setTimeLeft(t => t - 1), 1000);
    } else if (isActive && timeLeft === 0) {
      setIsActive(false);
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
  const strokeDashoffset = 283 - (283 * progressPercentage) / 100;

  const addTask = async (e) => {
    e.preventDefault();
    if (!newTask.trim() || !currentUser) return;
    
    try {
      const { error } = await supabase
        .from('planner')
        .insert({
          user_id: currentUser.id,
          task: newTask.trim(),
          completed: false
        });
        
      if (error) throw error;
      setNewTask('');
    } catch (err) {
      toast.error("Failed to add task");
    }
  };

  const toggleTask = async (id, currentStatus) => {
    try {
      await supabase
        .from('planner')
        .update({ completed: !currentStatus })
        .eq('id', id);
    } catch (err) {
      toast.error("Failed to update task");
    }
  };

  const deleteTask = async (id) => {
    try {
      await supabase
        .from('planner')
        .delete()
        .eq('id', id);
    } catch (err) {
      toast.error("Failed to delete task");
    }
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
      toast.error("Failed to generate schedule.");
    } finally {
      setIsAiLoading(false);
    }
  };

  const taskProgress = tasks.length > 0 ? Math.round((tasks.filter(t => t.completed).length / tasks.length) * 100) : 0;

  return (
    <div className="flex flex-col h-full relative max-w-7xl mx-auto w-full pt-8 px-4 md:px-8 pb-12 overflow-y-auto scrollbar-hide bg-[#09090f] text-slate-100">
      
      {/* Header */}
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs font-semibold mb-2">
          <Sparkles size={13} className="text-purple-400" />
          <span>AI Schedule Architect</span>
        </div>
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white font-display flex items-center gap-3">
          <div className="p-2 bg-purple-500/15 border border-purple-500/25 rounded-2xl text-purple-400">
            <CalendarIcon size={24} />
          </div>
          Study Planner
        </h1>
        <p className="text-slate-400 text-xs sm:text-sm mt-1">Organize study goals and let AI assemble an optimal revision timeline.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full flex-1 min-h-0">
        
        {/* LEFT COLUMN: Tasks & AI Timeline */}
        <div className="lg:col-span-7 flex flex-col gap-6 overflow-hidden">
          
          <div className="glass-card p-6 rounded-3xl flex flex-col min-h-[320px]">
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-base font-bold flex items-center gap-2 text-white font-display">
                <Target size={18} className="text-purple-400" /> Today's Goals
              </h2>
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-slate-400">{taskProgress}% Done</span>
                <div className="w-20 h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full transition-all duration-500" style={{ width: `${taskProgress}%` }} />
                </div>
              </div>
            </div>
            
            <form onSubmit={addTask} className="mb-5 flex gap-2">
              <input 
                type="text" 
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                placeholder="Add a new study goal..."
                className="input-field py-2.5 px-3.5 text-xs flex-1"
              />
              <button 
                type="submit" 
                disabled={!newTask.trim()} 
                className="btn-primary py-2.5 px-4 text-xs disabled:opacity-40"
              >
                <Plus size={16} />
              </button>
            </form>

            <div className="space-y-2.5 overflow-y-auto scrollbar-hide flex-1 pb-2">
              {tasks.map((task) => (
                <div 
                  key={task.id}
                  className={`p-3 rounded-xl flex items-center gap-3 transition-all border ${
                    task.completed 
                      ? 'bg-white/[0.01] border-white/[0.04] opacity-50' 
                      : 'glass-card-hover border-white/[0.08]'
                  }`}
                >
                  <button onClick={() => toggleTask(task.id, task.completed)} className="focus:outline-none shrink-0 group cursor-pointer">
                    {task.completed ? (
                      <CheckCircle className="text-emerald-400" size={18} />
                    ) : (
                      <Circle className="text-slate-600 group-hover:text-purple-400 transition-colors" size={18} />
                    )}
                  </button>
                  <span className={`flex-1 text-xs ${task.completed ? 'line-through text-slate-500' : 'text-slate-200 font-medium'}`}>
                    {task.title}
                  </span>
                  <button 
                    onClick={() => deleteTask(task.id)} 
                    className="text-slate-500 hover:text-rose-400 transition-colors p-1 rounded hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              {tasks.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full text-slate-500 min-h-[100px] text-xs">
                  <p>Your goal list is currently clear.</p>
                </div>
              )}
            </div>
          </div>

          {/* AI Timeline */}
          <div className="glass-card p-6 rounded-3xl flex flex-col flex-1 min-h-[280px]">
             <div className="flex justify-between items-center mb-5">
              <h2 className="text-base font-bold flex items-center gap-2 text-white font-display">
                <div className="w-7 h-7 rounded-xl bg-purple-500/15 border border-purple-500/25 flex items-center justify-center text-purple-400">
                  <Sparkles size={14} />
                </div>
                AI Timeline Engine
              </h2>
              <button 
                onClick={getAiSuggestions}
                disabled={isAiLoading || tasks.length === 0}
                className="btn-secondary py-1.5 px-3.5 text-xs font-semibold disabled:opacity-40"
              >
                {isAiLoading ? 'Synthesizing...' : 'Generate Timeline'}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto scrollbar-hide">
               {!aiSchedule && !isAiLoading && (
                 <div className="h-full flex flex-col items-center justify-center text-center p-4 text-slate-500">
                    <CalendarIcon size={28} className="mb-2 text-purple-400 opacity-60" />
                    <p className="text-xs max-w-xs">Click generate to let AI organize your tasks into an optimal study schedule.</p>
                 </div>
               )}

               {isAiLoading && (
                 <div className="h-full flex flex-col items-center justify-center">
                    <div className="flex gap-2">
                      <span className="w-2 h-2 rounded-full bg-purple-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-2 h-2 rounded-full bg-purple-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-2 h-2 rounded-full bg-purple-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                 </div>
               )}

               {aiSchedule && (
                 <div className="space-y-3">
                    {aiSchedule.schedule.map((event, i) => (
                      <div key={i} className="flex gap-3 items-start">
                        <div className="flex flex-col items-center">
                          <div className={`w-2.5 h-2.5 rounded-full mt-2 ${
                            event.type === 'break' ? 'bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.4)]' : 
                            event.type === 'revision' ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.4)]' :
                            'bg-purple-500 shadow-[0_0_8px_rgba(139,92,246,0.4)]'
                          }`} />
                          {i !== aiSchedule.schedule.length - 1 && (
                            <div className="w-px h-full bg-white/[0.08] mt-1.5 min-h-[35px]" />
                          )}
                        </div>
                        <div className="flex-1 glass-card p-3.5 rounded-xl border-white/[0.08]">
                          <div className="flex justify-between items-start mb-1">
                             <span className="text-[11px] font-mono font-bold text-purple-300">{event.timeSlot}</span>
                             <span className="text-[10px] bg-white/[0.04] border border-white/[0.08] px-2 py-0.5 rounded-md text-slate-400 font-bold">{event.duration}</span>
                          </div>
                          <h4 className="font-bold text-xs text-white mb-1.5">{event.task}</h4>
                          <span className={`text-[9px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-md ${
                            event.priority === 'High' ? 'bg-rose-500/15 text-rose-300 border border-rose-500/25' :
                            event.priority === 'Medium' ? 'bg-amber-500/15 text-amber-300 border border-amber-500/25' :
                            'bg-white/[0.04] text-slate-400 border border-white/[0.08]'
                          }`}>
                            {event.priority} Priority
                          </span>
                        </div>
                      </div>
                    ))}
                    <div className="mt-4 p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-center">
                      <p className="text-xs text-purple-200 italic">"{aiSchedule.dailyAdvice}"</p>
                    </div>
                 </div>
               )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Focus Timer */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="glass-card p-6 rounded-3xl text-center">
            <h2 className="text-base font-bold mb-6 flex items-center justify-center gap-2 text-white font-display">
              <Clock size={16} className="text-purple-400" /> Focus Timer
            </h2>

            {/* Circular Progress Timer */}
            <div className="relative w-48 h-48 mx-auto mb-8 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="44" fill="none" className="stroke-white/[0.05]" strokeWidth="4" />
                <circle 
                  cx="50" 
                  cy="50" 
                  r="44" 
                  fill="none" 
                  stroke={isActive ? "#8b5cf6" : "#64748b"}
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray="283"
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-1000 ease-linear"
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <div className={`text-3xl font-black font-mono tracking-tight transition-colors ${isActive ? 'text-purple-300' : 'text-white'}`}>
                  {formatTime(timeLeft)}
                </div>
                {timeLeft === 0 && (
                  <span className="text-[10px] font-bold text-emerald-400 mt-1 uppercase tracking-widest animate-pulse">Complete</span>
                )}
              </div>
            </div>

            {/* Controls */}
            <div className="flex justify-center gap-3 mb-6">
              <button 
                onClick={toggleTimer}
                disabled={timeLeft === 0}
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                  isActive 
                    ? 'bg-white/[0.08] text-white hover:bg-white/[0.12]' 
                    : 'btn-primary shadow-[0_0_20px_rgba(139,92,246,0.4)]'
                }`}
              >
                {isActive ? <Pause fill="currentColor" size={18} /> : <Play fill="currentColor" size={18} className="ml-0.5" />}
              </button>
              <button 
                onClick={resetTimer}
                className="w-12 h-12 rounded-full glass-card border-white/10 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                title="Reset Timer"
              >
                <RotateCcw size={16} />
              </button>
            </div>

            {/* Presets Grid */}
            <div className="grid grid-cols-2 gap-2.5">
              <button 
                onClick={() => setTimerPreset(25, 'pomodoro')} 
                className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all text-xs cursor-pointer ${
                  timerMode === 'pomodoro' 
                    ? 'bg-purple-600/20 border-purple-500 text-purple-200' 
                    : 'glass-card-hover border-white/[0.08] text-slate-400 hover:text-white'
                }`}
              >
                <Coffee size={14} /> 
                <span className="text-[11px]">Pomodoro (25m)</span>
              </button>
              
              <button 
                onClick={() => setTimerPreset(60, 'focus')} 
                className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all text-xs cursor-pointer ${
                  timerMode === 'focus' 
                    ? 'bg-purple-600/20 border-purple-500 text-purple-200' 
                    : 'glass-card-hover border-white/[0.08] text-slate-400 hover:text-white'
                }`}
              >
                <Zap size={14} /> 
                <span className="text-[11px]">Deep Focus (60m)</span>
              </button>
              
              <button 
                onClick={() => setTimerPreset(15, 'revision')} 
                className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all text-xs cursor-pointer ${
                  timerMode === 'revision' 
                    ? 'bg-purple-600/20 border-purple-500 text-purple-200' 
                    : 'glass-card-hover border-white/[0.08] text-slate-400 hover:text-white'
                }`}
              >
                <BookOpen size={14} /> 
                <span className="text-[11px]">Quick Review (15m)</span>
              </button>
              
              <form onSubmit={setCustomTimer} className="relative flex items-stretch">
                <input 
                  type="number"
                  placeholder="Custom Mins"
                  min="1"
                  max="999"
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(e.target.value)}
                  className={`w-full text-center text-[11px] rounded-xl border transition-colors focus:outline-none ${
                    timerMode === 'custom' 
                      ? 'border-purple-500 bg-purple-600/15 text-white font-bold' 
                      : 'input-field'
                  }`}
                />
                <button 
                  type="submit" 
                  disabled={!customMinutes} 
                  className="absolute right-0 inset-y-0 px-2.5 text-slate-400 hover:text-purple-300 disabled:opacity-0 flex items-center justify-center cursor-pointer"
                >
                  <CheckCircle size={13} />
                </button>
              </form>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
