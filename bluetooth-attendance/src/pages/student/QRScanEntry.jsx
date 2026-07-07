import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Camera } from 'lucide-react';
import QRScanner from '../../components/QRScanner';
import Card from '../../components/Card';
import Toast from '../../components/Toast';
import { generateDeviceId } from '../../utils/deviceUtils';

/**
 * Initial QR Scan Page
 * - Student scans QR code BEFORE logging in
 * - Gets redirected to registration with PIN
 * - Device gets locked to PIN
 */
const QRScanEntry = () => {
  const navigate = useNavigate();
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [cameraSupported, setCameraSupported] = useState(true);
  const [message, setMessage] = useState(null);
  const [messageType, setMessageType] = useState('');
  const [deviceId] = useState(() => generateDeviceId());
  const [manualInput, setManualInput] = useState('');

  useEffect(() => {
    console.log('🔍 QR Entry Page Loaded - Device ID:', deviceId.slice(0, 8));
    checkCameraSupport();
  }, [deviceId]);

  const checkCameraSupport = async () => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const hasCam = devices.some(device => device.kind === 'videoinput');
      if (!hasCam) {
        setCameraSupported(false);
      }
    } catch (error) {
      console.error('Camera check error:', error);
      setCameraSupported(false);
    }
  };

  const handleStartScan = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      stream.getTracks().forEach(track => track.stop());
      console.log('✅ Camera permission granted');
      setShowQRScanner(true);
      setMessage(null);
    } catch (error) {
      console.error('❌ Camera permission denied:', error);
      setMessage('❌ Camera permission denied. Check browser settings.');
      setMessageType('error');
      setCameraSupported(false);
    }
  };

  const handleQRScanSuccess = (sessionData) => {
    console.log('📱 QR Scanned Successfully:', sessionData);
    processScannedCode(sessionData);
  };

  const processScannedCode = (sessionData) => {
    setShowQRScanner(false);
    setMessage('✅ QR Code Scanned! Redirecting to registration...');
    setMessageType('success');

    window.sessionStorage.setItem('scannedSessionId', sessionData);
    window.sessionStorage.setItem('deviceId', deviceId);

    setTimeout(() => {
      navigate('/student/qr-register', {
        state: {
          sessionId: sessionData,
          deviceId: deviceId
        }
      });
    }, 1500);
  };

  const handleManualInput = () => {
    if (!manualInput.trim()) {
      setMessage('❌ Please enter QR code data');
      setMessageType('error');
      return;
    }
    processScannedCode(manualInput.trim());
  };

  const handleQRScanError = (error) => {
    console.error('❌ QR Scan Error:', error);
    setMessage('❌ Camera error: ' + error.message);
    setMessageType('error');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-md mx-auto space-y-6 pt-10">
        
        {/* Header */}
        <div className="text-center">
          <h1 className="text-4xl font-bold text-white mb-2">📱 Attendance</h1>
          <p className="text-gray-400">Scan QR Code to Begin</p>
        </div>

        {/* Message */}
        {message && (
          <Toast
            message={message}
            type={messageType}
            onClose={() => setMessage(null)}
          />
        )}

        {/* Instructions */}
        <Card className="border-2 border-blue-500 bg-blue-500/10">
          <div className="space-y-3">
            <h2 className="text-xl font-bold text-blue-300">📸 How to Scan</h2>
            <ol className="text-gray-300 space-y-2 text-sm">
              <li>✅ Point camera at QR code</li>
              <li>✅ Wait for automatic detection</li>
              <li>✅ Enter your 4-digit PIN</li>
              <li>✅ Complete biometric verification</li>
            </ol>
          </div>
        </Card>

        {/* Device Info */}
        <Card className="border-l-4 border-l-green-500">
          <div className="flex items-center gap-3">
            <Lock className="w-5 h-5 text-green-400" />
            <div>
              <p className="text-xs text-gray-400">Device ID</p>
              <p className="text-sm font-mono text-green-300">{deviceId.slice(0, 12)}...</p>
              <p className="text-xs text-gray-500 mt-1">🔐 PIN will be locked to this device only</p>
            </div>
          </div>
        </Card>

        {/* Option 1: QR Scanner */}
        {cameraSupported && !showQRScanner && (
          <Card className="border-2 border-purple-500">
            <button
              onClick={handleStartScan}
              className="w-full py-4 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-bold flex items-center justify-center gap-3 transition"
            >
              <Camera className="w-5 h-5" />
              📸 Start Camera Scan
            </button>
          </Card>
        )}

        {/* QR Scanner Modal */}
        {showQRScanner && (
          <Card className="p-0 overflow-hidden border-2 border-purple-500">
            <QRScanner
              isOpen={showQRScanner}
              onScanSuccess={handleQRScanSuccess}
              onScanError={handleQRScanError}
              onClose={() => setShowQRScanner(false)}
            />
          </Card>
        )}

        {/* Option 2: Manual Input (Fallback) */}
        <Card className="border-2 border-yellow-500 bg-yellow-500/5">
          <h3 className="text-sm font-bold text-yellow-300 mb-3">📋 Or Enter QR Data Manually</h3>
          <div className="space-y-3">
            <input
              type="text"
              placeholder="Paste QR code data here..."
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white text-sm placeholder-gray-500 focus:border-yellow-500 focus:outline-none"
            />
            <button
              onClick={handleManualInput}
              className="w-full py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg font-bold text-sm transition"
            >
              ✓ Proceed
            </button>
          </div>
        </Card>

        {/* Camera Support Message */}
        {!cameraSupported && (
          <Card className="border-l-4 border-l-red-500 bg-red-500/5">
            <h3 className="text-sm font-bold text-red-300 mb-2">⚠️ No Camera Detected</h3>
            <p className="text-xs text-gray-400 mb-3">
              Your device doesn't have a camera, or camera access is blocked.
              Use manual input instead.
            </p>
          </Card>
        )}

        {/* Security Info */}
        <Card className="border-l-4 border-l-green-500 bg-green-500/5">
          <div className="space-y-2">
            <h3 className="font-bold text-green-300 text-sm">🔒 Security</h3>
            <ul className="text-xs text-gray-400 space-y-1">
              <li>✅ PIN locked to THIS device only</li>
              <li>✅ Other devices CANNOT use same PIN</li>
              <li>✅ Biometric required for each attendance</li>
              <li>✅ One fingerprint + one face per phone</li>
            </ul>
          </div>
        </Card>

        {/* Support */}
        <p className="text-center text-xs text-gray-500">
          🆘 Need help? Ask your teacher or admin
        </p>
      </div>
    </div>
  );
};

export default QRScanEntry;
