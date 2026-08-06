import React, { useState } from 'react';
import { UserCheck, UserX, Plus, AlertCircle, Calendar } from 'lucide-react';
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
    <div className="flex flex-col h-full relative max-w-5xl mx-auto w-full pt-8 px-4 md:px-8 pb-12 overflow-y-auto scrollbar-hide bg-white dark:bg-darkBg text-gray-900 dark:text-slate-100 transition-colors duration-200">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <div className="p-2 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-800">
              <UserCheck size={24} />
            </div>
            Attendance Tracker
          </h1>
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">Track your class presence & stay above the 75% threshold</p>
        </div>
      </div>

      {/* Overall Score Card */}
      <div className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder p-8 rounded-2xl mb-8 text-center relative overflow-hidden shadow-sm">
        <h2 className="text-gray-500 dark:text-slate-400 text-sm font-bold uppercase tracking-wider mb-2">Overall Attendance</h2>
        <div className="text-6xl font-extrabold mb-2">
          <span className={overallPercentage >= 75 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}>
            {overallPercentage}%
          </span>
        </div>
        {overallPercentage < 75 && (
          <div className="flex items-center justify-center gap-2 text-red-600 dark:text-red-400 text-sm mt-4 bg-red-50 dark:bg-red-950/40 py-2.5 px-4 rounded-xl border border-red-200 dark:border-red-900/60 max-w-md mx-auto">
            <AlertCircle size={16} /> Warning: Overall attendance is below the required 75%
          </div>
        )}
      </div>

      {/* Subject List */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-gray-900 dark:text-slate-100">Subject Breakdown</h2>
        {subjects.map((sub) => {
          const percentage = Math.round((sub.presentClasses / sub.totalClasses) * 100);
          const isLow = percentage < 75;

          return (
            <motion.div 
              key={sub.id}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder p-6 rounded-2xl shadow-sm"
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-slate-100">{sub.name}</h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">Classes Attended: {sub.presentClasses} of {sub.totalClasses}</p>
                </div>
                <div className="text-right">
                  <span className={`text-xl font-extrabold ${isLow ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                    {percentage}%
                  </span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-gray-100 dark:bg-slate-800 rounded-full h-2.5 mb-6 overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${isLow ? 'bg-red-500' : 'bg-green-500'}`} 
                  style={{ width: `${percentage}%` }}
                ></div>
              </div>

              <div className="flex gap-3">
                <button 
                  onClick={() => markAttendance(sub.id, true)}
                  className="flex-1 bg-green-50 dark:bg-green-950/40 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800/60 py-2.5 rounded-xl flex items-center justify-center gap-2 hover:bg-green-100 dark:hover:bg-green-900/40 transition-colors font-bold text-sm cursor-pointer"
                >
                  <UserCheck size={16} /> Mark Present
                </button>
                <button 
                  onClick={() => markAttendance(sub.id, false)}
                  className="flex-1 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800/60 py-2.5 rounded-xl flex items-center justify-center gap-2 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors font-bold text-sm cursor-pointer"
                >
                  <UserX size={16} /> Mark Absent
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
