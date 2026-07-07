import React, { useState, useEffect } from 'react';
import { Smartphone, AlertCircle, Clock, CheckCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Navbar from '../../components/Navbar';
import Card from '../../components/Card';
import Toast from '../../components/Toast';
import { 
  requestDeviceRegistration, 
  verifyDeviceRegistration 
} from '../../utils/attendanceFlow';
import { generateDeviceId } from '../../utils/deviceUtils';

/**
 * Student Device Registration Page
 * Allows students to request one-time device registration
 * Device approval is one-time only; after approval, student uses same phone always
 */
const StudentDeviceRegistrationNew = () => {
  const { currentUser } = useAuth();
  const [step, setStep] = useState('check'); // 'check', 'request', 'waiting', 'approved'
  const [deviceStatus, setDeviceStatus] = useState(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [message, setMessage] = useState(null);
  const [messageType, setMessageType] = useState('');
  const [loading, setLoading] = useState(true);
  const [currentDeviceId, setCurrentDeviceId] = useState('');
  const [requestId, setRequestId] = useState(null);

  useEffect(() => {
    const deviceId = generateDeviceId();
    setCurrentDeviceId(deviceId);
    checkCurrentStatus();
  }, []);

  const checkCurrentStatus = async () => {
    setLoading(true);
    try {
      const status = await verifyDeviceRegistration(currentUser?.id);
      setDeviceStatus(status);

      if (status.registered) {
        setStep('approved');
      } else {
        setStep('request');
      }
    } catch (error) {
      console.error('Error checking device status:', error);
      setMessage('❌ Error checking device status');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestDeviceRegistration = async () => {
    if (!phoneNumber) {
      setMessage('⚠️ Please enter your phone number');
      setMessageType('warning');
      return;
    }

    setLoading(true);

    try {
      const result = await requestDeviceRegistration(
        currentUser?.id,
        currentUser?.name || 'Student',
        phoneNumber
      );

      if (result.success) {
        setMessage(`✅ ${result.message}`);
        setMessageType('success');
        setStep('waiting');
        setRequestId(result.requestId);
        // Refresh status
        setTimeout(() => {
          checkCurrentStatus();
        }, 2000);
      } else {
        setMessage(`❌ ${result.error}`);
        setMessageType('error');
      }
    } catch (error) {
      console.error('Error requesting device registration:', error);
      setMessage(`❌ Error: ${error.message}`);
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <Navbar title="Device Registration" />

      <div className="p-6 max-w-4xl mx-auto space-y-6">
        {/* Message Toast */}
        {message && (
          <Toast
            message={message}
            type={messageType}
            onClose={() => setMessage(null)}
          />
        )}

        {loading && step === 'check' ? (
          <div className="text-center py-12">
            <div className="animate-spin inline-block w-8 h-8 border-4 border-blue-400 border-t-transparent rounded-full"></div>
            <p className="text-gray-400 mt-4">Checking device status...</p>
          </div>
        ) : step === 'approved' ? (
          /* Approved State */
          <div className="space-y-6">
            <Card className="border-l-4 border-l-green-500 bg-green-500/10">
              <div className="flex items-start gap-4">
                <CheckCircle className="w-12 h-12 text-green-400 flex-shrink-0 mt-1" />
                <div>
                  <h2 className="text-2xl font-bold text-green-300 mb-2">
                    Device Registered ✓
                  </h2>
                  <p className="text-green-100 mb-4">
                    Your phone is registered and approved. You can now mark attendance every period using this device.
                  </p>
                  <div className="bg-green-500/20 border border-green-500/50 rounded-lg p-4 space-y-2">
                    <div className="flex justify-between">
                      <span className="text-green-300">Student ID:</span>
                      <span className="text-white font-bold">{currentUser?.id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-green-300">Device ID:</span>
                      <code className="bg-black/40 px-2 py-1 rounded text-xs text-green-100">
                        {deviceStatus?.deviceId}
                      </code>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-green-300">Status:</span>
                      <span className="text-green-400 font-bold">APPROVED</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-green-300">Approved At:</span>
                      <span className="text-green-100">
                        {deviceStatus?.approvedAt
                          ? new Date(deviceStatus.approvedAt.toDate()).toLocaleString('en-IN')
                          : 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            <Card className="bg-blue-500/10 border border-blue-500/30">
              <h3 className="font-bold text-blue-300 mb-3">⏰ How Attendance Works</h3>
              <ol className="space-y-2 text-sm text-blue-100 list-decimal list-inside">
                <li>
                  <strong>Each Period:</strong> Your teacher generates a new QR code
                </li>
                <li>
                  <strong>You Scan:</strong> Scan the QR code to mark attendance
                </li>
                <li>
                  <strong>System Verifies:</strong> Your device is checked automatically
                </li>
                <li>
                  <strong>Attendance Marked:</strong> If all checks pass, attendance is recorded
                </li>
                <li>
                  <strong>Next Period:</strong> New QR, repeat the process
                </li>
              </ol>
            </Card>

            <Card className="bg-purple-500/10 border border-purple-500/30">
              <h3 className="font-bold text-purple-300 mb-3">🔒 Important Security Rules</h3>
              <ul className="space-y-2 text-sm text-purple-100">
                <li>
                  ✓ <strong>Same Phone Always:</strong> Use only this registered phone to mark attendance
                </li>
                <li>
                  ✓ <strong>One Device per Student:</strong> Each student can register only one phone
                </li>
                <li>
                  ✓ <strong>Unauthorized Device Blocked:</strong> If you use another phone, attendance will be blocked
                </li>
                <li>
                  ✓ <strong>Approval Permanent:</strong> No need for re-approval every period
                </li>
                <li>
                  ✓ <strong>QR Verification:</strong> QR code is verified for each period
                </li>
              </ul>
            </Card>

            <Card className="bg-yellow-500/10 border border-yellow-500/30">
              <h3 className="font-bold text-yellow-300 mb-3">❓ What If I Want to Change Device?</h3>
              <p className="text-yellow-100 text-sm">
                Contact your teacher or administrator. Device changes require new approval and can only be done if the device is not already registered.
              </p>
            </Card>
          </div>
        ) : step === 'waiting' ? (
          /* Waiting for Approval State */
          <div className="space-y-6">
            <Card className="border-l-4 border-l-yellow-500 bg-yellow-500/10">
              <div className="flex items-start gap-4">
                <Clock className="w-12 h-12 text-yellow-400 flex-shrink-0 mt-1 animate-spin" />
                <div>
                  <h2 className="text-2xl font-bold text-yellow-300 mb-2">
                    Waiting for Admin Approval
                  </h2>
                  <p className="text-yellow-100 mb-4">
                    Your device registration request has been submitted. Your teacher will review and approve it shortly.
                  </p>
                  <div className="bg-yellow-500/20 border border-yellow-500/50 rounded-lg p-4 space-y-2">
                    <div className="flex justify-between">
                      <span className="text-yellow-300">Student ID:</span>
                      <span className="text-white font-bold">{currentUser?.id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-yellow-300">Device ID:</span>
                      <code className="bg-black/40 px-2 py-1 rounded text-xs text-yellow-100">
                        {currentDeviceId}
                      </code>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-yellow-300">Phone Number:</span>
                      <span className="text-white">{phoneNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-yellow-300">Status:</span>
                      <span className="text-yellow-400 font-bold">⏳ PENDING</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-yellow-300">Request ID:</span>
                      <code className="bg-black/40 px-2 py-1 rounded text-xs text-yellow-100">
                        {requestId}
                      </code>
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            <Card className="bg-blue-500/10 border border-blue-500/30">
              <h3 className="font-bold text-blue-300 mb-3">⏱️ What's Next?</h3>
              <ol className="space-y-2 text-sm text-blue-100 list-decimal list-inside">
                <li>
                  Admin reviews your device registration request
                </li>
                <li>
                  Admin approves your device on the approval dashboard
                </li>
                <li>
                  Your device gets permanently linked to your account
                </li>
                <li>
                  You can start scanning QR codes to mark attendance
                </li>
              </ol>
            </Card>

            <div className="text-center py-6">
              <button
                onClick={checkCurrentStatus}
                disabled={loading}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white font-bold rounded-lg transition"
              >
                {loading ? 'Checking...' : '🔄 Check Status'}
              </button>
            </div>
          </div>
        ) : (
          /* Request Registration State */
          <div className="space-y-6">
            <Card className="border-l-4 border-l-blue-500">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <Smartphone className="w-6 h-6" />
                Register Your Device
              </h2>

              <div className="space-y-4">
                <p className="text-gray-300">
                  Register your phone to mark attendance. This is a one-time setup. After approval, you'll use this same phone for all attendance marking.
                </p>

                {/* Phone Number Input */}
                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-2">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="e.g., 9876543210"
                    className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:border-blue-500 focus:outline-none"
                  />
                  <p className="text-xs text-gray-400 mt-1">
                    Your phone number helps identify your device
                  </p>
                </div>

                {/* Device Info */}
                <div className="bg-gray-700/50 p-4 rounded-lg border border-gray-600">
                  <h4 className="font-bold text-white mb-2">Device Information</h4>
                  <div className="space-y-1 text-sm text-gray-300">
                    <p>
                      <strong>Device ID:</strong>{' '}
                      <code className="bg-black/40 px-2 py-1 rounded text-xs">
                        {currentDeviceId}
                      </code>
                    </p>
                    <p className="text-xs text-gray-400 mt-2">
                      ℹ️ This ID uniquely identifies your phone. Keep it safe.
                    </p>
                  </div>
                </div>

                {/* Register Button */}
                <button
                  onClick={handleRequestDeviceRegistration}
                  disabled={loading || !phoneNumber}
                  className="w-full py-3 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 disabled:from-gray-600 disabled:to-gray-600 text-white font-bold rounded-lg transition flex items-center justify-center gap-2"
                >
                  <Smartphone className="w-5 h-5" />
                  {loading ? 'Requesting...' : 'Request Device Registration'}
                </button>
              </div>
            </Card>

            {/* How It Works */}
            <Card className="bg-green-500/10 border border-green-500/30">
              <h3 className="font-bold text-green-300 mb-3">✓ One-Time Setup Process</h3>
              <ol className="space-y-2 text-sm text-green-100 list-decimal list-inside">
                <li>
                  <strong>You Register:</strong> Submit your phone number and device ID
                </li>
                <li>
                  <strong>Admin Approves:</strong> Your teacher approves on the admin dashboard
                </li>
                <li>
                  <strong>Device Linked:</strong> Your phone is permanently linked to your account
                </li>
                <li>
                  <strong>Access Granted:</strong> You can now scan QR codes to mark attendance
                </li>
                <li>
                  <strong>Every Period:</strong> New QR code, same device, automatic verification
                </li>
              </ol>
            </Card>

            {/* Key Points */}
            <Card className="bg-purple-500/10 border border-purple-500/30">
              <h3 className="font-bold text-purple-300 mb-3">🔐 Important Points</h3>
              <ul className="space-y-2 text-sm text-purple-100">
                <li>
                  ✓ <strong>One Device Per Student:</strong> You can only register one phone
                </li>
                <li>
                  ✓ <strong>Permanent Link:</strong> No need for re-approval every period
                </li>
                <li>
                  ✓ <strong>Security Locked:</strong> Only your registered device can mark attendance
                </li>
                <li>
                  ✓ <strong>No Sharing:</strong> QR codes prevent sharing (auto-expire in 30 min)
                </li>
              </ul>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentDeviceRegistrationNew;
