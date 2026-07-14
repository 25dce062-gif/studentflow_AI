import React, { useState } from 'react';
import { UserCheck, UserX, Plus, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Attendance() {
  const [subjects, setSubjects] = useState([
    { id: 1, name: 'Computer Networks', totalClasses: 20, presentClasses: 18 },
    { id: 2, name: 'Operating Systems', totalClasses: 25, presentClasses: 18 },
    { id: 3, name: 'Database Systems', totalClasses: 15, presentClasses: 10 },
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
    <div className="page-container pb-24">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold gradient-text">Attendance</h1>
          <p className="text-gray-400 text-sm">Track your class presence</p>
        </div>
        <button className="bg-gradient-primary p-3 rounded-full hover:opacity-90 transition-opacity">
          <Plus size={20} className="text-white" />
        </button>
      </div>

      <div className="glass-card p-6 rounded-2xl mb-8 text-center relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <UserCheck size={100} />
        </div>
        <h2 className="text-gray-300 text-sm mb-2">Overall Attendance</h2>
        <div className="text-5xl font-bold mb-2">
          <span className={overallPercentage >= 75 ? 'text-green-400' : 'text-red-400'}>
            {overallPercentage}%
          </span>
        </div>
        {overallPercentage < 75 && (
          <div className="flex items-center justify-center gap-2 text-red-400 text-sm mt-4 bg-red-400/10 py-2 rounded-xl border border-red-400/20">
            <AlertCircle size={16} /> Warning: Overall attendance below 75%
          </div>
        )}
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-bold">Subject Wise</h2>
        {subjects.map((sub) => {
          const percentage = Math.round((sub.presentClasses / sub.totalClasses) * 100);
          const isLow = percentage < 75;

          return (
            <motion.div 
              key={sub.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass-card p-5 rounded-2xl"
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="font-semibold">{sub.name}</h3>
                  <p className="text-xs text-gray-400">Total Classes: {sub.totalClasses}</p>
                </div>
                <div className="text-right">
                  <span className={`text-lg font-bold ${isLow ? 'text-red-400' : 'text-green-400'}`}>
                    {percentage}%
                  </span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-white/10 rounded-full h-2 mb-4">
                <div 
                  className={`h-2 rounded-full ${isLow ? 'bg-red-400' : 'bg-green-400'}`} 
                  style={{ width: `${percentage}%` }}
                ></div>
              </div>

              <div className="flex gap-2">
                <button 
                  onClick={() => markAttendance(sub.id, true)}
                  className="flex-1 bg-green-500/20 text-green-400 py-2 rounded-xl flex items-center justify-center gap-2 hover:bg-green-500/30 transition-colors"
                >
                  <UserCheck size={16} /> Present
                </button>
                <button 
                  onClick={() => markAttendance(sub.id, false)}
                  className="flex-1 bg-red-500/20 text-red-400 py-2 rounded-xl flex items-center justify-center gap-2 hover:bg-red-500/30 transition-colors"
                >
                  <UserX size={16} /> Absent
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
