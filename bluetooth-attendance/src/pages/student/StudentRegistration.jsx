import React, { useState, useRef } from 'react';
import { Lock, Fingerprint, Check, AlertCircle, Smartphone } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { storage } from '../../utils/storage';
import { generateDeviceId } from '../../utils/deviceUtils';

const StudentRegistration = ({ onRegistrationComplete }) => {
  const { currentUser } = useAuth();
  const [step, setStep] = useState('pin'); // 'pin', 'biometric', 'phonePassword'
  const [error, setError] = useState('');
  const [biometricStep, setBiometricStep] = useState('ready'); // 'ready', 'scanning', 'captured'
  const [success, setSuccess] = useState(false);
  const canvasRef = useRef(null);
  const [adminPin, setAdminPin] = useState(null);
  const [biometricEnrolled, setBiometricEnrolled] = useState(false);
  const [devicePassword, setDevicePassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phonePasswordSet, setPhonePasswordSet] = useState(false);
  const [studentBiometricCapabilities, setStudentBiometricCapabilities] = useState(null);
  const [hasBothBiometrics, setHasBothBiometrics] = useState(false);

  // Load admin-generated PIN and biometric capabilities on component mount
  React.useEffect(() => {
    if (!currentUser?.id) {
      console.warn('No currentUser ID available');
      return;
    }

    console.log('🔍 StudentRegistration - Loading data for user ID:', currentUser.id);

    // Load PIN
    const pins = storage.getData('studentPINs') || {};
    console.log('📦 All PINs in storage:', pins);
    
    let myPin = null;
    const stringKey = String(currentUser.id);
    
    if (pins[stringKey]) {
      myPin = pins[stringKey];
      console.log(`✓ Found PIN using string key "${stringKey}":`, myPin);
    } else if (pins[currentUser.id]) {
      myPin = pins[currentUser.id];
      console.log(`✓ Found PIN using numeric key ${currentUser.id}:`, myPin);
    } else {
      const foundPin = Object.entries(pins).find(([key, data]) => {
        return String(key) === String(currentUser.id);
      });
      if (foundPin) {
        myPin = foundPin[1];
        console.log(`✓ Found PIN by searching all entries:`, myPin);
      }
    }

    console.log('✓ Final PIN data:', myPin);

    if (myPin) {
      if (myPin.status === 'ISSUED') {
        setAdminPin(myPin.pin);
        console.log('✅ PIN loaded successfully:', myPin.pin);
      } else {
        console.warn('⚠️ PIN exists but status is not ISSUED:', myPin.status);
      }
    } else {
      console.warn('❌ PIN not found for user ID:', currentUser.id);
    }

    // Load student's biometric capabilities
    const studentData = storage.getData(`student_${currentUser.id}`) || {};
    const capabilities = studentData.biometricCapabilities || {
      hasFaceRecognition: true,  // Default: available if not specified
      hasFingerprint: true        // Default: available if not specified
    };

    setStudentBiometricCapabilities(capabilities);

    // Check if student has BOTH biometrics
    const hasBoth = capabilities.hasFaceRecognition && capabilities.hasFingerprint;
    setHasBothBiometrics(hasBoth);

    console.log('✓ Student Biometric Capabilities:', capabilities);
    console.log('✓ Has Both Biometrics:', hasBoth);
  }, [currentUser?.id, currentUser]);

  const handlePINContinue = () => {
    setError('');

    if (!adminPin) {
      setError('Your administrator has not assigned you a PIN yet. Please contact your teacher.');
      return;
    }

    // Determine next step based on student's biometric capabilities
    if (hasBothBiometrics) {
      // Student has both face and fingerprint - go to biometric verification
      setStep('biometric');
      setBiometricStep('ready');
    } else {
      // Student doesn't have both biometrics - go to phone password
      setStep('phonePassword');
      setError('');
    }
  };

  const skipBiometric = () => {
    // If no biometric, move to phone password setup
    setStep('phonePassword');
    setError('');
  };

  const handlePhonePasswordSetup = () => {
    setError('');
    
    if (devicePassword.length < 4) {
      setError('Phone password must be at least 4 digits');
      return;
    }

    if (devicePassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setPhonePasswordSet(true);
    setSuccess(true);
    saveRegistration(false, true); // biometricEnrolled=false, phonePasswordSet=true
  };

  const startBiometricCapture = async () => {
    setBiometricStep('scanning');
    setError('');

    try {
      // Request camera access
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 } },
      });

      const video = document.createElement('video');
      video.srcObject = stream;
      video.play();

      // Capture biometric data
      setTimeout(() => {
        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          ctx.drawImage(video, 0, 0);
          
          // In production, would send to secure biometric server
          // For now, simulate capture
        }

        // Stop the stream
        const tracks = stream.getTracks();
        tracks.forEach(track => track.stop());

        // Simulate successful capture
        setTimeout(() => {
          setBiometricStep('captured');
          setBiometricEnrolled(true);
          setSuccess(true);
          
          // Save registration data
          saveRegistration(true, false); // biometricEnrolled=true, phonePasswordSet=false
        }, 500);
      }, 1500);
    } catch (err) {
      setError('Camera access denied. Please allow camera permissions or set phone password instead.');
      setBiometricStep('ready');
    }
  };

  const saveRegistration = (biometricEnrolled, phonePasswordSet) => {
    try {
      const deviceId = generateDeviceId();
      const studentData = {
        id: currentUser?.id,
        name: currentUser?.name,
        pin: adminPin,
        biometricEnrolled: biometricEnrolled,
        phonePasswordSet: phonePasswordSet,
        phonePasswordHash: phonePasswordSet ? btoa(devicePassword) : null, // Simple encoding for demo
        registeredDeviceId: deviceId,
        registrationDate: new Date().toISOString(),
        verified: true,
        pinDeviceLocked: true,
        pinLockedAt: new Date().toISOString(),
        pinCannotBeChanged: true,
        rollNumber: currentUser?.registrationNumber
      };

      storage.setData(`student_${currentUser?.id}`, studentData);
      
      // Update studentPINs to mark as device-locked
      const pins = storage.getData('studentPINs') || {};
      const studentKey = String(currentUser?.id);
      if (pins[studentKey]) {
        pins[studentKey].deviceLocked = true;
        pins[studentKey].lockedAt = new Date().toISOString();
        pins[studentKey].status = 'ACTIVE';
        storage.setData('studentPINs', pins);
      }
      
      // Redirect after 2 seconds
      setTimeout(() => {
        onRegistrationComplete?.();
      }, 1500);
    } catch (err) {
      setError('Error saving registration. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-gray-800 rounded-2xl shadow-2xl border border-gray-700 p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 mx-auto bg-blue-500 bg-opacity-20 rounded-full flex items-center justify-center mb-4">
              <Lock size={32} className="text-blue-400" />
            </div>
            <h1 className="text-2xl font-bold text-white">Security Setup</h1>
            <p className="text-gray-400 text-sm mt-2">Register your PIN and biometric data</p>
          </div>

          {/* Step Indicator - Changes based on student's capabilities */}
          <div className="flex gap-3 mb-8">
            <div className={`flex-1 h-2 rounded-full ${step === 'pin' ? 'bg-blue-500' : 'bg-green-500'}`}></div>
            {hasBothBiometrics ? (
              // 2 steps: PIN → Biometric
              <div className={`flex-1 h-2 rounded-full ${step === 'biometric' ? 'bg-blue-500' : 'bg-gray-700'}`}></div>
            ) : (
              // 2 steps: PIN → Phone Password
              <div className={`flex-1 h-2 rounded-full ${step === 'phonePassword' ? 'bg-blue-500' : 'bg-gray-700'}`}></div>
            )}
          </div>

          {/* PIN Registration Step */}
          {step === 'pin' && !success && (
            <div className="space-y-4">
              {!adminPin ? (
                <div className="p-4 bg-red-500 bg-opacity-20 border border-red-500 rounded-lg space-y-3">
                  <div className="flex gap-2">
                    <AlertCircle size={20} className="text-red-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-red-300 font-semibold mb-2">⚠️ PIN Not Assigned</p>
                      <p className="text-red-200 text-sm">
                        Your teacher or administrator has not assigned you a PIN yet. 
                      </p>
                      <div className="mt-2 p-2 bg-red-900 bg-opacity-30 rounded text-xs text-red-300 font-mono">
                        <p>Your Student ID: {currentUser?.id}</p>
                        <p>Please contact your teacher to receive your PIN.</p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="p-3 bg-green-500 bg-opacity-20 border border-green-500 rounded-lg">
                    <p className="text-green-300 text-xs font-semibold mb-1">✓ PIN ASSIGNED BY TEACHER</p>
                    <p className="text-green-200 text-sm">
                      Your teacher has assigned you a unique PIN for your device. This PIN is locked to your phone and cannot be used on any other device.
                    </p>
                  </div>

                  {/* Roll Number and Masked PIN - PROMINENT DISPLAY */}
                  <div className="text-center space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      {/* Roll Number */}
                      <div className="p-4 bg-gradient-to-br from-blue-900 to-blue-800 rounded-lg border border-blue-500/50">
                        <p className="text-blue-300 text-xs font-semibold mb-2">Roll Number</p>
                        <p className="text-2xl font-bold text-blue-200">{currentUser?.registrationNumber || 'N/A'}</p>
                      </div>

                      {/* Masked PIN */}
                      <div className="p-4 bg-gradient-to-br from-green-900 to-green-800 rounded-lg border border-green-500/50">
                        <p className="text-green-300 text-xs font-semibold mb-2">Admin PIN</p>
                        <p className="text-2xl font-bold tracking-widest text-green-200">••••</p>
                      </div>
                    </div>

                    <p className="text-gray-300 text-xs">
                      (Masked - Only visible when using your device)
                    </p>
                  </div>

                  {/* Biometric Capabilities Info */}
                  {studentBiometricCapabilities && (
                    <div className="p-3 bg-blue-500 bg-opacity-20 border border-blue-500 rounded-lg">
                      <p className="text-blue-300 text-xs font-semibold mb-2">Next Step Verification:</p>
                      {hasBothBiometrics ? (
                        <p className="text-blue-200 text-xs">
                          ✓ You will verify with <strong>Face or Fingerprint</strong> (Both Available)
                        </p>
                      ) : (
                        <p className="text-blue-200 text-xs">
                          ⚠️ You will verify with <strong>Phone Password</strong> (Biometric not available - Contact Admin)
                        </p>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2 bg-gray-800 rounded border border-gray-700">
                      <p className="text-gray-400">🔑 Student ID</p>
                      <p className="text-blue-400 font-semibold">{currentUser?.id}</p>
                    </div>
                    <div className="p-2 bg-gray-800 rounded border border-gray-700">
                      <p className="text-gray-400">🔒 Status</p>
                      <p className="text-green-400 font-semibold">Ready</p>
                    </div>
                  </div>

                  {error && (
                    <div className="p-3 bg-red-500 bg-opacity-20 border border-red-500 rounded-lg flex gap-2">
                      <AlertCircle size={18} className="text-red-400 flex-shrink-0 mt-0.5" />
                      <p className="text-red-300 text-sm">{error}</p>
                    </div>
                  )}

                  <button
                    onClick={handlePINContinue}
                    className="w-full px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
                  >
                    <Check size={20} />
                    {hasBothBiometrics ? 'Continue to Biometric Verification' : 'Continue to Phone Password Setup'}
                  </button>

                  <p className="text-gray-400 text-xs text-center">
                    {hasBothBiometrics 
                      ? '✓ Your PIN is secure and device-locked\n✓ Next: Face or Fingerprint verification\n✓ Then ready to mark attendance'
                      : '✓ Your PIN is secure and device-locked\n✓ Next: Phone password setup\n✓ Then ready to mark attendance'
                    }
                  </p>
                </>
              )}
            </div>
          )}

          {/* Biometric Registration Step - ONLY IF STUDENT HAS BOTH BIOMETRICS */}
          {step === 'biometric' && !success && hasBothBiometrics && (
            <div className="space-y-4">
              <div className="p-3 bg-green-500 bg-opacity-20 border border-green-500 rounded-lg">
                <p className="text-green-300 text-xs font-semibold mb-1">✓ BIOMETRIC VERIFICATION AVAILABLE</p>
                <p className="text-green-200 text-sm">
                  Your device supports both face and fingerprint verification. Choose one to register.
                </p>
              </div>

              <div className="text-center">
                <div className="w-24 h-24 mx-auto bg-blue-500 bg-opacity-20 rounded-full flex items-center justify-center mb-4">
                  <Fingerprint size={48} className="text-blue-400" />
                </div>

                {biometricStep === 'ready' && (
                  <>
                    <p className="text-gray-300 mb-4 font-semibold">
                      Enroll Your Biometric
                    </p>
                    <p className="text-gray-400 text-sm mb-4">
                      Register your fingerprint or face for attendance verification
                    </p>
                    <canvas
                      ref={canvasRef}
                      width={320}
                      height={240}
                      style={{ display: 'none' }}
                    />
                    <button
                      onClick={startBiometricCapture}
                      className="w-full px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition"
                    >
                      Start Fingerprint/Face Enrollment
                    </button>
                  </>
                )}

                {biometricStep === 'scanning' && (
                  <>
                    <div className="flex justify-center gap-2 mb-4">
                      <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                      <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
                      <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
                    </div>
                    <p className="text-gray-400">Capturing biometric data...</p>
                  </>
                )}
              </div>

              {error && (
                <div className="p-3 bg-red-500 bg-opacity-20 border border-red-500 rounded-lg flex gap-2">
                  <AlertCircle size={18} className="text-red-400 flex-shrink-0 mt-0.5" />
                  <p className="text-red-300 text-sm">{error}</p>
                </div>
              )}

              {biometricStep === 'ready' && (
                <p className="text-gray-400 text-xs text-center">
                  Your biometric data is stored securely on your device and never transmitted.
                </p>
              )}
            </div>
          )}

          {/* Phone Password Setup Step - ONLY IF STUDENT DOESN'T HAVE BOTH BIOMETRICS */}
          {step === 'phonePassword' && !success && !hasBothBiometrics && (
            <div className="space-y-4">
              <div className="p-3 bg-orange-500 bg-opacity-20 border border-orange-500 rounded-lg">
                <p className="text-orange-300 text-xs font-semibold mb-1">⚠️ NO BIOMETRIC AVAILABLE</p>
                <p className="text-orange-200 text-sm">
                  Your device doesn't have both face and fingerprint features. You'll use a phone password instead for verification.
                </p>
                <p className="text-orange-200 text-xs mt-2">
                  (Contact your admin if biometric features should be available)
                </p>
              </div>

              <div className="text-center mb-6">
                <div className="w-24 h-24 mx-auto bg-orange-500 bg-opacity-20 rounded-full flex items-center justify-center mb-4">
                  <Smartphone size={48} className="text-orange-400" />
                </div>
                <h2 className="text-xl font-bold text-white mb-2">Phone Password Setup</h2>
                <p className="text-gray-400 text-sm">
                  Set a secure phone password for attendance marking
                </p>
              </div>

              <div>
                <label className="block text-gray-300 text-sm font-medium mb-2">Phone Password (4+ digits)</label>
                <input
                  type="password"
                  value={devicePassword}
                  onChange={(e) => setDevicePassword(e.target.value)}
                  placeholder="Enter 4-digit password"
                  maxLength="6"
                  className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-orange-500 placeholder-gray-500"
                  inputMode="numeric"
                />
              </div>

              <div>
                <label className="block text-gray-300 text-sm font-medium mb-2">Confirm Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm password"
                  maxLength="6"
                  className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-orange-500 placeholder-gray-500"
                  inputMode="numeric"
                />
              </div>

              {error && (
                <div className="p-3 bg-red-500 bg-opacity-20 border border-red-500 rounded-lg flex gap-2">
                  <AlertCircle size={18} className="text-red-400 flex-shrink-0 mt-0.5" />
                  <p className="text-red-300 text-sm">{error}</p>
                </div>
              )}

              <button
                onClick={handlePhonePasswordSetup}
                className="w-full px-4 py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
              >
                <Check size={20} />
                Set Phone Password & Continue
              </button>

              <p className="text-gray-400 text-xs text-center">
                Your phone password is secured on your device only and never shared.
              </p>
            </div>
          )}

          {/* Success Step */}
          {success && (
            <div className="text-center space-y-4">
              <div className="w-24 h-24 mx-auto bg-green-500 bg-opacity-20 rounded-full flex items-center justify-center mb-4">
                <Check size={48} className="text-green-400" />
              </div>
              <h2 className="text-2xl font-bold text-green-400">Registration Complete!</h2>
              <p className="text-gray-400">
                Your security setup is ready. You can now mark attendance using QR codes with PIN and biometric verification.
              </p>
              <div className="p-3 bg-blue-500 bg-opacity-20 border border-blue-500 rounded-lg text-blue-300 text-sm">
                <p className="font-medium mb-1">What's Next?</p>
                <p>Visit the QR Scanner to mark your attendance</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentRegistration;
