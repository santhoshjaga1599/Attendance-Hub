import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { Users, BookOpen, TrendingUp, AlertTriangle, RefreshCw, Trash2 } from 'lucide-react';
import { db } from '../../firebase';
import { collection, getDocs, query, where, deleteDoc, doc } from 'firebase/firestore';
import Navbar from '../../components/Navbar';
import StatCard from '../../components/StatCard';
import ChartCard from '../../components/ChartCard';
import AnimatedCard from '../../components/AnimatedCard';
import AnimatedCounter from '../../components/AnimatedCounter';
import { storage, resetAllStorage, migratePINIDs } from '../../utils/storage';
import { calculateAttendanceStats, calculateDateWiseTrend, identifyAtRiskStudents } from '../../utils/calculations';

const AdminDashboard = () => {
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [todayStats, setTodayStats] = useState({ total: 0, present: 0, absent: 0, percentage: 0 });
  const [trendData, setTrendData] = useState([]);
  const [departmentData, setDepartmentData] = useState([]);
  const [atRiskStudents, setAtRiskStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 10000);
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    try {
      // Fetch from Firebase Firestore
      const studentsSnapshot = await getDocs(collection(db, 'users'));
      const allStudents = studentsSnapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter(user => user.role === 'student');

      const teachersSnapshot = await getDocs(collection(db, 'users'));
      const allTeachers = teachersSnapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter(user => user.role === 'teacher');

      const attendanceSnapshot = await getDocs(collection(db, 'attendance'));
      const allRecords = attendanceSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      const classesData = storage.getData('classes') || [];

      console.log(`✅ Loaded ${allStudents.length} students from Firebase`);
      console.log(`✅ Loaded ${allTeachers.length} teachers from Firebase`);
      console.log(`✅ Loaded ${allRecords.length} attendance records from Firebase`);

      setStudents(allStudents);
      setTeachers(allTeachers);
      setClasses(classesData);
      setAttendanceRecords(allRecords);

      // Today's stats
      const today = new Date().toISOString().split('T')[0];
      const todayRecords = allRecords.filter(r => {
        const recordDate = r.markTime ? new Date(r.markTime).toISOString().split('T')[0] : '';
        return recordDate === today;
      });
      const todayStats = calculateAttendanceStats(todayRecords);
      setTodayStats(todayStats);

      // Trend data (30 days)
      const trend = calculateDateWiseTrend(allRecords, 30);
      setTrendData(trend);

      // Department distribution
      const deptMap = {};
      allRecords.forEach(record => {
        const dept = record.subject || 'General';
        if (!deptMap[dept]) {
          deptMap[dept] = { total: 0, present: 0 };
        }
        deptMap[dept].total += 1;
        if (record.success === true || record.status === 'Present') {
          deptMap[dept].present += 1;
        }
      });

      const deptData = Object.entries(deptMap).map(([dept, data]) => ({
        name: dept,
        value: Math.round((data.present / data.total) * 100),
      }));
      setDepartmentData(deptData);

      // At-risk students
      const risks = identifyAtRiskStudents(allStudents, allRecords);
      setAtRiskStudents(risks);

      setLoading(false);
    } catch (error) {
      console.error('❌ Error loading data from Firebase:', error);
      // Fallback to localStorage if Firebase fails
      const allStudents = storage.getData('students') || [];
      const allTeachers = storage.getData('teachers') || [];
      const allClasses = storage.getData('classes') || [];
      const allRecords = storage.getData('attendanceRecords') || [];

      setStudents(allStudents);
      setTeachers(allTeachers);
      setClasses(allClasses);
      setAttendanceRecords(allRecords);
      setLoading(false);
    }
  };

  const clearDemoData = () => {
    try {
      // Get current data
      const allStudents = storage.getData('students') || [];
      const allTeachers = storage.getData('teachers') || [];
      const allRecords = storage.getData('attendanceRecords') || [];

      // Filter out demo/sample students and teachers
      // Demo criteria: email includes 'demo' or name includes 'Demo'
      const demoStudentIds = allStudents
        .filter(s => s.email?.toLowerCase().includes('demo') || s.name?.toLowerCase().includes('demo'))
        .map(s => s.id);

      const demoTeacherIds = allTeachers
        .filter(t => t.email?.toLowerCase().includes('demo') || t.name?.toLowerCase().includes('demo'))
        .map(t => t.id);

      // Keep non-demo students and teachers
      const clearedStudents = allStudents.filter(s => !demoStudentIds.includes(s.id));
      const clearedTeachers = allTeachers.filter(t => !demoTeacherIds.includes(t.id));

      // Keep attendance records not from demo students/teachers
      const clearedRecords = allRecords.filter(
        r => !demoStudentIds.includes(r.studentId) && !demoTeacherIds.includes(r.teacherId)
      );

      // Clear demo PINs
      const studentPINs = storage.getData('studentPINs') || {};
      const clearedPINs = {};
      Object.entries(studentPINs).forEach(([studentId, pin]) => {
        if (!demoStudentIds.includes(String(studentId))) {
          clearedPINs[studentId] = pin;
        }
      });

      // Save cleaned data
      storage.setData('students', clearedStudents);
      storage.setData('teachers', clearedTeachers);
      storage.setData('attendanceRecords', clearedRecords);
      storage.setData('studentPINs', clearedPINs);

      console.log('✅ Demo Data Cleared!');
      console.log(`Removed ${demoStudentIds.length} demo students`);
      console.log(`Removed ${demoTeacherIds.length} demo teachers`);
      console.log(`Removed ${allRecords.length - clearedRecords.length} related attendance records`);

      setShowClearConfirm(false);
      alert(`✅ Demo Data Cleared Successfully!\n\n• Students removed: ${demoStudentIds.length}\n• Teachers removed: ${demoTeacherIds.length}\n• Records cleaned: ${allRecords.length - clearedRecords.length}\n\nPage will refresh now.`);
      
      setTimeout(() => {
        window.location.reload();
      }, 500);
    } catch (error) {
      console.error('Error clearing demo data:', error);
      alert('❌ Error clearing demo data. Check console for details.');
    }
  };

  const DEPT_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
  const HEATMAP_COLORS = ['#7c3aed', '#3b82f6', '#10b981', '#fbbf24', '#ef4444'];

  // Generate heatmap data
  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const heatmapData = weekDays.map((day, i) => ({
    day,
    value: Math.round(Math.random() * 100),
  }));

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

  const getHeatmapColor = (value) => {
    if (value >= 90) return '#10b981';
    if (value >= 75) return '#fbbf24';
    if (value >= 60) return '#f97316';
    return '#ef4444';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <Navbar title="Admin Analytics Dashboard" />

      <motion.div
        className="p-6 max-w-7xl mx-auto space-y-8"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* KPI Section */}
        <motion.div
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <StatCard icon={Users} title="Students" value={students.length} color="blue" delay={0} />
          <StatCard icon={BookOpen} title="Teachers" value={teachers.length} color="green" delay={0.1} />
          <StatCard icon={TrendingUp} title="Classes" value={classes.length} color="purple" delay={0.2} />
          <StatCard icon={Users} title="Today Present" value={todayStats.present} color="green" delay={0.3} />
          <StatCard icon={AlertTriangle} title="Today Absent" value={todayStats.absent} color="red" delay={0.4} />
          <StatCard icon={TrendingUp} title="Attendance %" value={todayStats.percentage} suffix="%" color="purple" delay={0.5} />
        </motion.div>

        {/* Main Charts */}
        <motion.div
          className="grid grid-cols-1 lg:grid-cols-2 gap-6"
         variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {/* Monthly Trend */}
          <ChartCard title="Monthly Attendance Trend (30 Days)" delay={0.6}>
            <ResponsiveContainer width="100%" height={350}>
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="colorAttendance" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="date" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #475569',
                    borderRadius: '8px',
                  }}
                />
                <Area type="monotone" dataKey="attendance" stroke="#3b82f6" fill="url(#colorAttendance)" />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Department Distribution */}
          <ChartCard title="Department-wise Attendance" delay={0.7}>
            <ResponsiveContainer width="100%" height={350}>
              <PieChart>
                <Pie
                  data={departmentData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                  animationDuration={800}
                >
                  {departmentData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={DEPT_COLORS[index % DEPT_COLORS.length]} />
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

        {/* Heatmap Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.8 }}
        >
          <AnimatedCard className="md:p-8">
            <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
              <TrendingUp className="text-blue-400" />
              Weekly Attendance Heatmap
            </h3>
            <div className="flex gap-4 justify-center flex-wrap">
              {heatmapData.map((item, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3, delay: idx * 0.1 }}
                  className="flex flex-col items-center"
                >
                  <div
                    className="w-20 h-20 rounded-lg flex items-center justify-center transition-all hover:scale-110"
                    style={{ backgroundColor: getHeatmapColor(item.value) }}
                  >
                    <span className="text-white font-bold">{item.value}%</span>
                  </div>
                  <span className="text-slate-400 text-sm mt-2 font-medium">{item.day}</span>
                </motion.div>
              ))}
            </div>
            <div className="mt-6 flex justify-center gap-4 text-xs">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: '#10b981' }} />
                <span className="text-slate-400">90%+</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: '#fbbf24' }} />
                <span className="text-slate-400">75-90%</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: '#f97316' }} />
                <span className="text-slate-400">60-75%</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: '#ef4444' }} />
                <span className="text-slate-400">&lt;60%</span>
              </div>
            </div>
          </AnimatedCard>
        </motion.div>

        {/* At-Risk Students Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.9 }}
        >
          <AnimatedCard className="md:p-8">
            <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
              <AlertTriangle className="text-red-400" />
              At-Risk Students (&lt;75% Attendance)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-700">
                    <th className="text-left py-3 px-4 text-slate-300 font-semibold">Student Name</th>
                    <th className="text-left py-3 px-4 text-slate-300 font-semibold">Register No</th>
                    <th className="text-left py-3 px-4 text-slate-300 font-semibold">Total Classes</th>
                    <th className="text-left py-3 px-4 text-slate-300 font-semibold">Attendance %</th>
                    <th className="text-left py-3 px-4 text-slate-300 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {atRiskStudents.length > 0 ? (
                    atRiskStudents.map((student, index) => (
                      <motion.tr
                        key={student.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3, delay: index * 0.05 }}
                        className="border-b border-slate-700 hover:bg-slate-700/50 transition-colors"
                      >
                        <td className="py-3 px-4 text-white">{student.name}</td>
                        <td className="py-3 px-4 text-slate-300">{student.registrationNumber || 'N/A'}</td>
                        <td className="py-3 px-4 text-slate-300">{attendanceRecords.filter(r => r.studentId === student.id).length}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span className="text-white font-bold">{student.attendance}%</span>
                            <div className="w-16 bg-slate-700 rounded-full h-1 overflow-hidden">
                              <div
                                className={`h-full transition-all ${
                                  student.attendance >= 75
                                    ? 'bg-green-400'
                                    : student.attendance >= 60
                                    ? 'bg-yellow-400'
                                    : 'bg-red-400'
                                }`}
                                style={{ width: `${student.attendance}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              student.status === 'Critical'
                                ? 'text-red-400 bg-red-400/10'
                                : 'text-yellow-400 bg-yellow-400/10'
                            }`}
                          >
                            {student.status}
                          </span>
                        </td>
                      </motion.tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="py-8 text-center text-slate-400">
                        No at-risk students. Great job!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </AnimatedCard>
        </motion.div>

        {/* Summary Stats */}
        <motion.div
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 1 }}
        >
          <AnimatedCard delay={1}>
            <div className="text-center">
              <p className="text-slate-400 text-sm mb-3">Overall Attendance Rate</p>
              <motion.p className="text-4xl font-bold text-green-400">
                <AnimatedCounter
                  to={students.length > 0 ? Math.round((attendanceRecords.filter(r => r.status === 'Present').length / attendanceRecords.length) * 100) : 0}
                  suffix="%"
                  duration={2}
                />
              </motion.p>
            </div>
          </AnimatedCard>

          <AnimatedCard delay={1.1}>
            <div className="text-center">
              <p className="text-slate-400 text-sm mb-3">Total Records</p>
              <motion.p className="text-4xl font-bold text-blue-400">
                <AnimatedCounter to={attendanceRecords.length} duration={2} />
              </motion.p>
            </div>
          </AnimatedCard>

          <AnimatedCard delay={1.2}>
            <div className="text-center">
              <p className="text-slate-400 text-sm mb-3">Low Performers</p>
              <motion.p className="text-4xl font-bold text-red-400">
                <AnimatedCounter to={atRiskStudents.length} duration={2} />
              </motion.p>
            </div>
          </AnimatedCard>
        </motion.div>

        {/* DEBUG TOOLS - Storage Management */}
        <motion.div
          className="mt-8 p-4 rounded-lg bg-slate-800/50 border border-slate-700"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 1.3 }}
        >
          <div className="flex items-center gap-2 mb-4">
            <RefreshCw size={20} className="text-amber-400" />
            <h3 className="text-lg font-semibold text-amber-400">DEBUG TOOLS - Storage Management</h3>
          </div>
          <p className="text-slate-400 text-sm mb-4">
            Use these tools to fix PIN assignment issues related to ID mismatch between users and students arrays.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              onClick={() => {
                migratePINIDs();
                console.log('✅ PIN Migration Complete!');
                console.log('PINs have been moved from old student IDs to new aligned IDs');
                console.log('Current studentPINs:', storage.getData('studentPINs'));
                alert('✅ PIN Migration Complete!\nCheck console for details.\nRefresh page to see changes.');
              }}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
            >
              <div className="flex items-center justify-center gap-2">
                <RefreshCw size={16} />
                Migrate PIN IDs
              </div>
            </button>

            <button
              onClick={() => {
                if (window.confirm('⚠️  This will reset ALL storage data!\n\nProceed only if:  1) You want to start fresh\n2) Old PIN data is causing issues\n\nContinue?')) {
                  resetAllStorage();
                  localStorage.clear();
                  console.log('✅ Storage Reset Complete!');
                  console.log('All data cleared. Refresh page to reinitialize.');
                  alert('✅ Storage Reset Complete!\nPage will refresh now.');
                  window.location.reload();
                }
              }}
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition"
            >
              <div className="flex items-center justify-center gap-2">
                <AlertTriangle size={16} />
                Reset All Storage
              </div>
            </button>

            <button
              onClick={() => {
                const users = storage.getData('users') || [];
                const students = storage.getData('students') || [];
                const pins = storage.getData('studentPINs') || {};
                
                console.log('=== CURRENT STORAGE STATE ===');
                console.log('Users:', users);
                console.log('Students:', students);
                console.log('PINs:', pins);
                
                // Check for ID mismatches
                console.log('\n=== ID ALIGNMENT CHECK ===');
                students.forEach(student => {
                  const userWithId = users.find(u => u.id === student.id);
                  const pinExists = pins[String(student.id)];
                  console.log(`Student ${student.id} (${student.name}):`, {
                    hasMatchingUser: !!userWithId,
                    hasPIN: !!pinExists,
                    pinDetails: pinExists || 'No PIN assigned'
                  });
                });
                
                alert('✅ Storage State Logged!\nOpen DevTools Console (F12) to view details.');
              }}
              className="px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-semibold transition"
            >
              <div className="flex items-center justify-center gap-2">
                <RefreshCw size={16} />
                Check Storage State
              </div>
            </button>

            <button
              onClick={() => {
                const cachedKeys = Object.keys(localStorage).filter(k => k.startsWith('beacon_'));
                console.log('Found cached keys:', cachedKeys);
                cachedKeys.forEach(key => {
                  console.log(`Clearing: ${key}`);
                  localStorage.removeItem(key);
                });
                alert(`✅ Cleared ${cachedKeys.length} cached items!\nRefresh page to load fresh data.`);
              }}
              className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold transition"
            >
              <div className="flex items-center justify-center gap-2">
                <RefreshCw size={16} />
                Clear Cache
              </div>
            </button>

            <button
              onClick={() => setShowClearConfirm(true)}
              className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold transition"
            >
              <div className="flex items-center justify-center gap-2">
                <Trash2 size={16} />
                Clear Demo Data
              </div>
            </button>
          </div>
          <p className="text-slate-500 text-xs mt-4 p-2 bg-slate-900 rounded border border-slate-700">
            💡 TIP: If "PIN Not Assigned" error persists after admin assigns PIN:
            1) Click "Clear Cache"  2) Click "Migrate PIN IDs"  3) Refresh page  4) Re-login as student
          </p>

          {/* Clear Demo Data Confirmation Modal */}
          {showClearConfirm && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
              <div className="bg-slate-800 border border-slate-600 rounded-lg p-6 max-w-md w-full mx-4">
                <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                  <AlertTriangle className="text-orange-400" size={24} />
                  Clear All Demo Data?
                </h3>
                <p className="text-slate-300 text-sm mb-6">
                  This will permanently remove all demo and sample students and teachers from the system.
                </p>
                <div className="bg-slate-900/50 border border-slate-700 rounded p-3 mb-6">
                  <p className="text-xs text-slate-400 mb-2">This action will:</p>
                  <ul className="text-xs text-slate-300 space-y-1 list-disc list-inside">
                    <li>Delete all students with 'demo' in email/name</li>
                    <li>Delete all teachers with 'demo' in email/name</li>
                    <li>Remove related attendance records</li>
                    <li>Clear associated PINs</li>
                  </ul>
                </div>
                <p className="text-xs text-red-400 mb-6 font-semibold">⚠️ This cannot be undone!</p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowClearConfirm(false)}
                    className="flex-1 px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-sm font-semibold transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={clearDemoData}
                    className="flex-1 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition"
                  >
                    Yes, Clear Data
                  </button>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </motion.div>
    </div>
  );
};

export default AdminDashboard;
