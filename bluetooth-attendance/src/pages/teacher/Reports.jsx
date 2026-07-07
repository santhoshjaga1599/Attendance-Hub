import React, { useState, useEffect } from 'react';
import { Calendar, Download } from 'lucide-react';
import Navbar from '../../components/Navbar';
import Card from '../../components/Card';
import Table from '../../components/Table';
import Toast from '../../components/Toast';
import { storage } from '../../utils/storage';
import { formatDate, calculateAttendancePercentage, downloadCSV, generateCSV } from '../../utils/helpers';
import { useAuth } from '../../context/AuthContext';

const Reports = () => {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [reportData, setReportData] = useState([]);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    generateReport();
  }, [selectedDate, user?.classId]);

  const generateReport = () => {
    const students = storage.getData('students') || [];
    const records = storage.getData('attendanceRecords') || [];
    const classStudents = students.filter(s => s.classId === user?.classId);

    const selectedDateObj = new Date(selectedDate).toDateString();

    const data = classStudents.map(student => {
      const present = records.filter(r =>
        r.studentId === student.id &&
        new Date(r.timestamp).toDateString() === selectedDateObj &&
        r.status === 'Present'
      ).length;

      return {
        id: student.id,
        name: student.name,
        email: student.email,
        status: present > 0 ? 'Present' : 'Absent',
        deviceId: student.deviceId,
      };
    });

    setReportData(data);
  };

  const handleExport = () => {
    if (reportData.length === 0) {
      setToast({ message: 'No data to export', type: 'error' });
      return;
    }

    const headers = ['Name', 'Email', 'Status', 'Device ID'];
    const data = reportData.map(r => ({
      'Name': r.name,
      'Email': r.email,
      'Status': r.status,
      'Device ID': r.deviceId,
    }));

    const csv = generateCSV(headers, data);
    downloadCSV(csv, `report-${selectedDate}.csv`);
    setToast({ message: 'Report exported successfully!', type: 'success' });
  };

  const presentCount = reportData.filter(d => d.status === 'Present').length;
  const absentCount = reportData.filter(d => d.status === 'Absent').length;
  const percentage = calculateAttendancePercentage(presentCount, reportData.length);

  const tableRows = reportData.map(r => ({
    'Name': r.name,
    'Email': r.email,
    'Device ID': r.deviceId,
    'Status': (
      <span className={`px-3 py-1 rounded-full text-sm font-medium ${
        r.status === 'Present'
          ? 'bg-green-600 bg-opacity-20 text-green-400'
          : 'bg-red-600 bg-opacity-20 text-red-400'
      }`}>
        {r.status}
      </span>
    ),
  }));

  return (
    <div className="min-h-screen bg-gray-900">
      <Navbar title="Attendance Reports" />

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
        {/* Date Selection */}
        <Card className="mb-8">
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar size={18} className="text-gray-400" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-gray-400 text-sm">
                Showing report for {formatDate(selectedDate)}
              </span>
            </div>
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors duration-200"
            >
              <Download size={18} />
              Export Report
            </button>
          </div>
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <div className="text-center">
              <div className="text-4xl font-bold text-blue-400">{reportData.length}</div>
              <div className="text-gray-400 text-sm mt-2">Total Students</div>
            </div>
          </Card>
          <Card>
            <div className="text-center">
              <div className="text-4xl font-bold text-green-400">{presentCount}</div>
              <div className="text-gray-400 text-sm mt-2">Present</div>
            </div>
          </Card>
          <Card>
            <div className="text-center">
              <div className="text-4xl font-bold text-red-400">{absentCount}</div>
              <div className="text-gray-400 text-sm mt-2">Absent</div>
            </div>
          </Card>
          <Card>
            <div className="text-center">
              <div className="text-4xl font-bold text-purple-400">{percentage}%</div>
              <div className="text-gray-400 text-sm mt-2">Attendance %</div>
            </div>
          </Card>
        </div>

        {/* Table */}
        <Card>
          <Table
            headers={['Name', 'Email', 'Device ID', 'Status']}
            rows={tableRows}
          />
        </Card>
      </div>
    </div>
  );
};

export default Reports;
