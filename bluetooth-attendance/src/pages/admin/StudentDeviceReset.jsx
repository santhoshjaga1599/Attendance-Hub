import React, { useState, useEffect } from 'react';
import { Smartphone, RefreshCw, AlertCircle, CheckCircle, Zap } from 'lucide-react';
import { collection, getDocs, updateDoc, doc } from 'firebase/firestore';
import { db } from '../../firebase';
import Navbar from '../../components/Navbar';
import Card from '../../components/Card';
import Toast from '../../components/Toast';

/**
 * Admin Page: Device Reset for Students
 * 
 * Features:
 * - Reset device for students who lost/changed their phone
 * - Clear device registration from Firebase
 * - Allow student to re-register with new phone
 * - Track device reset history
 */
const StudentDeviceReset = () => {
  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentDetails, setStudentDetails] = useState(null);
  const [message, setMessage] = useState(null);
  const [messageType, setMessageType] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetHistory, setResetHistory] = useState([]);

  useEffect(() => {
    loadStudents();
  }, []);

  const loadStudents = async () => {
    try {
      const studentsSnapshot = await getDocs(collection(db, 'students'));
      const studentsList = studentsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setStudents(studentsList);
    } catch (error) {
      console.error('Error loading students:', error);
      setMessage('❌ Error loading students');
      setMessageType('error');
    }
  };

  const handleStudentSelect = async (studentId) => {
    try {
      const student = students.find(s => s.id === studentId);
      setSelectedStudent(student);

      setStudentDetails({
        studentId: student.id,
        name: student.name,
        registrationNumber: student.registrationNumber,
        phoneLinked: student.phoneLinked || false,
        deviceId: student.deviceId || 'Not registered',
        email: student.email || 'N/A',
        createdAt: student.createdAt
      });
      
      setMessage(null);
    } catch (error) {
      console.error('Error selecting student:', error);
      setMessage('❌ Error loading student details');
      setMessageType('error');
    }
  };

  const handleResetDevice = async () => {
    if (!selectedStudent) {
      setMessage('⚠️ Please select a student');
      setMessageType('warning');
      return;
    }

    if (
      !window.confirm(
        `Are you sure you want to reset device for ${selectedStudent.name}?\n\n` +
        'This will:\n' +
        '✓ Clear registered device ID\n' +
        '✓ Remove phone link\n' +
        '✓ Allow registration with NEW phone\n' +
        '✓ Student must re-register device\n\n' +
        'Student will need to request device re-registration.'
      )
    ) {
      return;
    }

    setLoading(true);

    try {
      const studentDocRef = doc(db, 'students', selectedStudent.id);
      
      // Reset device information
      await updateDoc(studentDocRef, {
        phoneLinked: false,
        deviceId: '',
        pinLinked: false,
        deviceResetAt: new Date(),
        deviceResetReason: 'Student lost or changed phone'
      });

      // Log the reset event
      if (resetHistory.length < 100) {
        setResetHistory([
          {
            timestamp: new Date(),
            studentId: selectedStudent.id,
            studentName: selectedStudent.name,
            action: 'DEVICE_RESET',
            reason: 'Lost or changed phone'
          },
          ...resetHistory
        ]);
      }

      setMessage(`✅ Device reset successful for ${selectedStudent.name}. They can now re-register with a new phone.`);
      setMessageType('success');
      
      // Clear form
      setSelectedStudent(null);
      setStudentDetails(null);
      
      // Reload students
      await loadStudents();

    } catch (error) {
      console.error('Error resetting device:', error);
      setMessage(`❌ Error: ${error.message}`);
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <Navbar title="Student Device Reset/Re-registration" />

      <div className="p-6 max-w-7xl mx-auto space-y-6">
        {/* Toast Message */}
        {message && (
          <Toast
            message={message}
            type={messageType}
            onClose={() => setMessage(null)}
          />
        )}

        {/* Reset Device Form - Full Width */}
        <Card className="border-l-4 border-l-red-500">
          <h3 className="text-2xl font-bold text-white mb-8 flex items-center gap-3">
            <RefreshCw className="w-8 h-8 text-red-400" />
            Reset Device Registration
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Step 1: Select Student */}
            <div>
              <label className="block text-sm font-semibold text-gray-300 mb-3">
                Step 1: Select Student
              </label>
              <select
                value={selectedStudent?.id || ''}
                onChange={(e) => {
                  if (e.target.value) {
                    handleStudentSelect(e.target.value);
                  }
                }}
                className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:border-red-500 focus:outline-none transition"
              >
                <option value="">Choose student...</option>
                {students.map(student => (
                  <option key={student.id} value={student.id}>
                    {student.name} - {student.registrationNumber}
                  </option>
                ))}
              </select>

              {selectedStudent && (
                <div className="mt-3 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                  <p className="text-yellow-300 text-sm font-bold">
                    ⚠️ {selectedStudent.name}
                  </p>
                  <p className="text-xs text-gray-400">
                    {selectedStudent.registrationNumber}
                  </p>
                </div>
              )}
            </div>

            {/* Step 2: Current Device Status */}
            {studentDetails ? (
              <div>
                <label className="block text-sm font-semibold text-gray-300 mb-3">
                  Step 2: Verify Current Status
                </label>
                <div className="bg-gray-700/50 rounded-lg p-4 space-y-3 border border-gray-600">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400 text-sm">Phone Linked:</span>
                    <span className={`font-bold ${studentDetails.phoneLinked ? 'text-green-400' : 'text-red-400'}`}>
                      {studentDetails.phoneLinked ? '✓ Yes' : '✗ No'}
                    </span>
                  </div>
                  <div className="flex justify-between items-start gap-2">
                    <span className="text-gray-400 text-sm">Device ID:</span>
                    <span className="text-gray-300 font-mono text-xs text-right break-all">
                      {studentDetails.deviceId?.substring(0, 20)}...
                    </span>
                  </div>
                  <div className="pt-2 border-t border-gray-600">
                    <p className="text-xs text-gray-400">
                      {studentDetails.phoneLinked 
                        ? '🔗 Device is currently registered' 
                        : '❌ No device registered for this student'}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-sm font-semibold text-gray-300 mb-3">
                  Step 2: Current Status
                </label>
                <div className="bg-gray-700/50 rounded-lg p-4 border border-gray-600 flex items-center justify-center min-h-24">
                  <p className="text-gray-400 text-sm">Select a student first</p>
                </div>
              </div>
            )}

            {/* Step 3: Reset Action */}
            <div>
              <label className="block text-sm font-semibold text-gray-300 mb-3">
                Step 3: Reset Device
              </label>
              <button
                onClick={handleResetDevice}
                disabled={!selectedStudent || loading}
                className="w-full h-24 px-4 py-3 bg-gradient-to-r from-red-600 to-red-500 hover:from-red-700 hover:to-red-600 disabled:from-gray-600 disabled:to-gray-600 text-white rounded-lg font-bold transition flex flex-col items-center justify-center gap-2 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-6 h-6 animate-spin" />
                    <span className="text-sm">Resetting...</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-6 h-6" />
                    <span className="text-sm">Reset Device</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </Card>

        {/* Information Cards - Full Width at Bottom */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* What Happens After Reset */}
          <Card className="bg-green-500/10 border border-green-500/30">
            <h4 className="font-bold text-green-300 mb-4 flex items-center gap-2">
              <CheckCircle className="w-5 h-5" />
              What Happens After Reset
            </h4>
            <ol className="text-sm text-gray-300 space-y-2 list-decimal list-inside">
              <li>Device ID is cleared from student record</li>
              <li>Student can request device re-registration</li>
              <li>New phone's device ID becomes registered</li>
              <li>Admin must approve the new device</li>
              <li>Student can mark attendance with new phone</li>
            </ol>
          </Card>

          {/* Process Overview */}
          <Card className="bg-purple-500/10 border border-purple-500/30">
            <h4 className="font-bold text-purple-300 mb-4">📋 Process Overview</h4>
            <div className="text-sm text-gray-300 space-y-3">
              <div>
                <p className="font-semibold text-purple-300 mb-1">Student's Phone Lost:</p>
                <ol className="text-xs text-gray-400 space-y-1 list-decimal list-inside ml-2">
                  <li>Tells admin about lost/new phone</li>
                  <li>Admin resets device here</li>
                  <li>Student requests re-registration</li>
                </ol>
              </div>
              <div>
                <p className="font-semibold text-purple-300 mb-1">Admin Approves:</p>
                <ol className="text-xs text-gray-400 space-y-1 list-decimal list-inside ml-2">
                  <li>Goes to Device Approval page</li>
                  <li>Sees new device request</li>
                  <li>Approves new device</li>
                </ol>
              </div>
            </div>
          </Card>

          {/* Important Notes */}
          <Card className="bg-orange-500/10 border border-orange-500/30">
            <h4 className="font-bold text-orange-300 mb-4">⚠️ Important Notes</h4>
            <ul className="text-sm text-gray-300 space-y-2">
              <li className="flex gap-2">
                <span className="text-orange-400 font-bold">•</span>
                <span>Only reset if student actually lost their phone</span>
              </li>
              <li className="flex gap-2">
                <span className="text-orange-400 font-bold">•</span>
                <span>Old device will no longer work after reset</span>
              </li>
              <li className="flex gap-2">
                <span className="text-orange-400 font-bold">•</span>
                <span>Student must re-register with new phone</span>
              </li>
              <li className="flex gap-2">
                <span className="text-orange-400 font-bold">•</span>
                <span>Approval required before attendance</span>
              </li>
              <li className="flex gap-2">
                <span className="text-orange-400 font-bold">•</span>
                <span>Keep records for audit trail</span>
              </li>
            </ul>
          </Card>
        </div>

        {/* Reset History */}
        {resetHistory.length > 0 && (
          <Card className="border-l-4 border-l-orange-500">
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Smartphone className="w-6 h-6 text-orange-400" />
              📊 Device Reset History
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-96 overflow-y-auto">
              {resetHistory.map((record, index) => (
                <div key={index} className="p-3 bg-orange-500/10 border border-orange-500/30 rounded-lg">
                  <p className="font-bold text-orange-300">{record.studentName}</p>
                  <p className="text-xs text-gray-400 mt-1">
                    {record.timestamp?.toLocaleString?.() || new Date(record.timestamp).toLocaleString()}
                  </p>
                  <span className="text-xs bg-orange-600 text-white px-2 py-1 rounded mt-2 inline-block">
                    {record.reason}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default StudentDeviceReset;
