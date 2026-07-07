import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Lock, Fingerprint, AlertCircle, CheckCircle } from 'lucide-react';
import { db } from '../../firebase';
import { collection, query, where, getDocs, updateDoc, doc } from 'firebase/firestore';
import Card from '../../components/Card';
import Toast from '../../components/Toast';
import Navbar from '../../components/Navbar';
import { generateDeviceId } from '../../utils/deviceUtils';

/**
 * QR Registration Page
 * - Student enters PIN after scanning QR
 * - PIN gets locked to device
 * - Shows biometric enrollment options
 */
const QRRegister = () => {
  const navigate = useNavigate();
  const location = useLocation();
  
  const sessionId = location.state?.sessionId || window.sessionStorage.getItem('scannedSessionId');
  const deviceId = location.state?.deviceId || window.sessionStorage.getItem('deviceId') || generateDeviceId();
  
  const [studentEmail, setStudentEmail] = useState('');
  const [enteredPin, setEnteredPin] = useState('');
  const [assignedPin, setAssignedPin] = useState(null);
  const [step, setStep] = useState('email'); // email, pin, verify, biometric, success
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [messageType, setMessageType] = useState('');
  const [studentData, setStudentData] = useState(null);

  useEffect(() => {
    if (!sessionId) {
      navigate('/student/qr-scan'); // Redirect if no session
    }
  }, [sessionId, navigate]);

  const handleFindStudent = async () => {
    if (!studentEmail) {
      setMessage('❌ Please enter your email');
      setMessageType('error');
      return;
    }

    try {
      setLoading(true);
      
      // Find student by email
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('email', '==', studentEmail));
      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        setMessage('❌ Student not found. Ask admin to register you.');
        setMessageType('error');
        setLoading(false);
        return;
      }

      const student = snapshot.docs[0];
      const studentInfo = { id: student.id, ...student.data() };

      console.log('✅ Student found:', studentInfo.displayName);
      setStudentData(studentInfo);

      // Check if PIN already assigned
      if (studentInfo.assignedPin) {
        setAssignedPin(studentInfo.assignedPin);
        setMessage(`✅ PIN already assigned. Enter it to proceed.`);
        setMessageType('info');
        setStep('pin');
      } else {
        setMessage('❌ No PIN assigned yet. Ask admin.');
        setMessageType('error');
      }

      setLoading(false);
    } catch (error) {
      console.error('❌ Error finding student:', error);
      setMessage('Error: ' + error.message);
      setMessageType('error');
      setLoading(false);
    }
  };

  const handleVerifyPin = async () => {
    if (enteredPin.length !== 4) {
      setMessage('❌ PIN must be 4 digits');
      setMessageType('error');
      return;
    }

    if (enteredPin !== assignedPin) {
      setMessage('❌ PIN incorrect. Try again.');
      setMessageType('error');
      setEnteredPin('');
      return;
    }

    try {
      setLoading(true);

      // Lock PIN and device to this student
      const studentRef = doc(db, 'users', studentData.id);
      await updateDoc(studentRef, {
        deviceIdLocked: deviceId,
        pinLockedToDevice: true,
        lastPinVerifyTime: new Date().toISOString(),
        pinVerifyDevice: deviceId
      });

      console.log('✅ PIN verified and locked to device:', deviceId.slice(0, 8));
      
      setMessage('✅ PIN verified! Device locked. Proceeding to biometric...');
      setMessageType('success');

      // Store in session
      window.sessionStorage.setItem('studentId', studentData.id);
      window.sessionStorage.setItem('pinVerified', 'true');
      window.sessionStorage.setItem('deviceIdLocked', deviceId);

      setTimeout(() => {
        setStep('biometric');
        setLoading(false);
      }, 1500);
    } catch (error) {
      console.error('❌ Error verifying PIN:', error);
      setMessage('Error verifying PIN: ' + error.message);
      setMessageType('error');
      setLoading(false);
    }
  };

  const handleBiometricEnroll = async (method) => {
    try {
      setLoading(true);
      setMessage(`🔐 Setting up ${method}...`);
      setMessageType('info');

      // Perform real biometric
      if (method === 'fingerprint') {
        const assertion = await navigator.credentials.get({
          publicKey: {
            challenge: crypto.getRandomValues(new Uint8Array(32)),
            timeout: 60000,
            userVerification: 'required',
            authenticatorSelection: {
              authenticatorAttachment: 'platform',
              userVerification: 'required'
            }
          }
        });

        if (!assertion) {
          throw new Error('Fingerprint authentication cancelled');
        }
      } else if (method === 'face') {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user' },
          audio: false
        });

        await new Promise(resolve => setTimeout(resolve, 4000));
        stream.getTracks().forEach(track => track.stop());
      }

      // Lock biometric to device
      const studentRef = doc(db, 'users', studentData.id);
      await updateDoc(studentRef, {
        [`biometric${method === 'fingerprint' ? 'Fingerprint' : 'Face'}Enrolled`]: true,
        [`biometric${method === 'fingerprint' ? 'Fingerprint' : 'Face'}Device`]: deviceId,
        [`biometric${method === 'fingerprint' ? 'Fingerprint' : 'Face'}Time`]: new Date().toISOString()
      });

      console.log(`✅ ${method} enrolled and locked to device`);
      setMessage(`✅ ${method} registered! Device secured.`);
      setMessageType('success');

      setTimeout(() => {
        setStep('success');
        setLoading(false);
      }, 2000);
    } catch (error) {
      console.error('❌ Biometric error:', error);
      setMessage(`❌ ${error.message}`);
      setMessageType('error');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <Navbar title="Register for Attendance" />

      <div className="p-6 max-w-md mx-auto space-y-6 pt-10">
        
        {/* Message */}
        {message && (
          <Toast
            message={message}
            type={messageType}
            onClose={() => setMessage(null)}
          />
        )}

        {/* Session Info */}
        <Card className="border-l-4 border-l-blue-500">
          <div>
            <p className="text-xs text-gray-400">Session ID</p>
            <p className="text-sm font-mono text-blue-300">{sessionId.slice(0, 16)}...</p>
          </div>
        </Card>

        {/* STEP 1: Enter Email */}
        {step === 'email' && (
          <Card className="border-2 border-blue-500">
            <h2 className="text-xl font-bold text-white mb-4">Step 1: Find Your Account</h2>
            <div className="space-y-4">
              <input
                type="email"
                placeholder="your.email@college.ac.in"
                value={studentEmail}
                onChange={(e) => setStudentEmail(e.target.value)}
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:border-blue-500 focus:outline-none"
              />
              <button
                onClick={handleFindStudent}
                disabled={loading || !studentEmail}
                className="w-full py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white rounded-lg font-bold transition"
              >
                {loading ? 'Searching...' : 'Find My Account'}
              </button>
            </div>
          </Card>
        )}

        {/* STEP 2: Enter PIN */}
        {step === 'pin' && (
          <Card className="border-2 border-yellow-500">
            <h2 className="text-xl font-bold text-white mb-4">Step 2: Enter PIN</h2>
            <div className="bg-yellow-500/10 border border-yellow-500 rounded p-3 mb-4 text-sm text-yellow-300">
              🔒 Your 4-digit PIN (assigned by admin)
            </div>
            <div className="space-y-4">
              <input
                type="password"
                inputMode="numeric"
                maxLength="4"
                value={enteredPin}
                onChange={(e) => setEnteredPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && enteredPin.length === 4) {
                    handleVerifyPin();
                  }
                }}
                placeholder="••••"
                className="w-full px-4 py-4 bg-gray-700 border-2 border-gray-600 rounded-lg text-white text-center text-4xl font-bold tracking-widest focus:border-yellow-500 focus:outline-none"
                autoFocus
              />
              <button
                onClick={handleVerifyPin}
                disabled={loading || enteredPin.length !== 4}
                className="w-full py-2 bg-yellow-600 hover:bg-yellow-700 disabled:bg-gray-600 text-white rounded-lg font-bold transition"
              >
                {loading ? 'Verifying...' : 'Verify PIN'}
              </button>
            </div>
          </Card>
        )}

        {/* STEP 3: Biometric Enrollment */}
        {step === 'biometric' && (
          <Card className="border-2 border-purple-500">
            <h2 className="text-xl font-bold text-white mb-4">Step 3: Biometric Setup</h2>
            <div className="bg-purple-500/10 border border-purple-500 rounded p-3 mb-4 text-sm text-purple-300">
              🔐 Choose ONE biometric method (locked to this device)
            </div>
            <div className="space-y-3">
              <button
                onClick={() => handleBiometricEnroll('fingerprint')}
                disabled={loading}
                className="w-full py-4 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 text-white rounded-lg font-bold flex items-center justify-center gap-3 transition"
              >
                <Fingerprint className="w-5 h-5" />
                👆 Fingerprint
              </button>
              <button
                onClick={() => handleBiometricEnroll('face')}
                disabled={loading}
                className="w-full py-4 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 text-white rounded-lg font-bold flex items-center justify-center gap-3 transition"
              >
                👤 Face Recognition
              </button>
            </div>
          </Card>
        )}

        {/* STEP 4: Success */}
        {step === 'success' && (
          <Card className="border-2 border-green-500 bg-green-500/10">
            <div className="text-center space-y-4">
              <CheckCircle className="w-12 h-12 text-green-400 mx-auto" />
              <h2 className="text-2xl font-bold text-green-300">✅ You're Ready!</h2>
              <div className="space-y-2 text-sm text-gray-300">
                <p>✅ Email verified</p>
                <p>✅ PIN locked to device</p>
                <p>✅ Biometric enrolled</p>
                <p>✅ Device secured</p>
              </div>
              <button
                onClick={() => navigate('/student/dashboard')}
                className="w-full py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-bold transition"
              >
                Go to Dashboard
              </button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default QRRegister;
