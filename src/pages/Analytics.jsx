import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Activity, TrendingUp, TrendingDown, Target, BrainCircuit, AlertTriangle, ShieldCheck, Clock, BookOpen, CheckCircle, Flame } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ResponsiveContainer, Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export default function Analytics() {
  const { currentUser } = useAuth();
  
  // Mock Data for demonstration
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

  const overallProgress = 68;

  return (
    <div className="flex flex-col h-full bg-white dark:bg-darkBg font-sans text-gray-900 dark:text-slate-100 w-full max-w-[1600px] mx-auto px-4 sm:px-8 py-8 overflow-y-auto scrollbar-hide transition-colors duration-200">
      
      {/* Header Area */}
      <div className="flex flex-col md:flex-row items-start justify-between gap-6 mb-10">
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight flex items-center gap-3">
            <Activity className="text-blue-600 dark:text-blue-400" size={32} /> Study Analytics
          </h1>
          <p className="text-gray-500 dark:text-slate-400 font-medium mt-2 max-w-lg">
            Track your learning progress and improve your study performance.
          </p>
        </div>
        
        <div className="bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-900/60 px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-sm">
          <BrainCircuit size={18} className="text-blue-600 dark:text-blue-400" />
          <span className="text-sm font-bold text-blue-700 dark:text-blue-300">AI Analysis Active</span>
        </div>
      </div>

      {/* Analytics Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
        <div className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder p-5 rounded-2xl shadow-sm flex flex-col justify-center">
          <div className="flex items-center gap-2 text-gray-500 dark:text-slate-400 mb-2">
            <Clock size={18} />
            <span className="text-sm font-bold">Study Hours</span>
          </div>
          <span className="text-3xl font-extrabold text-gray-900 dark:text-slate-100">42<span className="text-base text-gray-400 dark:text-slate-500 font-medium ml-1">hrs</span></span>
        </div>
        
        <div className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder p-5 rounded-2xl shadow-sm flex flex-col justify-center">
          <div className="flex items-center gap-2 text-gray-500 dark:text-slate-400 mb-2">
            <BookOpen size={18} />
            <span className="text-sm font-bold">Docs Read</span>
          </div>
          <span className="text-3xl font-extrabold text-gray-900 dark:text-slate-100">14</span>
        </div>

        <div className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder p-5 rounded-2xl shadow-sm flex flex-col justify-center">
          <div className="flex items-center gap-2 text-gray-500 dark:text-slate-400 mb-2">
            <Target size={18} />
            <span className="text-sm font-bold">MCQs Done</span>
          </div>
          <span className="text-3xl font-extrabold text-gray-900 dark:text-slate-100">350</span>
        </div>

        <div className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder p-5 rounded-2xl shadow-sm flex flex-col justify-center">
          <div className="flex items-center gap-2 text-gray-500 dark:text-slate-400 mb-2">
            <CheckCircle size={18} />
            <span className="text-sm font-bold">Quiz Accuracy</span>
          </div>
          <span className="text-3xl font-extrabold text-gray-900 dark:text-slate-100">76<span className="text-base text-gray-400 dark:text-slate-500 font-medium">%</span></span>
        </div>

        <div className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder p-5 rounded-2xl shadow-sm flex flex-col justify-center">
          <div className="flex items-center gap-2 text-orange-500 mb-2">
            <Flame size={18} />
            <span className="text-sm font-bold text-gray-700 dark:text-slate-300">Streak</span>
          </div>
          <span className="text-3xl font-extrabold text-gray-900 dark:text-slate-100">5<span className="text-base text-gray-400 dark:text-slate-500 font-medium ml-1">days</span></span>
        </div>

        <div className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder p-5 rounded-2xl shadow-sm flex flex-col justify-center">
          <div className="flex items-center gap-2 text-gray-500 dark:text-slate-400 mb-2">
            <ShieldCheck size={18} />
            <span className="text-sm font-bold">Mastered</span>
          </div>
          <span className="text-3xl font-extrabold text-gray-900 dark:text-slate-100">12<span className="text-base text-gray-400 dark:text-slate-500 font-medium ml-1">topics</span></span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        
        {/* Radar Chart */}
        <div className="lg:col-span-1 bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder p-6 rounded-2xl shadow-sm flex flex-col items-center">
          <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 w-full mb-4">Subject Mastery</h3>
          <div className="w-full h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="75%" data={topicData}>
                <PolarGrid stroke="#64748b" strokeOpacity={0.3} />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 600 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                <Radar name="Accuracy" dataKey="accuracy" stroke="#3b82f6" strokeWidth={2} fill="#3b82f6" fillOpacity={0.3} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.3)', color: '#f8fafc' }}
                  itemStyle={{ color: '#60a5fa', fontWeight: 'bold' }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bar Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder p-6 rounded-2xl shadow-sm">
          <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-4">Recent Test Performance</h3>
          <div className="w-full h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topicData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#64748b" strokeOpacity={0.15} vertical={false} />
                <XAxis dataKey="subject" stroke="#94a3b8" tick={{fill: '#94a3b8', fontSize: 12, fontWeight: 600}} axisLine={{ stroke: '#64748b', strokeOpacity: 0.3 }} tickLine={false} />
                <YAxis stroke="#94a3b8" tick={{fill: '#94a3b8', fontSize: 12}} axisLine={false} tickLine={false} />
                <Tooltip 
                  cursor={{fill: 'rgba(255, 255, 255, 0.05)'}}
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.3)', color: '#f8fafc' }}
                  itemStyle={{ color: '#60a5fa', fontWeight: 'bold' }}
                />
                <Bar dataKey="accuracy" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Progress Section */}
      <div className="mb-6">
        <h2 className="text-xl font-extrabold text-gray-900 dark:text-slate-100 mb-4">Progress Overview</h2>
        
        {/* Overall Completion */}
        <div className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder p-6 rounded-2xl shadow-sm mb-6">
          <div className="flex justify-between items-end mb-3">
            <h3 className="font-bold text-gray-700 dark:text-slate-300">Overall Course Completion</h3>
            <span className="text-2xl font-extrabold text-blue-600 dark:text-blue-400">{overallProgress}%</span>
          </div>
          <div className="w-full h-3 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-blue-600 dark:bg-blue-500 rounded-full" style={{ width: `${overallProgress}%` }}></div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Weak Topics */}
          <div className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder p-6 rounded-2xl shadow-sm">
            <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 flex items-center gap-2 mb-5">
              <TrendingDown size={20} className="text-red-500" /> Needs Attention
            </h3>
            <div className="space-y-4">
              {weakTopics.map((topic, i) => (
                <div key={i} className="bg-red-50 dark:bg-red-950/40 border border-red-100 dark:border-red-900/60 p-4 rounded-xl">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-bold text-gray-900 dark:text-slate-100">{topic.name}</span>
                    <span className="text-red-600 dark:text-red-400 font-extrabold">{topic.score}%</span>
                  </div>
                  <div className="w-full h-2 bg-red-100 dark:bg-red-900/60 rounded-full mb-3 overflow-hidden">
                     <div className="h-full bg-red-500 rounded-full" style={{ width: `${topic.score}%` }}></div>
                  </div>
                  <div className="flex gap-2 items-start bg-white dark:bg-darkBg p-2.5 rounded-lg border border-red-100 dark:border-red-900/40 mt-2">
                    <AlertTriangle size={16} className="text-red-500 mt-0.5 shrink-0" />
                    <p className="text-sm text-gray-700 dark:text-slate-300 font-medium leading-snug">{topic.recommend}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Strong Topics */}
          <div className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder p-6 rounded-2xl shadow-sm">
            <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 flex items-center gap-2 mb-5">
              <TrendingUp size={20} className="text-green-500" /> Mastered Topics
            </h3>
            <div className="space-y-4">
              {strongTopics.map((topic, i) => (
                <div key={i} className="bg-green-50 dark:bg-green-950/40 border border-green-100 dark:border-green-900/60 p-4 rounded-xl">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-bold text-gray-900 dark:text-slate-100">{topic.name}</span>
                    <span className="text-green-600 dark:text-green-400 font-extrabold">{topic.score}%</span>
                  </div>
                  <div className="w-full h-2 bg-green-100 dark:bg-green-900/60 rounded-full overflow-hidden">
                     <div className="h-full bg-green-500 rounded-full" style={{ width: `${topic.score}%` }}></div>
                  </div>
                  <div className="flex gap-2 items-center text-sm font-medium text-gray-600 dark:text-slate-400 mt-4">
                    <ShieldCheck size={16} className="text-green-500" /> Ready for exam level questions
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
