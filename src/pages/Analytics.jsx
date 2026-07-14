import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Activity, TrendingUp, TrendingDown, Target, BrainCircuit, AlertTriangle, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ResponsiveContainer, Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export default function Analytics() {
  const { currentUser } = useAuth();
  
  // Mock Data for demonstration (as actual MCQ/Test results structure isn't fully defined yet)
  // In a real app, this would be computed from user's test history in Firestore
  const topicData = [
    { subject: 'Physics', accuracy: 85, fullMark: 100 },
    { subject: 'Math', accuracy: 65, fullMark: 100 },
    { subject: 'Chemistry', accuracy: 45, fullMark: 100 },
    { subject: 'Biology', accuracy: 92, fullMark: 100 },
    { subject: 'Computer Sci', accuracy: 78, fullMark: 100 },
  ];

  const weakTopics = [
    { name: 'Organic Chemistry', score: 42, recommend: 'Review IUPAC Nomenclature rules.' },
    { name: 'Calculus - Integrals', score: 55, recommend: 'Practice integration by parts.' }
  ];

  const strongTopics = [
    { name: 'Genetics', score: 95 },
    { name: 'Kinematics', score: 88 },
    { name: 'Data Structures', score: 82 }
  ];

  return (
    <div className="flex flex-col h-full relative max-w-6xl mx-auto w-full pt-8 px-4 md:px-8 pb-12 overflow-y-auto scrollbar-hide">
      
      <div className="relative z-10 flex flex-col md:flex-row items-start justify-between gap-6 mb-10">
        <div>
          <h1 className="text-4xl font-display font-bold text-white tracking-tight flex items-center gap-3">
            <div className="p-3 bg-black/40 rounded-2xl border border-white/10 shadow-[0_0_20px_rgba(255,255,255,0.05)] backdrop-blur-md">
              <Activity size={28} className="text-primary" />
            </div>
            Weakness Analyzer
          </h1>
          <p className="text-white/50 text-sm mt-3 ml-2 font-medium">Identify gaps. Optimize study time.</p>
        </div>
        
        <div className="bg-primary/10 border border-primary/20 px-4 py-2 rounded-xl flex items-center gap-2">
          <BrainCircuit size={16} className="text-primary" />
          <span className="text-sm font-medium text-primary">AI Analysis Active</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8 relative z-10">
        
        {/* Radar Chart */}
        <div className="lg:col-span-1 glass-card p-6 flex flex-col items-center">
          <h3 className="text-lg font-display font-semibold text-white w-full mb-4">Subject Mastery</h3>
          <div className="w-full h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="80%" data={topicData}>
                <PolarGrid stroke="rgba(255,255,255,0.1)" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: 10 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                <Radar name="Accuracy" dataKey="accuracy" stroke="#06b6d4" fill="#06b6d4" fillOpacity={0.4} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bar Chart */}
        <div className="lg:col-span-2 glass-card p-6">
          <h3 className="text-lg font-display font-semibold text-white mb-4">Recent Test Performance</h3>
          <div className="w-full h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topicData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="subject" stroke="rgba(255,255,255,0.3)" tick={{fill: 'rgba(255,255,255,0.5)', fontSize: 12}} />
                <YAxis stroke="rgba(255,255,255,0.3)" tick={{fill: 'rgba(255,255,255,0.5)', fontSize: 12}} />
                <Tooltip 
                  cursor={{fill: 'rgba(255,255,255,0.05)'}}
                  contentStyle={{ backgroundColor: 'rgba(5,8,16,0.9)', border: '1px solid rgba(6,182,212,0.3)', borderRadius: '12px' }}
                  itemStyle={{ color: '#06b6d4' }}
                />
                <Bar dataKey="accuracy" fill="url(#colorCyan)" radius={[4, 4, 0, 0]} />
                <defs>
                  <linearGradient id="colorCyan" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.2}/>
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
        {/* Weak Topics */}
        <div className="glass-card p-6 border-red-500/20">
          <h3 className="text-lg font-display font-semibold text-red-400 flex items-center gap-2 mb-6">
            <TrendingDown size={20} /> Weak Topics (Needs Attention)
          </h3>
          <div className="space-y-4">
            {weakTopics.map((topic, i) => (
              <div key={i} className="bg-red-500/5 border border-red-500/10 p-4 rounded-xl">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-medium text-white/90">{topic.name}</span>
                  <span className="text-red-400 font-bold">{topic.score}%</span>
                </div>
                <div className="w-full h-1.5 bg-black/40 rounded-full mb-3 overflow-hidden">
                   <div className="h-full bg-red-500/80 rounded-full" style={{ width: `${topic.score}%` }}></div>
                </div>
                <div className="flex gap-2 items-start bg-black/40 p-2 rounded-lg border border-red-500/10 mt-2">
                  <AlertTriangle size={14} className="text-red-400 mt-0.5 shrink-0" />
                  <p className="text-xs text-red-200/70 leading-relaxed">{topic.recommend}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Strong Topics */}
        <div className="glass-card p-6 border-green-500/20">
          <h3 className="text-lg font-display font-semibold text-green-400 flex items-center gap-2 mb-6">
            <TrendingUp size={20} /> Strong Topics (Mastered)
          </h3>
          <div className="space-y-4">
            {strongTopics.map((topic, i) => (
              <div key={i} className="bg-green-500/5 border border-green-500/10 p-4 rounded-xl">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-medium text-white/90">{topic.name}</span>
                  <span className="text-green-400 font-bold">{topic.score}%</span>
                </div>
                <div className="w-full h-1.5 bg-black/40 rounded-full overflow-hidden">
                   <div className="h-full bg-green-500/80 rounded-full" style={{ width: `${topic.score}%` }}></div>
                </div>
                <div className="flex gap-2 items-center text-xs text-green-400/70 mt-3">
                  <ShieldCheck size={14} /> Ready for exam level questions.
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

    </div>
  );
}
