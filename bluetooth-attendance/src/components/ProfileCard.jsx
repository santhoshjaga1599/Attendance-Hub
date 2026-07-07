import React from 'react';
import { motion } from 'framer-motion';
import AnimatedCounter from './AnimatedCounter';

const ProfileCard = ({ student, attendancePercentage = 0 }) => {
  const getAttendanceColor = (percentage) => {
    if (percentage >= 80) return 'from-green-400 to-green-600';
    if (percentage >= 70) return 'from-yellow-400 to-yellow-600';
    return 'from-red-400 to-red-600';
  };

  const getAttendanceMessage = (percentage) => {
    if (percentage >= 90) return '🎉 Excellent attendance!';
    if (percentage >= 80) return '✅ Good attendance';
    if (percentage >= 70) return '⚠️ Needs improvement';
    return '❌ Critical attendance';
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.6 }}
      className="bg-gradient-to-br from-blue-900/40 to-purple-900/40 backdrop-blur-md rounded-3xl p-8 border border-blue-500/30 shadow-2xl"
    >
      <div className="flex items-start justify-between mb-8">
        <div>
          <h2 className="text-3xl font-bold text-white mb-2">{student?.name || 'Student Name'}</h2>
          <p className="text-slate-400 text-lg">Roll No: {student?.registrationNumber || 'N/A'}</p>
          <p className="text-slate-400">Class: {student?.class || 'N/A'}</p>
          <p className="text-blue-400 text-sm mt-2">Device ID: {student?.deviceId || 'DEVICE_XXXX'}</p>
        </div>

        {/* Circular Progress */}
        <div className="relative w-32 h-32">
          <svg className="transform -rotate-90" width="128" height="128">
            <circle
              cx="64"
              cy="64"
              r="56"
              fill="none"
              stroke="#334155"
              strokeWidth="8"
            />
            <motion.circle
              cx="64"
              cy="64"
              r="56"
              fill="none"
              strokeWidth="8"
              strokeDasharray={`${2 * Math.PI * 56}`}
              strokeDashoffset={`${2 * Math.PI * 56 * (1 - attendancePercentage / 100)}`}
              stroke="url(#progressGradient)"
              initial={{ strokeDashoffset: 2 * Math.PI * 56 }}
              animate={{ strokeDashoffset: 2 * Math.PI * 56 * (1 - attendancePercentage / 100) }}
              transition={{ duration: 2, ease: 'easeOut' }}
              strokeLinecap="round"
            />
            <defs>
              <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#3b82f6" />
                <stop offset="100%" stopColor="#8b5cf6" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold text-white">
              <AnimatedCounter to={attendancePercentage} suffix="%" duration={2} />
            </span>
            <span className="text-xs text-slate-400 mt-1">Attendance</span>
          </div>
        </div>
      </div>

      <div className="mt-8 pt-6 border-t border-slate-700/50">
        <p className="text-center text-lg font-semibold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400">
          {getAttendanceMessage(attendancePercentage)}
        </p>
      </div>
    </motion.div>
  );
};

export default ProfileCard;
