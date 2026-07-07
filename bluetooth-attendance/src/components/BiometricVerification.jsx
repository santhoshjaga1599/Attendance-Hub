import React, { useState, useRef } from 'react';
import { Lock, Fingerprint, AlertCircle, Check } from 'lucide-react';

const BiometricVerification = ({ onVerified, onCancel, studentName }) => {
  const [step, setStep] = useState('pin'); // 'pin' or 'biometric'
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [biometricStep, setBiometricStep] = useState('ready'); // 'ready', 'scanning', 'verified', 'failed'
  const [biometricInputs, setBiometricInputs] = useState([]);
  const canvasRef = useRef(null);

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

  const startBiometricScan = async () => {
    setBiometricStep('scanning');
    setError('');

    try {
      // Simulate biometric sensor access
      // In production, would use WebAuthn or similar API
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 } },
      });

      const video = document.createElement('video');
      video.srcObject = stream;
      video.play();

      // Simulate scanning process
      setTimeout(() => {
        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          ctx.drawImage(video, 0, 0);
        }

        // Stop the stream
        const tracks = stream.getTracks();
        tracks.forEach(track => track.stop());

        // Simulate successful verification (in production, compare with enrolled biometric)
        setTimeout(() => {
          setBiometricStep('verified');
          setTimeout(() => {
            onVerified({ pin, biometric: 'verified', timestamp: new Date().toISOString() });
          }, 800);
        }, 500);
      }, 1500);
    } catch (err) {
      setBiometricStep('failed');
      setError('Biometric verification failed. Please try again.');
      setTimeout(() => setBiometricStep('ready'), 2000);
    }
  };

  const handleRetry = () => {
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
          <p className="text-gray-400 text-sm mt-2">Student: {studentName}</p>
        </div>

        {/* Content */}
        <div className="p-6">
          {step === 'pin' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Enter Your 4-Digit PIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength="4"
                  value={pin}
                  onChange={handlePINChange}
                  placeholder="****"
                  className="w-full px-4 py-3 text-center text-3xl font-bold letter-spacing tracking-widest bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                💡 PIN provides basic security. Next step requires biometric verification for maximum protection.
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
                  <p className="text-gray-300 text-sm mb-4">
                    Place your registered finger on the sensor or look at the camera
                  </p>
                  <button
                    onClick={startBiometricScan}
                    className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition"
                  >
                    Start Biometric Scan
                  </button>
                </div>
              )}

              {biometricStep === 'scanning' && (
                <div className="text-center">
                  <div className="w-32 h-32 mx-auto mb-4 bg-gray-800 rounded-lg border-2 border-blue-400 overflow-hidden">
                    <canvas
                      ref={canvasRef}
                      width={320}
                      height={240}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex justify-center gap-2 mb-4">
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
                  </div>
                  <p className="text-gray-400 text-sm">Scanning...</p>
                </div>
              )}

              {biometricStep === 'verified' && (
                <div className="text-center py-4">
                  <div className="w-24 h-24 mx-auto bg-green-500 bg-opacity-20 rounded-full flex items-center justify-center mb-4">
                    <Check size={48} className="text-green-400" />
                  </div>
                  <p className="text-green-400 font-medium text-lg mb-2">Verification Successful!</p>
                  <p className="text-gray-400 text-sm">Marking your attendance...</p>
                </div>
              )}

              {biometricStep === 'failed' && (
                <div className="text-center">
                  <div className="w-24 h-24 mx-auto bg-red-500 bg-opacity-20 rounded-full flex items-center justify-center mb-4">
                    <AlertCircle size={48} className="text-red-400" />
                  </div>
                  <p className="text-red-300 font-medium mb-2">Verification Failed</p>
                  {error && <p className="text-gray-400 text-sm mb-4">{error}</p>}
                  <button
                    onClick={startBiometricScan}
                    className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition mb-2"
                  >
                    Retry Scan
                  </button>
                </div>
              )}

              {(biometricStep === 'failed' || biometricStep === 'ready') && (
                <button
                  onClick={handleRetry}
                  className="w-full px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg font-medium transition"
                >
                  Back
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BiometricVerification;
