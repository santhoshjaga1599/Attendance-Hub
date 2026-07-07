import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart, Bar, PieChart, Pie, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { Users, UserCheck, UserX, TrendingUp } from 'lucide-react';
import Navbar from '../../components/Navbar';
import ProfileCard from '../../components/ProfileCard';
import StatCard from '../../components/StatCard';
import ChartCard from '../../components/ChartCard';
import AnimatedCard from '../../components/AnimatedCard';
import { useAuth } from '../../context/AuthContext';
import { storage } from '../../utils/storage';
import { calculateAttendanceStats, calculateSubjectWiseAttendance, calculateDateWiseTrend } from '../../utils/calculations';

const StudentDashboard = () => {
  const { currentUser } = useAuth();
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [stats, setStats] = useState({ total: 0, present: 0, absent: 0, percentage: 0 });
  const [subjectData, setSubjectData] = useState([]);
  const [trendData, setTrendData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [studentPin, setStudentPin] = useState(null);

  useEffect(() => {
    loadData();
    loadStudentPin();
  }, []);

  const loadStudentPin = () => {
    try {
      const pins = storage.getData('studentPINs') || {};
      const studentKey = String(currentUser?.id);
      const pinData = pins[studentKey];
      if (pinData) {
        setStudentPin(pinData);
      }
    } catch (error) {
      console.error('Error loading student PIN:', error);
    }
  };

  const loadData = () => {
    try {
      // Get student-specific records
      const allRecords = storage.getData('attendanceRecords') || [];
      const studentRecords = allRecords.filter(r => r.studentId === currentUser?.id);
      setAttendanceRecords(studentRecords);

      // Calculate stats
      const calculatedStats = calculateAttendanceStats(studentRecords);
      setStats(calculatedStats);

      // Calculate subject-wise data
      const subjectWise = calculateSubjectWiseAttendance(studentRecords);
      setSubjectData(subjectWise);

      // Calculate trend data
      const trend = calculateDateWiseTrend(studentRecords, 30);
      setTrendData(trend);

      setLoading(false);
    } catch (error) {
      console.error('Error loading data:', error);
      setLoading(false);
    }
  };

  const COLORS = ['#10b981', '#ef4444', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899'];
  const pieData = [
    { name: 'Present', value: stats.present, color: '#10b981' },
    { name: 'Absent', value: stats.absent, color: '#ef4444' },
  ];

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
      <Navbar title="Student Dashboard" />

      <motion.div
        className="p-6 max-w-7xl mx-auto space-y-8"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Profile Card */}
        <ProfileCard
          student={currentUser}
          attendancePercentage={stats.percentage}
        />

        {/* Security Setup Card - Roll No & Device PIN */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="bg-gradient-to-br from-blue-900 via-blue-800 to-slate-900 rounded-xl p-6 border border-blue-500/30 shadow-lg"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Roll Number Card */}
            <div className="bg-blue-500/10 rounded-lg p-4 border border-blue-500/50">
              <p className="text-blue-300 text-sm font-semibold mb-2">Roll Number</p>
              <p className="text-3xl font-bold text-blue-400">{currentUser?.registrationNumber || 'N/A'}</p>
              <p className="text-xs text-blue-200/60 mt-2">Student Identification</p>
            </div>

            {/* Device PIN Card */}
            <div className="bg-green-500/10 rounded-lg p-4 border border-green-500/50">
              <p className="text-green-300 text-sm font-semibold mb-2">Device PIN (Admin Assigned)</p>
              {studentPin ? (
                <>
                  <p className="text-3xl font-bold font-mono text-green-400 tracking-widest">••••</p>
                  <p className="text-xs text-green-200/60 mt-2">
                    🔒 Secured & Masked - Only you can see when using your device
                  </p>
                </>
              ) : (
                <>
                  <p className="text-xl font-bold text-yellow-400">Not Assigned</p>
                  <p className="text-xs text-yellow-200/60 mt-2">
                    ⚠️ Contact your teacher to assign a PIN
                  </p>
                </>
              )}
            </div>
          </div>
        </motion.div>

        {/* Statistics Cards */}
        <motion.div
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <StatCard
            icon={Users}
            title="Total Classes"
            value={stats.total}
            color="blue"
            delay={0}
          />
          <StatCard
            icon={UserCheck}
            title="Present"
            value={stats.present}
            color="green"
            delay={0.1}
          />
          <StatCard
            icon={UserX}
            title="Absent"
            value={stats.absent}
            color="red"
            delay={0.2}
          />
        </motion.div>

        {/* Charts Section */}
        <motion.div
          className="grid grid-cols-1 lg:grid-cols-2 gap-6"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {/* Period-wise Attendance Bar Chart */}
          <ChartCard title="Period-wise Attendance" delay={0.3}>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={subjectData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="subject" stroke="#94a3b8" />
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

          {/* Attendance Pie Chart */}
          <ChartCard title="Overall Attendance Distribution" delay={0.4}>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                  animationDuration={800}
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #475569',
                    borderRadius: '8px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>
        </motion.div>

        {/* Attendance Trend Line Chart */}
        <ChartCard title="Attendance Trend (Last 30 Days)" delay={0.5}>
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

        {/* Subject Details */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.6 }}
        >
          <AnimatedCard className="md:p-8">
            <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
              <TrendingUp className="text-blue-400" />
              Subject-wise Performance
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {subjectData.map((subject, index) => (
                <motion.div
                  key={subject.subject}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                  className="bg-slate-700/50 rounded-lg p-4 hover:bg-slate-700 transition-colors"
                >
                  <p className="text-slate-300 text-sm font-medium mb-2">{subject.subject}</p>
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl font-bold text-white">{subject.percentage}%</span>
                    <span className="text-xs text-slate-400">
                      {subject.present}/{subject.total}
                    </span>
                  </div>
                  <div className="mt-3 bg-slate-800 rounded-full h-2 overflow-hidden">
                    <motion.div
                      className="bg-gradient-to-r from-blue-400 to-blue-600 h-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${subject.percentage}%` }}
                      transition={{ duration: 1.5, delay: index * 0.1 }}
                    />
                  </div>
                </motion.div>
              ))}
            </div>
          </AnimatedCard>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default StudentDashboard;
