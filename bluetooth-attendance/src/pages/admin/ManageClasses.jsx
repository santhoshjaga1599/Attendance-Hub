import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit2 } from 'lucide-react';
import Navbar from '../../components/Navbar';
import Card from '../../components/Card';
import Table from '../../components/Table';
import Modal from '../../components/Modal';
import Toast from '../../components/Toast';
import { storage } from '../../utils/storage';
import { generateDeviceId } from '../../utils/helpers';

const ManageClasses = () => {
  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [toast, setToast] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    subject: '',
    deviceId: '',
    teacherId: '',
    startTime: '09:00',
    endTime: '17:00',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    const classesData = storage.getData('classes') || [];
    const teachersData = storage.getData('teachers') || [];
    setClasses(classesData);
    setTeachers(teachersData);
  };

  const handleAdd = (e) => {
    e.preventDefault();
    if (!formData.name || !formData.subject || !formData.teacherId) {
      setToast({ message: 'Please fill all required fields', type: 'error' });
      return;
    }

    if (editingId) {
      const updated = classes.map(c =>
        c.id === editingId ? { ...c, ...formData } : c
      );
      storage.setData('classes', updated);
      setToast({ message: 'Class updated!', type: 'success' });
      setEditingId(null);
    } else {
      const newClass = {
        id: Math.max(...classes.map(c => c.id), 0) + 1,
        ...formData,
        deviceId: generateDeviceId(),
      };
      storage.setData('classes', [...classes, newClass]);
      setToast({ message: 'Class added!', type: 'success' });
    }

    setFormData({
      name: '',
      subject: '',
      deviceId: '',
      teacherId: '',
      startTime: '09:00',
      endTime: '17:00',
    });
    setShowModal(false);
    loadData();
  };

  const handleEdit = (classItem) => {
    setFormData(classItem);
    setEditingId(classItem.id);
    setShowModal(true);
  };

  const handleDelete = (id) => {
    const updated = classes.filter(c => c.id !== id);
    storage.setData('classes', updated);
    setToast({ message: 'Class deleted!', type: 'info' });
    loadData();
  };

  const getTeacherName = (teacherId) => {
    const teacher = teachers.find(t => t.id === parseInt(teacherId));
    return teacher ? teacher.name : 'Unassigned';
  };

  const tableRows = classes.map(classItem => ({
    'Name': classItem.name,
    'Subject': classItem.subject,
    'Device ID': classItem.deviceId,
    'Teacher': getTeacherName(classItem.teacherId),
    'Time Window': `${classItem.startTime} - ${classItem.endTime}`,
  }));

  return (
    <div className="min-h-screen bg-gray-900">
      <Navbar title="Manage Classes" />

      {toast && (
        <div className="fixed top-20 right-4 z-40">
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        </div>
      )}

      <div className="p-6 max-w-7xl mx-auto">
        <div className="mb-8 flex justify-between items-center">
          <h2 className="text-3xl font-bold text-white">Classes ({classes.length})</h2>
          <button
            onClick={() => {
              setFormData({
                name: '',
                subject: '',
                deviceId: '',
                teacherId: '',
                startTime: '09:00',
                endTime: '17:00',
              });
              setEditingId(null);
              setShowModal(true);
            }}
            className="flex items-center gap-2 px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors duration-200"
          >
            <Plus size={18} />
            Add Class
          </button>
        </div>

        <Card>
          <Table
            headers={['Name', 'Subject', 'Device ID', 'Teacher', 'Time Window']}
            rows={tableRows}
            actions={(row) => [
              <button
                key="edit"
                onClick={() => handleEdit(classes.find(c => c.name === row.Name))}
                className="p-2 text-blue-400 hover:bg-gray-700 rounded transition-colors duration-200"
              >
                <Edit2 size={16} />
              </button>,
              <button
                key="delete"
                onClick={() => handleDelete(classes.find(c => c.name === row.Name).id)}
                className="p-2 text-red-400 hover:bg-gray-700 rounded transition-colors duration-200"
              >
                <Trash2 size={16} />
              </button>,
            ]}
          />
        </Card>

        <Modal
          isOpen={showModal}
          title={editingId ? 'Edit Class' : 'Add New Class'}
          onClose={() => {
            setShowModal(false);
            setEditingId(null);
            setFormData({
              name: '',
              subject: '',
              deviceId: '',
              teacherId: '',
              startTime: '09:00',
              endTime: '17:00',
            });
          }}
          onConfirm={handleAdd}
          confirmText={editingId ? 'Update' : 'Add'}
        >
          <form onSubmit={handleAdd} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Class Name *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., Class 1A"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Subject *</label>
              <input
                type="text"
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., Mathematics"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Assign Teacher *</label>
              <select
                value={formData.teacherId}
                onChange={(e) => setFormData({ ...formData, teacherId: e.target.value })}
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select a teacher</option>
                {teachers.map(teacher => (
                  <option key={teacher.id} value={teacher.id}>
                    {teacher.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Start Time</label>
                <input
                  type="time"
                  value={formData.startTime}
                  onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">End Time</label>
                <input
                  type="time"
                  value={formData.endTime}
                  onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            {editingId && (
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Device ID</label>
                <input
                  type="text"
                  value={formData.deviceId}
                  disabled
                  className="w-full px-4 py-2 bg-gray-600 border border-gray-600 rounded-lg text-gray-400 cursor-not-allowed"
                />
              </div>
            )}
          </form>
        </Modal>
      </div>
    </div>
  );
};

export default ManageClasses;
