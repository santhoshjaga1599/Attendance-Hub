import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode.react';
import { Download, Copy, AlertCircle, Clock } from 'lucide-react';
import { storeQRSessionLocation } from '../utils/locationUtils';
import { QRCodeSecurity } from '../utils/securityUtils';

const QRCodeGenerator = ({ classId, className, period, classroomLocation, teacherName = 'Teacher' }) => {
  const [qrData, setQrData] = useState(null);
  const [copied, setCopied] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(null);
  const [expiryStatus, setExpiryStatus] = useState(null);
  const qrRef = React.useRef();

  // Countdown timer effect
  useEffect(() => {
    if (!qrData?.secureCode) return;

    const interval = setInterval(() => {
      const { minutes, seconds, isExpired } = QRCodeSecurity.getRemainingMinutesAndSeconds(qrData.secureCode);
      setTimeRemaining({ minutes, seconds, isExpired });
      
      const status = QRCodeSecurity.getQRExpiryStatus(qrData.secureCode);
      setExpiryStatus(status);

      if (isExpired) {
        clearInterval(interval);
        // Optionally, auto-clear expired QR
        setTimeout(() => {
          setQrData(null);
          setTimeRemaining(null);
          setExpiryStatus(null);
        }, 2000);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [qrData]);

  const generateQRCode = () => {
    if (!classroomLocation) {
      alert('⚠️ WARNING: No classroom location set! Students can mark attendance from anywhere.\n\nPlease set location before generating QR code.');
      return;
    }

    const secureCode = QRCodeSecurity.generateSecureQRCode(classId, period, teacherName);
    const timestamp = new Date().toISOString();
    
    // Create a stringified version for QR code display (student will scan this)
    const qrString = JSON.stringify(secureCode);
    
    // Store location with QR session
    storeQRSessionLocation(qrString, classroomLocation);
    
    setQrData({
      code: qrString,
      secureCode,
      timestamp,
      displayText: `${className} - Period ${period}`,
      location: classroomLocation,
      teacher: teacherName
    });

    // Initialize countdown
    const { minutes, seconds } = QRCodeSecurity.getRemainingMinutesAndSeconds(secureCode);
    setTimeRemaining({ minutes, seconds, isExpired: false });
    
    const status = QRCodeSecurity.getQRExpiryStatus(secureCode);
    setExpiryStatus(status);
  };

  const downloadQR = () => {
    if (qrRef.current) {
      const link = document.createElement('a');
      link.href = qrRef.current.toDataURL('image/png');
      link.download = `attendance-${qrData.code}.png`;
      link.click();
    }
  };

  const copyToClipboard = () => {
    if (qrData) {
      navigator.clipboard.writeText(qrData.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <h3 className="text-xl font-bold text-white mb-4">Generate Attendance QR Code</h3>

      <div className="space-y-4 mb-6">
        {!classroomLocation && (
          <div className="bg-red-500 bg-opacity-10 border border-red-500 rounded-lg p-3 flex gap-2">
            <AlertCircle className="text-red-500 flex-shrink-0 mt-0.5" size={20} />
            <div className="text-sm text-red-300">
              <div className="font-medium">⚠️ No Location Set</div>
              <div className="text-xs text-red-200 mt-1">
                Without classroom location, students can mark attendance from anywhere! 
                Please capture GPS location on the left panel first.
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Class</label>
            <input
              type="text"
              value={className}
              disabled
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-gray-300 cursor-not-allowed"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Period</label>
            <input
              type="text"
              value={period}
              disabled
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-gray-300 cursor-not-allowed"
            />
          </div>
        </div>

        <button
          onClick={generateQRCode}
          className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition"
        >
          Generate New QR Code
        </button>
      </div>

      {qrData && (
        <div className="space-y-4">
          {/* Timer display - becomes prominent */}
          {expiryStatus && (
            <div className={`p-4 rounded-lg border-2 flex items-center justify-between ${
              expiryStatus.status === 'EXPIRED' ? 'bg-red-500 bg-opacity-20 border-red-500' :
              expiryStatus.status === 'EXPIRING_SOON' ? 'bg-yellow-500 bg-opacity-20 border-yellow-500' :
              'bg-green-500 bg-opacity-20 border-green-500'
            }`}>
              <div className="flex items-center gap-3">
                <Clock size={32} className={
                  expiryStatus.status === 'EXPIRED' ? 'text-red-400' :
                  expiryStatus.status === 'EXPIRING_SOON' ? 'text-yellow-400 animate-pulse' :
                  'text-green-400'
                } />
                <div>
                  <p className={`font-bold text-lg ${
                    expiryStatus.status === 'EXPIRED' ? 'text-red-300' :
                    expiryStatus.status === 'EXPIRING_SOON' ? 'text-yellow-300' :
                    'text-green-300'
                  }`}>{expiryStatus.message}</p>
                  {timeRemaining && !timeRemaining.isExpired && (
                    <p className="text-xs text-gray-400 mt-1">
                      Period: {qrData.displayText} | Teacher: {qrData.teacher}
                    </p>
                  )}
                </div>
              </div>
              
              {/* Large countdown timer */}
              {timeRemaining && !timeRemaining.isExpired && (
                <div className="text-center">
                  <div className="text-5xl font-bold font-mono text-white bg-gray-900 px-6 py-3 rounded-lg">
                    {String(timeRemaining.minutes).padStart(2, '0')}:{String(timeRemaining.seconds).padStart(2, '0')}
                  </div>
                  <p className="text-xs text-gray-400 mt-2">Minutes : Seconds</p>
                </div>
              )}
            </div>
          )}

          {/* QR Code Display */}
          {!expiryStatus?.timeExpired && (
            <div className="bg-gray-900 rounded-lg p-4 flex flex-col items-center">
              <QRCode
                ref={qrRef}
                value={qrData.code}
                size={256}
                level="H"
                includeMargin={true}
                fgColor="#000000"
                bgColor="#ffffff"
              />
              <p className="text-gray-400 text-sm mt-4 text-center">{qrData.displayText}</p>
            </div>
          )}

          {/* Expired Message */}
          {expiryStatus?.timeExpired && (
            <div className="bg-red-500 bg-opacity-20 border-2 border-red-500 rounded-lg p-6 text-center">
              <div className="text-6xl mb-3">🔴</div>
              <p className="text-xl font-bold text-red-300 mb-2">QR Code Expired!</p>
              <p className="text-red-200 text-sm mb-4">This QR code has expired. Students can no longer scan it.</p>
              <button
                onClick={generateQRCode}
                className="px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg font-medium transition"
              >
                Generate New QR Code
              </button>
            </div>
          )}

          {/* Action Buttons */}
          {!expiryStatus?.timeExpired && (
            <div className="flex gap-2">
              <button
                onClick={copyToClipboard}
                className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition flex items-center justify-center gap-2"
              >
                <Copy size={18} />
                {copied ? 'Copied!' : 'Copy Code'}
              </button>
              <button
                onClick={downloadQR}
                className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition flex items-center justify-center gap-2"
              >
                <Download size={18} />
                Download
              </button>
            </div>
          )}

          {/* Info Card */}
          {!expiryStatus?.timeExpired && (
            <div className="p-3 bg-blue-500 bg-opacity-20 border border-blue-500 rounded-lg flex gap-2">
              <AlertCircle size={18} className="text-blue-400 flex-shrink-0 mt-0.5" />
              <div className="text-blue-300 text-sm">
                <p className="font-medium">⏰ 10-Minute Attendance Window</p>
                <p className="text-xs mt-1">
                  ✓ Only students in this class can scan<br/>
                  ✓ QR expires in 10 minutes for next period<br/>
                  ✓ Each period has a unique QR code<br/>
                  Generated: {new Date(qrData.timestamp).toLocaleTimeString()}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default QRCodeGenerator;
