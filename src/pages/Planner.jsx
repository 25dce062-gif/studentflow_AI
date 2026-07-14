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
    <div className="flex flex-col h-full relative max-w-7xl mx-auto w-full pt-8 px-4 md:px-8 pb-12 overflow-y-auto scrollbar-hide bg-background text-textPrimary">
      
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <div className="p-2 bg-blue-50 rounded-lg text-primary border border-blue-100">
            <CalendarIcon size={24} />
          </div>
          Study Planner
        </h1>
        <p className="text-textSecondary text-sm mt-2 ml-1">Organize your time and let AI build your perfect timeline.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full flex-1 min-h-0">
        
        {/* LEFT COLUMN: Tasks & AI Timeline */}
        <div className="lg:col-span-7 flex flex-col gap-6 overflow-hidden">
          
          <div className="bg-white p-6 rounded-2xl border border-border shadow-sm flex flex-col min-h-[350px]">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Target size={20} className="text-primary" /> Today's Goals
              </h2>
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-textSecondary">{taskProgress}% Done</span>
                <div className="w-24 h-2 bg-gray-100 rounded-full overflow-hidden">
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
                className="input-field shadow-none flex-1"
              />
              <button type="submit" disabled={!newTask.trim()} className="btn-primary flex items-center justify-center px-4">
                <Plus size={20} />
              </button>
            </form>

            <div className="space-y-3 overflow-y-auto scrollbar-hide flex-1 pb-4 relative z-10 pr-2">
              {tasks.map((task) => (
                <div 
                  key={task.id}
                  className={`p-3.5 rounded-xl flex items-center gap-4 transition-all border ${
                    task.completed ? 'bg-gray-50 border-transparent opacity-60' : 'bg-white border-border hover:border-blue-200 shadow-sm'
                  }`}
                >
                  <button onClick={() => toggleTask(task.id, task.completed)} className="focus:outline-none shrink-0 group">
                    {task.completed ? (
                      <CheckCircle className="text-green-500" size={20} />
                    ) : (
                      <Circle className="text-gray-300 group-hover:text-primary transition-colors" size={20} />
                    )}
                  </button>
                  <span className={`flex-1 text-sm ${task.completed ? 'line-through text-textSecondary' : 'text-textPrimary font-medium'}`}>
                    {task.title}
                  </span>
                  <button onClick={() => deleteTask(task.id)} className="text-gray-400 hover:text-red-500 transition-colors p-1.5 rounded hover:bg-red-50">
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              {tasks.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full text-textSecondary min-h-[100px]">
                  <p className="text-sm">Your goal list is empty.</p>
                </div>
              )}
            </div>
          </div>

          {/* AI Timeline */}
          <div className="bg-white p-6 rounded-2xl border border-border shadow-sm relative overflow-hidden flex flex-col flex-1 min-h-[300px]">
             <div className="flex justify-between items-center mb-6 relative z-10">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center border border-blue-100">
                  <Sparkles size={16} className="text-primary" />
                </div>
                AI Timeline
              </h2>
              <button 
                onClick={getAiSuggestions}
                disabled={isAiLoading || tasks.length === 0}
                className="btn-secondary py-2 px-4 text-sm bg-white"
              >
                {isAiLoading ? 'Generating...' : 'Generate Timeline'}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto scrollbar-hide relative z-10">
               {!aiSchedule && !isAiLoading && (
                 <div className="h-full flex flex-col items-center justify-center text-center opacity-70 p-4">
                    <CalendarIcon size={32} className="mb-3 text-textSecondary" />
                    <p className="text-sm text-textSecondary">Click generate to let the AI organize your goals into a structured timeline.</p>
                 </div>
               )}

               {isAiLoading && (
                 <div className="h-full flex flex-col items-center justify-center">
                    <div className="flex gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-2.5 h-2.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-2.5 h-2.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: '300ms' }} />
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
                            'bg-primary'
                          }`}></div>
                          {i !== aiSchedule.schedule.length - 1 && (
                            <div className="w-px h-full bg-border mt-2 min-h-[40px]"></div>
                          )}
                        </div>
                        <div className="flex-1 bg-gray-50 border border-border p-4 rounded-xl hover:border-blue-200 transition-colors shadow-sm">
                          <div className="flex justify-between items-start mb-1">
                             <span className="text-xs font-mono font-medium text-primary">{event.timeSlot}</span>
                             <span className="text-xs bg-white border border-border px-2 py-0.5 rounded text-textSecondary font-medium">{event.duration}</span>
                          </div>
                          <h4 className="font-semibold text-textPrimary mb-2">{event.task}</h4>
                          <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded-md ${
                            event.priority === 'High' ? 'bg-red-50 text-red-600' :
                            event.priority === 'Medium' ? 'bg-yellow-50 text-yellow-600' :
                            'bg-gray-100 text-gray-500'
                          }`}>
                            {event.priority} Priority
                          </span>
                        </div>
                      </div>
                    ))}
                    <div className="mt-6 p-4 rounded-xl bg-blue-50 border border-blue-100 text-center">
                      <p className="text-sm text-primary font-medium italic">"{aiSchedule.dailyAdvice}"</p>
                    </div>
                 </div>
               )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Focus Timer */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className={`bg-white p-8 rounded-2xl text-center relative overflow-hidden border shadow-sm transition-all duration-300 ${
            isActive && timerMode !== 'break' ? 'border-primary shadow-soft-lg' : 'border-border'
          }`}>
            <h2 className="text-lg font-semibold mb-8 relative z-10 flex items-center justify-center gap-2">
              <Clock size={18} className="text-primary" /> Focus Timer
            </h2>

            {/* Circular Progress Timer */}
            <div className="relative w-56 h-56 mx-auto mb-10 flex items-center justify-center z-10">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="45" fill="none" stroke="#f3f4f6" strokeWidth="4" />
                <circle 
                  cx="50" 
                  cy="50" 
                  r="45" 
                  fill="none" 
                  stroke={isActive ? "#2563eb" : "#d1d5db"}
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray="283"
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-1000 ease-linear"
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <div className={`text-4xl font-bold tracking-tight transition-colors ${isActive ? 'text-primary' : 'text-textPrimary'}`}>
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
                className={`w-14 h-14 rounded-full flex items-center justify-center transition-all shadow-sm disabled:opacity-50 ${
                  isActive 
                    ? 'bg-gray-100 text-textPrimary hover:bg-gray-200' 
                    : 'bg-primary text-white hover:bg-blue-700 shadow-soft hover:-translate-y-0.5'
                }`}
              >
                {isActive ? <Pause fill="currentColor" size={24} /> : <Play fill="currentColor" size={24} className="ml-1" />}
              </button>
              <button 
                onClick={resetTimer}
                className="w-14 h-14 rounded-full bg-white border border-border text-textSecondary flex items-center justify-center hover:bg-gray-50 hover:text-textPrimary transition-colors shadow-sm"
                title="Reset Timer"
              >
                <RotateCcw size={20} />
              </button>
            </div>

            {/* Presets Grid */}
            <div className="grid grid-cols-2 gap-3 relative z-10">
              <button onClick={() => setTimerPreset(25, 'pomodoro')} className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1 transition-colors ${timerMode === 'pomodoro' ? 'bg-blue-50 border-blue-200 text-primary' : 'bg-white border-border text-textSecondary hover:bg-gray-50 hover:text-textPrimary'}`}>
                <Coffee size={16} /> <span className="text-xs font-medium">Pomodoro (25m)</span>
              </button>
              <button onClick={() => setTimerPreset(60, 'focus')} className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1 transition-colors ${timerMode === 'focus' ? 'bg-blue-50 border-blue-200 text-primary' : 'bg-white border-border text-textSecondary hover:bg-gray-50 hover:text-textPrimary'}`}>
                <Zap size={16} /> <span className="text-xs font-medium">Deep Focus (60m)</span>
              </button>
              <button onClick={() => setTimerPreset(15, 'revision')} className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1 transition-colors ${timerMode === 'revision' ? 'bg-blue-50 border-blue-200 text-primary' : 'bg-white border-border text-textSecondary hover:bg-gray-50 hover:text-textPrimary'}`}>
                <BookOpen size={16} /> <span className="text-xs font-medium">Revision (15m)</span>
              </button>
              
              <form onSubmit={setCustomTimer} className="relative flex items-stretch">
                <input 
                  type="number"
                  placeholder="Mins"
                  min="1"
                  max="999"
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(e.target.value)}
                  className={`w-full text-center text-sm rounded-xl border transition-colors focus:outline-none ${timerMode === 'custom' ? 'border-primary bg-white' : 'border-border bg-white text-textPrimary focus:border-blue-300'}`}
                />
                <button type="submit" disabled={!customMinutes} className="absolute right-0 inset-y-0 px-3 text-textSecondary hover:text-primary disabled:opacity-0 flex items-center justify-center">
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
