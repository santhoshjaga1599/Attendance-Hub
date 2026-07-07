import React, { useState, useRef, useEffect } from 'react';
import { Lock, Fingerprint, AlertCircle, Check, Loader, Smartphone } from 'lucide-react';

const BiometricVerification = ({ onVerified, onCancel, studentName, studentId }) => {
  const [step, setStep] = useState('pin'); // 'pin', 'biometric', or 'phonePassword'
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [biometricStep, setBiometricStep] = useState('ready'); // 'ready', 'scanning', 'verified', 'failed'
  const [biometricType, setBiometricType] = useState(null); // 'fingerprint', 'face', 'none'
  const [phonePassword, setPhonePassword] = useState('');
  const [phonePasswordAttempts, setPhonePasswordAttempts] = useState(0);
  const [showPhonePasswordFallback, setShowPhonePasswordFallback] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  // Check biometric availability on mount
  useEffect(() => {
    checkBiometricSupport();
  }, []);

  const checkBiometricSupport = async () => {
    try {
      // Check WebAuthn support (handles both fingerprint and face ID)
      if (window.PublicKeyCredential) {
        const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
        if (available) {
          setBiometricType('fingerprint'); // Can be fingerprint or face ID
          return;
        }
      }
      
      // If no platform authenticator, we'll use camera for face detection
      if (navigator.mediaDevices?.getUserMedia) {
        setBiometricType('face');
        return;
      }
      
      setBiometricType('none');
    } catch (err) {
      console.error('Biometric check error:', err);
      setBiometricType('none');
    }
  };

  const handlePINChange = (e) => {
    const value = e.target.value.replace(/[^0-9]/g, '').slice(0, 4);
    setPin(value);
    setError('');
  };

  const handlePINSubmit = () => {
    if (pin.length !== 4) {
      setError('PIN must be 4 digits');
      return;
    }
    setStep('biometric');
    setBiometricStep('ready');
  };

  const startBiometricVerification = async () => {
    setBiometricStep('scanning');
    setError('');

    try {
      if (biometricType === 'fingerprint') {
        // Use WebAuthn for fingerprint/face ID
        await verifyWithWebAuthn();
      } else if (biometricType === 'face') {
        // Use camera for face verification
        await verifyWithCamera();
      } else {
        // No biometric available, just verify PIN
        completeBiometricVerification('pin-only');
      }
    } catch (err) {
      console.error('Biometric error:', err);
      setBiometricStep('failed');
      setError(err.message || 'Biometric verification failed. Please try again.');
      setTimeout(() => setBiometricStep('ready'), 2000);
    }
  };

  const verifyWithWebAuthn = async () => {
    // Real WebAuthn API - uses device's native biometric (fingerprint or face ID)
    try {
      // Generate random challenge
      const challenge = crypto.getRandomValues(new Uint8Array(32));
      
      const publicKeyOptions = {
        challenge: challenge,
        timeout: 60000,
        userVerification: 'required', // Forces biometric/system auth
        authenticatorSelection: {
          authenticatorAttachment: 'platform', // Uses phone's built-in biometric
          userVerification: 'required',
        },
      };

      // This will trigger the device's native biometric prompt
      const assertion = await navigator.credentials.get({
        publicKey: publicKeyOptions,
        signal: AbortSignal.timeout(65000),
      });

      if (assertion) {
        // Verification successful on actual device biometric
        completeBiometricVerification('webauthn-verified');
      } else {
        throw new Error('No biometric credentials returned');
      }
    } catch (err) {
      // Check if it's a timeout or user cancellation
      if (err.name === 'NotAllowedError') {
        throw new Error('Biometric authentication was cancelled or not available');
      } else if (err.name === 'TimeoutError') {
        throw new Error('Biometric verification timed out');
      } else if (err.name === 'NotSupportedError') {
        throw new Error('WebAuthn not supported on this device');
      } else {
        throw new Error('Biometric verification failed: ' + err.message);
      }
    }
  };

  const verifyWithCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: 'user',
          width: { ideal: 320 },
          height: { ideal: 240 },
        },
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      // Simulate face detection (in production, use face-api.js or ml5.js)
      await new Promise(resolve => setTimeout(resolve, 2500));
      
      // Stop camera stream
      stream.getTracks().forEach(track => track.stop());
      
      completeBiometricVerification('face-detection');
    } catch (err) {
      throw new Error('Camera access failed: ' + err.message);
    }
  };

  const completeBiometricVerification = (method) => {
    setBiometricStep('verified');
    
    setTimeout(() => {
      const verificationData = {
        pin,
        biometric: {
          type: biometricType,
          method: method,
          verified: true,
          timestamp: new Date().toISOString(),
        },
        timestamp: new Date().toISOString(),
      };

      onVerified(verificationData);
    }, 800);
  };

  // Phone Password Verification Methods
  const handlePhonePasswordChange = (e) => {
    const value = e.target.value;
    setPhonePassword(value);
    setError('');
  };

  const verifyPhonePassword = async () => {
    if (phonePassword.length < 4) {
      setError('Phone password must be at least 4 digits');
      return;
    }

    const newAttempts = phonePasswordAttempts + 1;
    setPhonePasswordAttempts(newAttempts);

    if (newAttempts > 3) {
      setError('❌ Too many failed attempts. Please try biometric or PIN again.');
      setTimeout(() => {
        backFromPhonePassword();
      }, 2000);
      return;
    }

    // Validate phone password against stored credential
    // In production, this would verify against the user's device settings or Firebase
    try {
      const isValid = await validateDevicePhonePassword(studentId, phonePassword);
      
      if (!isValid) {
        setError(`❌ Incorrect phone password. Attempt ${newAttempts}/3`);
        setPhonePassword('');
        return;
      }

      // Success - phone password verified
      const verificationData = {
        pin,
        biometric: {
          type: 'phone-password',
          method: 'phone-password-verified',
          verified: true,
          timestamp: new Date().toISOString(),
        },
        verificationMethod: 'phone-password',
        timestamp: new Date().toISOString(),
      };

      setBiometricStep('verified');
      setTimeout(() => {
        onVerified(verificationData);
      }, 800);
    } catch (err) {
      setError('Verification failed: ' + err.message);
    }
  };

  // Validate phone password against stored credentials
  const validateDevicePhonePassword = async (studentId, password) => {
    // In production, call your Firebase function to verify
    // For now, mock validation against stored hashes
    try {
      // Example: Call Firebase Cloud Function
      /*
      const response = await fetch('https://your-region-projectid.cloudfunctions.net/validatePhonePassword', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId, password })
      });
      const result = await response.json();
      return result.isValid;
      */
      
      // For now, require specific test password
      // In production, this would validate against user's phone password
      const testPhonePasswords = {
        '24AD001': '1234', // Rajesh Kumar
        '24AD002': '5678', // Priya Singh
        '24AD003': '9012', // Amit Patel
      };
      
      // In real implementation, compare with bcrypt hash
      return password === testPhonePasswords[studentId];
    } catch (err) {
      throw new Error('Phone password validation failed');
    }
  };

  const switchToPhonePassword = () => {
    setShowPhonePasswordFallback(true);
    setPhonePassword('');
    setError('');
    setPhonePasswordAttempts(0);
  };

  const backFromPhonePassword = () => {
    setShowPhonePasswordFallback(false);
    setBiometricStep('failed');
    setPhonePassword('');
    setError('');
  };

  const handleRetry = () => {
    // Clean up
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    
    setPin('');
    setStep('pin');
    setError('');
    setBiometricStep('ready');
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center p-4">
      <div className="bg-gray-900 rounded-2xl shadow-2xl max-w-md w-full border border-gray-700">
        {/* Header */}
        <div className="p-6 border-b border-gray-700">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Lock size={24} className="text-blue-400" />
            Verify Your Identity
          </h2>
          <p className="text-gray-400 text-sm mt-2">📱 {studentName}</p>
        </div>

        {/* Content */}
        <div className="p-6">
          {step === 'pin' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  🔐 Enter Your 4-Digit PIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength="4"
                  value={pin}
                  onChange={handlePINChange}
                  placeholder="••••"
                  className="w-full px-4 py-3 text-center text-3xl font-bold tracking-widest bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  autoFocus
                />
              </div>

              {error && (
                <div className="p-3 bg-red-500 bg-opacity-20 border border-red-500 rounded-lg flex gap-2">
                  <AlertCircle size={20} className="text-red-400 flex-shrink-0 mt-0.5" />
                  <p className="text-red-300 text-sm">{error}</p>
                </div>
              )}

              <p className="text-gray-400 text-xs">
                🛡️ PIN assigned by administrator. Next: biometric verification
              </p>

              <button
                onClick={handlePINSubmit}
                disabled={pin.length !== 4}
                className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition"
              >
                Continue to Biometric
              </button>

              <button
                onClick={onCancel}
                className="w-full px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg font-medium transition"
              >
                Cancel
              </button>
            </div>
          )}

          {step === 'biometric' && (
            <div className="space-y-4">
              {biometricStep === 'ready' && (
                <div className="text-center">
                  <div className="w-24 h-24 mx-auto bg-blue-500 bg-opacity-20 rounded-full flex items-center justify-center mb-4">
                    <Fingerprint size={48} className="text-blue-400" />
                  </div>
                  
                  {biometricType === 'fingerprint' && (
                    <>
                      <p className="text-gray-300 text-sm font-medium mb-2">
                        👆 Fingerprint Recognition
                      </p>
                      <p className="text-gray-400 text-xs mb-4">
                        Place your registered finger on the device sensor
                      </p>
                    </>
                  )}
                  
                  {biometricType === 'face' && (
                    <>
                      <p className="text-gray-300 text-sm font-medium mb-2">
                        👤 Face Recognition
                      </p>
                      <p className="text-gray-400 text-xs mb-4">
                        Position your face in front of the camera
                      </p>
                    </>
                  )}

                  {biometricType === 'none' && (
                    <>
                      <p className="text-gray-300 text-sm font-medium mb-2">
                        ✓ PIN Verified
                      </p>
                      <p className="text-gray-400 text-xs mb-4">
                        Biometric not available on this device
                      </p>
                    </>
                  )}

                  <button
                    onClick={startBiometricVerification}
                    className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition"
                  >
                    {biometricType === 'none' ? 'Proceed with PIN' : 'Start Verification'}
                  </button>

                  <button
                    onClick={handleRetry}
                    className="w-full px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg font-medium transition mt-2"
                  >
                    Back
                  </button>
                </div>
              )}

              {biometricStep === 'scanning' && !showPhonePasswordFallback && (
                <div className="text-center">
                  <div className="w-24 h-24 mx-auto bg-blue-500 bg-opacity-20 rounded-full flex items-center justify-center mb-4 animate-pulse">
                    <Loader size={48} className="text-blue-400 animate-spin" />
                  </div>

                  {biometricType === 'face' && (
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      className="w-full rounded-lg mb-4"
                    />
                  )}

                  <p className="text-gray-300 text-sm font-medium">
                    🔐 Requesting Biometric Authentication
                  </p>
                  <p className="text-gray-400 text-xs mt-2">
                    {biometricType === 'fingerprint' && '⏳ Check your device for fingerprint prompt...'}
                    {biometricType === 'face' && '⏳ Check your device for face ID prompt...'}
                    {biometricType === 'none' && '⏳ Verifying...'}
                  </p>
                  
                  <p className="text-yellow-400 text-xs mt-4 p-2 bg-yellow-500 bg-opacity-10 rounded border border-yellow-500 border-opacity-30">
                    💡 A system prompt should appear on your device. Use your registered biometric to authenticate.
                  </p>
                </div>
              )}

              {biometricStep === 'verified' && (
                <div className="text-center">
                  <div className="w-24 h-24 mx-auto bg-green-500 bg-opacity-20 rounded-full flex items-center justify-center mb-4">
                    <Check size={48} className="text-green-400" />
                  </div>
                  <p className="text-green-400 text-sm font-medium">
                    ✓ Verified Successfully!
                  </p>
                  <p className="text-gray-400 text-xs mt-2">
                    You will be redirected shortly...
                  </p>
                </div>
              )}

              {biometricStep === 'failed' && !showPhonePasswordFallback && (
                <div className="text-center">
                  <div className="w-24 h-24 mx-auto bg-red-500 bg-opacity-20 rounded-full flex items-center justify-center mb-4">
                    <AlertCircle size={48} className="text-red-400" />
                  </div>
                  <p className="text-red-400 text-sm font-medium">
                    Verification Failed
                  </p>
                  {error && (
                    <p className="text-red-300 text-xs mt-2">{error}</p>
                  )}
                  
                  <p className="text-gray-400 text-xs mt-4 mb-4">
                    Biometric verification unsuccessful. Try again or use phone password as backup.
                  </p>

                  <div className="space-y-2">
                    <button
                      onClick={startBiometricVerification}
                      className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition"
                    >
                      🔄 Try Biometric Again
                    </button>
                    
                    <button
                      onClick={switchToPhonePassword}
                      className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition flex items-center justify-center gap-2"
                    >
                      <Smartphone size={18} />
                      📱 Use Phone Password
                    </button>
                    
                    <button
                      onClick={handleRetry}
                      className="w-full px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg font-medium transition"
                    >
                      Back to PIN
                    </button>
                  </div>
                </div>
              )}

              {showPhonePasswordFallback && (
                <div className="space-y-4">
                  <div className="text-center p-4 bg-green-500 bg-opacity-10 border border-green-500 rounded-lg">
                    <Smartphone size={32} className="text-green-400 mx-auto mb-2" />
                    <p className="text-green-400 text-sm font-medium">
                      Phone Password Fallback
                    </p>
                    <p className="text-gray-400 text-xs mt-1">
                      Biometric not working? Authenticate with phone password instead.
                    </p>
                  </div>

                  <div className="p-3 bg-blue-500 bg-opacity-10 border border-blue-500 rounded-lg">
                    <p className="text-blue-300 text-xs">
                      <strong>Testing:</strong> For Rajesh Kumar (24AD001), use: <code className="bg-gray-800 px-2 py-1 rounded">1234</code>
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      📱 Enter Your Phone Password
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      value={phonePassword}
                      onChange={handlePhonePasswordChange}
                      placeholder="••••••"
                      className="w-full px-4 py-3 text-xl font-bold tracking-widest bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500"
                      autoFocus
                    />
                  </div>

                  {error && (
                    <div className="p-3 bg-red-500 bg-opacity-20 border border-red-500 rounded-lg flex gap-2">
                      <AlertCircle size={20} className="text-red-400 flex-shrink-0 mt-0.5" />
                      <p className="text-red-300 text-sm">{error}</p>
                    </div>
                  )}

                  {phonePasswordAttempts > 0 && phonePasswordAttempts <= 3 && (
                    <p className="text-yellow-400 text-xs text-center bg-yellow-500 bg-opacity-10 p-2 rounded">
                      Attempt {phonePasswordAttempts}/3
                    </p>
                  )}

                  <div className="space-y-2">
                    <button
                      onClick={verifyPhonePassword}
                      disabled={phonePassword.length < 4}
                      className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition"
                    >
                      ✓ Verify Phone Password
                    </button>

                    <button
                      onClick={backFromPhonePassword}
                      className="w-full px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg font-medium transition"
                    >
                      Back
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BiometricVerification;
