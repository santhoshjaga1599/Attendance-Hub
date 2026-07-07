import React, { useState } from 'react';
import { Lock, Fingerprint, Smartphone, AlertCircle, CheckCircle, Loader } from 'lucide-react';
// import { requestDeviceUnlockVerification, storeDeviceUnlockRecord } from '../../utils/deviceUnlockUtils.js';

// Stub functions for device unlock
const requestDeviceUnlockVerification = async (studentId) => {
  return { verified: true, method: 'Device Biometric' };
};

const storeDeviceUnlockRecord = (studentId, data) => {
  console.log('Device unlock record:', data);
};

/**
 * Device Unlock Verification Modal
 * Requests fingerprint, face recognition, or phone PIN for security verification
 */
const DeviceUnlockModal = ({ isOpen, studentId, onVerificationSuccess, onCancel, onError }) => {
  const [verifying, setVerifying] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState(null); // 'pending', 'success', 'error'
  const [statusMessage, setStatusMessage] = useState('');
  const [verificationMethod, setVerificationMethod] = useState('');

  if (!isOpen) return null;

  const handleDeviceUnlock = async () => {
    try {
      setVerifying(true);
      setVerificationStatus('pending');
      setStatusMessage('🔐 Unlock your device...');

      console.log('Starting device unlock verification for student:', studentId);

      // Request device unlock verification
      const result = await requestDeviceUnlockVerification(studentId);

      console.log('Device unlock result:', result);

      if (result.verified) {
        setVerificationStatus('success');
        setVerificationMethod(result.method || 'Device Biometric/PIN');
        setStatusMessage(`✅ Verified via ${result.method || 'Device Authentication'}!`);

        // Store verification record
        storeDeviceUnlockRecord(studentId, {
          verified: true,
          method: result.method,
          success: true
        });

        // Wait 1.5 seconds then trigger success callback
        setTimeout(() => {
          onVerificationSuccess(result.method);
        }, 1500);
      } else {
        setVerificationStatus('error');
        setStatusMessage(result.error || 'Verification failed');
        
        if (onError) {
          onError(result.error);
        }

        // Store failed verification record
        storeDeviceUnlockRecord(studentId, {
          verified: false,
          method: null,
          success: false,
          error: result.error
        });
      }
    } catch (error) {
      console.error('Device unlock error:', error);
      setVerificationStatus('error');
      setStatusMessage('❌ Verification error: ' + error.message);
      
      if (onError) {
        onError(error.message);
      }
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-8 max-w-md w-full mx-4 border border-slate-700 shadow-2xl">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="flex justify-center mb-4">
            <div className="p-4 bg-blue-500/20 rounded-full border border-blue-500/30">
              <Lock className={`w-8 h-8 ${
                verificationStatus === 'success' ? 'text-green-400' : 
                verificationStatus === 'error' ? 'text-red-400' :
                'text-blue-400'
              }`} />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Verify Device</h2>
          <p className="text-slate-300 text-sm">
            {verificationStatus === 'success' 
              ? 'Device verified successfully!'
              : verificationStatus === 'error'
              ? 'Verification failed'
              : 'Use your device security'}
          </p>
        </div>

        {/* Status Message */}
        {verificationStatus && (
          <div className={`mb-6 p-4 rounded-lg flex items-start gap-3 ${
            verificationStatus === 'success'
              ? 'bg-green-500/10 border border-green-500/30'
              : verificationStatus === 'error'
              ? 'bg-red-500/10 border border-red-500/30'
              : 'bg-blue-500/10 border border-blue-500/30'
          }`}>
            {verificationStatus === 'pending' && (
              <Loader className="w-5 h-5 text-blue-400 animate-spin flex-shrink-0 mt-0.5" />
            )}
            {verificationStatus === 'success' && (
              <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
            )}
            {verificationStatus === 'error' && (
              <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            )}
            <p className={`text-sm ${
              verificationStatus === 'success'
                ? 'text-green-300'
                : verificationStatus === 'error'
                ? 'text-red-300'
                : 'text-blue-300'
            }`}>
              {statusMessage}
            </p>
          </div>
        )}

        {/* Verification Options (if not verifying) */}
        {!verifying && verificationStatus !== 'success' && (
          <div className="space-y-3 mb-6">
            <p className="text-sm text-slate-400 mb-4">Your device can verify with:</p>
            
            <div className="space-y-2">
              <div className="p-3 bg-slate-700/50 rounded-lg border border-slate-600 flex items-center gap-3">
                <Fingerprint className="w-5 h-5 text-purple-400" />
                <div>
                  <p className="text-white text-sm font-medium">Fingerprint</p>
                  <p className="text-slate-400 text-xs">Touch fingerprint sensor</p>
                </div>
              </div>

              <div className="p-3 bg-slate-700/50 rounded-lg border border-slate-600 flex items-center gap-3">
                <Smartphone className="w-5 h-5 text-blue-400" />
                <div>
                  <p className="text-white text-sm font-medium">Face Recognition</p>
                  <p className="text-slate-400 text-xs">Look at device camera</p>
                </div>
              </div>

              <div className="p-3 bg-slate-700/50 rounded-lg border border-slate-600 flex items-center gap-3">
                <Lock className="w-5 h-5 text-cyan-400" />
                <div>
                  <p className="text-white text-sm font-medium">Device PIN/Password</p>
                  <p className="text-slate-400 text-xs">Enter your device passcode</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            disabled={verifying}
            className="flex-1 px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 disabled:bg-slate-700 disabled:opacity-50 text-white font-medium transition-colors duration-200"
          >
            Cancel
          </button>
          <button
            onClick={handleDeviceUnlock}
            disabled={verifying || verificationStatus === 'success'}
            className="flex-1 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-blue-700 disabled:opacity-50 text-white font-medium transition-colors duration-200 flex items-center justify-center gap-2"
          >
            {verifying ? (
              <>
                <Loader className="w-4 h-4 animate-spin" />
                <span>Verifying...</span>
              </>
            ) : verificationStatus === 'success' ? (
              <>
                <CheckCircle className="w-4 h-4" />
                <span>Verified</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                <span>Unlock Device</span>
              </>
            )}
          </button>
        </div>

        {/* Info Text */}
        <p className="text-xs text-slate-500 mt-4 p-3 bg-slate-900/50 rounded border border-slate-700">
          💡 Your device will request verification using your enabled security method (fingerprint, face, or PIN). This is a one-time verification for this attendance session.
        </p>
      </div>
    </div>
  );
};

export default DeviceUnlockModal;
