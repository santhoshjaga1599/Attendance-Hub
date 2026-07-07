import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Users, Search, Mail, Tag, Book, Plus, X, Trash2, BookOpen } from 'lucide-react';
import Navbar from '../../components/Navbar';
import AnimatedCard from '../../components/AnimatedCard';
import { storage, SEMESTER_CURRICULUM, getSubjectsBySemester } from '../../utils/storage';

const StudentList = () => {
  const [students, setStudents] = useState([]);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    classId: 1,
    department: 'AD',
    semester: 3,
  });

  useEffect(() => {
    loadStudents();
  }, []);

  const loadStudents = () => {
    const allStudents = storage.getData('students') || [];
    setStudents(allStudents);
    setFilteredStudents(allStudents);
  };

  const handleSearch = (value) => {
    setSearchTerm(value);
    const filtered = students.filter(student =>
      student.name.toLowerCase().includes(value.toLowerCase()) ||
      student.registrationNumber.toLowerCase().includes(value.toLowerCase()) ||
      student.email.toLowerCase().includes(value.toLowerCase())
    );
    setFilteredStudents(filtered);
  };

  const generateRegistrationNumber = () => {
    const year = new Date().getFullYear().toString().slice(2); // 24 from 2024
    const dept = formData.department || 'AD';
    const allStudents = storage.getData('students') || [];
    
    // Find the next sequential number
    const deptStudents = allStudents.filter(s => s.registrationNumber.startsWith(`${year}${dept}`));
    const nextNumber = deptStudents.length + 1;
    
    return `${year}${dept}${String(nextNumber).padStart(3, '0')}`;
  };

  const generateDeviceId = () => {
    const allStudents = storage.getData('students') || [];
    const nextId = allStudents.length + 1;
    return `DEVICE_${String(nextId).padStart(3, '0')}`;
  };

  const handleAddStudent = (e) => {
    e.preventDefault();
    
    if (!formData.name.trim() || !formData.email.trim()) {
      alert('Please fill in all fields');
      return;
    }

    // Validate college email format
    const collegeEmailDomain = '@sece.ac.in';
    if (!formData.email.toLowerCase().endsWith(collegeEmailDomain)) {
      alert(`Email must be a college email ending with ${collegeEmailDomain}`);
      return;
    }

    const allStudents = storage.getData('students') || [];
    const newStudent = {
      id: Math.max(...allStudents.map(s => s.id), 0) + 1,
      name: formData.name,
      email: formData.email,
      classId: parseInt(formData.classId),
      semester: parseInt(formData.semester),
      deviceId: generateDeviceId(),
      registrationNumber: generateRegistrationNumber(),
      enrollDate: new Date().toISOString().split('T')[0],
    };

    const updatedStudents = [...allStudents, newStudent];
    storage.setData('students', updatedStudents);

    setStudents(updatedStudents);
    setFilteredStudents(updatedStudents);
    setShowModal(false);
    setFormData({ name: '', email: '', classId: 1, department: 'AD' });
  };

  const handleDeleteStudent = (studentId) => {
    if (window.confirm('Are you sure you want to delete this student?')) {
      const allStudents = storage.getData('students') || [];
      const updatedStudents = allStudents.filter(s => s.id !== studentId);
      storage.setData('students', updatedStudents);
      
      setStudents(updatedStudents);
      setFilteredStudents(updatedStudents);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05,
        delayChildren: 0.2,
      },
    },
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <Navbar title="Student List" />

      <motion.div
        className="p-6 max-w-7xl mx-auto space-y-8"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Header Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-3xl font-bold text-white mb-2">All Students</h2>
              <p className="text-slate-400">View, search and add students</p>
            </div>
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold rounded-lg transition-all hover:shadow-lg hover:shadow-blue-500/50"
            >
              <Plus size={20} />
              Add Student
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
            <input
              type="text"
              placeholder="Search by name, roll number, or email..."
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            />
          </div>
        </motion.div>

        {/* Statistics */}
        <motion.div
          className="grid grid-cols-1 md:grid-cols-3 gap-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <AnimatedCard delay={0}>
            <div className="text-center">
              <p className="text-slate-400 text-sm mb-1">Total Students</p>
              <p className="text-3xl font-bold text-blue-400">{students.length}</p>
            </div>
          </AnimatedCard>

          <AnimatedCard delay={0.1}>
            <div className="text-center">
              <p className="text-slate-400 text-sm mb-1">Showing</p>
              <p className="text-3xl font-bold text-green-400">{filteredStudents.length}</p>
            </div>
          </AnimatedCard>

          <AnimatedCard delay={0.2}>
            <div className="text-center">
              <p className="text-slate-400 text-sm mb-1">Search Results</p>
              <p className="text-3xl font-bold text-purple-400">
                {searchTerm ? filteredStudents.length : students.length}
              </p>
            </div>
          </AnimatedCard>
        </motion.div>

        {/* Student Cards - Grid View */}
        {filteredStudents.length > 0 ? (
          <motion.div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {filteredStudents.map((student, index) => (
              <motion.div
                key={student.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                whileHover={{ scale: 1.02 }}
                className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-6 border border-slate-700/50 hover:border-blue-500/50 transition-all shadow-lg"
              >
                {/* Student Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-white">{student.name}</h3>
                    <p className="text-slate-400 text-sm mt-1">ID: {student.id}</p>
                  </div>
                  <div className="flex gap-2">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                      <Users className="text-white" size={24} />
                    </div>
                    <button
                      onClick={() => handleDeleteStudent(student.id)}
                      className="w-12 h-12 bg-gradient-to-br from-red-500/20 to-red-600/20 hover:from-red-500/40 hover:to-red-600/40 rounded-lg flex items-center justify-center transition-all"
                      title="Delete student"
                    >
                      <Trash2 className="text-red-400 hover:text-red-300" size={20} />
                    </button>
                  </div>
                </div>

                {/* Details */}
                <div className="space-y-3 py-4 border-y border-slate-700">
                  {/* Roll Number */}
                  <div className="flex items-center gap-3">
                    <Tag size={16} className="text-blue-400" />
                    <div>
                      <p className="text-xs text-slate-400">Roll Number</p>
                      <p className="text-sm font-semibold text-white">{student.registrationNumber}</p>
                    </div>
                  </div>

                  {/* Email */}
                  <div className="flex items-center gap-3">
                    <Mail size={16} className="text-green-400" />
                    <div>
                      <p className="text-xs text-slate-400">Email</p>
                      <p className="text-sm font-semibold text-white break-all">{student.email}</p>
                    </div>
                  </div>

                  {/* Class */}
                  <div className="flex items-center gap-3">
                    <Book size={16} className="text-purple-400" />
                    <div>
                      <p className="text-xs text-slate-400">Class</p>
                      <p className="text-sm font-semibold text-white">Class {student.classId}</p>
                    </div>
                  </div>
                </div>

                {/* Device Info */}
                <div className="mt-4 p-3 bg-slate-700/30 rounded-lg border border-slate-700">
                  <p className="text-xs text-slate-400 mb-1">Device ID</p>
                  <p className="text-xs font-mono text-green-400">{student.deviceId}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12"
          >
            <AnimatedCard className="text-center">
              <Users className="mx-auto text-slate-400 mb-4" size={48} />
              <p className="text-slate-400 text-lg">No students found</p>
              <p className="text-slate-500 text-sm mt-2">Try adjusting your search criteria</p>
            </AnimatedCard>
          </motion.div>
        )}

        {/* Table View - Alternative */}
        {filteredStudents.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="mt-8"
          >
            <AnimatedCard className="md:p-8" delay={0.3}>
              <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                <Users className="text-blue-400" />
                Detailed Student List
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-700">
                      <th className="text-left py-3 px-4 text-slate-300 font-semibold">Name</th>
                      <th className="text-left py-3 px-4 text-slate-300 font-semibold">Roll Number</th>
                      <th className="text-left py-3 px-4 text-slate-300 font-semibold">Email</th>
                      <th className="text-left py-3 px-4 text-slate-300 font-semibold">Class</th>
                      <th className="text-left py-3 px-4 text-slate-300 font-semibold">Device ID</th>
                      <th className="text-left py-3 px-4 text-slate-300 font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.map((student, index) => (
                      <motion.tr
                        key={student.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3, delay: index * 0.05 }}
                        className="border-b border-slate-700 hover:bg-slate-700/50 transition-colors"
                      >
                       <td className="py-3 px-4 text-white font-semibold">
  {student.name}
</td>

<td className="py-3 px-4 text-slate-300">
  {student.registrationNumber}
</td>

<td className="py-3 px-4 text-slate-300 text-sm">
  {student.email}
</td>

<td className="py-3 px-4 text-slate-300">
  Class {student.classId}
</td>

<td className="py-3 px-4 font-mono text-xs text-green-400">
  {student.deviceId}
</td>

<td className="py-3 px-4">

                          <button
                            onClick={() => handleDeleteStudent(student.id)}
                            className="p-2 hover:bg-red-500/20 rounded-lg transition-all"
                            title="Delete student"
                          >
                            <Trash2 className="text-red-400 hover:text-red-300" size={18} />
                          </button>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </AnimatedCard>
          </motion.div>
        )}
      </motion.div>

      {/* Add Student Modal */}
      {showModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={() => setShowModal(false)}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="bg-slate-900 border border-slate-700 rounded-2xl p-8 max-w-md w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-white">Add Student</h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 hover:bg-slate-800 rounded-lg transition-colors"
              >
                <X size={24} className="text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleAddStudent} className="space-y-4">
              {/* Name */}
              <div>
                <label className="block text-sm font-semibold text-slate-300 mb-2">Student Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter full name"
                  className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                />
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-semibold text-slate-300 mb-2">Email *</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="student@sece.ac.in"
                  className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                />
                <p className="text-xs text-slate-400 mt-1">
                  Must use college email: <span className="text-blue-300">@sece.ac.in</span>
                </p>
              </div>

              {/* Class */}
              <div>
                <label className="block text-sm font-semibold text-slate-300 mb-2">Assign Class</label>
                <select
                  value={formData.classId}
                  onChange={(e) => setFormData({ ...formData, classId: e.target.value })}
                  className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                >
                  <option value="1">Class 1</option>
                  <option value="2">Class 2</option>
                  <option value="3">Class 3</option>
                  <option value="4">Class 4</option>
                </select>
              </div>

              {/* Department Code */}
              <div>
                <label className="block text-sm font-semibold text-slate-300 mb-2">Department Code</label>
                <input
                  type="text"
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value.toUpperCase() })}
                  placeholder="AD"
                  maxLength="2"
                  className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all uppercase"
                />
                <p className="text-xs text-slate-400 mt-1">
                  Roll number will be: {new Date().getFullYear().toString().slice(2)}{formData.department || 'AD'}001
                </p>
              </div>

              {/* Buttons */}
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-lg transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold rounded-lg transition-all"
                >
                  Add Student
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
};

export default StudentList;
