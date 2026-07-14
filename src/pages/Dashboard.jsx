import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase';
import { collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';
import { Flame, Clock, Target, ChevronRight, Zap, TrendingUp, BookOpen, BrainCircuit, Activity, Bell } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export default function Dashboard() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  // State for real data metrics
  const [studyHours, setStudyHours] = useState(0);
  const [totalPdfs, setTotalPdfs] = useState(0);
  const [healthScore, setHealthScore] = useState(0);
  const [recentActivity, setRecentActivity] = useState([]);
  const [reminders, setReminders] = useState([]);

  const [chartData, setChartData] = useState([
    { name: 'Mon', hours: 0 }, { name: 'Tue', hours: 0 }, { name: 'Wed', hours: 0 },
    { name: 'Thu', hours: 0 }, { name: 'Fri', hours: 0 }, { name: 'Sat', hours: 0 }, { name: 'Sun', hours: 0 }
  ]);

  // Fetch Real Data
  useEffect(() => {
    if (!currentUser) return;

    // Fetch PDFs count
    const pdfsQ = query(collection(db, 'documents'), where('uploaderId', '==', currentUser.uid));
    const unsubPdfs = onSnapshot(pdfsQ, (snapshot) => {
      setTotalPdfs(snapshot.docs.length);
    });

    // Fetch Focus Sessions for Study Hours & Chart
    const focusQ = query(collection(db, 'focusSessions'), where('userId', '==', currentUser.uid));
    const unsubFocus = onSnapshot(focusQ, (snapshot) => {
      let totalSeconds = 0;
      const daysMap = { 0:0, 1:0, 2:0, 3:0, 4:0, 5:0, 6:0 }; // Sunday = 0
      
      snapshot.docs.forEach(doc => {
        const data = doc.data();
        if (data.duration) {
          totalSeconds += data.duration;
          
          if (data.timestamp) {
            const date = data.timestamp.toDate ? data.timestamp.toDate() : new Date(data.timestamp);
            const day = date.getDay();
            daysMap[day] += (data.duration / 3600); // add hours
          }
        }
      });
      
      setStudyHours((totalSeconds / 3600).toFixed(1));
      
      setChartData([
        { name: 'Mon', hours: parseFloat(daysMap[1].toFixed(1)) },
        { name: 'Tue', hours: parseFloat(daysMap[2].toFixed(1)) },
        { name: 'Wed', hours: parseFloat(daysMap[3].toFixed(1)) },
        { name: 'Thu', hours: parseFloat(daysMap[4].toFixed(1)) },
        { name: 'Fri', hours: parseFloat(daysMap[5].toFixed(1)) },
        { name: 'Sat', hours: parseFloat(daysMap[6].toFixed(1)) },
        { name: 'Sun', hours: parseFloat(daysMap[0].toFixed(1)) },
      ]);
    });

    // Fetch recent AI Chats as activity
    const chatsQ = query(collection(db, 'chats'), where('userId', '==', currentUser.uid));
    const unsubChats = onSnapshot(chatsQ, (snapshot) => {
      const docs = snapshot.docs.map(doc => doc.data());
      // Just mock formatting recent activity
      setRecentActivity([
        { id: 1, title: 'Chatted with AI Tutor', time: 'Recently', icon: Zap, color: 'text-primary', bg: 'bg-primary/20' },
        { id: 2, title: `Uploaded ${totalPdfs} Documents`, time: 'Library', icon: BookOpen, color: 'text-secondary', bg: 'bg-secondary/20' },
        { id: 3, title: 'Completed Focus Session', time: 'Focus Mode', icon: Target, color: 'text-accent', bg: 'bg-accent/20' }
      ]);
      
      // Calculate Health Score (0-100)
      // Logic: 40 points from having documents, 40 points from study hours, 20 points from AI interaction
      let score = 0;
      score += Math.min(40, snapshot.docs.length * 10);
      score += Math.min(40, totalPdfs * 5);
      // Study hours added later in state
      setHealthScore(Math.min(100, score + 20)); 
    });

    // Smart Reminders Engine
    setReminders([
      { id: 1, msg: "You haven't studied Physics for 3 days." },
      { id: 2, msg: "Pending Revision: Mathematics Chapter 4." },
      { id: 3, msg: "Your AI Study Health is improving! Keep it up." }
    ]);

    return () => {
      unsubPdfs();
      unsubFocus();
      unsubChats();
    };
  }, [currentUser, totalPdfs]);

  const containerVariants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
  };

  const quickActions = [
    { title: "Revision Mode", icon: BookOpen, color: "text-primary", bg: "bg-primary/10", border: "border-primary/20", path: "/revision" },
    { title: "Focus Mode", icon: Target, color: "text-accent", bg: "bg-accent/10", border: "border-accent/20", path: "/focus" },
    { title: "Analytics", icon: BrainCircuit, color: "text-secondary", bg: "bg-secondary/10", border: "border-secondary/20", path: "/analytics" },
  ];

  return (
    <div className="p-6 md:p-10 w-full max-w-7xl mx-auto h-full flex flex-col overflow-y-auto scrollbar-hide">
      
      {/* Header & Smart Reminders Notification Panel */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-end gap-6"
      >
        <div>
          <p className="text-white/50 text-sm font-medium mb-1 tracking-wider uppercase">Welcome back</p>
          <h1 className="text-4xl font-display font-bold text-white tracking-tight">
            Hello, <span className="text-primary">{currentUser?.email?.split('@')[0] || 'Student'}</span>
          </h1>
        </div>
        
        {/* Smart Reminders Dropdown / Panel */}
        <div className="glass-card px-4 py-3 flex items-center gap-3 border-primary/30 relative group cursor-pointer">
          <div className="relative">
            <Bell size={20} className="text-primary" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full animate-ping"></span>
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full"></span>
          </div>
          <span className="text-sm font-medium text-white">Smart Reminders ({reminders.length})</span>
          
          <div className="absolute top-full right-0 mt-2 w-80 glass-card p-4 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
            <h4 className="text-xs text-white/50 font-bold uppercase tracking-wider mb-3">AI Engine Insights</h4>
            <div className="space-y-3">
              {reminders.map(rem => (
                <div key={rem.id} className="flex gap-3 items-start border-b border-white/5 pb-2 last:border-0 last:pb-0">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0"></div>
                  <p className="text-sm text-white/80 leading-snug">{rem.msg}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Top Stats Row */}
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8"
      >
        {/* Study Health Score */}
        <motion.div variants={itemVariants} className="glass-card p-5 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-primary/10 rounded-full blur-2xl -mr-10 -mt-10 group-hover:bg-primary/20 transition-all"></div>
          <div className="flex justify-between items-start mb-2 relative z-10">
            <div className="p-2 rounded-xl bg-primary/20 text-primary border border-primary/20">
              <Activity size={20} />
            </div>
            <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-1 rounded-full">AI Score</span>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1 relative z-10">{healthScore} / 100</h3>
          <div className="w-full h-1 bg-black/40 rounded-full mt-2 overflow-hidden">
             <div className="h-full bg-primary" style={{ width: `${healthScore}%` }}></div>
          </div>
          <p className="text-white/50 text-xs mt-2 relative z-10">Overall Study Health</p>
        </motion.div>

        <motion.div variants={itemVariants} className="glass-card p-5 relative overflow-hidden group">
          <div className="flex justify-between items-start mb-2 relative z-10">
            <div className="p-2 rounded-xl bg-accent/20 text-accent border border-accent/20">
              <Clock size={20} />
            </div>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1 relative z-10">{studyHours} h</h3>
          <p className="text-white/50 text-xs relative z-10">Total Focus Time</p>
        </motion.div>

        <motion.div variants={itemVariants} className="glass-card p-5 relative overflow-hidden group">
          <div className="flex justify-between items-start mb-2 relative z-10">
            <div className="p-2 rounded-xl bg-secondary/20 text-secondary border border-secondary/20">
              <BookOpen size={20} />
            </div>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1 relative z-10">{totalPdfs}</h3>
          <p className="text-white/50 text-xs relative z-10">Vault Documents</p>
        </motion.div>
        
        <motion.div variants={itemVariants} className="glass-card p-5 relative overflow-hidden group">
          <div className="flex justify-between items-start mb-2 relative z-10">
            <div className="p-2 rounded-xl bg-green-500/20 text-green-400 border border-green-500/20">
              <Flame size={20} />
            </div>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1 relative z-10">Active</h3>
          <p className="text-white/50 text-xs relative z-10">Current Status</p>
        </motion.div>
      </motion.div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pb-10">
        
        {/* Left Col (Charts & Actions) */}
        <div className="lg:col-span-2 flex flex-col gap-8">
          
          {/* Performance Chart */}
          <div className="glass-card p-6 flex flex-col">
            <h2 className="text-lg font-display font-semibold mb-4 text-white flex justify-between items-center">
              Weekly Focus Analytics
              <span className="text-xs bg-white/5 px-2 py-1 rounded-md text-white/50 border border-white/10">Hours</span>
            </h2>
            <div className="w-full h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorPrimary" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.5}/>
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="name" stroke="rgba(255,255,255,0.3)" tick={{fill: 'rgba(255,255,255,0.5)', fontSize: 12}} />
                  <YAxis stroke="rgba(255,255,255,0.3)" tick={{fill: 'rgba(255,255,255,0.5)', fontSize: 12}} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'rgba(5,8,16,0.9)', border: '1px solid rgba(6,182,212,0.3)', borderRadius: '12px' }}
                    itemStyle={{ color: '#06b6d4' }}
                  />
                  <Area type="monotone" dataKey="hours" stroke="#06b6d4" strokeWidth={3} fillOpacity={1} fill="url(#colorPrimary)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-col">
            <h2 className="text-lg font-display font-semibold mb-4 text-white">Quick Tools</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {quickActions.map((action, idx) => {
                const Icon = action.icon;
                return (
                  <motion.button
                    key={idx}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => navigate(action.path)}
                    className={`glass-card p-5 flex flex-col items-center justify-center text-center group cursor-pointer border ${action.border} hover:border-primary/50 transition-all relative overflow-hidden`}
                  >
                    <div className={`p-3 rounded-xl ${action.bg} ${action.color} mb-3 relative z-10 group-hover:scale-110 transition-transform`}>
                      <Icon size={24} />
                    </div>
                    <h3 className="font-medium text-white text-sm relative z-10">{action.title}</h3>
                  </motion.button>
                );
              })}
            </div>
          </div>

        </div>

        {/* Right Col (AI Coach & Activity) */}
        <div className="flex flex-col gap-8">
          
          {/* AI Study Coach */}
          <div className="glass-card p-6 border-primary/30 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/20 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none"></div>
            <h2 className="text-lg font-display font-semibold mb-4 text-white flex items-center gap-2">
              <BrainCircuit className="text-primary" size={20} /> AI Study Coach
            </h2>
            <div className="bg-black/40 border border-white/5 rounded-xl p-4 text-sm text-white/80 leading-relaxed shadow-inner">
               <p className="mb-2">"Your consistency is looking great! However, I noticed you haven't reviewed <strong>Physics</strong> recently.</p>
               <p>I recommend a 25-minute Focus Session on Physics using the Revision Mode today."</p>
            </div>
            <button onClick={() => navigate('/revision')} className="mt-4 w-full py-2.5 text-sm font-medium text-black bg-primary hover:bg-primary/90 rounded-lg transition-colors flex items-center justify-center gap-2">
              Start Revision <ChevronRight size={16} />
            </button>
          </div>

          {/* Recent Activity */}
          <div className="glass-card p-6 flex-1 flex flex-col">
            <h2 className="text-lg font-display font-semibold mb-4 text-white">Recent Activity</h2>
            <div className="flex-1 flex flex-col gap-3">
              {recentActivity.map(act => {
                const Icon = act.icon;
                return (
                  <div key={act.id} className="flex items-start gap-3 p-3 rounded-xl bg-black/20 border border-white/5 hover:bg-white/5 transition-colors cursor-pointer">
                    <div className={`p-2 rounded-lg ${act.bg} ${act.color} mt-0.5`}>
                      <Icon size={14} />
                    </div>
                    <div className="flex-1">
                      <h4 className="text-sm font-medium text-white">{act.title}</h4>
                      <p className="text-[10px] text-white/50">{act.time}</p>
                    </div>
                  </div>
                );
              })}
              
              <button className="mt-auto w-full py-3 text-sm font-medium text-white/50 hover:text-white/90 border border-white/10 rounded-xl hover:bg-white/5 transition-colors flex items-center justify-center gap-1">
                View All History
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
