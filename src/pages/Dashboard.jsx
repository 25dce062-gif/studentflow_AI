import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabaseClient';
import { Flame, Clock, Target, ChevronRight, Zap, BookOpen, BrainCircuit, Activity, Bell, FileText, CheckCircle2 } from 'lucide-react';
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
      const { data: pdfs } = await supabase.from('documents').select('*').eq('user_id', currentUser.id).order('created_at', { ascending: false }).limit(3);
      setTotalPdfs(pdfs?.length || 0);
      if (pdfs) setRecentDocs(pdfs);

      // Fetch Focus Sessions
      const { data: sessions } = await supabase.from('focus_sessions').select('duration, created_at').eq('user_id', currentUser.id);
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
        setChartData([{ name: 'Mon', hours: daysMap[1] }, { name: 'Tue', hours: daysMap[2] }, { name: 'Wed', hours: daysMap[3] }, { name: 'Thu', hours: daysMap[4] }, { name: 'Fri', hours: daysMap[5] }, { name: 'Sat', hours: daysMap[6] }, { name: 'Sun', hours: daysMap[0] }]);
      }

      setHealthScore(Math.min(100, (pdfs?.length || 0) * 10 + 30)); 
    };
    fetchDashboardData();
  }, [currentUser]);

  return (
    <div className="p-6 md:p-10 w-full max-w-[1400px] mx-auto h-full flex flex-col overflow-y-auto scrollbar-hide bg-white dark:bg-darkBg font-sans text-gray-900 dark:text-slate-100 transition-colors duration-200">
      
      <div className="mb-10">
        <p className="text-gray-500 dark:text-slate-400 text-sm font-bold mb-1 tracking-widest uppercase">Student Portal</p>
        <h1 className="text-4xl font-extrabold tracking-tight">
          Welcome back, <span className="text-blue-600 dark:text-blue-400">{currentUser?.email?.split('@')[0] || 'Student'}</span>
        </h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
        <div className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder rounded-[24px] p-6 shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400"><Activity size={24} /></div>
            <span className="text-xs font-bold text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-950 px-3 py-1 rounded-full">AI Score</span>
          </div>
          <h3 className="text-4xl font-black">{healthScore}<span className="text-lg text-gray-400 dark:text-slate-500 font-bold">/100</span></h3>
          <div className="w-full h-2 bg-gray-100 dark:bg-slate-800 rounded-full mt-4 overflow-hidden"><div className="h-full bg-blue-600 dark:bg-blue-500" style={{ width: `${healthScore}%` }}></div></div>
        </div>

        <div className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder rounded-[24px] p-6 shadow-sm">
          <div className="p-3 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 w-max mb-4"><Clock size={24} /></div>
          <h3 className="text-4xl font-black mb-1">{studyHours} h</h3>
          <p className="text-gray-500 dark:text-slate-400 font-medium">Total Focus Time</p>
        </div>

        <div className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder rounded-[24px] p-6 shadow-sm">
          <div className="p-3 rounded-2xl bg-green-50 dark:bg-green-950/60 text-green-600 dark:text-green-400 w-max mb-4"><BookOpen size={24} /></div>
          <h3 className="text-4xl font-black mb-1">{totalPdfs}</h3>
          <p className="text-gray-500 dark:text-slate-400 font-medium">Vault Documents</p>
        </div>
        
        <div className="bg-gradient-to-br from-blue-600 to-indigo-600 rounded-[24px] p-6 shadow-md text-white relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-10 -mt-10"></div>
          <div>
            <div className="flex items-center gap-2 mb-2"><BrainCircuit size={20}/> <span className="font-bold">AI Coach</span></div>
            <p className="text-blue-100 text-sm font-medium leading-relaxed mb-4">You haven't reviewed your recent documents. Generate flashcards to improve retention.</p>
          </div>
          <button onClick={() => navigate('/library')} className="w-full py-2.5 bg-white text-blue-700 font-bold rounded-xl shadow-sm hover:scale-[1.02] transition-transform cursor-pointer">Go to Library</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pb-10">
        
        <div className="lg:col-span-2 flex flex-col gap-8">
          <div className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder rounded-[24px] p-8 shadow-sm">
            <h2 className="text-xl font-bold mb-6">Weekly Analytics</h2>
            <div className="w-full h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorPrimary" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#2563eb" stopOpacity={0.2}/><stop offset="95%" stopColor="#2563eb" stopOpacity={0}/></linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" className="dark:stroke-slate-800" vertical={false} />
                  <XAxis dataKey="name" stroke="#9ca3af" tick={{fill: '#6b7280', fontSize: 12}} axisLine={false} tickLine={false} />
                  <YAxis stroke="#9ca3af" tick={{fill: '#6b7280', fontSize: 12}} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', backgroundColor: '#1e293b', color: '#fff' }} />
                  <Area type="monotone" dataKey="hours" stroke="#2563eb" strokeWidth={4} fillOpacity={1} fill="url(#colorPrimary)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-8">
          <div className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder rounded-[24px] p-6 shadow-sm flex flex-col">
            <h2 className="text-xl font-bold mb-6">Continue Studying</h2>
            <div className="flex-1 flex flex-col gap-3">
              {recentDocs.length === 0 ? (
                 <div className="text-center text-gray-400 dark:text-slate-500 py-10"><p>No documents found</p></div>
              ) : (
                recentDocs.map(doc => (
                  <div key={doc.id} onClick={() => navigate(`/workspace/${doc.id}`)} className="flex items-center gap-4 p-4 rounded-2xl bg-gray-50 dark:bg-darkSurfaceHover border border-transparent hover:border-blue-200 dark:hover:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-all cursor-pointer group">
                    <div className="w-12 h-12 bg-white dark:bg-darkSurface rounded-xl shadow-sm flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0"><FileText size={20}/></div>
                    <div className="flex-1 overflow-hidden">
                      <h4 className="font-bold text-gray-900 dark:text-slate-100 truncate">{doc.name}</h4>
                      <p className="text-xs text-gray-500 dark:text-slate-400 font-medium flex items-center gap-1 mt-1"><CheckCircle2 size={12} className="text-green-500"/> Workspace Ready</p>
                    </div>
                  </div>
                ))
              )}
            </div>
            <button onClick={() => navigate('/library')} className="mt-6 w-full py-3 bg-gray-50 dark:bg-darkSurfaceHover hover:bg-gray-100 dark:hover:bg-slate-800 border border-gray-200 dark:border-darkBorder text-gray-700 dark:text-slate-200 font-bold rounded-xl transition-colors cursor-pointer">View Library</button>
          </div>
        </div>
      </div>
    </div>
  );
}
