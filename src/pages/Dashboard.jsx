import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabaseClient';
import { Flame, Clock, Target, ChevronRight, Zap, BookOpen, BrainCircuit, Activity, Bell } from 'lucide-react';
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

    const fetchDashboardData = async () => {
      // Fetch PDFs count
      const { data: pdfs } = await supabase
        .from('documents')
        .select('id')
        .eq('user_id', currentUser.id);
      
      const pdfCount = pdfs?.length || 0;
      setTotalPdfs(pdfCount);

      // Fetch Focus Sessions
      const { data: sessions } = await supabase
        .from('focus_sessions')
        .select('duration, created_at')
        .eq('user_id', currentUser.id);

      if (sessions) {
        let totalSeconds = 0;
        const daysMap = { 0:0, 1:0, 2:0, 3:0, 4:0, 5:0, 6:0 }; // Sunday = 0
        
        sessions.forEach(session => {
          if (session.duration) {
            totalSeconds += session.duration;
            const date = new Date(session.created_at);
            const day = date.getDay();
            daysMap[day] += (session.duration / 3600);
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
      }

      // Fetch recent AI Chats
      const { data: chats } = await supabase
        .from('chat_history')
        .select('id')
        .eq('user_id', currentUser.id);

      const chatCount = chats?.length || 0;

      setRecentActivity([
        { id: 1, title: 'Chatted with AI Tutor', time: 'Recently', icon: Zap, color: 'text-primary', bg: 'bg-blue-50' },
        { id: 2, title: `Uploaded ${pdfCount} Documents`, time: 'Library', icon: BookOpen, color: 'text-purple-600', bg: 'bg-purple-50' },
        { id: 3, title: 'Completed Focus Session', time: 'Focus Mode', icon: Target, color: 'text-green-600', bg: 'bg-green-50' }
      ]);
      
      let score = 0;
      score += Math.min(40, chatCount * 10);
      score += Math.min(40, pdfCount * 5);
      setHealthScore(Math.min(100, score + 20)); 
    };

    fetchDashboardData();

    // Subscribe to changes
    const documentsSub = supabase.channel('documents_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'documents', filter: `user_id=eq.${currentUser.id}` }, fetchDashboardData)
      .subscribe();
      
    const focusSub = supabase.channel('focus_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'focus_sessions', filter: `user_id=eq.${currentUser.id}` }, fetchDashboardData)
      .subscribe();

    const chatsSub = supabase.channel('chats_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_history', filter: `user_id=eq.${currentUser.id}` }, fetchDashboardData)
      .subscribe();

    // Smart Reminders Engine
    setReminders([
      { id: 1, msg: "You haven't studied Physics for 3 days." },
      { id: 2, msg: "Pending Revision: Mathematics Chapter 4." },
      { id: 3, msg: "Your AI Study Health is improving! Keep it up." }
    ]);

    return () => {
      documentsSub.unsubscribe();
      focusSub.unsubscribe();
      chatsSub.unsubscribe();
    };
  }, [currentUser]);

  const quickActions = [
    { title: "Revision Mode", icon: BookOpen, color: "text-purple-600", bg: "bg-purple-50", border: "border-purple-200", path: "/revision" },
    { title: "Focus Mode", icon: Target, color: "text-green-600", bg: "bg-green-50", border: "border-green-200", path: "/focus" },
    { title: "Analytics", icon: BrainCircuit, color: "text-primary", bg: "bg-blue-50", border: "border-blue-200", path: "/analytics" },
  ];

  return (
    <div className="p-6 md:p-10 w-full max-w-7xl mx-auto h-full flex flex-col overflow-y-auto scrollbar-hide bg-background text-textPrimary">
      
      {/* Header & Smart Reminders Notification Panel */}
      <div className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <p className="text-textSecondary text-sm font-medium mb-1 tracking-wider uppercase">Welcome back</p>
          <h1 className="text-4xl font-bold tracking-tight">
            Hello, <span className="text-primary">{currentUser?.email?.split('@')[0] || 'Student'}</span>
          </h1>
        </div>
        
        {/* Smart Reminders Dropdown / Panel */}
        <div className="bg-white border border-border rounded-xl px-4 py-3 flex items-center gap-3 relative group cursor-pointer shadow-sm">
          <div className="relative">
            <Bell size={20} className="text-primary" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full animate-ping"></span>
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full"></span>
          </div>
          <span className="text-sm font-medium">Smart Reminders ({reminders.length})</span>
          
          <div className="absolute top-full right-0 mt-2 w-80 bg-white border border-border shadow-soft-lg rounded-xl p-4 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
            <h4 className="text-xs text-textSecondary font-bold uppercase tracking-wider mb-3">AI Engine Insights</h4>
            <div className="space-y-3">
              {reminders.map(rem => (
                <div key={rem.id} className="flex gap-3 items-start border-b border-border pb-2 last:border-0 last:pb-0">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0"></div>
                  <p className="text-sm text-textSecondary leading-snug">{rem.msg}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Top Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        
        {/* Study Health Score */}
        <div className="bg-white border border-border rounded-2xl p-5 relative overflow-hidden group shadow-sm hover:shadow-soft transition-all">
          <div className="flex justify-between items-start mb-2 relative z-10">
            <div className="p-2 rounded-xl bg-blue-50 text-primary border border-blue-100">
              <Activity size={20} />
            </div>
            <span className="text-xs font-medium text-primary bg-blue-50 px-2 py-1 rounded-full border border-blue-100">AI Score</span>
          </div>
          <h3 className="text-3xl font-bold mb-1 relative z-10">{healthScore} / 100</h3>
          <div className="w-full h-1.5 bg-gray-100 rounded-full mt-2 overflow-hidden">
             <div className="h-full bg-primary" style={{ width: `${healthScore}%` }}></div>
          </div>
          <p className="text-textSecondary text-xs mt-2 relative z-10">Overall Study Health</p>
        </div>

        <div className="bg-white border border-border rounded-2xl p-5 relative overflow-hidden group shadow-sm hover:shadow-soft transition-all">
          <div className="flex justify-between items-start mb-2 relative z-10">
            <div className="p-2 rounded-xl bg-purple-50 text-purple-600 border border-purple-100">
              <Clock size={20} />
            </div>
          </div>
          <h3 className="text-3xl font-bold mb-1 relative z-10">{studyHours} h</h3>
          <p className="text-textSecondary text-xs relative z-10">Total Focus Time</p>
        </div>

        <div className="bg-white border border-border rounded-2xl p-5 relative overflow-hidden group shadow-sm hover:shadow-soft transition-all">
          <div className="flex justify-between items-start mb-2 relative z-10">
            <div className="p-2 rounded-xl bg-green-50 text-green-600 border border-green-100">
              <BookOpen size={20} />
            </div>
          </div>
          <h3 className="text-3xl font-bold mb-1 relative z-10">{totalPdfs}</h3>
          <p className="text-textSecondary text-xs relative z-10">Vault Documents</p>
        </div>
        
        <div className="bg-white border border-border rounded-2xl p-5 relative overflow-hidden group shadow-sm hover:shadow-soft transition-all">
          <div className="flex justify-between items-start mb-2 relative z-10">
            <div className="p-2 rounded-xl bg-orange-50 text-orange-600 border border-orange-100">
              <Flame size={20} />
            </div>
          </div>
          <h3 className="text-3xl font-bold mb-1 relative z-10">Active</h3>
          <p className="text-textSecondary text-xs relative z-10">Current Status</p>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pb-10">
        
        {/* Left Col (Charts & Actions) */}
        <div className="lg:col-span-2 flex flex-col gap-8">
          
          {/* Performance Chart */}
          <div className="bg-white border border-border rounded-2xl p-6 flex flex-col shadow-sm">
            <h2 className="text-lg font-semibold mb-4 flex justify-between items-center">
              Weekly Focus Analytics
              <span className="text-xs bg-gray-50 px-2 py-1 rounded-md text-textSecondary border border-border">Hours</span>
            </h2>
            <div className="w-full h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorPrimary" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                  <XAxis dataKey="name" stroke="#9ca3af" tick={{fill: '#6b7280', fontSize: 12}} axisLine={false} tickLine={false} />
                  <YAxis stroke="#9ca3af" tick={{fill: '#6b7280', fontSize: 12}} axisLine={false} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                    itemStyle={{ color: '#2563eb', fontWeight: 500 }}
                  />
                  <Area type="monotone" dataKey="hours" stroke="#2563eb" strokeWidth={3} fillOpacity={1} fill="url(#colorPrimary)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-col">
            <h2 className="text-lg font-semibold mb-4">Quick Tools</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {quickActions.map((action, idx) => {
                const Icon = action.icon;
                return (
                  <button
                    key={idx}
                    onClick={() => navigate(action.path)}
                    className={`bg-white border border-border rounded-xl p-5 flex flex-col items-center justify-center text-center group cursor-pointer hover:border-blue-300 hover:shadow-sm transition-all relative overflow-hidden`}
                  >
                    <div className={`p-3 rounded-xl ${action.bg} ${action.color} mb-3 border ${action.border} transition-transform group-hover:scale-105`}>
                      <Icon size={24} />
                    </div>
                    <h3 className="font-medium text-sm">{action.title}</h3>
                  </button>
                );
              })}
            </div>
          </div>

        </div>

        {/* Right Col (AI Coach & Activity) */}
        <div className="flex flex-col gap-8">
          
          {/* AI Study Coach */}
          <div className="bg-white border border-blue-200 rounded-2xl p-6 relative overflow-hidden shadow-sm">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <BrainCircuit className="text-primary" size={20} /> AI Study Coach
            </h2>
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-sm text-textSecondary leading-relaxed">
               <p className="mb-2">"Your consistency is looking great! However, I noticed you haven't reviewed <strong className="text-primary">Physics</strong> recently.</p>
               <p>I recommend a 25-minute Focus Session on Physics using the Revision Mode today."</p>
            </div>
            <button onClick={() => navigate('/revision')} className="mt-4 w-full py-2.5 text-sm font-medium text-white bg-primary hover:bg-blue-700 rounded-lg transition-colors flex items-center justify-center gap-2 shadow-sm">
              Start Revision <ChevronRight size={16} />
            </button>
          </div>

          {/* Recent Activity */}
          <div className="bg-white border border-border rounded-2xl p-6 flex-1 flex flex-col shadow-sm">
            <h2 className="text-lg font-semibold mb-4">Recent Activity</h2>
            <div className="flex-1 flex flex-col gap-3">
              {recentActivity.map(act => {
                const Icon = act.icon;
                return (
                  <div key={act.id} className="flex items-start gap-3 p-3 rounded-xl bg-gray-50 border border-border hover:bg-gray-100 transition-colors cursor-pointer">
                    <div className={`p-2 rounded-lg ${act.bg} ${act.color} border border-border mt-0.5`}>
                      <Icon size={14} />
                    </div>
                    <div className="flex-1">
                      <h4 className="text-sm font-medium text-textPrimary">{act.title}</h4>
                      <p className="text-[10px] font-medium text-textSecondary uppercase tracking-wider mt-0.5">{act.time}</p>
                    </div>
                  </div>
                );
              })}
              
              <button className="mt-auto w-full py-2.5 text-sm font-medium text-textSecondary hover:text-textPrimary bg-gray-50 border border-border rounded-xl hover:bg-gray-100 transition-colors flex items-center justify-center gap-1">
                View All History
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
