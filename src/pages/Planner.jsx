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
  const strokeDashoffset = 283 - (283 * progressPercentage) / 100; // 283 is approx circumference of r=45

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
    <div className="flex flex-col h-full relative max-w-7xl mx-auto w-full pt-8 px-4 md:px-8 pb-12 overflow-y-auto scrollbar-hide bg-white dark:bg-darkBg text-gray-900 dark:text-slate-100 transition-colors duration-200">
      
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <div className="p-2 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-800">
            <CalendarIcon size={24} />
          </div>
          Study Planner
        </h1>
        <p className="text-gray-500 dark:text-slate-400 text-sm mt-2 ml-1">Organize your time and let AI build your perfect timeline.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full flex-1 min-h-0">
        
        {/* LEFT COLUMN: Tasks & AI Timeline */}
        <div className="lg:col-span-7 flex flex-col gap-6 overflow-hidden">
          
          <div className="bg-white dark:bg-darkSurface p-6 rounded-2xl border border-gray-200 dark:border-darkBorder shadow-sm flex flex-col min-h-[350px]">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-bold flex items-center gap-2 text-gray-900 dark:text-slate-100">
                <Target size={20} className="text-blue-600 dark:text-blue-400" /> Today's Goals
              </h2>
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold text-gray-500 dark:text-slate-400">{taskProgress}% Done</span>
                <div className="w-24 h-2 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-600 dark:bg-blue-500 rounded-full transition-all duration-500" style={{ width: `${taskProgress}%` }}></div>
                </div>
              </div>
            </div>
            
            <form onSubmit={addTask} className="mb-6 flex gap-3 relative z-10">
              <input 
                type="text" 
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                placeholder="Add a new study goal..."
                className="flex-1 bg-gray-50 dark:bg-darkBg border border-gray-200 dark:border-darkBorder rounded-xl px-4 py-2.5 text-sm text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:bg-white dark:focus:bg-darkBg focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/40 outline-none transition-all"
              />
              <button type="submit" disabled={!newTask.trim()} className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl flex items-center justify-center px-4 transition-colors cursor-pointer">
                <Plus size={20} />
              </button>
            </form>

            <div className="space-y-3 overflow-y-auto scrollbar-hide flex-1 pb-4 relative z-10 pr-2">
              {tasks.map((task) => (
                <div 
                  key={task.id}
                  className={`p-3.5 rounded-xl flex items-center gap-4 transition-all border ${
                    task.completed ? 'bg-gray-50 dark:bg-darkBg/60 border-transparent opacity-60' : 'bg-white dark:bg-darkBg border-gray-200 dark:border-darkBorder hover:border-blue-200 dark:hover:border-blue-800 shadow-sm'
                  }`}
                >
                  <button onClick={() => toggleTask(task.id, task.completed)} className="focus:outline-none shrink-0 group cursor-pointer">
                    {task.completed ? (
                      <CheckCircle className="text-green-500" size={20} />
                    ) : (
                      <Circle className="text-gray-300 dark:text-slate-600 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" size={20} />
                    )}
                  </button>
                  <span className={`flex-1 text-sm ${task.completed ? 'line-through text-gray-400 dark:text-slate-500' : 'text-gray-800 dark:text-slate-200 font-medium'}`}>
                    {task.title}
                  </span>
                  <button onClick={() => deleteTask(task.id)} className="text-gray-400 dark:text-slate-500 hover:text-red-500 dark:hover:text-red-400 transition-colors p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer">
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              {tasks.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full text-gray-400 dark:text-slate-500 min-h-[100px]">
                  <p className="text-sm">Your goal list is empty.</p>
                </div>
              )}
            </div>
          </div>

          {/* AI Timeline */}
          <div className="bg-white dark:bg-darkSurface p-6 rounded-2xl border border-gray-200 dark:border-darkBorder shadow-sm relative overflow-hidden flex flex-col flex-1 min-h-[300px]">
             <div className="flex justify-between items-center mb-6 relative z-10">
              <h2 className="text-lg font-bold flex items-center gap-2 text-gray-900 dark:text-slate-100">
                <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center border border-blue-100 dark:border-blue-800">
                  <Sparkles size={16} className="text-blue-600 dark:text-blue-400" />
                </div>
                AI Timeline
              </h2>
              <button 
                onClick={getAiSuggestions}
                disabled={isAiLoading || tasks.length === 0}
                className="bg-gray-100 dark:bg-darkBg hover:bg-gray-200 dark:hover:bg-darkSurfaceHover text-gray-700 dark:text-slate-200 py-2 px-4 text-sm font-bold rounded-xl border border-gray-200 dark:border-darkBorder transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isAiLoading ? 'Generating...' : 'Generate Timeline'}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto scrollbar-hide relative z-10">
               {!aiSchedule && !isAiLoading && (
                 <div className="h-full flex flex-col items-center justify-center text-center opacity-70 p-4">
                    <CalendarIcon size={32} className="mb-3 text-gray-400 dark:text-slate-500" />
                    <p className="text-sm text-gray-500 dark:text-slate-400">Click generate to let the AI organize your goals into a structured timeline.</p>
                 </div>
               )}

               {isAiLoading && (
                 <div className="h-full flex flex-col items-center justify-center">
                    <div className="flex gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-600 dark:bg-blue-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-600 dark:bg-blue-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-600 dark:bg-blue-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                 </div>
               )}

               {aiSchedule && (
                 <div className="space-y-4">
                    {aiSchedule.schedule.map((event, i) => (
                      <div key={i} className="flex gap-4 items-start">
                        <div className="flex flex-col items-center">
                          <div className={`w-3 h-3 rounded-full mt-2 ${
                            event.type === 'break' ? 'bg-green-500' : 
                            event.type === 'revision' ? 'bg-purple-500' :
                            'bg-blue-600 dark:bg-blue-400'
                          }`}></div>
                          {i !== aiSchedule.schedule.length - 1 && (
                            <div className="w-px h-full bg-gray-200 dark:bg-darkBorder mt-2 min-h-[40px]"></div>
                          )}
                        </div>
                        <div className="flex-1 bg-gray-50 dark:bg-darkBg border border-gray-200 dark:border-darkBorder p-4 rounded-xl hover:border-blue-200 dark:hover:border-blue-800 transition-colors shadow-sm">
                          <div className="flex justify-between items-start mb-1">
                             <span className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400">{event.timeSlot}</span>
                             <span className="text-xs bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder px-2 py-0.5 rounded text-gray-500 dark:text-slate-400 font-bold">{event.duration}</span>
                          </div>
                          <h4 className="font-bold text-gray-900 dark:text-slate-100 mb-2">{event.task}</h4>
                          <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded-md ${
                            event.priority === 'High' ? 'bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400' :
                            event.priority === 'Medium' ? 'bg-yellow-50 dark:bg-yellow-950/40 text-yellow-600 dark:text-yellow-400' :
                            'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400'
                          }`}>
                            {event.priority} Priority
                          </span>
                        </div>
                      </div>
                    ))}
                    <div className="mt-6 p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/60 text-center">
                      <p className="text-sm text-blue-700 dark:text-blue-300 font-medium italic">"{aiSchedule.dailyAdvice}"</p>
                    </div>
                 </div>
               )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Focus Timer */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className={`bg-white dark:bg-darkSurface p-8 rounded-2xl text-center relative overflow-hidden border shadow-sm transition-all duration-300 ${
            isActive && timerMode !== 'break' ? 'border-blue-600 dark:border-blue-500 shadow-md' : 'border-gray-200 dark:border-darkBorder'
          }`}>
            <h2 className="text-lg font-bold mb-8 relative z-10 flex items-center justify-center gap-2 text-gray-900 dark:text-slate-100">
              <Clock size={18} className="text-blue-600 dark:text-blue-400" /> Focus Timer
            </h2>

            {/* Circular Progress Timer */}
            <div className="relative w-56 h-56 mx-auto mb-10 flex items-center justify-center z-10">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="45" fill="none" className="stroke-gray-100 dark:stroke-slate-800" strokeWidth="4" />
                <circle 
                  cx="50" 
                  cy="50" 
                  r="45" 
                  fill="none" 
                  stroke={isActive ? "#2563eb" : "#94a3b8"}
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray="283"
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-1000 ease-linear"
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <div className={`text-4xl font-bold tracking-tight transition-colors ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-gray-900 dark:text-slate-100'}`}>
                  {formatTime(timeLeft)}
                </div>
                {timeLeft === 0 && (
                  <span className="text-xs font-bold text-green-500 mt-2 uppercase tracking-widest animate-pulse">Complete</span>
                )}
              </div>
            </div>

            {/* Controls */}
            <div className="flex justify-center gap-4 mb-8 relative z-10">
              <button 
                onClick={toggleTimer}
                disabled={timeLeft === 0}
                className={`w-14 h-14 rounded-full flex items-center justify-center transition-all shadow-sm disabled:opacity-50 cursor-pointer ${
                  isActive 
                    ? 'bg-gray-100 dark:bg-slate-800 text-gray-800 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-700' 
                    : 'bg-blue-600 hover:bg-blue-700 text-white shadow-md hover:-translate-y-0.5'
                }`}
              >
                {isActive ? <Pause fill="currentColor" size={24} /> : <Play fill="currentColor" size={24} className="ml-1" />}
              </button>
              <button 
                onClick={resetTimer}
                className="w-14 h-14 rounded-full bg-white dark:bg-darkBg border border-gray-200 dark:border-darkBorder text-gray-500 dark:text-slate-400 flex items-center justify-center hover:bg-gray-50 dark:hover:bg-darkSurfaceHover hover:text-gray-900 dark:hover:text-white transition-colors shadow-sm cursor-pointer"
                title="Reset Timer"
              >
                <RotateCcw size={20} />
              </button>
            </div>

            {/* Presets Grid */}
            <div className="grid grid-cols-2 gap-3 relative z-10">
              <button onClick={() => setTimerPreset(25, 'pomodoro')} className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${timerMode === 'pomodoro' ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 font-bold' : 'bg-white dark:bg-darkBg border-gray-200 dark:border-darkBorder text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-darkSurfaceHover hover:text-gray-900 dark:hover:text-white'}`}>
                <Coffee size={16} /> <span className="text-xs">Pomodoro (25m)</span>
              </button>
              <button onClick={() => setTimerPreset(60, 'focus')} className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${timerMode === 'focus' ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 font-bold' : 'bg-white dark:bg-darkBg border-gray-200 dark:border-darkBorder text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-darkSurfaceHover hover:text-gray-900 dark:hover:text-white'}`}>
                <Zap size={16} /> <span className="text-xs">Deep Focus (60m)</span>
              </button>
              <button onClick={() => setTimerPreset(15, 'revision')} className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${timerMode === 'revision' ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 font-bold' : 'bg-white dark:bg-darkBg border-gray-200 dark:border-darkBorder text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-darkSurfaceHover hover:text-gray-900 dark:hover:text-white'}`}>
                <BookOpen size={16} /> <span className="text-xs">Revision (15m)</span>
              </button>
              
              <form onSubmit={setCustomTimer} className="relative flex items-stretch">
                <input 
                  type="number"
                  placeholder="Mins"
                  min="1"
                  max="999"
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(e.target.value)}
                  className={`w-full text-center text-sm rounded-xl border transition-colors focus:outline-none ${timerMode === 'custom' ? 'border-blue-600 dark:border-blue-400 bg-white dark:bg-darkBg text-gray-900 dark:text-slate-100 font-bold' : 'border-gray-200 dark:border-darkBorder bg-white dark:bg-darkBg text-gray-900 dark:text-slate-100 focus:border-blue-300'}`}
                />
                <button type="submit" disabled={!customMinutes} className="absolute right-0 inset-y-0 px-3 text-gray-400 dark:text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 disabled:opacity-0 flex items-center justify-center cursor-pointer">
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
