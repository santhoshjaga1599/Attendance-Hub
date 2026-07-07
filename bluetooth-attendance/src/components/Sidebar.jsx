import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, LogOut, Radio } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Sidebar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => {
    return location.pathname === path ? 'bg-blue-600' : '';
  };

  const getMenuItems = () => {
    switch (user?.role) {
      case 'student':
        return [
          { path: '/student', label: 'Dashboard' },
          { path: '/student/qr-complete', label: '📱 Mark Attendance (New)', icon: '🎫' },
          { path: '/student/qr-attendance', label: 'Mark Attendance (QR)', icon: '🎫' },
          { path: '/student/register', label: 'Security Setup', icon: '🔐' },
          { path: '/student/history', label: 'Attendance History' },
        ];
      case 'teacher':
        return [
          { path: '/teacher', label: 'Dashboard' },
          { path: '/teacher/qr-attendance', label: 'Generate QR Code', icon: '🎫' },
          { path: '/teacher/live', label: 'Live Attendance' },
          { path: '/teacher/reports', label: 'Reports' },
          { path: '/teacher/create-class', label: 'Create Class' },
          { path: '/teacher/student-list', label: 'Student List' },
        ];
      case 'admin':
        return [
          { path: '/admin', label: 'Dashboard' },
          { path: '/admin/generate-student-pin', label: 'Generate Student PINs', icon: '🔑' },
          { path: '/admin/device-reset', label: 'Device Re-registration', icon: '📱' },
          { path: '/admin/security', label: 'Security Monitoring', icon: '🛡️' },
          { path: '/admin/students', label: 'Manage Students' },
          { path: '/admin/teachers', label: 'Manage Teachers' },
          { path: '/admin/classes', label: 'Manage Classes' },
        ];
      default:
        return [];
    }
  };

  const menuItems = getMenuItems();

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="md:hidden fixed top-4 left-4 z-50 p-2 bg-blue-600 rounded-lg"
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Sidebar */}
      <div
        className={`${
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        } fixed md:static inset-y-0 left-0 w-64 bg-gray-800 border-r border-gray-700 transform transition-transform duration-300 z-40 flex flex-col`}
      >
        {/* Logo */}
        <div className="p-6 border-b border-gray-700 flex items-center gap-2">
          <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
            <Radio className="text-white" size={24} />
          </div>
          <h1 className="text-lg font-bold">AttendanceHub</h1>
        </div>

        {/* User Info */}
        <div className="p-4 border-b border-gray-700">
          <p className="text-sm text-gray-400">Logged in as</p>
          <p className="font-semibold text-white">{user?.name}</p>
          <p className="text-xs text-gray-400 capitalize">{user?.role}</p>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2">
          {menuItems.map(item => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setIsOpen(false)}
              className={`block px-4 py-2 rounded-lg transition-colors duration-200 ${
                isActive(item.path)
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-700'
              }`}
            >
              {item.icon && <span className="mr-2">{item.icon}</span>}
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Logout Button */}
        <div className="p-4 border-t border-gray-700">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors duration-200"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </div>

      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-30 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
};

export default Sidebar;
