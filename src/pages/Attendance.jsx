import React, { useState } from 'react';
import { UserCheck, UserX, Plus, AlertCircle, Calendar, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Attendance() {
  const [subjects, setSubjects] = useState([
    { id: 1, name: 'Computer Networks & Protocols', totalClasses: 20, presentClasses: 18 },
    { id: 2, name: 'Operating Systems & Architecture', totalClasses: 25, presentClasses: 18 },
    { id: 3, name: 'Database Management Systems', totalClasses: 15, presentClasses: 10 },
  ]);

  const markAttendance = (id, isPresent) => {
    setSubjects(subjects.map(sub => {
      if (sub.id === id) {
        return {
          ...sub,
          totalClasses: sub.totalClasses + 1,
          presentClasses: sub.presentClasses + (isPresent ? 1 : 0)
        };
      }
      return sub;
    }));
  };

  const overallPercentage = subjects.length > 0 
    ? Math.round(subjects.reduce((acc, curr) => acc + (curr.presentClasses / curr.totalClasses), 0) / subjects.length * 100) 
    : 0;

  return (
    <div className="flex flex-col h-full relative max-w-5xl mx-auto w-full pt-8 px-4 md:px-8 pb-12 overflow-y-auto scrollbar-hide bg-[#09090f] text-slate-100">
      <div className="flex justify-between items-center mb-8">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs font-semibold mb-2">
            <Sparkles size={13} className="text-purple-400" />
            <span>Academic Compliance</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white font-display flex items-center gap-3">
            <div className="p-2 bg-purple-500/15 border border-purple-500/25 rounded-2xl text-purple-400">
              <UserCheck size={24} />
            </div>
            Attendance Tracker
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">Track lecture attendance to guarantee fulfillment of academic requirements.</p>
        </div>
      </div>

      {/* Overall Score Card */}
      <div className="glass-card p-8 rounded-3xl mb-8 text-center relative overflow-hidden shadow-[0_0_40px_rgba(0,0,0,0.4)]">
        <h2 className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-2">Overall Institutional Attendance</h2>
        <div className="text-5xl md:text-6xl font-black mb-2 font-mono">
          <span className={overallPercentage >= 75 ? 'text-emerald-400' : 'text-rose-400'}>
            {overallPercentage}%
          </span>
        </div>
        {overallPercentage < 75 ? (
          <div className="flex items-center justify-center gap-2 text-rose-300 text-xs mt-3 bg-rose-500/10 py-2 px-4 rounded-xl border border-rose-500/20 max-w-md mx-auto">
            <AlertCircle size={15} /> Warning: Overall attendance is below the required 75% threshold.
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2 text-emerald-300 text-xs mt-3 bg-emerald-500/10 py-2 px-4 rounded-xl border border-emerald-500/20 max-w-md mx-auto">
            <Sparkles size={14} className="text-emerald-400" /> Good standing: You meet examination attendance eligibility.
          </div>
        )}
      </div>

      {/* Subject List */}
      <div className="space-y-4">
        <h2 className="text-sm font-bold text-white uppercase tracking-wider font-display">Course Breakdown</h2>
        {subjects.map((sub) => {
          const percentage = Math.round((sub.presentClasses / sub.totalClasses) * 100);
          const isLow = percentage < 75;

          return (
            <motion.div 
              key={sub.id}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass-card p-6 rounded-3xl"
            >
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3 className="font-bold text-sm text-white">{sub.name}</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">Classes Attended: <span className="font-mono text-purple-300">{sub.presentClasses}</span> of <span className="font-mono text-slate-300">{sub.totalClasses}</span></p>
                </div>
                <div className="text-right">
                  <span className={`text-xl font-black font-mono ${isLow ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {percentage}%
                  </span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-white/[0.06] rounded-full h-2 mb-5 overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${isLow ? 'bg-rose-500' : 'bg-emerald-500'}`} 
                  style={{ width: `${percentage}%` }}
                />
              </div>

              <div className="flex gap-3">
                <button 
                  onClick={() => markAttendance(sub.id, true)}
                  className="flex-1 bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 py-2 rounded-xl flex items-center justify-center gap-2 hover:bg-emerald-500/25 transition-colors font-bold text-xs cursor-pointer"
                >
                  <UserCheck size={14} /> Mark Present (+1)
                </button>
                <button 
                  onClick={() => markAttendance(sub.id, false)}
                  className="flex-1 bg-rose-500/15 text-rose-300 border border-rose-500/30 py-2 rounded-xl flex items-center justify-center gap-2 hover:bg-rose-500/25 transition-colors font-bold text-xs cursor-pointer"
                >
                  <UserX size={14} /> Mark Absent (+0)
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
