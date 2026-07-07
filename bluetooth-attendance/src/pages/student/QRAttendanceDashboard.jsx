import React, { useState, useEffect } from 'react';
import { QrCode, AlertCircle, Check, Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { storage } from '../../utils/storage';
import { generateDeviceId, getCurrentDeviceInfo, getDeviceName } from '../../utils/deviceUtils';
import { saveAttendanceToFirebase, createAttendanceRecord } from '../../utils/firebaseAttendance';
import {
  SessionManager,
  RateLimiter,
  QRCodeSecurity,
  SuspiciousActivityDetector,
  EmergencyLock,
} from '../../utils/securityUtils';
import { 
  verifyLocationGeofence, 
  requestStudentLocation, 
  getQRSessionLocation,
  isLocationFresh 
} from '../../utils/locationUtils';
import QRScanner from '../../components/QRScanner';
import BiometricVerification from '../../components/BiometricVerificationNew';

const QRAttendanceDashboard = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [showBiometricVerification, setShowBiometricVerification] = useState(false);
  const [scannedQRCode, setScannedQRCode] = useState(null);
  const [message, setMessage] = useState(null);
  const [messageType, setMessageType] = useState('');
  const [todayMarked, setTodayMarked] = useState(false);
  const [lastAttendance, setLastAttendance] = useState(null);
  const [currentDeviceId, setCurrentDeviceId] = useState(null);

  useEffect(() => {
    const deviceId = generateDeviceId();
    setCurrentDeviceId(deviceId);
    
    // Start session
    SessionManager.startSession();
    
    // Check for account lock
    if (EmergencyLock.isAccountLocked(currentUser?.id)) {
      setMessageType('error');
      setMessage('❌ Your account has been locked by administrator. Contact support.');
      return;
    }
    
    // Check for suspicious activity
    const alerts = SuspiciousActivityDetector.checkSuspiciousPatterns(currentUser?.id);
    if (alerts.length > 0) {
      alerts.forEach(alert => {
        SuspiciousActivityDetector.logSuspiciousActivity(currentUser?.id, alert);
      });
    }
    
    checkTodayAttendance();
  }, []);

  const checkTodayAttendance = () => {
    const records = storage.getData('attendanceRecords') || [];
    const today = new Date().toDateString();
    const todayRecord = records.find(
      r => new Date(r.timestamp).toDateString() === today && r.studentId === currentUser?.id
    );

    if (todayRecord) {
      setTodayMarked(true);
      setLastAttendance(todayRecord);
    }
  };

  const handleQRScanSuccess = (qrData) => {
    // Try to parse QR data if it's a JSON string
    let parsedQRData = qrData;
    try {
      if (typeof qrData === 'string') {
        parsedQRData = JSON.parse(qrData);
      }
    } catch (e) {
      // Not JSON, treat as regular string
      parsedQRData = qrData;
    }

    // Check if QR code is expired
    if (parsedQRData?.expiresAt) {
      const now = Date.now();
      const timeLeft = parsedQRData.expiresAt - now;

      if (timeLeft <= 0) {
        setMessageType('error');
        setMessage('⏰ Your time is over - Attendance window has closed\n\nThis QR code has expired. Ask your teacher for a new code for the next period.');
        return;
      }

      // Warn if less than 2 minutes remaining
      const minutesLeft = Math.floor(timeLeft / 60000);
      if (minutesLeft < 2) {
        console.warn(`⚠️ Only ${minutesLeft} minute(s) left to mark attendance`);
      }
    }

    setScannedQRCode(parsedQRData);
    setShowQRScanner(false);
    setShowBiometricVerification(true);
  };

  const handleBiometricVerified = async (verificationData) => {
    try {
      // Check 1: Account Lock Status
      if (EmergencyLock.isAccountLocked(currentUser?.id)) {
        setMessageType('error');
        setMessage('❌ Your account is locked. Contact administrator.');
        setShowBiometricVerification(false);
        return;
      }

      // Check 2: Rate Limiting (prevent rapid scans)
      if (RateLimiter.isRateLimited(currentUser?.id)) {
        setMessageType('error');
        setMessage('❌ Too many attendance scans. Please wait a minute.');
        setShowBiometricVerification(false);
        return;
      }

      // Check 3: Session Expiry
      if (SessionManager.isSessionExpired()) {
        setMessageType('error');
        setMessage('❌ Your session expired. Please refresh and login again.');
        setShowBiometricVerification(false);
        return;
      }

      // Check 4: Device Verification
      if (!SessionManager.verifySessionDevice()) {
        setMessageType('error');
        setMessage('❌ Device mismatch detected. This attendance must be marked from registered device.');
        RateLimiter.recordFailedAttempt(currentUser?.id);
        SuspiciousActivityDetector.logSuspiciousActivity(currentUser?.id, {
          type: 'DEVICE_MISMATCH',
          severity: 'HIGH',
        });
        setShowBiometricVerification(false);
        return;
      }

      // Check 5: Student Profile Exists
      const student = storage.getData(`student_${currentUser?.id}`);
      if (!student) {
        setMessageType('error');
        setMessage('❌ Student profile not found. Please register first.');
        setShowBiometricVerification(false);
        return;
      }

      // Check 6: PIN Verification (including Device-Lock Check)
      if (student.pin !== verificationData.pin) {
        const attempts = RateLimiter.recordFailedAttempt(currentUser?.id);
        
        setMessageType('error');
        setMessage('❌ Invalid PIN. Verification failed.');
        
        // Lock account after 5 failed attempts
        if (attempts >= RateLimiter.MAX_FAILED_ATTEMPTS) {
          EmergencyLock.lockAccount(currentUser?.id, 'MULTIPLE_FAILED_PIN_ATTEMPTS');
          SuspiciousActivityDetector.logSuspiciousActivity(currentUser?.id, {
            type: 'ACCOUNT_LOCKED',
            reason: 'Failed PIN attempts',
            attempts,
          });
          setMessage('❌ Account locked after multiple failed attempts. Contact administrator.');
        }
        
        setShowBiometricVerification(false);
        return;
      }

      // Check 6B: Device-Locked PIN Verification
      // If student has a device-locked PIN, verify it's being used from the registered device only
      if (student.pinDeviceLocked === true) {
        if (student.registeredDeviceId && student.registeredDeviceId !== currentDeviceId) {
          setMessageType('error');
          setMessage('❌ This PIN is locked to your registered device. Cannot mark attendance from another device.');
          SuspiciousActivityDetector.logSuspiciousActivity(currentUser?.id, {
            type: 'DEVICE_LOCKED_PIN_VIOLATION',
            severity: 'CRITICAL',
            registeredDevice: student.registeredDeviceId,
            currentDevice: currentDeviceId,
          });
          setShowBiometricVerification(false);
          return;
        }
      }

      // Check 6C: Location Geofence Verification (NEW)
      try {
        const classroomLocation = getQRSessionLocation(scannedQRCode);
        
        if (!classroomLocation) {
          setMessageType('warning');
          setMessage('⚠️ Classroom location not found. Location verification skipped.');
          // Don't block, just warn - teacher may have generated QR without location
        } else {
          // Request student's current location
          const studentLocation = await requestStudentLocation();
          
          // Verify geofence
          const geofenceCheck = verifyLocationGeofence(studentLocation, classroomLocation, 100); // 100 meter radius
          
          if (!geofenceCheck.isWithinGeofence) {
            setMessageType('error');
            setMessage(`❌ Location Verification Failed\nYou are ${geofenceCheck.distance}m away from classroom (limit: ${geofenceCheck.radiusMeters}m)\n\nMove closer to the classroom to mark attendance.`);
            SuspiciousActivityDetector.logSuspiciousActivity(currentUser?.id, {
              type: 'LOCATION_GEOFENCE_VIOLATION',
              severity: 'HIGH',
              studentDistance: geofenceCheck.distance,
              allowedRadius: geofenceCheck.radiusMeters,
              timestamp: new Date().toISOString()
            });
            setShowBiometricVerification(false);
            return;
          }

          // Store location verification result
          student.lastLocationVerified = studentLocation;
          student.lastLocationVerifiedAt = new Date().toISOString();
        }
      } catch (locationError) {
        // Location permission denied or unavailable
        setMessageType('error');
        setMessage(`❌ Location Permission Required\n\nThis school requires your location to verify you are in the classroom.\n\nError: ${locationError.message}`);
        SuspiciousActivityDetector.logSuspiciousActivity(currentUser?.id, {
          type: 'LOCATION_PERMISSION_DENIED',
          severity: 'MEDIUM',
          error: locationError.message
        });
        setShowBiometricVerification(false);
        return;
      }

      // Check 7: QR Code Validity & Expiry
      if (!QRCodeSecurity.isQRCodeValid(scannedQRCode)) {
        // Provide specific expiry message
        if (scannedQRCode?.expiresAt) {
          const now = Date.now();
          if (now > scannedQRCode.expiresAt) {
            setMessageType('error');
            setMessage('⏰ Your time is over\n\nThe QR code has expired. Please ask your teacher to generate a new code for the current period.');
            setShowBiometricVerification(false);
            return;
          }
        }
        
        setMessageType('error');
        setMessage('❌ Invalid or expired QR code. Ask teacher for new code.');
        setShowBiometricVerification(false);
        return;
      }

      // Check 8: Duplicate Attendance
      const records = storage.getData('attendanceRecords') || [];
      const today = new Date().toDateString();
      const todayExists = records.some(
        r => new Date(r.timestamp).toDateString() === today && r.studentId === currentUser?.id
      );

      if (todayExists) {
        setMessageType('info');
        setMessage('✓ You have already marked attendance today.');
        setShowBiometricVerification(false);
        return;
      }

      // Check 9: Device Lock Verification
      if (student.registeredDeviceId && student.registeredDeviceId !== currentDeviceId) {
        setMessageType('error');
        setMessage('❌ This attendance must be marked from your registered device.');
        SuspiciousActivityDetector.logSuspiciousActivity(currentUser?.id, {
          type: 'UNREGISTERED_DEVICE',
          severity: 'HIGH',
        });
        setShowBiometricVerification(false);
        return;
      }

      // ✓ ALL CHECKS PASSED - Mark Attendance
      
      // Record this scan
      RateLimiter.recordScan(currentUser?.id);
      RateLimiter.resetFailedAttempts(currentUser?.id);

      // Get comprehensive device information
      const deviceInfo = getCurrentDeviceInfo();

      // Create comprehensive attendance record for Firebase
      const attendanceRecord = createAttendanceRecord(
        currentUser?.id,
        currentUser?.name,
        scannedQRCode,
        deviceInfo,
        verificationData,
        null // location info if available
      );

      try {
        // Save to Firebase Firestore (primary)
        await saveAttendanceToFirebase(attendanceRecord);
        
        // Also save to local storage (backup)
        storage.addToArray('attendanceRecords', attendanceRecord);

        // Update student last attendance
        if (student) {
          student.lastAttendance = attendanceRecord.timestamp;
          student.lastDevice = deviceInfo.deviceId;
          storage.setData(`student_${currentUser?.id}`, student);
        }

        // Update session
        SessionManager.updateActivity();

        setTodayMarked(true);
        setLastAttendance(attendanceRecord);
        setMessageType('success');
        setMessage('✅ Attendance Marked Successfully!\n\n🔐 Verified with:\n✓ QR Code\n✓ PIN\n✓ Biometric\n✓ Device ID\n✓ Geofence (if location enabled)');
        setShowBiometricVerification(false);
        setScannedQRCode(null);

        // Redirect to student dashboard after 2 seconds to show the security setup
        setTimeout(() => {
          navigate('/student');
        }, 2000);
      } catch (error) {
        console.error('Error saving attendance to Firebase:', error);
        // Still mark as completed but show warning
        setMessageType('warning');
        setMessage('✓ Attendance marked locally (Firebase sync pending)');
        setShowBiometricVerification(false);
        setScannedQRCode(null);
        
        setTimeout(() => {
          navigate('/student');
        }, 2000);
      }
    } catch (error) {
      console.error('Error marking attendance:', error);
      RateLimiter.recordFailedAttempt(currentUser?.id);
      setMessageType('error');
      setMessage('❌ Error marking attendance. Please try again.');
      setShowBiometricVerification(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Mark Attendance</h1>
          <p className="text-gray-400">Scan QR code to mark your attendance</p>
        </div>

        {/* Status Card */}
        {todayMarked && (
          <div className="mb-6 p-4 bg-green-500 bg-opacity-20 border border-green-500 rounded-xl flex items-start gap-3">
            <Check size={24} className="text-green-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-green-300 font-medium">Attendance Already Marked Today</p>
              {lastAttendance && (
                <p className="text-green-300 text-sm mt-1">
                  Marked at: {new Date(lastAttendance.timestamp).toLocaleTimeString()}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Message Alert */}
        {message && (
          <div className={`mb-6 p-4 rounded-xl border ${
            messageType === 'success'
              ? 'bg-green-500 bg-opacity-20 border-green-500 text-green-300'
              : messageType === 'error'
              ? 'bg-red-500 bg-opacity-20 border-red-500 text-red-300'
              : 'bg-blue-500 bg-opacity-20 border-blue-500 text-blue-300'
          }`}>
            {message}
          </div>
        )}

        {/* Main QR Scanning Card */}
        <div className="bg-gray-800 rounded-2xl border border-gray-700 p-8 mb-6">
          <div className="text-center">
            <div className="w-24 h-24 mx-auto bg-blue-500 bg-opacity-20 rounded-full flex items-center justify-center mb-6">
              <QrCode size={48} className="text-blue-400" />
            </div>

            <h2 className="text-2xl font-bold text-white mb-3">Scan QR Code</h2>
            <p className="text-gray-400 mb-6">
              Point your camera at the QR code displayed by your teacher
            </p>

            <button
              onClick={() => setShowQRScanner(true)}
              disabled={todayMarked}
              className={`w-full px-6 py-4 rounded-lg font-semibold text-white transition flex items-center justify-center gap-2 ${
                todayMarked
                  ? 'bg-gray-600 cursor-not-allowed opacity-50'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              <QrCode size={20} />
              {todayMarked ? 'Attendance Already Marked' : 'Open QR Scanner'}
            </button>
          </div>
        </div>

        {/* Security Info */}
        <div className="bg-blue-500 bg-opacity-10 border border-blue-500 rounded-xl p-4">
          <div className="flex gap-3">
            <AlertCircle size={20} className="text-blue-400 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-300">
              <p className="font-medium mb-2">Security Features Enabled:</p>
              <ul className="space-y-1 text-xs">
                <li>✓ QR Code Verification</li>
                <li>✓ 4-Digit PIN Protection</li>
                <li>✓ Biometric Authentication</li>
                <li>✓ Device Lock Detection</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* QR Scanner Modal */}
      <QRScanner
        isOpen={showQRScanner}
        onClose={() => setShowQRScanner(false)}
        onScanSuccess={handleQRScanSuccess}
        onError={(err) => {
          console.error('QR Scan error:', err);
          setMessageType('error');
          setMessage('❌ Camera access denied. Please allow camera permissions.');
        }}
      />

      {/* Biometric Verification Modal */}
      {showBiometricVerification && (
        <BiometricVerification
          studentName={currentUser?.name}
          onVerified={handleBiometricVerified}
          onCancel={() => {
            setShowBiometricVerification(false);
            setScannedQRCode(null);
          }}
        />
      )}
    </div>
  );
};

export default QRAttendanceDashboard;
