import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Trash2, Edit2, BookOpen } from 'lucide-react';
import Navbar from '../../components/Navbar';
import AnimatedCard from '../../components/AnimatedCard';
import Toast from '../../components/Toast';
import { storage } from '../../utils/storage';
import { generateBeaconId } from '../../utils/helpers';
import { useAuth } from '../../context/AuthContext';

const CreateClass = () => {
  const { currentUser } = useAuth();
  const [classes, setClasses] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [toast, setToast] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    subject: '',
    startTime: '09:00',
    endTime: '09:45',
  });

  useEffect(() => {
    loadClasses();
  }, []);

  const loadClasses = () => {
    const allClasses = storage.getData('classes') || [];
    const teacherClasses = allClasses.filter(c => c.teacherId === currentUser?.id);
    setClasses(teacherClasses);
  };

  const handleAdd = (e) => {
    e.preventDefault();
    if (!formData.name || !formData.subject) {
      setToast({ message: 'Please fill all required fields', type: 'error' });
      return;
    }

    const allClasses = storage.getData('classes') || [];

    if (editingId) {
      const updated = allClasses.map(c =>
        c.id === editingId
          ? { ...c, ...formData }
          : c
      );
      storage.setData('classes', updated);
      setToast({ message: 'Class updated!', type: 'success' });
      setEditingId(null);
    } else {
      const newClass = {
        id: Math.max(...allClasses.map(c => c.id), 0) + 1,
        ...formData,
        beaconId: generateBeaconId(),
        teacherId: currentUser?.id,
      };
      storage.setData('classes', [...allClasses, newClass]);
      setToast({ message: 'Class created!', type: 'success' });
    }

    setFormData({ name: '', subject: '', startTime: '09:00', endTime: '09:45' });
    setShowModal(false);
    loadClasses();
  };

  const handleEdit = (classItem) => {
    setFormData(classItem);
    setEditingId(classItem.id);
    setShowModal(true);
  };

  const handleDelete = (id) => {
    const allClasses = storage.getData('classes') || [];
    const updated = allClasses.filter(c => c.id !== id);
    storage.setData('classes', updated);
    setToast({ message: 'Class deleted!', type: 'info' });
    loadClasses();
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
      <Navbar title="Create & Manage Classes" />

      {toast && (
        <div className="fixed top-20 right-4 z-40">
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        </div>
      )}

      <motion.div
        className="p-6 max-w-6xl mx-auto space-y-8"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Header Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex justify-between items-center"
        >
          <div>
            <h2 className="text-3xl font-bold text-white mb-2">My Classes</h2>
            <p className="text-slate-400">Create and manage your classes</p>
          </div>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              setFormData({ name: '', subject: '', startTime: '09:00', endTime: '09:45' });
              setEditingId(null);
              setShowModal(true);
            }}
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-lg font-semibold transition-all shadow-lg"
          >
            <Plus size={20} />
            Create Class
          </motion.button>
        </motion.div>

        {/* Classes Grid */}
        <motion.div
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {classes.length === 0 ? (
            <AnimatedCard className="col-span-full text-center py-12">
              <BookOpen className="mx-auto text-slate-400 mb-4" size={48} />
              <p className="text-slate-400">No classes created yet. Create your first class!</p>
            </AnimatedCard>
          ) : (
            classes.map((classItem, index) => (
              <motion.div
                key={classItem.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
                className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-6 border border-slate-700/50 hover:border-blue-500/50 transition-all shadow-lg hover:shadow-xl"
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-white">{classItem.name}</h3>
                    <p className="text-blue-400 text-sm mt-1">{classItem.subject}</p>
                  </div>
                  <BookOpen className="text-blue-400" size={24} />
                </div>

                <div className="space-y-2 mb-4 py-4 border-y border-slate-700">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Time:</span>
                    <span className="text-white font-semibold">{classItem.startTime} - {classItem.endTime}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Beacon ID:</span>
                    <span className="text-green-400 font-mono text-xs">{classItem.beaconId}</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleEdit(classItem)}
                    className="flex-1 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-1"
                  >
                    <Edit2 size={16} />
                    Edit
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleDelete(classItem.id)}
                    className="flex-1 px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-1"
                  >
                    <Trash2 size={16} />
                    Delete
                  </motion.button>
                </div>
              </motion.div>
            ))
          )}
        </motion.div>
      </motion.div>

      {/* Modal */}
      {showModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
          onClick={() => setShowModal(false)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            onClick={e => e.stopPropagation()}
            className="bg-slate-800 rounded-2xl p-8 w-full max-w-md border border-slate-700"
          >
            <h3 className="text-2xl font-bold text-white mb-6">
              {editingId ? 'Edit Class' : 'Create New Class'}
            </h3>

            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-300 mb-2">Class Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., Class 10A"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-300 mb-2">Subject *</label>
                <input
                  type="text"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., Mathematics"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-300 mb-2">Start Time</label>
                  <input
                    type="time"
                    value={formData.startTime}
                    onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                    className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-300 mb-2">End Time</label>
                  <input
                    type="time"
                    value={formData.endTime}
                    onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                    className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-lg font-semibold transition-all"
                >
                  {editingId ? 'Update Class' : 'Create Class'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-semibold transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
};

export default CreateClass;
