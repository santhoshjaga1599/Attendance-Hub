import React, { useState, useEffect } from 'react';
import { Download, Filter } from 'lucide-react';
import Navbar from '../../components/Navbar';
import Card from '../../components/Card';
import Table from '../../components/Table';
import Toast from '../../components/Toast';
import { storage } from '../../utils/storage';
import { formatDate, formatTime, downloadCSV, generateCSV } from '../../utils/helpers';
import { useAuth } from '../../context/AuthContext';

const AttendanceHistory = () => {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [filteredRecords, setFilteredRecords] = useState([]);
  const [filterDate, setFilterDate] = useState('');
  const [toast, setToast] = useState(null);

  useEffect(() => {
    loadRecords();
  }, [user?.id]);

  useEffect(() => {
    filterRecords();
  }, [filterDate, records]);

  const loadRecords = () => {
    const allRecords = storage.getData('attendanceRecords') || [];
    const userRecords = allRecords.filter(r => r.studentId === user?.id);
    setRecords(userRecords.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)));
  };

  const filterRecords = () => {
    let filtered = records;

    if (filterDate) {
      filtered = records.filter(
        r => new Date(r.timestamp).toDateString() === new Date(filterDate).toDateString()
      );
    }

    setFilteredRecords(filtered);
  };

  const handleExportCSV = () => {
    if (filteredRecords.length === 0) {
      setToast({ message: 'No records to export', type: 'error' });
      return;
    }

    const headers = ['Date', 'Time', 'Signal Strength', 'Status'];
    const data = filteredRecords.map(r => ({
      'Date': formatDate(r.timestamp),
      'Time': formatTime(r.timestamp),
      'Signal Strength': `${r.rssi} dBm`,
      'Status': r.status,
    }));

    const csv = generateCSV(headers, data);
    downloadCSV(csv, `attendance-${user?.name}-${new Date().toISOString().split('T')[0]}.csv`);
    setToast({ message: 'CSV exported successfully!', type: 'success' });
  };

  const tableRows = filteredRecords.map(record => ({
    'Date': formatDate(record.timestamp),
    'Time': formatTime(record.timestamp),
    'Signal Strength': `${record.rssi} dBm`,
    'Status': (
      <span className="px-3 py-1 bg-green-600 bg-opacity-20 text-green-400 rounded-full text-sm font-medium">
        {record.status}
      </span>
    ),
  }));

  const stats = {
    total: records.length,
    present: records.filter(r => r.status === 'Present').length,
    percentage: records.length > 0 ? Math.round((records.filter(r => r.status === 'Present').length / records.length) * 100) : 0,
  };

  return (
    <div className="min-h-screen bg-gray-900">
      <Navbar title="Attendance History" />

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
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <div className="text-center">
              <div className="text-4xl font-bold text-blue-400">{stats.total}</div>
              <div className="text-gray-400 text-sm mt-2">Total Records</div>
            </div>
          </Card>
          <Card>
            <div className="text-center">
              <div className="text-4xl font-bold text-green-400">{stats.present}</div>
              <div className="text-gray-400 text-sm mt-2">Present Days</div>
            </div>
          </Card>
          <Card>
            <div className="text-center">
              <div className="text-4xl font-bold text-purple-400">{stats.percentage}%</div>
              <div className="text-gray-400 text-sm mt-2">Attendance %</div>
            </div>
          </Card>
        </div>

        {/* Filters & Actions */}
        <Card className="mb-6">
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="flex-1 flex gap-4">
              <div className="flex items-center gap-2">
                <Filter size={18} className="text-gray-400" />
                <input
                  type="date"
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {filterDate && (
                  <button
                    onClick={() => setFilterDate('')}
                    className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors duration-200"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-2 px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors duration-200"
            >
              <Download size={18} />
              Export CSV
            </button>
          </div>
        </Card>

        {/* Table */}
        <Card>
          <Table
            headers={['Date', 'Time', 'Signal Strength', 'Status']}
            rows={tableRows}
          />
        </Card>

        {filteredRecords.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <p className="text-lg">No attendance records found</p>
            <p className="text-sm">Your attendance will appear here once you mark it</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AttendanceHistory;
