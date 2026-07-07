import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit2 } from 'lucide-react';
import Navbar from '../../components/Navbar';
import Card from '../../components/Card';
import Table from '../../components/Table';
import Modal from '../../components/Modal';
import Toast from '../../components/Toast';
import { storage } from '../../utils/storage';

const ManageTeachers = () => {
  const [teachers, setTeachers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [toast, setToast] = useState(null);
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', subjects: '', classId: 1 });

  useEffect(() => {
    loadTeachers();
  }, []);

  const loadTeachers = () => {
    const data = storage.getData('teachers') || [];
    setTeachers(data);
  };

  const handleAdd = (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email) {
      setToast({ message: 'Please fill all fields', type: 'error' });
      return;
    }

    if (editingId) {
      const updated = teachers.map(t =>
        t.id === editingId ? { ...t, ...formData } : t
      );
      storage.setData('teachers', updated);
      setToast({ message: 'Teacher updated!', type: 'success' });
      setEditingId(null);
    } else {
      const newTeacher = {
        id: Math.max(...teachers.map(t => t.id), 0) + 1,
        ...formData,
      };
      storage.setData('teachers', [...teachers, newTeacher]);
      setToast({ message: 'Teacher added!', type: 'success' });
    }

    setFormData({ name: '', email: '', phone: '', subjects: '', classId: 1 });
    setShowModal(false);
    loadTeachers();
  };

  const handleEdit = (teacher) => {
    setFormData(teacher);
    setEditingId(teacher.id);
    setShowModal(true);
  };

  const handleDelete = (id) => {
    const updated = teachers.filter(t => t.id !== id);
    storage.setData('teachers', updated);
    setToast({ message: 'Teacher deleted!', type: 'info' });
    loadTeachers();
  };

  const tableRows = teachers.map(teacher => ({
    'Name': teacher.name,
    'Email': teacher.email,
    'Phone': teacher.phone || 'N/A',
    'Subjects': teacher.subjects || 'General',
    'Class Assigned': `Class ${teacher.classId}`,
  }));

  return (
    <div className="min-h-screen bg-gray-900">
      <Navbar title="Manage Teachers" />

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
          <h2 className="text-3xl font-bold text-white">Teachers ({teachers.length})</h2>
          <button
            onClick={() => {
              setFormData({ name: '', email: '', phone: '', subjects: '', classId: 1 });
              setEditingId(null);
              setShowModal(true);
            }}
            className="flex items-center gap-2 px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors duration-200"
          >
            <Plus size={18} />
            Add Teacher
          </button>
        </div>

        <Card>
          <Table
            headers={['Name', 'Email', 'Phone', 'Subjects', 'Class Assigned']}
            rows={tableRows}
            actions={(row) => [
              <button
                key="edit"
                onClick={() => handleEdit(teachers.find(t => t.name === row.Name))}
                className="p-2 text-blue-400 hover:bg-gray-700 rounded transition-colors duration-200"
              >
                <Edit2 size={16} />
              </button>,
              <button
                key="delete"
                onClick={() => handleDelete(teachers.find(t => t.name === row.Name).id)}
                className="p-2 text-red-400 hover:bg-gray-700 rounded transition-colors duration-200"
              >
                <Trash2 size={16} />
              </button>,
            ]}
          />
        </Card>

        <Modal
          isOpen={showModal}
          title={editingId ? 'Edit Teacher' : 'Add New Teacher'}
          onClose={() => {
            setShowModal(false);
            setEditingId(null);
            setFormData({ name: '', email: '', phone: '', subjects: '', classId: 1 });
          }}
          onConfirm={handleAdd}
          confirmText={editingId ? 'Update' : 'Add'}
        >
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Teacher name"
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
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Email *</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="teacher@school.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Subjects (comma-separated)</label>
              <input
                type="text"
                value={formData.subjects}
                onChange={(e) => setFormData({ ...formData, subjects: e.target.value })}
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., Math, Science, English"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Assign Class *</label>
              <select
                value={formData.classId}
                onChange={(e) => setFormData({ ...formData, classId: parseInt(e.target.value) })}
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {[1, 2, 3, 4].map(id => <option key={id} value={id}>Class {id}</option>)}
              </select>
            </div>
          </form>
        </Modal>
      </div>
    </div>
  );
};

export default ManageTeachers;
