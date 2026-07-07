import React, { useState, useEffect } from 'react';
import { FaHistory, FaTrash } from 'react-icons/fa';

/**
 * AttendanceList Component
 * Displays attendance history loaded from localStorage
 * Shows: Date | Time | Status
 * Features:
 * - Load records from localStorage
 * - Filter by student name
 * - Delete individual records
 * - Show "No records" if empty
 */
function AttendanceList({ studentName }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  /**
   * Load attendance records from localStorage on component mount
   * Filter records for current student
   */
  useEffect(() => {
    loadAttendanceRecords();
  }, [studentName]);

  /**
   * Load and filter attendance records from localStorage
   */
  const loadAttendanceRecords = () => {
    try {
      const allRecords = JSON.parse(localStorage.getItem('attendanceRecords') || '[]');
      
      // Filter records for current student and sort by date (newest first)
      const studentRecords = allRecords
        .filter(record => record.studentName === studentName)
        .sort((a, b) => new Date(b.date) - new Date(a.date));
      
      setRecords(studentRecords);
    } catch (error) {
      console.error('Error loading attendance records:', error);
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Delete a single attendance record
   */
  const handleDeleteRecord = (recordId) => {
    if (window.confirm('Are you sure you want to delete this record?')) {
      const allRecords = JSON.parse(localStorage.getItem('attendanceRecords') || '[]');
      const updatedRecords = allRecords.filter(record => record.id !== recordId);
      localStorage.setItem('attendanceRecords', JSON.stringify(updatedRecords));
      
      // Update state
      loadAttendanceRecords();
    }
  };

  /**
   * Delete all records for current student
   */
  const handleClearAll = () => {
    if (window.confirm('Are you sure you want to delete all your attendance records?')) {
      const allRecords = JSON.parse(localStorage.getItem('attendanceRecords') || '[]');
      const updatedRecords = allRecords.filter(record => record.studentName !== studentName);
      localStorage.setItem('attendanceRecords', JSON.stringify(updatedRecords));
      
      // Update state
      loadAttendanceRecords();
    }
  };

  /**
   * Format date for display
   */
  const formatDate = (dateString) => {
    const date = new Date(dateString + 'T00:00:00');
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  /**
   * Get status color class
   */
  const getStatusClass = (status) => {
    return status === 'Present' ? 'status-present' : 'status-absent';
  };

  if (loading) {
    return <div className="attendance-list glass-card"><p>Loading records...</p></div>;
  }

  return (
    <div className="attendance-list glass-card">
      {/* Header */}
      <div className="list-header">
        <div className="list-title">
          <FaHistory className="history-icon" />
          <h2>Attendance History</h2>
        </div>
        {records.length > 0 && (
          <button
            onClick={handleClearAll}
            className="btn btn-small btn-danger"
            title="Clear all records"
          >
            <FaTrash /> Clear All
          </button>
        )}
      </div>

      {/* Records Table/List */}
      {records.length === 0 ? (
        <div className="empty-state">
          <p>📋 No attendance records yet</p>
          <p className="empty-subtext">Start scanning to mark your attendance</p>
        </div>
      ) : (
        <div className="records-container">
          {/* Desktop View - Table */}
          <div className="records-table">
            <div className="table-header">
              <div className="col col-date">Date</div>
              <div className="col col-time">Time</div>
              <div className="col col-status">Status</div>
              <div className="col col-action">Action</div>
            </div>

            <div className="table-body">
              {records.map(record => (
                <div key={record.id} className="table-row">
                  <div className="col col-date">
                    <span className="date-badge">{formatDate(record.date)}</span>
                  </div>
                  <div className="col col-time">
                    <span className="time-text">{record.time}</span>
                  </div>
                  <div className="col col-status">
                    <span className={`status-badge ${getStatusClass(record.status)}`}>
                      {record.status}
                    </span>
                  </div>
                  <div className="col col-action">
                    <button
                      onClick={() => handleDeleteRecord(record.id)}
                      className="btn btn-icon btn-delete"
                      title="Delete record"
                    >
                      <FaTrash />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Mobile View - Card Grid */}
          <div className="records-mobile">
            {records.map(record => (
              <div key={record.id} className="record-card">
                <div className="card-header">
                  <span className="date-badge">{formatDate(record.date)}</span>
                  <button
                    onClick={() => handleDeleteRecord(record.id)}
                    className="btn btn-icon btn-delete"
                  >
                    <FaTrash />
                  </button>
                </div>
                <div className="card-body">
                  <div className="card-row">
                    <span className="label">Time:</span>
                    <span className="value">{record.time}</span>
                  </div>
                  <div className="card-row">
                    <span className="label">Status:</span>
                    <span className={`status-badge ${getStatusClass(record.status)}`}>
                      {record.status}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Summary Stats */}
          <div className="records-summary">
            <div className="summary-stat">
              <span className="stat-label">Total Records</span>
              <span className="stat-value">{records.length}</span>
            </div>
            <div className="summary-stat">
              <span className="stat-label">Present</span>
              <span className="stat-value success">
                {records.filter(r => r.status === 'Present').length}
              </span>
            </div>
            <div className="summary-stat">
              <span className="stat-label">Absent</span>
              <span className="stat-value">
                {records.filter(r => r.status === 'Absent').length}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AttendanceList;
