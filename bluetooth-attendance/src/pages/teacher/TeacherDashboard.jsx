import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Users, UserCheck, TrendingUp, Calendar } from 'lucide-react';
import Navbar from '../../components/Navbar';
import StatCard from '../../components/StatCard';
import ChartCard from '../../components/ChartCard';
import AnimatedCard from '../../components/AnimatedCard';
import { useAuth } from '../../context/AuthContext';
import { storage } from '../../utils/storage';
import { calculateAttendanceStats, calculateDateWiseTrend } from '../../utils/calculations';

const TeacherDashboard = () => {
  const { currentUser } = useAuth();
  const [students, setStudents] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [todayStats, setTodayStats] = useState({ total: 0, present: 0, absent: 0, percentage: 0 });
  const [classWiseData, setClassWiseData] = useState([]);
  const [trendData, setTrendData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadData = () => {
    try {
      // Load students and attendance records
      const allStudents = storage.getData('students') || [];
      const allRecords = storage.getData('attendanceRecords') || [];
      
      setStudents(allStudents);
      setAttendanceRecords(allRecords);

      // Calculate today's stats
      const today = new Date().toISOString().split('T')[0];
      const todayRecords = allRecords.filter(r => r.date === today);
      const todayStats = calculateAttendanceStats(todayRecords);
      setTodayStats(todayStats);

      // Calculate class-wise data
      const classMap = {};
      allRecords.forEach(record => {
        if (!classMap[record.className]) {
          classMap[record.className] = { total: 0, present: 0 };
        }
        classMap[record.className].total += 1;
        if (record.status === 'Present') {
          classMap[record.className].present += 1;
        }
      });

      const classData = Object.entries(classMap).map(([className, data]) => ({
        name: className,
        present: data.present,
        absent: data.total - data.present,
        total: data.total,
        percentage: Math.round((data.present / data.total) * 100),
      }));
      setClassWiseData(classData);

      // Calculate trend
      const trend = calculateDateWiseTrend(allRecords, 7);
      setTrendData(trend);

      setLoading(false);
    } catch (error) {
      console.error('Error loading data:', error);
      setLoading(false);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },
    },
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <Navbar title="Teacher Analytics Dashboard" />

      <motion.div
        className="p-6 max-w-7xl mx-auto space-y-8"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Welcome Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <h2 className="text-3xl font-bold text-white mb-2">Welcome, {currentUser?.name}!</h2>
          <p className="text-slate-400">Monitor your class attendance and analytics in real-time</p>
        </motion.div>

        {/* Key Metrics */}
        <motion.div
          className="grid grid-cols-1 md:grid-cols-4 gap-6"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <StatCard
            icon={Users}
            title="Total Students"
            value={students.length}
            color="blue"
            delay={0}
          />
          <StatCard
            icon={UserCheck}
            title="Present Today"
            value={todayStats.present}
            color="green"
            delay={0.1}
          />
          <StatCard
            icon={Users}
            title="Absent Today"
            value={todayStats.absent}
            color="red"
            delay={0.2}
          />
          <StatCard
            icon={TrendingUp}
            title="Attendance %"
            value={todayStats.percentage}
            suffix="%"
            color="purple"
            delay={0.3}
          />
        </motion.div>

        {/* Charts Section */}
        <motion.div
          className="grid grid-cols-1 lg:grid-cols-2 gap-6"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {/* Today's Attendance by Class */}
          <ChartCard title="Today's Attendance by Class" delay={0.4}>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={classWiseData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #475569',
                    borderRadius: '8px',
                  }}
                  cursor={{ fill: 'rgba(59, 130, 246, 0.1)' }}
                />
                <Legend />
                <Bar dataKey="present" fill="#10b981" radius={[8, 8, 0, 0]} />
                <Bar dataKey="absent" fill="#ef4444" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Weekly Trend */}
          <ChartCard title="Weekly Attendance Trend" delay={0.5}>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="date" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" domain={[0, 100]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #475569',
                    borderRadius: '8px',
                  }}
                  cursor={{ fill: 'rgba(59, 130, 246, 0.1)' }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="attendance"
                  stroke="#3b82f6"
                  strokeWidth={3}
                  dot={{ fill: '#3b82f6', r: 5 }}
                  activeDot={{ r: 7 }}
                  animationDuration={800}
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        </motion.div>

        {/* Student Performance Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.6 }}
        >
          <AnimatedCard className="md:p-8">
            <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
              <Users className="text-blue-400" />
              Student Performance Overview
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-700">
                    <th className="text-left py-3 px-4 text-slate-300 font-semibold">Student Name</th>
                    <th className="text-left py-3 px-4 text-slate-300 font-semibold">Total Classes</th>
                    <th className="text-left py-3 px-4 text-slate-300 font-semibold">Present</th>
                    <th className="text-left py-3 px-4 text-slate-300 font-semibold">Attendance %</th>
                    <th className="text-left py-3 px-4 text-slate-300 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student, index) => {
                    const studentRecords = attendanceRecords.filter(r => r.studentId === student.id);
                    const stats = calculateAttendanceStats(studentRecords);
                    const status = stats.percentage >= 75 ? 'Good' : stats.percentage >= 60 ? 'Warning' : 'Critical';
                    const statusColor =
                      status === 'Good'
                        ? 'text-green-400 bg-green-400/10'
                        : status === 'Warning'
                        ? 'text-yellow-400 bg-yellow-400/10'
                        : 'text-red-400 bg-red-400/10';

                    return (
                      <motion.tr
                        key={student.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3, delay: index * 0.05 }}
                        className="border-b border-slate-700 hover:bg-slate-700/50 transition-colors"
                      >
                        <td className="py-3 px-4 text-white">{student.name}</td>
                        <td className="py-3 px-4 text-slate-300">{stats.total}</td>
                        <td className="py-3 px-4 text-slate-300">{stats.present}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span className="text-white font-bold">{stats.percentage}%</span>
                            <div className="w-24 bg-slate-700 rounded-full h-1.5 overflow-hidden">
                              <motion.div
                                className="bg-gradient-to-r from-blue-400 to-blue-600 h-full"
                                initial={{ width: 0 }}
                                animate={{ width: `${stats.percentage}%` }}
                                transition={{ duration: 1.5, delay: index * 0.05 }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${statusColor}`}>
                            {status}
                          </span>
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </AnimatedCard>
        </motion.div>

        {/* Quick Stats */}
        <motion.div
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.7 }}
        >
          <AnimatedCard delay={0.7}>
            <div className="text-center">
              <p className="text-slate-400 text-sm mb-2">Average Attendance</p>
              <p className="text-3xl font-bold text-green-400">
                {classWiseData.length > 0
                  ? Math.round(
                    classWiseData.reduce((acc, c) => acc + c.percentage, 0) /
                    classWiseData.length
                  )
                  : 0}
                %
              </p>
            </div>
          </AnimatedCard>

          <AnimatedCard delay={0.8}>
            <div className="text-center">
              <p className="text-slate-400 text-sm mb-2">Total Classes</p>
              <p className="text-3xl font-bold text-blue-400">{classWiseData.length}</p>
            </div>
          </AnimatedCard>

          <AnimatedCard delay={0.9}>
            <div className="text-center">
              <p className="text-slate-400 text-sm mb-2">At Risk Students</p>
              <p className="text-3xl font-bold text-red-400">
                {students.filter(s => {
                  const sRecords = attendanceRecords.filter(r => r.studentId === s.id);
                  const sStats = calculateAttendanceStats(sRecords);
                  return sStats.percentage < 75;
                }).length}
              </p>
            </div>
          </AnimatedCard>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default TeacherDashboard;
