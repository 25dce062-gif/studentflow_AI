import React from 'react';
import { motion } from 'framer-motion';
import { Activity, TrendingUp, TrendingDown, Target, BrainCircuit, AlertTriangle, ShieldCheck, Clock, BookOpen, CheckCircle, Flame, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ResponsiveContainer, Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export default function Analytics() {
  const { currentUser } = useAuth();
  
  const topicData = [
    { subject: 'Physics', accuracy: 85, fullMark: 100 },
    { subject: 'Math', accuracy: 65, fullMark: 100 },
    { subject: 'Chemistry', accuracy: 45, fullMark: 100 },
    { subject: 'Biology', accuracy: 92, fullMark: 100 },
    { subject: 'Computer Sci', accuracy: 78, fullMark: 100 },
  ];

  const weakTopics = [
    { name: 'Organic Chemistry', score: 42, recommend: 'Review IUPAC Nomenclature rules & reaction mechanisms.' },
    { name: 'Calculus - Integrals', score: 55, recommend: 'Practice integration by parts and substitution techniques.' }
  ];

  const strongTopics = [
    { name: 'Genetics & Evolution', score: 95 },
    { name: 'Kinematics & Dynamics', score: 88 },
    { name: 'Data Structures & Algorithms', score: 82 }
  ];

  const overallProgress = 68;

  return (
    <div className="flex flex-col h-full bg-[#09090f] font-sans text-slate-100 w-full max-w-[1600px] mx-auto px-4 sm:px-8 py-8 overflow-y-auto scrollbar-hide">
      
      {/* Header Area */}
      <div className="flex flex-col md:flex-row items-start justify-between gap-6 mb-8">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs font-semibold mb-2">
            <Sparkles size={13} className="text-purple-400" />
            <span>Mastery Diagnostics</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white font-display flex items-center gap-3">
            <Activity className="text-purple-400" size={32} /> Study Analytics
          </h1>
          <p className="text-slate-400 font-medium text-xs sm:text-sm mt-1 max-w-lg">
            Track retention rates, concept mastery, and real-time knowledge gaps.
          </p>
        </div>
        
        <div className="glass-card px-4 py-2.5 rounded-2xl flex items-center gap-2.5 border-purple-500/30">
          <BrainCircuit size={18} className="text-purple-400 animate-pulse" />
          <span className="text-xs font-bold text-purple-200">AI Diagnostic Engine Active</span>
        </div>
      </div>

      {/* Analytics Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5 mb-8">
        <div className="glass-card-hover p-4 rounded-2xl flex flex-col justify-center">
          <div className="flex items-center gap-2 text-slate-400 mb-2">
            <Clock size={16} className="text-purple-400" />
            <span className="text-xs font-bold">Study Time</span>
          </div>
          <span className="text-2xl font-black text-white">42<span className="text-xs text-slate-400 font-medium ml-1">hrs</span></span>
        </div>
        
        <div className="glass-card-hover p-4 rounded-2xl flex flex-col justify-center">
          <div className="flex items-center gap-2 text-slate-400 mb-2">
            <BookOpen size={16} className="text-purple-400" />
            <span className="text-xs font-bold">Docs Read</span>
          </div>
          <span className="text-2xl font-black text-white">14</span>
        </div>

        <div className="glass-card-hover p-4 rounded-2xl flex flex-col justify-center">
          <div className="flex items-center gap-2 text-slate-400 mb-2">
            <Target size={16} className="text-purple-400" />
            <span className="text-xs font-bold">MCQs Done</span>
          </div>
          <span className="text-2xl font-black text-white">350</span>
        </div>

        <div className="glass-card-hover p-4 rounded-2xl flex flex-col justify-center">
          <div className="flex items-center gap-2 text-slate-400 mb-2">
            <CheckCircle size={16} className="text-emerald-400" />
            <span className="text-xs font-bold">Quiz Accuracy</span>
          </div>
          <span className="text-2xl font-black text-white">76<span className="text-xs text-slate-400 font-medium ml-1">%</span></span>
        </div>

        <div className="glass-card-hover p-4 rounded-2xl flex flex-col justify-center">
          <div className="flex items-center gap-2 text-amber-400 mb-2">
            <Flame size={16} />
            <span className="text-xs font-bold text-slate-300">Streak</span>
          </div>
          <span className="text-2xl font-black text-white">5<span className="text-xs text-slate-400 font-medium ml-1">days</span></span>
        </div>

        <div className="glass-card-hover p-4 rounded-2xl flex flex-col justify-center">
          <div className="flex items-center gap-2 text-slate-400 mb-2">
            <ShieldCheck size={16} className="text-purple-400" />
            <span className="text-xs font-bold">Mastered</span>
          </div>
          <span className="text-2xl font-black text-white">12<span className="text-xs text-slate-400 font-medium ml-1">topics</span></span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        
        {/* Radar Chart */}
        <div className="lg:col-span-1 glass-card p-6 rounded-3xl flex flex-col items-center">
          <h3 className="text-sm font-bold text-white w-full mb-3 font-display">Subject Mastery Radar</h3>
          <div className="w-full h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="70%" data={topicData}>
                <PolarGrid stroke="#ffffff" strokeOpacity={0.08} />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 600 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                <Radar name="Accuracy" dataKey="accuracy" stroke="#8b5cf6" strokeWidth={2} fill="#8b5cf6" fillOpacity={0.35} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0d0c18', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#f8fafc', fontSize: '11px' }}
                  itemStyle={{ color: '#c084fc', fontWeight: 'bold' }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bar Chart */}
        <div className="lg:col-span-2 glass-card p-6 rounded-3xl">
          <h3 className="text-sm font-bold text-white mb-3 font-display">Recent Assessment Scores</h3>
          <div className="w-full h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topicData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff" strokeOpacity={0.05} vertical={false} />
                <XAxis dataKey="subject" stroke="#64748b" tick={{fill: '#94a3b8', fontSize: 11, fontWeight: 600}} axisLine={{ stroke: '#ffffff', strokeOpacity: 0.1 }} tickLine={false} />
                <YAxis stroke="#64748b" tick={{fill: '#94a3b8', fontSize: 11}} axisLine={false} tickLine={false} />
                <Tooltip 
                  cursor={{fill: 'rgba(255, 255, 255, 0.03)'}}
                  contentStyle={{ backgroundColor: '#0d0c18', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#f8fafc', fontSize: '11px' }}
                  itemStyle={{ color: '#c084fc', fontWeight: 'bold' }}
                />
                <Bar dataKey="accuracy" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Progress Section */}
      <div className="mb-6">
        <h2 className="text-lg font-bold text-white mb-4 font-display">Curriculum Mastery</h2>
        
        {/* Overall Completion */}
        <div className="glass-card p-6 rounded-3xl mb-6">
          <div className="flex justify-between items-end mb-3">
            <h3 className="font-bold text-xs text-slate-300 uppercase tracking-wider">Overall Course Completion</h3>
            <span className="text-xl font-black text-purple-300">{overallProgress}%</span>
          </div>
          <div className="w-full h-2.5 bg-white/[0.06] rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full shadow-[0_0_12px_rgba(139,92,246,0.5)]" style={{ width: `${overallProgress}%` }} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Weak Topics */}
          <div className="glass-card p-6 rounded-3xl">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-4 font-display">
              <TrendingDown size={16} className="text-rose-400" /> Needs Attention
            </h3>
            <div className="space-y-3">
              {weakTopics.map((topic, i) => (
                <div key={i} className="bg-rose-500/10 border border-rose-500/20 p-4 rounded-2xl">
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="font-bold text-xs text-white">{topic.name}</span>
                    <span className="text-rose-400 font-extrabold text-xs">{topic.score}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-white/[0.06] rounded-full mb-3 overflow-hidden">
                     <div className="h-full bg-rose-500 rounded-full" style={{ width: `${topic.score}%` }} />
                  </div>
                  <div className="flex gap-2 items-start bg-white/[0.03] p-2.5 rounded-xl border border-white/[0.06]">
                    <AlertTriangle size={14} className="text-rose-400 mt-0.5 shrink-0" />
                    <p className="text-[11px] text-slate-300 font-medium leading-relaxed">{topic.recommend}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Strong Topics */}
          <div className="glass-card p-6 rounded-3xl">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-4 font-display">
              <TrendingUp size={16} className="text-emerald-400" /> Mastered Topics
            </h3>
            <div className="space-y-3">
              {strongTopics.map((topic, i) => (
                <div key={i} className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-2xl">
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="font-bold text-xs text-white">{topic.name}</span>
                    <span className="text-emerald-400 font-extrabold text-xs">{topic.score}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                     <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${topic.score}%` }} />
                  </div>
                  <div className="flex gap-2 items-center text-[11px] font-medium text-emerald-300 mt-3">
                    <ShieldCheck size={14} className="text-emerald-400" /> Ready for advanced examination
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
