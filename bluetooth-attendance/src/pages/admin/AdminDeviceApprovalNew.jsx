import React, { useState, useEffect } from 'react';
import { CheckCircle, Clock, AlertCircle, Smartphone } from 'lucide-react';
import Navbar from '../../components/Navbar';
import Card from '../../components/Card';
import Toast from '../../components/Toast';
import { 
  approveDeviceRequest, 
  verifyDeviceRegistration 
} from '../../utils/attendanceFlow';
import { collection, query, where, getDocs, doc } from 'firebase/firestore';
import { db } from '../../config/firebaseConfig';

/**
 * Admin Device Approval Dashboard
 * Handles one-time device registration approval for students
 */
const AdminDeviceApproval = () => {
  const [pendingRequests, setPendingRequests] = useState([]);
  const [approvedDevices, setApprovedDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);
  const [messageType, setMessageType] = useState('');
  const [activeTab, setActiveTab] = useState('pending');

  useEffect(() => {
    loadDeviceRequests();
  }, []);

  const loadDeviceRequests = async () => {
    setLoading(true);
    try {
      // Get pending requests
      const pendingQuery = query(
        collection(db, 'deviceRequests'),
        where('status', '==', 'pending')
      );
      const pendingSnapshot = await getDocs(pendingQuery);
      const pending = pendingSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        requestedAtFormatted: doc.data().requestedAt 
          ? new Date(doc.data().requestedAt.toDate()).toLocaleString('en-IN')
          : 'N/A',
      }));

      // Get approved requests
      const approvedQuery = query(
        collection(db, 'deviceRequests'),
        where('status', '==', 'approved')
      );
      const approvedSnapshot = await getDocs(approvedQuery);
      const approved = approvedSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        approvedAtFormatted: doc.data().approvedAt 
          ? new Date(doc.data().approvedAt.toDate()).toLocaleString('en-IN')
          : 'N/A',
      }));

      setPendingRequests(pending);
      setApprovedDevices(approved);
    } catch (error) {
      console.error('Error loading device requests:', error);
      setMessage(`❌ Error: ${error.message}`);
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const handleApproveDevice = async (requestId, studentId, adminId = 'admin001') => {
    try {
      const result = await approveDeviceRequest(requestId, adminId);

      if (result.success) {
        setMessage(`✅ ${result.message}`);
        setMessageType('success');
        loadDeviceRequests(); // Reload after approval
      } else {
        setMessage(`❌ Error: ${result.error}`);
        setMessageType('error');
      }
    } catch (error) {
      console.error('Error approving device:', error);
      setMessage(`❌ Error: ${error.message}`);
      setMessageType('error');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <Navbar title="Admin Device Approval" />

      <div className="p-6 max-w-6xl mx-auto space-y-6">
        {/* Message Toast */}
        {message && (
          <Toast
            message={message}
            type={messageType}
            onClose={() => setMessage(null)}
          />
        )}

        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border-l-4 border-l-yellow-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-yellow-300 text-sm font-semibold">Pending Approvals</p>
                <p className="text-4xl font-bold text-yellow-400">{pendingRequests.length}</p>
              </div>
              <AlertCircle className="w-12 h-12 text-yellow-300 opacity-50" />
            </div>
          </Card>

          <Card className="border-l-4 border-l-green-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-300 text-sm font-semibold">Approved Devices</p>
                <p className="text-4xl font-bold text-green-400">{approvedDevices.length}</p>
              </div>
              <CheckCircle className="w-12 h-12 text-green-300 opacity-50" />
            </div>
          </Card>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-gray-700">
          <button
            onClick={() => setActiveTab('pending')}
            className={`px-6 py-3 font-bold transition border-b-2 ${
              activeTab === 'pending'
                ? 'text-yellow-400 border-yellow-400'
                : 'text-gray-400 border-transparent hover:text-gray-300'
            }`}
          >
            Pending Requests ({pendingRequests.length})
          </button>
          <button
            onClick={() => setActiveTab('approved')}
            className={`px-6 py-3 font-bold transition border-b-2 ${
              activeTab === 'approved'
                ? 'text-green-400 border-green-400'
                : 'text-gray-400 border-transparent hover:text-gray-300'
            }`}
          >
            Approved Devices ({approvedDevices.length})
          </button>
        </div>

        {/* Content */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin inline-block w-8 h-8 border-4 border-blue-400 border-t-transparent rounded-full"></div>
            <p className="text-gray-400 mt-4">Loading device requests...</p>
          </div>
        ) : activeTab === 'pending' ? (
          <div className="space-y-4">
            {pendingRequests.length === 0 ? (
              <Card className="text-center py-12 bg-gray-800/50">
                <p className="text-gray-400">No pending device requests</p>
              </Card>
            ) : (
              pendingRequests.map(request => (
                <Card
                  key={request.id}
                  className="border-l-4 border-l-yellow-500 hover:bg-opacity-80 transition"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 items-center">
                    <div className="lg:col-span-2">
                      <h3 className="font-bold text-white text-lg">
                        <Smartphone className="w-5 h-5 inline mr-2" />
                        {request.studentName}
                      </h3>
                      <p className="text-gray-400 text-sm">
                        Student ID: {request.studentId}
                      </p>
                      <p className="text-gray-400 text-sm">
                        Phone: {request.phoneNumber}
                      </p>
                      <p className="text-gray-400 text-sm">
                        Device ID: <code className="bg-black/40 px-2 py-1 rounded text-xs">
                          {request.deviceId}
                        </code>
                      </p>
                    </div>

                    <div>
                      <Clock className="w-5 h-5 text-yellow-400 inline mr-2" />
                      <p className="text-yellow-300 text-sm">
                        {request.requestedAtFormatted}
                      </p>
                      <p className="text-yellow-200 text-xs mt-1">
                        ⏳ Awaiting approval
                      </p>
                    </div>

                    <div>
                      <button
                        onClick={() =>
                          handleApproveDevice(request.id, request.studentId)
                        }
                        className="w-full py-2 px-4 bg-gradient-to-r from-green-600 to-green-500 hover:from-green-700 hover:to-green-600 text-white font-bold rounded-lg transition"
                      >
                        ✓ Approve
                      </button>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {approvedDevices.length === 0 ? (
              <Card className="text-center py-12 bg-gray-800/50">
                <p className="text-gray-400">No approved devices yet</p>
              </Card>
            ) : (
              approvedDevices.map(device => (
                <Card
                  key={device.id}
                  className="border-l-4 border-l-green-500"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 items-center">
                    <div className="lg:col-span-2">
                      <h3 className="font-bold text-white text-lg flex items-center gap-2">
                        <CheckCircle className="w-5 h-5 text-green-400" />
                        {device.studentName}
                      </h3>
                      <p className="text-gray-400 text-sm">
                        Student ID: {device.studentId}
                      </p>
                      <p className="text-gray-400 text-sm">
                        Phone: {device.phoneNumber}
                      </p>
                      <p className="text-gray-400 text-sm">
                        Device ID: <code className="bg-black/40 px-2 py-1 rounded text-xs">
                          {device.deviceId}
                        </code>
                      </p>
                    </div>

                    <div>
                      <CheckCircle className="w-5 h-5 text-green-400 inline mr-2" />
                      <p className="text-green-300 text-sm">
                        {device.approvedAtFormatted}
                      </p>
                      <p className="text-green-200 text-xs mt-1">
                        ✓ Approved
                      </p>
                    </div>

                    <div>
                      <div className="bg-green-500/20 border border-green-500/50 rounded-lg p-3 text-center">
                        <p className="text-green-300 text-xs font-bold">ACTIVE</p>
                        <p className="text-green-200 text-xs mt-1">
                          Can mark attendance
                        </p>
                      </div>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        )}

        {/* Information Card */}
        <Card className="bg-blue-500/10 border border-blue-500/30">
          <h3 className="font-bold text-blue-300 mb-3">ℹ️ How Device Approval Works</h3>
          <ol className="space-y-2 text-sm text-blue-100 list-decimal list-inside">
            <li>
              <strong>Student Registration:</strong> Student requests to register their phone
            </li>
            <li>
              <strong>Device Request:</strong> Device ID is captured and sent for approval
            </li>
            <li>
              <strong>Admin Approval:</strong> You approve the device registration here (only once)
            </li>
            <li>
              <strong>Permanent Link:</strong> Device is permanently linked to the student
            </li>
            <li>
              <strong>Period Attendance:</strong> Student can mark attendance every period with same device
            </li>
            <li>
              <strong>Device Lock:</strong> No other phone can mark attendance for this student
            </li>
          </ol>
        </Card>
      </div>
    </div>
  );
};

export default AdminDeviceApproval;
