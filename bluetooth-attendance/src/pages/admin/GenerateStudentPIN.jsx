import React, { useState, useEffect } from 'react';
import { Key, Copy, CheckCircle, AlertCircle, Zap, Mail, RefreshCw } from 'lucide-react';
import { collection, getDocs, setDoc, doc, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import Navbar from '../../components/Navbar';
import Card from '../../components/Card';
import Toast from '../../components/Toast';

/**
 * Admin Page: Generate & Assign Student PINs
 * Features:
 * - Generate random 4-digit PINs
 * - Assign PINs to students
 * - Track PIN assignments in Firebase
 * - Revoke/reset PINs if needed
 */
const GenerateStudentPIN = () => {
  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [generatedPIN, setGeneratedPIN] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [messageType, setMessageType] = useState('');
  const [assignedPINs, setAssignedPINs] = useState([]);
  const [copiedPIN, setCopiedPIN] = useState(null);

  useEffect(() => {
    // Load on initial mount
    loadStudents();
    loadAssignedPINs();

    // Reload students when page comes into focus (switched tabs/windows)
    const handleFocus = () => {
      console.log('📱 Page came into focus - reloading students');
      loadStudents();
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, []);

  const loadStudents = async () => {
    try {
      // Load all users from the users collection
      const usersRef = collection(db, 'users');
      const usersSnapshot = await getDocs(usersRef);
      
      const studentsList = usersSnapshot.docs
        .filter(doc => {
          const data = doc.data();
          // Include all non-admin, non-teacher users as students
          return !data.role || data.role === 'student' || data.role === 'user';
        })
        .map(doc => ({
          id: doc.id,
          name: doc.data().displayName || doc.data().name || 'Unknown',
          email: doc.data().email || 'N/A',
          registrationNumber: doc.data().registrationNumber || doc.id,
          ...doc.data()
        }));
      
      console.log('✅ Loaded students from Firebase:', studentsList.length);
      setStudents(studentsList);
      
      // Show message only on manual refresh
      if (studentsList.length > 0) {
        setMessage(`✅ Loaded ${studentsList.length} students`);
        setMessageType('success');
        setTimeout(() => setMessage(null), 2000);
      }
    } catch (error) {
      console.error('❌ Error loading students:', error);
      setMessage('❌ Error loading students: ' + error.message);
      setMessageType('error');
    }
  };

  const loadAssignedPINs = async () => {
    try {
      const pinsSnapshot = await getDocs(collection(db, 'adminPINs'));
      const pinsList = pinsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setAssignedPINs(pinsList);
    } catch (error) {
      console.error('Error loading PINs:', error);
    }
  };

  const generatePIN = () => {
    const pin = Math.floor(1000 + Math.random() * 9000).toString();
    setGeneratedPIN(pin);
    setMessage(`✅ PIN Generated: ${pin}`);
    setMessageType('success');
  };

  const assignPINToStudent = async () => {
    if (!generatedPIN) {
      setMessage('⚠️ Please generate a PIN first');
      setMessageType('warning');
      return;
    }

    if (!selectedStudent) {
      setMessage('⚠️ Please select a student');
      setMessageType('warning');
      return;
    }

    setLoading(true);

    try {
      const pinDocRef = doc(db, 'adminPINs', selectedStudent.id);
      await setDoc(pinDocRef, {
        studentId: selectedStudent.id,
        studentName: selectedStudent.name || 'Unknown',
        registrationNumber: selectedStudent.registrationNumber || selectedStudent.id,
        pin: generatedPIN,
        status: 'ISSUED',
        assignedAt: new Date(),
        email: selectedStudent.email || 'N/A',
        issuedBy: 'Admin',
        deviceLocked: false
      });

      setMessage(`✅ PIN Assigned to ${selectedStudent.name}!`);
      setMessageType('success');
      
      await loadAssignedPINs();
      setGeneratedPIN(null);
      setSelectedStudent(null);

    } catch (error) {
      console.error('Error assigning PIN:', error);
      setMessage(`❌ Error: ${error.message}`);
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const copyPINToClipboard = async (pin) => {
    try {
      await navigator.clipboard.writeText(pin);
      setCopiedPIN(pin);
      setTimeout(() => setCopiedPIN(null), 2000);
    } catch (err) {
      setMessage('❌ Failed to copy PIN');
      setMessageType('error');
    }
  };

  const revokePIN = async (studentId) => {
    if (!window.confirm('Are you sure you want to revoke this PIN?')) {
      return;
    }

    try {
      const pinDocRef = doc(db, 'adminPINs', studentId);
      await deleteDoc(pinDocRef);
      
      setMessage('✅ PIN revoked successfully');
      setMessageType('success');
      await loadAssignedPINs();
    } catch (error) {
      console.error('Error revoking PIN:', error);
      setMessage(`❌ Error: ${error.message}`);
      setMessageType('error');
    }
  };

  const resetPIN = async (student) => {
    const newPin = Math.floor(1000 + Math.random() * 9000).toString();
    
    try {
      const pinDocRef = doc(db, 'adminPINs', student.id);
      await setDoc(pinDocRef, {
        studentId: student.id,
        studentName: student.name,
        registrationNumber: student.registrationNumber,
        pin: newPin,
        status: 'ISSUED',
        assignedAt: new Date(),
        email: student.email || 'N/A',
        issuedBy: 'Admin',
        deviceLocked: false,
        resetReason: 'Student requested PIN reset'
      });

      setMessage(`✅ New PIN Generated: ${newPin}`);
      setMessageType('success');
      await loadAssignedPINs();
    } catch (error) {
      console.error('Error resetting PIN:', error);
      setMessage(`❌ Error: ${error.message}`);
      setMessageType('error');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <Navbar title="Generate & Manage Student PINs" />

      <div className="p-6 max-w-7xl mx-auto space-y-6">
        {/* Toast Message */}
        {message && (
          <Toast
            message={message}
            type={messageType}
            onClose={() => setMessage(null)}
          />
        )}

        {/* PIN Generation & Assignment Form - Full Width */}
        <Card className="border-l-4 border-l-yellow-500">
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-2xl font-bold text-white flex items-center gap-3">
              <Key className="w-8 h-8 text-yellow-400" />
              Generate & Assign PIN
            </h3>
            <button
              onClick={() => {
                setLoading(true);
                loadStudents().then(() => setLoading(false));
              }}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white rounded-lg font-medium transition text-sm"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              {loading ? 'Refreshing...' : 'Refresh Students'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Step 1: Generate PIN */}
            <div>
              <label className="block text-sm font-semibold text-gray-300 mb-3">
                Step 1: Generate PIN
              </label>
              {!generatedPIN ? (
                <button
                  onClick={generatePIN}
                  className="w-full h-24 px-4 py-3 bg-gradient-to-r from-yellow-600 to-yellow-500 hover:from-yellow-700 hover:to-yellow-600 text-white rounded-lg font-bold transition flex flex-col items-center justify-center gap-2"
                >
                  <Key className="w-6 h-6" />
                  <span className="text-sm">Generate Random<br/>4-Digit PIN</span>
                </button>
              ) : (
                <div className="bg-yellow-600/20 border-2 border-yellow-500/50 rounded-lg p-4 h-24 flex flex-col items-center justify-center">
                  <p className="text-gray-300 text-xs mb-2">📌 Generated PIN:</p>
                  <p className="text-4xl font-bold text-yellow-300 tracking-widest">
                    {generatedPIN}
                  </p>
                  <button
                    onClick={generatePIN}
                    className="w-full mt-3 px-3 py-1 bg-yellow-600/40 hover:bg-yellow-600/60 text-gray-300 text-xs rounded transition"
                  >
                    Generate Different
                  </button>
                </div>
              )}
            </div>

            {/* Step 2: Select Student */}
            <div>
              <label className="block text-sm font-semibold text-gray-300 mb-3">
                Step 2: Select Student ({students.length} found)
              </label>
              {students.length === 0 ? (
                <div className="w-full px-4 py-3 bg-red-600/20 border border-red-600 rounded-lg text-red-300 text-sm">
                  ❌ No students found. Add students in "Manage Students" first.
                </div>
              ) : (
                <select
                  value={selectedStudent?.id || ''}
                  onChange={(e) => {
                    const student = students.find(s => s.id === e.target.value);
                    setSelectedStudent(student);
                    console.log('✅ Selected student:', student);
                  }}
                  className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:border-yellow-500 focus:outline-none transition"
                >
                  <option value="">Choose student...</option>
                  {students.map(student => (
                    <option key={student.id} value={student.id}>
                      {student.name || 'Unknown'} - {student.email}
                    </option>
                  ))}
                </select>
              )}

              {selectedStudent && (
                <div className="mt-3 p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
                  <p className="text-green-300 text-sm font-bold">
                    ✓ {selectedStudent.name}
                  </p>
                  <p className="text-xs text-gray-400">
                    {selectedStudent.email}
                  </p>
                  <p className="text-xs text-gray-500">
                    Reg: {selectedStudent.registrationNumber}
                  </p>
                </div>
              )}
            </div>

            {/* Step 3: Assign PIN */}
            <div>
              <label className="block text-sm font-semibold text-gray-300 mb-3">
                Step 3: Assign PIN
              </label>
              <button
                onClick={assignPINToStudent}
                disabled={!selectedStudent || !generatedPIN || loading}
                className="w-full h-24 px-4 py-3 bg-gradient-to-r from-green-600 to-green-500 hover:from-green-700 hover:to-green-600 disabled:from-gray-600 disabled:to-gray-600 text-white rounded-lg font-bold transition flex flex-col items-center justify-center gap-2 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-6 h-6 animate-spin" />
                    <span className="text-sm">Assigning...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-6 h-6" />
                    <span className="text-sm">Assign PIN to<br/>Student</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </Card>

        {/* PIN Statistics & How It Works - 2 Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* PIN Statistics */}
          <Card className="bg-green-500/10 border border-green-500/30">
            <h4 className="font-bold text-green-300 mb-6 flex items-center gap-2">
              <CheckCircle className="w-5 h-5" />
              📊 PIN Statistics
            </h4>
            <div className="space-y-4">
              <div className="p-3 bg-green-600/20 rounded-lg border border-green-500/30">
                <p className="text-xs text-gray-400 mb-1">Total Students</p>
                <p className="text-2xl font-bold text-green-300">{students.length}</p>
              </div>
              <div className="p-3 bg-green-600/20 rounded-lg border border-green-500/30">
                <p className="text-xs text-gray-400 mb-1">PINs Assigned</p>
                <p className="text-2xl font-bold text-green-300">{assignedPINs.length}</p>
              </div>
              <div className="p-3 bg-orange-500/20 rounded-lg border border-orange-500/30">
                <p className="text-xs text-gray-400 mb-1">Pending Assignment</p>
                <p className="text-2xl font-bold text-orange-300">{students.length - assignedPINs.length}</p>
              </div>
            </div>
          </Card>

          {/* How It Works */}
          <Card className="bg-purple-500/10 border border-purple-500/30">
            <h4 className="font-bold text-purple-300 mb-6 flex items-center gap-2">
              <Zap className="w-5 h-5" />
              💡 How It Works
            </h4>
            <ol className="text-sm text-gray-300 space-y-3 list-decimal list-inside">
              <li className="flex gap-2">
                <span className="text-purple-400 font-bold">1.</span>
                <span>Admin generates random 4-digit PIN</span>
              </li>
              <li className="flex gap-2">
                <span className="text-purple-400 font-bold">2.</span>
                <span>Selects student to assign PIN</span>
              </li>
              <li className="flex gap-2">
                <span className="text-purple-400 font-bold">3.</span>
                <span>PIN saved in Firebase (adminPINs)</span>
              </li>
              <li className="flex gap-2">
                <span className="text-purple-400 font-bold">4.</span>
                <span>Student receives PIN notification</span>
              </li>
              <li className="flex gap-2">
                <span className="text-purple-400 font-bold">5.</span>
                <span>PIN locks to device on first use</span>
              </li>
              <li className="flex gap-2">
                <span className="text-purple-400 font-bold">6.</span>
                <span>Only that device can use the PIN</span>
              </li>
            </ol>
          </Card>
        </div>

        {/* Assigned PINs Table */}
        {assignedPINs.length > 0 && (
          <Card className="border-l-4 border-l-green-500">
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <CheckCircle className="w-6 h-6 text-green-400" />
              ✅ Assigned PINs ({assignedPINs.length})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-600">
                    <th className="text-left py-3 px-4 text-gray-300">Student</th>
                    <th className="text-left py-3 px-4 text-gray-300">Roll No</th>
                    <th className="text-left py-3 px-4 text-gray-300">PIN</th>
                    <th className="text-left py-3 px-4 text-gray-300">Status</th>
                    <th className="text-left py-3 px-4 text-gray-300">Assigned</th>
                    <th className="text-left py-3 px-4 text-gray-300">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {assignedPINs.map(pinRecord => (
                    <tr key={pinRecord.id} className="border-b border-gray-700 hover:bg-gray-800/30">
                      <td className="py-3 px-4 text-white">{pinRecord.studentName}</td>
                      <td className="py-3 px-4 text-gray-300">{pinRecord.registrationNumber}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-yellow-300 text-lg">●●●●</span>
                          <button
                            onClick={() => copyPINToClipboard(pinRecord.pin)}
                            className="text-gray-400 hover:text-gray-300 transition"
                            title="Copy PIN"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          {copiedPIN === pinRecord.pin && (
                            <span className="text-xs text-green-400">✓ Copied</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`text-xs font-bold px-2 py-1 rounded ${
                          pinRecord.status === 'ISSUED' 
                            ? 'bg-green-600 text-green-100' 
                            : 'bg-red-600 text-red-100'
                        }`}>
                          {pinRecord.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-gray-400">
                        {pinRecord.assignedAt?.toDate?.()?.toLocaleDateString() || 'N/A'}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => resetPIN(pinRecord)}
                            className="text-blue-400 hover:text-blue-300 transition text-xs"
                            title="Reset PIN"
                          >
                            Reset
                          </button>
                          <button
                            onClick={() => revokePIN(pinRecord.id)}
                            className="text-red-400 hover:text-red-300 transition text-xs"
                            title="Revoke PIN"
                          >
                            Revoke
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* Empty State */}
        {assignedPINs.length === 0 && (
          <Card className="text-center py-8">
            <Key className="w-12 h-12 text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400">No PINs assigned yet. Generate PINs above to get started.</p>
          </Card>
        )}
      </div>
    </div>
  );
};

export default GenerateStudentPIN;
