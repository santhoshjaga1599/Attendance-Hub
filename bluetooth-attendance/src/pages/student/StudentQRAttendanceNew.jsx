import React, { useState, useEffect } from 'react';
import { QrCode, AlertCircle, Check, Lock, Shield, Clock, Key, X, MapPin, Fingerprint } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import QRScanner from '../../components/QRScanner';
import Navbar from '../../components/Navbar';
import Card from '../../components/Card';
import Toast from '../../components/Toast';
import DeviceUnlockModal from '../../components/DeviceUnlockModal';
import { 
  markAttendanceWithQR, 
  verifyDeviceRegistration,
  getActiveSessions,
  verifyPINForAttendance
} from '../../utils/attendanceFlow';
import { generateDeviceId } from '../../utils/deviceUtils';
import { requestStudentLocation } from '../../utils/locationUtils';
import {
  isBiometricAvailable,
  registerBiometric,
  isBiometricEnabledForStudent,
} from '../../utils/biometricUtils';
import {
  isDeviceUnlockAvailable,
  hasRecentDeviceUnlockVerification,
} from '../../utils/deviceUnlockUtils';

/**
 * Complete Student QR Attendance Flow with PIN Verification + Geofencing
 * Integrates: device verification, PIN security, geofencing (60m), session validation, duplicate prevention
 */
const StudentQRAttendance = () => {
  const { currentUser } = useAuth();
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [showPINModal, setShowPINModal] = useState(false);
  const [message, setMessage] = useState(null);
  const [messageType, setMessageType] = useState(''); // 'success', 'error', 'warning', 'info'
  const [loading, setLoading] = useState(false);
  const [deviceStatus, setDeviceStatus] = useState(null);
  const [activeSessions, setActiveSessions] = useState([]);
  const [lastMarkedTime, setLastMarkedTime] = useState(null);
  const [currentDeviceId, setCurrentDeviceId] = useState('');
  const [enteredPIN, setEnteredPIN] = useState('');
  const [pinError, setPinError] = useState(null);
  const [pinLoading, setPinLoading] = useState(false);
  const [pendingSessionId, setPendingSessionId] = useState(null);
  const [locationStatus, setLocationStatus] = useState(null);
  const [biometricStatus, setBiometricStatus] = useState(null);
  const [biometricRegistered, setBiometricRegistered] = useState(false);
  const [showBiometricSetup, setShowBiometricSetup] = useState(false);
  const [showDeviceUnlockModal, setShowDeviceUnlockModal] = useState(false);
  const [deviceUnlockVerified, setDeviceUnlockVerified] = useState(false);
  const [pendingQRData, setPendingQRData] = useState(null);

  useEffect(() => {
    const deviceId = generateDeviceId();
    setCurrentDeviceId(deviceId);
    checkDeviceStatus();
    checkBiometricStatus();
    fetchActiveSessions();
  }, []);

  const checkDeviceStatus = async () => {
    try {
      const status = await verifyDeviceRegistration(currentUser?.id);
      setDeviceStatus(status);

      if (!status.registered) {
        setMessage('⚠️ Device Not Registered: You need to register your device first before marking attendance.');
        setMessageType('warning');
      }
    } catch (error) {
      console.error('Error checking device status:', error);
    }
  };

  const checkBiometricStatus = async () => {
    if (!isBiometricAvailable()) {
      setBiometricStatus({
        available: false,
        message: 'Biometric authentication not supported on this device',
      });
      return;
    }

    try {
      const isEnabled = await isBiometricEnabledForStudent(currentUser?.id);
      setBiometricRegistered(isEnabled);
      
      if (isEnabled) {
        setBiometricStatus({
          registered: true,
          message: '✓ Biometric authentication enabled',
        });
      } else {
        setBiometricStatus({
          registered: false,
          message: 'Set up biometric for extra security',
        });
      }
    } catch (error) {
      console.error('Error checking biometric status:', error);
      setBiometricStatus({
        error: true,
        message: 'Could not check biometric status',
      });
    }
  };

  const handleRegisterBiometric = async () => {
    if (!isBiometricAvailable()) {
      setMessage('❌ Biometric authentication not available on this device');
      setMessageType('error');
      return;
    }

    setLoading(true);

    try {
      const result = await registerBiometric(currentUser?.id, currentUser?.fullName || 'Student');

      if (result.success) {
        setBiometricRegistered(true);
        setBiometricStatus({
          registered: true,
          message: '✓ Biometric authentication enabled',
        });
        setMessage('✅ Biometric authentication registered successfully!');
        setMessageType('success');
        setShowBiometricSetup(false);
      } else {
        setMessage(`❌ ${result.error}`);
        setMessageType('error');
      }
    } catch (error) {
      console.error('Biometric registration error:', error);
      setMessage('❌ Failed to register biometric');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const fetchActiveSessions = async () => {
    try {
      const result = await getActiveSessions();
      if (result.success) {
        setActiveSessions(result.sessions);
      }
    } catch (error) {
      console.error('Error fetching active sessions:', error);
    }
  };

  const handlePINSubmit = async () => {
    if (!enteredPIN.trim()) {
      setPinError('Please enter your PIN');
      return;
    }

    if (enteredPIN.length !== 4) {
      setPinError('PIN must be 4 digits');
      return;
    }

    setPinLoading(true);
    setPinError(null);

    try {
      // Verify PIN first
      const pinResult = await verifyPINForAttendance(currentUser?.id, enteredPIN);

      if (!pinResult.success) {
        setPinError(pinResult.error);
        setPinLoading(false);
        return;
      }

      console.log('✅ PIN verified, now marking attendance');

      // PIN verified, now mark attendance
      const attendanceResult = await markAttendanceWithQR(
        currentUser?.id,
        pendingSessionId,
        enteredPIN
      );

      if (attendanceResult.success) {
        setMessageType('success');
        setMessage(`✅ ${attendanceResult.message}\n⏰ Marked at: ${attendanceResult.markTime}`);
        setLastMarkedTime(attendanceResult.markTime);
        setShowPINModal(false);
        setEnteredPIN('');
        setPendingSessionId(null);

        // Refresh active sessions
        setTimeout(() => {
          fetchActiveSessions();
        }, 1000);
      } else {
        setPinError(attendanceResult.error);
      }
    } catch (error) {
      console.error('Error during PIN verification:', error);
      setPinError(error.message);
    } finally {
      setPinLoading(false);
    }
  };

  const handleQRScanSuccess = async (scannedData) => {
    setLoading(true);
    setMessage(null);

    try {
      // The scanned data should be the sessionId
      const sessionId = scannedData.trim();

      console.log('📱 QR Scanned - Session ID:', sessionId);

      // Store pending QR data
      setPendingQRData(sessionId);
      setShowQRScanner(false);

      // Check if device unlock verification is available
      if (isDeviceUnlockAvailable()) {
        console.log('🔐 Device unlock verification available, requesting verification...');
        // Check if student has recent verification (within 5 minutes)
        const hasRecent = hasRecentDeviceUnlockVerification(currentUser?.id);
        
        if (hasRecent) {
          console.log('✅ Student has recent device unlock verification, skipping...');
          // Skip device unlock, go directly to PIN
          setPendingSessionId(sessionId);
          setDeviceUnlockVerified(true);
          setShowPINModal(true);
        } else {
          // Show device unlock modal
          console.log('🔐 Requesting device unlock verification...');
          setShowDeviceUnlockModal(true);
        }
      } else {
        console.log('⚠️ Device unlock not available, proceeding with PIN...');
        // Device unlock not available, go directly to PIN
        setPendingSessionId(sessionId);
        setShowPINModal(true);
      }
    } catch (error) {
      console.error('Error processing QR scan:', error);
      setMessageType('error');
      setMessage(`❌ Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleDeviceUnlockSuccess = (method) => {
    console.log(`✅ Device verified via ${method}`);
    setDeviceUnlockVerified(true);
    setShowDeviceUnlockModal(false);
    
    // Now show PIN modal
    if (pendingQRData) {
      setPendingSessionId(pendingQRData);
      setPendingQRData(null);
      setShowPINModal(true);
    }
    
    setMessage(`✅ Device verified with ${method}. Now enter your PIN.`);
    setMessageType('success');
  };

  const handleDeviceUnlockCancel = () => {
    console.log('Device unlock cancelled');
    setShowDeviceUnlockModal(false);
    setPendingQRData(null);
    setDeviceUnlockVerified(false);
    setMessage('⚠️ Device verification cancelled. Please try again.');
    setMessageType('warning');
  };

  const handleDeviceUnlockError = (error) => {
    console.error('Device unlock error:', error);
    setShowDeviceUnlockModal(false);
    setPendingQRData(null);
    setDeviceUnlockVerified(false);
    setMessage(`❌ Verification failed: ${error}`);
    setMessageType('error');
  };

  const handleScanQRClick = async () => {
    if (!deviceStatus?.registered) {
      setMessage('⚠️ Register your device first before scanning QR codes.');
      setMessageType('warning');
      return;
    }

    // Request location permission for geofencing
    try {
      setLoading(true);
      const location = await requestStudentLocation();
      setLocationStatus({
        captured: true,
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy,
      });
      setMessage('📍 Location captured: Ready to scan QR code');
      setMessageType('info');
      setShowQRScanner(true);
    } catch (error) {
      console.warn('⚠️ Location permission denied:', error.message);
      setLocationStatus({ captured: false, error: error.message });
      setMessage(`⚠️ Location not available: ${error.message}\nYou can still scan QR, but location-based verification may not work.`);
      setMessageType('warning');
      // Allow scanning even without location
      setShowQRScanner(true);
    } finally {
      setLoading(false);
    }
  };

  const handlePINModalClose = () => {
    setShowPINModal(false);
    setEnteredPIN('');
    setPinError(null);
    setPendingSessionId(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <Navbar title="QR Attendance" />

      <div className="p-6 max-w-4xl mx-auto space-y-6">
        {/* Message Toast */}
        {message && (
          <Toast
            message={message}
            type={messageType}
            onClose={() => setMessage(null)}
          />
        )}

        {/* Device Status Card */}
        <Card className={`border-l-4 ${
          deviceStatus?.registered 
            ? 'border-l-green-500 bg-green-500/10' 
            : 'border-l-yellow-500 bg-yellow-500/10'
        }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {deviceStatus?.registered ? (
                <Shield className="w-6 h-6 text-green-400" />
              ) : (
                <Lock className="w-6 h-6 text-yellow-400" />
              )}
              <div>
                <h3 className="font-bold text-white">Device Status</h3>
                <p className={`text-sm ${
                  deviceStatus?.registered 
                    ? 'text-green-300' 
                    : 'text-yellow-300'
                }`}>
                  {deviceStatus?.registered
                    ? `✓ Device Registered - ${deviceStatus.deviceId}`
                    : '⚠ Device Not Registered - Contact your teacher'}
                </p>
              </div>
            </div>
            {lastMarkedTime && (
              <div className="text-right">
                <p className="text-xs text-gray-300">Last Marked</p>
                <p className="text-sm font-bold text-green-400">{lastMarkedTime}</p>
              </div>
            )}
          </div>
        </Card>

        {/* Location/Geofencing Status Card */}
        <Card className={`border-l-4 ${
          locationStatus?.captured 
            ? 'border-l-blue-500 bg-blue-500/10' 
            : 'border-l-gray-500 bg-gray-500/10'
        }`}>
          <div className="flex items-center gap-3">
            <MapPin className={`w-6 h-6 ${locationStatus?.captured ? 'text-blue-400' : 'text-gray-400'}`} />
            <div className="flex-1">
              <h3 className="font-bold text-white">Geofencing Status (60m)</h3>
              <p className={`text-sm ${
                locationStatus?.captured 
                  ? 'text-blue-300' 
                  : 'text-gray-400'
              }`}>
                {locationStatus?.captured
                  ? `✓ Location captured at (${locationStatus.latitude.toFixed(4)}, ${locationStatus.longitude.toFixed(4)})`
                  : locationStatus?.error
                  ? `⚠ Location not available: ${locationStatus.error}`
                  : '📍 Click "Scan QR Code" to capture location'}
              </p>
            </div>
          </div>
        </Card>

        {/* Biometric Status Card */}
        {isBiometricAvailable() && (
          <Card className={`border-l-4 ${
            biometricRegistered
              ? 'border-l-purple-500 bg-purple-500/10'
              : 'border-l-gray-500 bg-gray-500/10'
          }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Fingerprint className={`w-6 h-6 ${biometricRegistered ? 'text-purple-400' : 'text-gray-400'}`} />
                <div>
                  <h3 className="font-bold text-white">Biometric Authentication</h3>
                  <p className={`text-sm ${biometricRegistered ? 'text-purple-300' : 'text-gray-400'}`}>
                    {biometricRegistered
                      ? '✓ Fingerprint/Face enabled'
                      : '⚠ Not set up - Optional security feature'}
                  </p>
                </div>
              </div>
              {!biometricRegistered && (
                <button
                  onClick={() => setShowBiometricSetup(true)}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm font-semibold transition"
                >
                  Set Up
                </button>
              )}
            </div>
          </Card>
        )}

        {/* Main Scan Button */}
        <div className="flex flex-col gap-4">
          <button
            onClick={handleScanQRClick}
            disabled={!deviceStatus?.registered || loading}
            className={`w-full py-12 rounded-xl font-bold text-lg transition flex flex-col items-center justify-center gap-3 ${
              deviceStatus?.registered && !loading
                ? 'bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white cursor-pointer'
                : 'bg-gray-600 text-gray-300 cursor-not-allowed'
            }`}
          >
            <QrCode className="w-12 h-12" />
            {loading ? 'Requesting Location...' : 'Scan QR Code'}
          </button>
        </div>

        {/* QR Scanner Modal */}
        {showQRScanner && (
          <QRScanner
            isOpen={showQRScanner}
            onScanSuccess={handleQRScanSuccess}
            onScanError={(error) => {
              console.error('QR Scan Error:', error);
              setMessage(`📷 Camera Error: ${error.message}`);
              setMessageType('error');
            }}
            onClose={() => setShowQRScanner(false)}
          />
        )}

        {/* PIN Verification Modal */}
        {showPINModal && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
            <Card className="w-full max-w-md bg-gradient-to-br from-slate-800 to-slate-900 border-2 border-yellow-500/50">
              {/* Close Button */}
              <button
                onClick={handlePINModalClose}
                className="absolute top-4 right-4 text-gray-400 hover:text-white transition"
              >
                <X className="w-6 h-6" />
              </button>

              <div className="text-center mb-6">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-yellow-500/20 border-2 border-yellow-500/50 mb-4">
                  <Key className="w-8 h-8 text-yellow-400" />
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">Security Setup</h2>
                <p className="text-gray-300 text-sm">Enter your 4-digit PIN to mark attendance</p>
              </div>

              <div className="space-y-4">
                {/* PIN Input */}
                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-2">
                    Your PIN
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength="4"
                    value={enteredPIN}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 4);
                      setEnteredPIN(val);
                      setPinError(null);
                    }}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && enteredPIN.length === 4) {
                        handlePINSubmit();
                      }
                    }}
                    placeholder="••••"
                    className="w-full px-4 py-3 bg-gray-700 border-2 border-gray-600 rounded-lg text-white text-center text-4xl font-bold tracking-widest focus:border-yellow-500 focus:outline-none transition"
                  />
                </div>

                {/* Error Message */}
                {pinError && (
                  <div className="p-3 bg-red-500/20 border border-red-500/50 rounded-lg">
                    <p className="text-red-300 text-sm flex items-center gap-2">
                      <AlertCircle className="w-4 h-4" />
                      {pinError}
                    </p>
                  </div>
                )}

                {/* PIN Info */}
                <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                  <p className="text-blue-300 text-xs">
                    🔐 Your PIN is locked to this device. Only this phone can use this PIN.
                  </p>
                </div>

                {/* Submit Button */}
                <button
                  onClick={handlePINSubmit}
                  disabled={enteredPIN.length !== 4 || pinLoading}
                  className="w-full px-4 py-3 bg-gradient-to-r from-green-600 to-green-500 hover:from-green-700 hover:to-green-600 disabled:from-gray-600 disabled:to-gray-600 text-white rounded-lg font-bold transition flex items-center justify-center gap-2"
                >
                  {pinLoading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    <>
                      <Check className="w-5 h-5" />
                      Verify PIN & Mark Attendance
                    </>
                  )}
                </button>

                {/* Cancel Button */}
                <button
                  onClick={handlePINModalClose}
                  disabled={pinLoading}
                  className="w-full px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-600 text-gray-300 rounded-lg font-semibold transition"
                >
                  Cancel
                </button>
              </div>

              {/* Security Info */}
              <div className="mt-6 pt-6 border-t border-gray-700">
                <p className="text-xs text-gray-400 text-center">
                  🔒 PIN Verification Required | Security Check Active
                </p>
              </div>
            </Card>
          </div>
        )}

        {/* Biometric Setup Modal */}
        {showBiometricSetup && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
            <Card className="w-full max-w-md bg-gradient-to-br from-slate-800 to-slate-900 border-2 border-purple-500/50">
              {/* Close Button */}
              <button
                onClick={() => setShowBiometricSetup(false)}
                className="absolute top-4 right-4 text-gray-400 hover:text-white transition"
              >
                <X className="w-6 h-6" />
              </button>

              <div className="text-center mb-6">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-purple-500/20 border-2 border-purple-500/50 mb-4">
                  <Fingerprint className="w-8 h-8 text-purple-400" />
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">Biometric Security</h2>
                <p className="text-gray-300 text-sm">Register your fingerprint or face for passwordless authentication</p>
              </div>

              <div className="space-y-4">
                {/* Biometric Features */}
                <div className="space-y-3">
                  <div className="p-3 bg-purple-500/10 border border-purple-500/30 rounded-lg">
                    <p className="text-purple-300 text-sm font-semibold mb-2">Features:</p>
                    <ul className="text-xs text-purple-300 space-y-1">
                      <li>✓ Fingerprint recognition</li>
                      <li>✓ Face unlock (if available)</li>
                      <li>✓ Faster attendance marking</li>
                      <li>✓ Extra security layer</li>
                    </ul>
                  </div>
                </div>

                {/* Info */}
                <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                  <p className="text-blue-300 text-xs">
                    🔐 Biometric data is stored securely on your device. Your fingerprint/face is never shared.
                  </p>
                </div>

                {/* Register Button */}
                <button
                  onClick={handleRegisterBiometric}
                  disabled={loading}
                  className="w-full px-4 py-3 bg-gradient-to-r from-purple-600 to-purple-500 hover:from-purple-700 hover:to-purple-600 disabled:from-gray-600 disabled:to-gray-600 text-white rounded-lg font-bold transition flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Setting Up...
                    </>
                  ) : (
                    <>
                      <Fingerprint className="w-5 h-5" />
                      Register Biometric
                    </>
                  )}
                </button>

                {/* Skip Button */}
                <button
                  onClick={() => setShowBiometricSetup(false)}
                  disabled={loading}
                  className="w-full px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-600 text-gray-300 rounded-lg font-semibold transition"
                >
                  Skip for Now
                </button>
              </div>

              {/* Security Info */}
              <div className="mt-6 pt-6 border-t border-gray-700">
                <p className="text-xs text-gray-400 text-center">
                  🔐 Optional Security Feature | Recommended
                </p>
              </div>
            </Card>
          </div>
        )}

        {/* Instructions */}
        <Card className="bg-blue-500/10 border border-blue-500/30">
          <div className="space-y-3">
            <h3 className="font-bold text-white flex items-center gap-2">
              <Clock className="w-5 h-5" />
              How It Works
            </h3>
            <ol className="space-y-2 text-sm text-gray-200 list-decimal list-inside">
              <li>Your device is registered and approved by admin</li>
              <li>Admin generates and assigns you a PIN</li>
              <li>Teacher generates a QR code in the classroom</li>
              <li>Click "Scan QR Code" button - location permission requested</li>
              <li>System captures your location (Geofencing: 60m radius check)</li>
              <li>Point camera at QR code displayed by teacher</li>
              <li>QR scanned - "Security Setup" modal appears</li>
              <li>Enter your 4-digit PIN in the modal</li>
              <li>Biometric authentication triggered (if enabled) - Fingerprint/Face</li>
              <li>System verifies 6 security layers:
                <ul className="ml-6 mt-1 space-y-1 text-xs text-gray-300">
                  <li>✓ PIN is correct (PIN Verification)</li>
                  <li>✓ Biometric authenticated (Biometric Authentication)</li>
                  <li>✓ You are within 60m (Geofencing Verification)</li>
                  <li>✓ Device is registered (Device Verification)</li>
                  <li>✓ Session is still active (Session Validation)</li>
                  <li>✓ Not already marked (Duplicate Prevention)</li>
                </ul>
              </li>
              <li>If all checks pass, attendance is marked with full audit trail</li>
            </ol>
          </div>
        </Card>

        {/* Active Sessions Info */}
        {activeSessions.length > 0 && (
          <Card className="bg-green-500/10 border border-green-500/30">
            <h3 className="font-bold text-white mb-3">Active Sessions</h3>
            <div className="space-y-2">
              {activeSessions.map(session => (
                <div
                  key={session.id}
                  className="p-3 bg-green-500/20 rounded-lg border border-green-500/50 text-sm"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-bold text-green-300">{session.subject} - Period {session.period}</p>
                      <p className="text-xs text-green-200">Faculty: {session.staffName}</p>
                    </div>
                    <span className="text-xs bg-green-600 text-white px-2 py-1 rounded">
                      {session.status.toUpperCase()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Device Unlock Verification Modal */}
        <DeviceUnlockModal
          isOpen={showDeviceUnlockModal}
          studentId={currentUser?.id}
          onVerificationSuccess={handleDeviceUnlockSuccess}
          onCancel={handleDeviceUnlockCancel}
          onError={handleDeviceUnlockError}
        />

        {/* Security Info */}
        <Card className="bg-purple-500/10 border border-purple-500/30">
          <div className="space-y-2">
            <h3 className="font-bold text-white flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Security Layers
            </h3>
            <ul className="space-y-1 text-sm text-purple-200">
              <li>✓ Device Unlock - Verify with fingerprint, face, or phone PIN</li>
              <li>✓ PIN Verification - 4-digit PIN locked to your device</li>
              <li>✓ Biometric Authentication - Fingerprint/Face unlock verification</li>
              <li>✓ Geofencing (60m) - You must be within 60 meters of classroom</li>
              <li>✓ Device ID Verification - Only your registered phone can mark attendance</li>
              <li>✓ Session Validation - Confirms the QR session is still active</li>
              <li>✓ Duplicate Prevention - Prevents marking attendance twice for same session</li>
            </ul>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default StudentQRAttendance;
