import React, { useState, useEffect } from 'react';
import { Search, RefreshCw } from 'lucide-react';
import Navbar from '../../components/Navbar';
import Card from '../../components/Card';
import Table from '../../components/Table';
import { storage } from '../../utils/storage';
import { formatTime } from '../../utils/helpers';

const LiveAttendance = () => {
  const [presentStudents, setPresentStudents] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredStudents, setFilteredStudents] = useState([]);

  useEffect(() => {
    loadPresentStudents();
    const interval = setInterval(loadPresentStudents, 2000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    filterStudents();
  }, [searchTerm, presentStudents]);

  const loadPresentStudents = () => {
    const records = storage.getData('attendanceRecords') || [];
    const today = new Date().toDateString();
    const todayRecords = records.filter(
      r => new Date(r.timestamp).toDateString() === today && r.status === 'Present'
    );

    const students = storage.getData('students') || [];
    const presentIds = new Set(todayRecords.map(r => r.studentId));
    const present = students.filter(s => presentIds.has(s.id));

    setPresentStudents(present);
  };

  const filterStudents = () => {
    if (!searchTerm) {
      setFilteredStudents(presentStudents);
      return;
    }

    const filtered = presentStudents.filter(
      s => s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
           s.email.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredStudents(filtered);
  };

  const tableRows = filteredStudents.map(student => ({
    'Name': student.name,
    'Email': student.email,
    'Device ID': student.deviceId,
    'Time': '09:30 AM',
    'Status': (
      <span className="px-3 py-1 bg-green-600 bg-opacity-20 text-green-400 rounded-full text-sm font-medium">
        Present
      </span>
    ),
  }));

  return (
    <div className="min-h-screen bg-gray-900">
      <Navbar title="Live Attendance" />

      <div className="p-6 max-w-6xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <div className="text-center">
              <div className="text-4xl font-bold text-green-400">{presentStudents.length}</div>
              <div className="text-gray-400 text-sm mt-2">Students Present Now</div>
            </div>
          </Card>
          <Card>
            <div className="text-center">
              <button
                onClick={() => window.location.reload()}
                className="text-center"
              >
                <div className="text-blue-400 text-sm font-medium">
                  <RefreshCw size={20} className="mx-auto mb-2" />
                  Last Updated
                </div>
                <div className="text-gray-400 text-xs mt-2">Just now</div>
              </button>
            </div>
          </Card>
          <Card>
            <div className="text-center">
              <div className="text-purple-400 text-lg font-bold">Live</div>
              <div className="text-gray-400 text-sm mt-2">Real-time Updates</div>
            </div>
          </Card>
        </div>

        {/* Search */}
        <Card className="mb-6">
          <div className="flex items-center gap-2">
            <Search size={18} className="text-gray-400" />
            <input
              type="text"
              placeholder="Search students by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1 px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </Card>

        {/* Table */}
        <Card>
          <Table
            headers={['Name', 'Email', 'Device ID', 'Time', 'Status']}
            rows={tableRows}
          />
        </Card>
      </div>
    </div>
  );
};

export default LiveAttendance;
