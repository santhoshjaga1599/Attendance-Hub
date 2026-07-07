import React, { useState, useEffect } from 'react';
import { QrCode, AlertCircle, Check, Lock, X } from 'lucide-react';
import QRCode from 'qrcode.react';
import { useAuth } from '../../context/AuthContext';
import Navbar from '../../components/Navbar';
import Card from '../../components/Card';
import Toast from '../../components/Toast';
import { 
  createSessionForPeriod, 
  closeSession, 
  getSessionAttendance 
} from '../../utils/attendanceFlow';

/**
 * Complete Teacher QR Generation System
 * Creates a new session for each period with automatic QR generation
 */
const TeacherQRGenerationNew = () => {
  const { currentUser } = useAuth();
  const [selectedPeriod, setSelectedPeriod] = useState('1');
  const [subject, setSubject] = useState('');
  const [currentSession, setCurrentSession] = useState(null);
  const [message, setMessage] = useState(null);
  const [messageType, setMessageType] = useState('');
  const [loading, setLoading] = useState(false);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [showQRCode, setShowQRCode] = useState(false);
  const [qrCodeRef, setQRCodeRef] = useState(null);
  const [sessionStartTime, setSessionStartTime] = useState(null);

  const periods = [
    { id: '1', name: 'Period 1', time: '9:00 - 10:00 AM' },
    { id: '2', name: 'Period 2', time: '10:00 - 11:00 AM' },
    { id: '3', name: 'Period 3', time: '11:00 - 12:00 PM' },
    { id: '4', name: 'Period 4', time: '12:00 - 1:00 PM' },
    { id: '5', name: 'Period 5', time: '1:00 - 2:00 PM' },
  ];

  const subjects = [
    'Machine Learning',
    'Database Management',
    'Artificial Intelligence',
    'Data Structures',
    'Web Development',
  ];

  const selectedPeriodData = periods.find(p => p.id === selectedPeriod);

  const handleGenerateQR = async () => {
    if (!subject) {
      setMessage('⚠️ Please select a subject before generating QR.');
      setMessageType('warning');
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const today = new Date().toISOString().split('T')[0];

      // Create a new session in Firebase
      const result = await createSessionForPeriod(
        currentUser?.id || 'staff001',
        currentUser?.name || 'Teacher',
        subject,
        parseInt(selectedPeriod),
        today
      );

      if (result.success) {
        const sessionData = {
          id: result.sessionId,
          qrContent: result.sessionId,
          subject,
          period: selectedPeriod,
          staffName: currentUser?.name || 'Teacher',
          createdAt: new Date(),
          status: 'active',
        };

        setCurrentSession(sessionData);
        setSessionStartTime(new Date().toLocaleTimeString('en-IN'));
        setShowQRCode(true);
        setMessage(`✅ ${result.message}`);
        setMessageType('success');

        // Fetch attendance records
        fetchSessionAttendance(result.sessionId);
      } else {
        setMessage(`❌ Error: ${result.error}`);
        setMessageType('error');
      }
    } catch (error) {
      console.error('Error generating QR:', error);
      setMessage(`❌ Error: ${error.message}`);
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const fetchSessionAttendance = async (sessionId) => {
    try {
      const result = await getSessionAttendance(sessionId);
      if (result.success) {
        setAttendanceRecords(result.records);
      }
    } catch (error) {
      console.error('Error fetching attendance:', error);
    }
  };

  const handleCloseSession = async () => {
    if (!currentSession) return;

    setLoading(true);

    try {
      const result = await closeSession(currentSession.id);

      if (result.success) {
        setMessage(`✅ ${result.message}`);
        setMessageType('success');
        setCurrentSession(null);
        setShowQRCode(false);
        setAttendanceRecords([]);
      } else {
        setMessage(`❌ Error: ${result.error}`);
        setMessageType('error');
      }
    } catch (error) {
      console.error('Error closing session:', error);
      setMessage(`❌ Error: ${error.message}`);
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const downloadQRCode = () => {
    if (qrCodeRef) {
      const link = document.createElement('a');
      link.href = qrCodeRef.toDataURL('image/png');
      link.download = `qr-${currentSession.subject}-period-${selectedPeriod}.png`;
      link.click();
    }
  };

  const printQRCode = () => {
    if (qrCodeRef) {
      const printWindow = window.open('', '', 'width=600,height=600');
      const qrImage = qrCodeRef.toDataURL('image/png');
      printWindow.document.write(`
        <html>
          <head>
            <title>QR Code - ${currentSession.subject} Period ${selectedPeriod}</title>
            <style>
              body { display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; background: white; }
              .container { text-align: center; }
              h2 { margin: 20px 0; font-family: Arial, sans-serif; }
              img { max-width: 90%; }
              p { font-family: Arial, sans-serif; color: #666; }
            </style>
          </head>
          <body>
            <div class="container">
              <h2>${currentSession.subject} - Period ${selectedPeriod}</h2>
              <img src="${qrImage}" />
              <p>Scan this code to mark attendance</p>
              <p>Time: ${sessionStartTime}</p>
            </div>
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.print();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <Navbar title="Generate QR Code Attendance" />

      <div className="p-6 max-w-6xl mx-auto space-y-6">
        {/* Message Toast */}
        {message && (
          <Toast
            message={message}
            type={messageType}
            onClose={() => setMessage(null)}
          />
        )}

        {/* Main Content */}
        {!showQRCode ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left: QR Generation Form */}
            <Card className="border-l-4 border-l-blue-500">
              <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                <QrCode className="w-6 h-6" />
                Generate QR Code
              </h2>

              <div className="space-y-6">
                {/* Period Selection */}
                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-2">
                    Select Period
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {periods.map(period => (
                      <button
                        key={period.id}
                        onClick={() => setSelectedPeriod(period.id)}
                        className={`p-3 rounded-lg text-center text-sm font-bold transition ${
                          selectedPeriod === period.id
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                        }`}
                      >
                        <div className="text-lg">{period.name}</div>
                        <div className="text-xs opacity-80">{period.time}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Subject Selection */}
                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-2">
                    Select Subject
                  </label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:border-blue-500 focus:outline-none"
                  >
                    <option value="">Choose a subject...</option>
                    {subjects.map(subj => (
                      <option key={subj} value={subj}>
                        {subj}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Generate Button */}
                <button
                  onClick={handleGenerateQR}
                  disabled={loading || !subject}
                  className="w-full py-3 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 disabled:from-gray-600 disabled:to-gray-600 text-white font-bold rounded-lg transition flex items-center justify-center gap-2"
                >
                  <QrCode className="w-5 h-5" />
                  {loading ? 'Generating...' : 'Generate New QR Code'}
                </button>

                {/* Instructions */}
                <Card className="bg-blue-500/10 border border-blue-500/30">
                  <h4 className="font-bold text-blue-300 mb-2">📋 Instructions</h4>
                  <ol className="text-sm text-blue-100 space-y-1 list-decimal list-inside">
                    <li>Select the current period</li>
                    <li>Choose the subject you're teaching</li>
                    <li>Click "Generate New QR Code"</li>
                    <li>Display the QR code to students</li>
                    <li>QR expires after 30 minutes automatically</li>
                    <li>Generate a new QR for each period</li>
                  </ol>
                </Card>
              </div>
            </Card>

            {/* Right: System Info */}
            <div className="space-y-6">
              <Card className="bg-green-500/10 border border-green-500/30">
                <h3 className="font-bold text-green-300 mb-3">✓ System Overview</h3>
                <ul className="text-sm text-green-100 space-y-2">
                  <li>📱 Each period gets a new QR code</li>
                  <li>🔒 Students must have registered device</li>
                  <li>⏰ QR auto-expires after 30 minutes</li>
                  <li>✓ Prevents duplicate attendance marking</li>
                  <li>🛡️ 4 layers of security checks</li>
                </ul>
              </Card>

              <Card className="bg-purple-500/10 border border-purple-500/30">
                <h3 className="font-bold text-purple-300 mb-3">🔐 Student Device Approval</h3>
                <p className="text-sm text-purple-100 mb-3">
                  Students register their phone ONE TIME. After admin approval, they can mark attendance every period using the same device.
                </p>
                <div className="space-y-1 text-xs text-purple-100">
                  <p>✓ Student phone linked → Admin approves</p>
                  <p>✓ Device ID saved in database</p>
                  <p>✓ Every attendance scan verifies the device</p>
                </div>
              </Card>

              <Card className="bg-yellow-500/10 border border-yellow-500/30">
                <h3 className="font-bold text-yellow-300 mb-3">📊 How QR Works</h3>
                <div className="text-sm text-yellow-100 space-y-2">
                  <p>
                    <strong>Session ID</strong> is encoded in QR<br/>
                    ↓<br/>
                    Student scans QR<br/>
                    ↓<br/>
                    System validates:<br/>
                    • Device is registered<br/>
                    • Session is active<br/>
                    • No duplicate entry<br/>
                    ↓<br/>
                    Attendance marked ✓
                  </p>
                </div>
              </Card>
            </div>
          </div>
        ) : (
          /* QR Code Display */
          <div className="space-y-6">
            {/* QR Display Card */}
            <Card className="border-2 border-green-500">
              <div className="flex flex-col lg:flex-row gap-6">
                {/* QR Code */}
                <div className="flex flex-col items-center justify-center flex-1">
                  <div className="bg-white p-6 rounded-xl">
                    <QRCode
                      ref={setQRCodeRef}
                      value={currentSession.qrContent}
                      size={300}
                      level="H"
                      includeMargin={true}
                    />
                  </div>
                  <p className="text-gray-300 text-sm mt-4 text-center">
                    Ask students to scan this QR code to mark attendance
                  </p>
                </div>

                {/* Session Info */}
                <div className="flex-1 space-y-4">
                  <div className="bg-green-500/20 border border-green-500 rounded-lg p-4">
                    <h3 className="font-bold text-green-300 mb-3">Session Active</h3>
                    <div className="space-y-2 text-sm text-green-100">
                      <p>
                        <strong>Subject:</strong> {currentSession.subject}
                      </p>
                      <p>
                        <strong>Period:</strong> {selectedPeriod} ({selectedPeriodData?.time})
                      </p>
                      <p>
                        <strong>Started:</strong> {sessionStartTime}
                      </p>
                      <p>
                        <strong>Session ID:</strong> <code className="bg-black/40 px-2 py-1 rounded text-xs">{currentSession.id}</code>
                      </p>
                      <p>
                        <strong>Status:</strong>{' '}
                        <span className="text-green-300 font-bold">🟢 ACTIVE</span>
                      </p>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="space-y-2">
                    <button
                      onClick={downloadQRCode}
                      className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition"
                    >
                      ⬇️ Download QR Code
                    </button>
                    <button
                      onClick={printQRCode}
                      className="w-full py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg transition"
                    >
                      🖨️ Print QR Code
                    </button>
                    <button
                      onClick={handleCloseSession}
                      disabled={loading}
                      className="w-full py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-600 text-white font-bold rounded-lg transition"
                    >
                      ⏹️ Close Session
                    </button>
                  </div>
                </div>
              </div>
            </Card>

            {/* Attendance Records */}
            {attendanceRecords.length > 0 && (
              <Card className="border-l-4 border-l-green-500">
                <h3 className="font-bold text-green-300 mb-4">
                  ✓ Attendance Marked ({attendanceRecords.length})
                </h3>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {attendanceRecords.map((record, index) => (
                    <div
                      key={record.docId}
                      className="p-3 bg-green-500/10 border border-green-500/30 rounded-lg text-sm"
                    >
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-bold text-green-300">
                            {index + 1}. {record.studentName} ({record.regNo})
                          </p>
                          <p className="text-xs text-gray-300">
                            {record.timeFormatted}
                          </p>
                        </div>
                        <Check className="w-4 h-4 text-green-400" />
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default TeacherQRGenerationNew;
