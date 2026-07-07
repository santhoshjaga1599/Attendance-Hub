import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit2 } from 'lucide-react';
import { db } from '../../firebase';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, query, where } from 'firebase/firestore';
import Navbar from '../../components/Navbar';
import Card from '../../components/Card';
import Table from '../../components/Table';
import Modal from '../../components/Modal';
import Toast from '../../components/Toast';
import { storage } from '../../utils/storage';
import { generateDeviceId } from '../../utils/helpers';

const ManageStudents = () => {
  const [students, setStudents] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [toast, setToast] = useState(null);
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', classId: 1, section: 'A', registrationNumber: '', status: 'Active' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStudents();
  }, []);

  const loadStudents = async () => {
    try {
      setLoading(true);
      // Fetch students from Firebase
      const usersSnapshot = await getDocs(collection(db, 'users'));
      const studentList = usersSnapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter(user => user.role === 'student');

      console.log(`✅ Loaded ${studentList.length} students from Firebase`);
      setStudents(studentList);
      setLoading(false);
    } catch (error) {
      console.error('❌ Error loading students from Firebase:', error);
      // Fallback to localStorage
      const data = storage.getData('students') || [];
      setStudents(data);
      setLoading(false);
    }
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email) {
      setToast({ message: 'Please fill all fields', type: 'error' });
      return;
    }

    try {
      if (editingId) {
        // Update existing student
        const studentRef = doc(db, 'users', editingId);
        await updateDoc(studentRef, {
          displayName: formData.name,
          email: formData.email,
          phone: formData.phone,
          classId: formData.classId,
          section: formData.section,
          registrationNumber: formData.registrationNumber,
          status: formData.status
        });
        setToast({ message: 'Student updated successfully!', type: 'success' });
      } else {
        // Add new student to Firebase
        await addDoc(collection(db, 'users'), {
          displayName: formData.name,
          email: formData.email,
          phone: formData.phone,
          classId: formData.classId,
          section: formData.section,
          registrationNumber: formData.registrationNumber,
          status: formData.status,
          role: 'student',
          registrationDate: new Date().toISOString(),
          password: 'student123',
          deviceId: generateDeviceId()
        });
        setToast({ message: 'Student added successfully!', type: 'success' });
      }

      setFormData({ name: '', email: '', phone: '', classId: 1, section: 'A', registrationNumber: '', status: 'Active' });
      setEditingId(null);
      setShowModal(false);
      loadStudents(); // Reload data
    } catch (error) {
      console.error('❌ Error saving student:', error);
      setToast({ message: 'Error saving student: ' + error.message, type: 'error' });
    }
  };

  const handleEdit = (student) => {
    setFormData({
      name: student.displayName || student.name || '',
      email: student.email || '',
      phone: student.phone || '',
      classId: student.classId || 1,
      section: student.section || 'A',
      registrationNumber: student.registrationNumber || '',
      status: student.status || 'Active'
    });
    setEditingId(student.id);
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    try {
      await deleteDoc(doc(db, 'users', id));
      setToast({ message: 'Student deleted!', type: 'info' });
      loadStudents(); // Reload data
    } catch (error) {
      console.error('❌ Error deleting student:', error);
      setToast({ message: 'Error deleting student', type: 'error' });
    }
  };

  const tableRows = students.map(student => ({
    'Name': student.displayName || student.name || 'N/A',
    'Email': student.email || 'N/A',
    'Reg.No': student.registrationNumber || 'N/A',
    'Phone': student.phone || 'N/A',
    'Class': `Class ${student.classId || 1}`,
    'Section': student.section || 'A',
    'Status': student.status || 'Active',
  }));

  return (
    <div className="min-h-screen bg-gray-900">
      <Navbar title="Manage Students" />

      {toast && (
        <div className="fixed top-20 right-4 z-40">
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        </div>
      )}

      <div className="p-6 max-w-6xl mx-auto">
        <div className="mb-8 flex justify-between items-center">
          <h2 className="text-3xl font-bold text-white">Students ({students.length})</h2>
          <button
            onClick={() => {
              setFormData({ name: '', email: '', phone: '', classId: 1, section: 'A', registrationNumber: '', status: 'Active' });
              setEditingId(null);
              setShowModal(true);
            }}
            className="flex items-center gap-2 px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors duration-200"
          >
            <Plus size={18} />
            Add Student
          </button>
        </div>

        <Card>
          <Table
            headers={['Name', 'Email', 'Reg.No', 'Phone', 'Class', 'Section', 'Status']}
            rows={tableRows}
            actions={(row) => [
              <button
                key="edit"
                onClick={() => handleEdit(students.find(s => s.name === row.Name))}
                className="p-2 text-blue-400 hover:bg-gray-700 rounded transition-colors duration-200"
              >
                <Edit2 size={16} />
              </button>,
              <button
                key="delete"
                onClick={() => handleDelete(students.find(s => s.name === row.Name).id)}
                className="p-2 text-red-400 hover:bg-gray-700 rounded transition-colors duration-200"
              >
                <Trash2 size={16} />
              </button>,
            ]}
          />
        </Card>

        {/* Modal */}
        <Modal
          isOpen={showModal}
          title={editingId ? 'Edit Student' : 'Add New Student'}
          onClose={() => {
            setShowModal(false);
            setEditingId(null);
            setFormData({ name: '', email: '', phone: '', classId: 1, section: 'A', registrationNumber: '', status: 'Active' });
          }}
          onConfirm={handleAddStudent}
          confirmText={editingId ? 'Update' : 'Add'}
        >
          <form onSubmit={handleAddStudent} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Student name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Registration No *</label>
                <input
                  type="text"
                  value={formData.registrationNumber}
                  onChange={(e) => setFormData({ ...formData, registrationNumber: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., REG-001"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Email *</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="student@school.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Phone</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="+91-9876543210"
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Class *</label>
                <select
                  value={formData.classId}
                  onChange={(e) => setFormData({ ...formData, classId: parseInt(e.target.value) })}
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {[1, 2, 3, 4].map(id => <option key={id} value={id}>Class {id}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Section</label>
                <select
                  value={formData.section}
                  onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {['A', 'B', 'C', 'D'].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                  <option value="Suspended">Suspended</option>
                </select>
              </div>
            </div>
          </form>
        </Modal>
      </div>
    </div>
  );
};

export default ManageStudents;
