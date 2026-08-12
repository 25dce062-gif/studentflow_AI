import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabaseClient';
import { 
  Flame, 
  Clock, 
  Target, 
  ChevronRight, 
  Zap, 
  BookOpen, 
  BrainCircuit, 
  Activity, 
  FileText, 
  CheckCircle2, 
  Sparkles, 
  Bot, 
  Layers, 
  ArrowRight 
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { motion } from 'framer-motion';

export default function Dashboard() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const [studyHours, setStudyHours] = useState(0);
  const [totalPdfs, setTotalPdfs] = useState(0);
  const [healthScore, setHealthScore] = useState(0);
  const [recentDocs, setRecentDocs] = useState([]);
  
  const [chartData, setChartData] = useState([
    { name: 'Mon', hours: 0 }, { name: 'Tue', hours: 0 }, { name: 'Wed', hours: 0 },
    { name: 'Thu', hours: 0 }, { name: 'Fri', hours: 0 }, { name: 'Sat', hours: 0 }, { name: 'Sun', hours: 0 }
  ]);

  useEffect(() => {
    if (!currentUser) return;
    const fetchDashboardData = async () => {
      // Fetch PDFs
      const { data: pdfs } = await supabase
        .from('documents')
        .select('*')
        .eq('user_id', currentUser.id)
        .order('created_at', { ascending: false })
        .limit(3);
      
      setTotalPdfs(pdfs?.length || 0);
      if (pdfs) setRecentDocs(pdfs);

      // Fetch Focus Sessions
      const { data: sessions } = await supabase
        .from('focus_sessions')
        .select('duration, created_at')
        .eq('user_id', currentUser.id);
        
      if (sessions) {
        let totalSeconds = 0;
        const daysMap = { 0:0, 1:0, 2:0, 3:0, 4:0, 5:0, 6:0 }; 
        sessions.forEach(session => {
          if (session.duration) {
            totalSeconds += session.duration;
            daysMap[new Date(session.created_at).getDay()] += (session.duration / 3600);
          }
        });
        setStudyHours((totalSeconds / 3600).toFixed(1));
        setChartData([
          { name: 'Mon', hours: Number(daysMap[1].toFixed(1)) },
          { name: 'Tue', hours: Number(daysMap[2].toFixed(1)) },
          { name: 'Wed', hours: Number(daysMap[3].toFixed(1)) },
          { name: 'Thu', hours: Number(daysMap[4].toFixed(1)) },
          { name: 'Fri', hours: Number(daysMap[5].toFixed(1)) },
          { name: 'Sat', hours: Number(daysMap[6].toFixed(1)) },
          { name: 'Sun', hours: Number(daysMap[0].toFixed(1)) }
        ]);
      }

      setHealthScore(Math.min(100, (pdfs?.length || 0) * 10 + 35)); 
    };
    fetchDashboardData();
  }, [currentUser]);

  const quickActions = [
    { title: 'AI Study Chat', desc: 'Ask doubts & get explanations', icon: Bot, path: '/ai', color: 'from-purple-500/20 to-indigo-500/20' },
    { title: 'Revision Mode', desc: 'Spaced repetition & cheat sheets', icon: Layers, path: '/revision', color: 'from-violet-500/20 to-fuchsia-500/20' },
    { title: 'MCQ Generator', desc: 'Custom quiz tests from PDFs', icon: BrainCircuit, path: '/mcq', color: 'from-blue-500/20 to-cyan-500/20' },
    { title: 'Focus Timer', desc: '25m Pomodoro deep work', icon: Target, path: '/focus', color: 'from-emerald-500/20 to-teal-500/20' },
  ];

  return (
    <div className="p-6 md:p-10 w-full max-w-[1400px] mx-auto h-full flex flex-col overflow-y-auto scrollbar-hide bg-[#09090f] font-sans text-slate-100 selection:bg-purple-500/30 selection:text-purple-200">
      
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs font-semibold mb-2">
            <Sparkles size={13} className="text-purple-400" />
            <span>Student AI Workspace</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white font-display">
            Welcome back, <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-indigo-400">{currentUser?.email?.split('@')[0] || 'Student'}</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">Here is your daily study intelligence briefing.</p>
        </div>

        <button 
          onClick={() => navigate('/ai')}
          className="btn-primary py-2.5 px-5 text-xs sm:text-sm shrink-0"
        >
          <Bot size={16} />
          <span>Launch AI Tutor</span>
        </button>
      </div>

      {/* Top Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        
        {/* Metric 1: AI Score */}
        <div className="glass-card p-6 relative overflow-hidden flex flex-col justify-between">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 rounded-2xl bg-purple-500/15 border border-purple-500/20 text-purple-400">
              <Activity size={22} />
            </div>
            <span className="text-xs font-semibold text-purple-300 bg-purple-500/10 border border-purple-500/20 px-3 py-1 rounded-full">
              Readiness
            </span>
          </div>
          <div>
            <h3 className="text-3xl sm:text-4xl font-black text-white mb-2">
              {healthScore}<span className="text-lg text-slate-500 font-medium">/100</span>
            </h3>
            <div className="w-full h-2 bg-white/[0.06] rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full transition-all duration-700" 
                style={{ width: `${healthScore}%` }}
              />
            </div>
          </div>
        </div>

        {/* Metric 2: Study Hours */}
        <div className="glass-card p-6 relative overflow-hidden flex flex-col justify-between">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 rounded-2xl bg-indigo-500/15 border border-indigo-500/20 text-indigo-400">
              <Clock size={22} />
            </div>
            <span className="text-xs font-semibold text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1 rounded-full">
              Pomodoro
            </span>
          </div>
          <div>
            <h3 className="text-3xl sm:text-4xl font-black text-white mb-1">{studyHours} <span className="text-lg text-slate-500 font-medium">hrs</span></h3>
            <p className="text-slate-400 text-xs font-medium">Total Focused Learning</p>
          </div>
        </div>

        {/* Metric 3: Vault Documents */}
        <div className="glass-card p-6 relative overflow-hidden flex flex-col justify-between">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/20 text-emerald-400">
              <BookOpen size={22} />
            </div>
            <span className="text-xs font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full">
              RAG Indexed
            </span>
          </div>
          <div>
            <h3 className="text-3xl sm:text-4xl font-black text-white mb-1">{totalPdfs} <span className="text-lg text-slate-500 font-medium">docs</span></h3>
            <p className="text-slate-400 text-xs font-medium">Indexed Study Materials</p>
          </div>
        </div>
        
        {/* Metric 4: AI Coach Pro Card */}
        <div className="glass-card p-6 bg-gradient-to-br from-purple-600/30 via-purple-900/20 to-[#10101c] border-purple-500/40 relative overflow-hidden flex flex-col justify-between shadow-[0_0_30px_rgba(139,92,246,0.2)]">
          <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-2xl pointer-events-none" />
          <div>
            <div className="flex items-center gap-2 mb-2">
              <BrainCircuit size={18} className="text-purple-400" />
              <span className="font-bold text-sm text-purple-200">AI Study Advisor</span>
            </div>
            <p className="text-slate-300 text-xs leading-relaxed mb-4">
              Review your indexed course PDFs and generate quick MCQs to reinforce retention.
            </p>
          </div>
          <button 
            onClick={() => navigate('/library')}
            className="w-full py-2 bg-purple-500 hover:bg-purple-400 text-white font-semibold text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-1.5"
          >
            <span>Open Library Vault</span>
            <ArrowRight size={13} />
          </button>
        </div>

      </div>

      {/* Quick Launchpad Grid */}
      <div className="mb-8">
        <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Study Accelerators</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickActions.map((action, idx) => {
            const Icon = action.icon;
            return (
              <div
                key={idx}
                onClick={() => navigate(action.path)}
                className="glass-card-hover p-4 rounded-2xl cursor-pointer flex items-center gap-3.5 group"
              >
                <div className="p-2.5 rounded-xl bg-purple-500/15 border border-purple-500/20 text-purple-400 group-hover:scale-110 group-hover:bg-purple-500/25 group-hover:text-purple-300 transition-all duration-300">
                  <Icon size={20} />
                </div>
                <div className="flex-1 overflow-hidden">
                  <h4 className="text-sm font-semibold text-white group-hover:text-purple-300 transition-colors">{action.title}</h4>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">{action.desc}</p>
                </div>
                <ChevronRight size={16} className="text-slate-600 group-hover:text-purple-400 group-hover:translate-x-0.5 transition-all" />
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Charts & Recent Documents Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pb-10">
        
        {/* Left Column: Weekly Analytics AreaChart */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="glass-card p-6 sm:p-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-bold text-white">Weekly Focus Analytics</h2>
                <p className="text-xs text-slate-400 mt-0.5">Hours logged in deep study sessions</p>
              </div>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-white/[0.04] text-slate-300 border border-white/[0.08]">
                Last 7 Days
              </span>
            </div>

            <div className="w-full h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorPurple" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.35}/>
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" vertical={false} />
                  <XAxis dataKey="name" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ 
                      borderRadius: '16px', 
                      border: '1px solid rgba(255, 255, 255, 0.1)', 
                      boxShadow: '0 10px 30px rgba(0,0,0,0.5)', 
                      backgroundColor: '#10101c', 
                      color: '#f8fafc',
                      backdropFilter: 'blur(12px)'
                    }} 
                  />
                  <Area 
                    type="monotone" 
                    dataKey="hours" 
                    stroke="#8b5cf6" 
                    strokeWidth={3} 
                    fillOpacity={1} 
                    fill="url(#colorPurple)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Right Column: Recent Documents */}
        <div className="flex flex-col gap-6">
          <div className="glass-card p-6 flex flex-col h-full justify-between">
            <div>
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-base font-bold text-white">Recent Documents</h2>
                <button 
                  onClick={() => navigate('/library')}
                  className="text-xs font-semibold text-purple-400 hover:text-purple-300 transition-colors cursor-pointer"
                >
                  View All
                </button>
              </div>

              <div className="flex flex-col gap-3">
                {recentDocs.length === 0 ? (
                  <div className="text-center text-slate-500 py-12 rounded-2xl bg-white/[0.02] border border-white/[0.04]">
                    <FileText size={28} className="mx-auto mb-2 opacity-40 text-purple-400" />
                    <p className="text-xs">No documents uploaded yet</p>
                    <button 
                      onClick={() => navigate('/library')}
                      className="mt-3 text-xs text-purple-400 hover:underline font-semibold"
                    >
                      Upload First PDF
                    </button>
                  </div>
                ) : (
                  recentDocs.map(doc => (
                    <div 
                      key={doc.id} 
                      onClick={() => navigate(`/workspace/${doc.id}`)} 
                      className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/[0.06] hover:border-purple-500/30 transition-all cursor-pointer group"
                    >
                      <div className="w-10 h-10 bg-purple-500/15 border border-purple-500/20 rounded-xl flex items-center justify-center text-purple-300 shrink-0 group-hover:scale-105 transition-transform">
                        <FileText size={18} />
                      </div>
                      <div className="flex-1 overflow-hidden">
                        <h4 className="text-xs font-semibold text-slate-200 truncate group-hover:text-purple-300 transition-colors">
                          {doc.name}
                        </h4>
                        <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <CheckCircle2 size={11} className="text-emerald-400" /> 
                          <span>Interactive AI Ready</span>
                        </p>
                      </div>
                      <ChevronRight size={14} className="text-slate-600 group-hover:text-purple-400 transition-colors" />
                    </div>
                  ))
                )}
              </div>
            </div>

            <button 
              onClick={() => navigate('/library')} 
              className="mt-6 w-full btn-secondary py-2.5 text-xs font-semibold"
            >
              <BookOpen size={14} />
              <span>Manage Study Library</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
