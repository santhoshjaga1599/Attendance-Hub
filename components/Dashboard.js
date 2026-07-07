import React, { useState, useEffect } from 'react';
import { FaBluetooth, FaSignOutAlt, FaCheck, FaTimes } from 'react-icons/fa';
import AttendanceList from './AttendanceList';

/**
 * Dashboard Component
 * Main dashboard showing:
 * - Student name and current date
 * - Bluetooth scanning button for attendance
 * - Attendance history
 * - Logout button
 */
function Dashboard({ studentName, onLogout }) {
  const [scanning, setScanning] = useState(false);
  const [message, setMessage] = useState(null);
  const [messageType, setMessageType] = useState(''); // 'success', 'error'
  const [todayPresent, setTodayPresent] = useState(false);

  /**
   * Get today's date in readable format
   */
  const getTodayDate = () => {
    const today = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return today.toLocaleDateString('en-US', options);
  };

  /**
   * Get today's date in YYYY-MM-DD format for comparison
   */
  const getTodayDateKey = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  /**
   * Check if student already marked present today
   */
  useEffect(() => {
    const attendanceList = JSON.parse(localStorage.getItem('attendanceRecords') || '[]');
    const todayRecord = attendanceList.find(
      record => record.date === getTodayDateKey() && record.status === 'Present'
    );
    setTodayPresent(!!todayRecord);
  }, []);

  /**
   * Clear message after 5 seconds
   */
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => {
        setMessage(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  /**
   * Main Bluetooth scanning function
   * Requests device access, filters by "TeacherBeacon" name
   * If found, marks attendance as Present and stores in localStorage
   */
  const handleBluetoothScan = async () => {
    // Check if already marked present today
    if (todayPresent) {
      setMessageType('info');
      setMessage('✓ You are already marked present today!');
      return;
    }

    setScanning(true);
    setMessage(null);

    try {
      // Check if Web Bluetooth API is available
      if (!navigator.bluetooth) {
        throw new Error('Web Bluetooth API not supported on this device');
      }

      // Request Bluetooth device
      // Filter for device named "TeacherBeacon"
      const device = await navigator.bluetooth.requestDevice({
        filters: [{ name: 'TeacherBeacon' }],
        optionalServices: ['generic_access']
      });

      // Device found - mark attendance as present
      if (device.name === 'TeacherBeacon') {
        saveAttendance('Present');
        setTodayPresent(true);
        setMessageType('success');
        setMessage('✓ Attendance marked as Present!');
      } else {
        throw new Error('Device is not a valid classroom beacon');
      }
    } catch (error) {
      // Handle Bluetooth errors
      if (error.name === 'NotFoundError') {
        setMessageType('error');
        setMessage('✗ Classroom beacon not found. Make sure Bluetooth is on.');
      } else if (error.name === 'NotAllowedError') {
        setMessageType('error');
        setMessage('✗ Bluetooth access was denied.');
      } else if (error.message.includes('Web Bluetooth API')) {
        setMessageType('error');
        setMessage('✗ Web Bluetooth API not supported. Use Google Chrome on Android.');
      } else {
        setMessageType('error');
        setMessage(`✗ Error: ${error.message}`);
      }
      console.error('Bluetooth Error:', error);
    } finally {
      setScanning(false);
    }
  };

  /**
   * Save attendance record to localStorage
   * Stores: studentName, date, time, status
   */
  const saveAttendance = (status) => {
    const today = new Date();
    const dateKey = getTodayDateKey();
    const timeString = today.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });

    // Get existing attendance records
    const existingRecords = JSON.parse(localStorage.getItem('attendanceRecords') || '[]');

    // Check if already marked present today
    const alreadyPresent = existingRecords.some(
      record => record.date === dateKey && record.status === 'Present'
    );

    if (!alreadyPresent) {
      // Create new attendance record
      const newRecord = {
        id: Date.now(),
        studentName,
        date: dateKey,
        time: timeString,
        status
      };

      // Add to records and save to localStorage
      existingRecords.push(newRecord);
      localStorage.setItem('attendanceRecords', JSON.stringify(existingRecords));
    }
  };

  return (
    <div className="dashboard-wrapper">
      <div className="gradient-bg gradient-bg-dashboard"></div>

      <div className="dashboard-container">
        {/* Header Section */}
        <div className="dashboard-header glass-card">
          <div className="header-content">
            <div className="header-left">
              <h1>Welcome, <span className="student-name">{studentName}</span></h1>
              <p className="current-date">{getTodayDate()}</p>
            </div>
            <button
              onClick={onLogout}
              className="btn btn-logout"
              title="Logout"
            >
              <FaSignOutAlt />
            </button>
          </div>
        </div>

        {/* Bluetooth Scanning Section */}
        <div className="scanner-section glass-card">
          <div className="scanner-content">
            <h2>Mark Attendance</h2>
            <p className="scanner-description">
              Click the button below and scan the classroom beacon
            </p>

            <button
              onClick={handleBluetoothScan}
              disabled={scanning || todayPresent}
              className={`btn btn-scan ${scanning ? 'scanning' : ''} ${todayPresent ? 'disabled' : ''}`}
            >
              <span className="scan-icon">
                <FaBluetooth />
              </span>
              <span className="scan-text">
                {scanning ? 'Scanning...' : 'Scan for Classroom Beacon'}
              </span>
              {scanning && <span className="scanner-loader"></span>}
            </button>

            {todayPresent && (
              <div className="status-badge success">
                <FaCheck /> Present Today
              </div>
            )}
          </div>

          {/* Message Display */}
          {message && (
            <div className={`message-box message-${messageType}`}>
              {messageType === 'success' && <FaCheck className="message-icon" />}
              {messageType === 'error' && <FaTimes className="message-icon" />}
              <p>{message}</p>
            </div>
          )}
        </div>

        {/* Attendance History Section */}
        <AttendanceList studentName={studentName} />
      </div>
    </div>
  );
}
function getDeviceId() {

 let deviceId = localStorage.getItem("deviceId");

 if(!deviceId){

   deviceId = "DEV-" + Math.random().toString(36).substring(2,10);
   localStorage.setItem("deviceId", deviceId);

 }

 return deviceId;

}
export default Dashboard;
