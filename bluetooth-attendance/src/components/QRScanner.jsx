import React, { useRef, useState, useEffect } from 'react';
import { Camera, X, AlertCircle } from 'lucide-react';
import jsQR from 'jsqr';

const QRScanner = ({ onScanSuccess, onScanError, isOpen, onClose }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState(null);
  const intervalRef = useRef(null);

  useEffect(() => {
    const startCamera = async () => {
      try {
        setError(null);
        setScanning(true);

        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'environment',
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        });

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            videoRef.current.play();
            startQRScanning();
          };
        }
      } catch (err) {
        console.error('Camera error:', err);
        setError('Unable to access camera. Please check permissions.');
        onScanError?.(err);
        setScanning(false);
      }
    };

    const startQRScanning = () => {
      intervalRef.current = setInterval(() => {
        if (!videoRef.current || !canvasRef.current || videoRef.current.paused) {
          return;
        }

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        const video = videoRef.current;

        // Ensure canvas has proper dimensions
        if (video.videoWidth && video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;

          // Draw current video frame to canvas
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

          try {
            // Get image data and detect QR code
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            
            // Try multiple inversion attempts for better detection
            let code = jsQR(imageData.data, imageData.width, imageData.height, {
              inversionAttempts: 'dontInvert'
            });

            if (!code) {
              code = jsQR(imageData.data, imageData.width, imageData.height, {
                inversionAttempts: 'attemptBoth'
              });
            }

            if (code && code.data) {
              // QR code detected!
              console.log('✅ QR Code detected:', code.data);
              
              // Stop scanning
              if (intervalRef.current) {
                clearInterval(intervalRef.current);
              }
              setScanning(false);

              // Stop camera stream
              if (videoRef.current?.srcObject) {
                const tracks = videoRef.current.srcObject.getTracks();
                tracks.forEach(track => track.stop());
              }

              // Callback with decoded data
              onScanSuccess?.(code.data);
              onClose?.();
            }
          } catch (err) {
            // Continue scanning on error
            console.debug('Scanning...', err.message);
          }
        }
      }, 100); // Scan every 100ms for faster detection
    };

    startCamera();

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      if (videoRef.current?.srcObject) {
        const tracks = videoRef.current.srcObject.getTracks();
        tracks.forEach(track => track.stop());
      }
    };
  }, [onScanSuccess, onScanError]);

  const handleCancel = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    setScanning(false);
    onClose?.();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center p-4">
      <div className="bg-gray-900 rounded-2xl shadow-2xl max-w-md w-full border border-gray-700">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Camera size={24} className="text-blue-400" />
            Scan QR Code
          </h2>
          <button
            onClick={handleCancel}
            className="p-2 hover:bg-gray-800 rounded-lg transition"
          >
            <X size={24} className="text-gray-400" />
          </button>
        </div>

        {/* Video Container */}
        <div className="relative bg-black aspect-square overflow-hidden">
          <video
            ref={videoRef}
            className="w-full h-full object-cover"
            playsInline
            autoPlay
            muted
          />
          <canvas
            ref={canvasRef}
            style={{ display: 'none' }}
          />

          {/* Scanning Grid Overlay */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-64 h-64 border-2 border-blue-400 rounded-lg shadow-lg shadow-blue-500/30">
              <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-blue-400"></div>
              <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-blue-400"></div>
              <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-blue-400"></div>
              <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-blue-400"></div>
            </div>
          </div>

          {/* Scanning Line Animation */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-1 bg-gradient-to-r from-transparent via-blue-400 to-transparent animate-pulse"></div>

          {/* Status text */}
          {scanning && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-blue-300 text-sm font-medium">
              🔍 Scanning...
            </div>
          )}
        </div>

        {/* Error Message */}
        {error && (
          <div className="p-4 bg-red-500 bg-opacity-20 border-t border-red-500 flex gap-3">
            <AlertCircle className="text-red-400 flex-shrink-0" size={20} />
            <p className="text-red-300 text-sm">{error}</p>
          </div>
        )}

        {/* Instructions */}
        <div className="p-6 text-center">
          <p className="text-gray-400 text-sm mb-4">
            📱 Position the QR code within the frame
          </p>
          <button
            onClick={handleCancel}
            className="w-full px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition font-medium"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default QRScanner;
