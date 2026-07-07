import React, { useState, useEffect } from 'react';
import { AlertTriangle, Lock, Shield, Activity, UserX, BarChart3 } from 'lucide-react';
import Navbar from '../../components/Navbar';
import Card from '../../components/Card';
import { AdminMonitoring, EmergencyLock } from '../../utils/securityUtils';

const SecurityMonitoring = () => {
  const [fraudAlerts, setFraudAlerts] = useState(null);
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [lockedAccounts, setLockedAccounts] = useState([]);

  useEffect(() => {
    loadSecurityData();
    const interval = setInterval(loadSecurityData, 5000); // Refresh every 5 seconds
    return () => clearInterval(interval);
  }, []);

  const loadSecurityData = () => {
    const alerts = AdminMonitoring.getFraudAlerts();
    setFraudAlerts(alerts);
  };

  const handleUnlockAccount = (studentId) => {
    EmergencyLock.unlockAccount(studentId);
    loadSecurityData();
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'HIGH':
        return 'bg-red-500';
      case 'MEDIUM':
        return 'bg-yellow-500';
      case 'LOW':
        return 'bg-blue-500';
      default:
        return 'bg-gray-500';
    }
  };

  return (
    <div className="min-h-screen bg-gray-900">
      <Navbar title="Security Monitoring & Fraud Detection" />

      <div className="p-6 max-w-7xl mx-auto space-y-6">
        {/* Overall Security Status */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <div className="text-center">
              <Shield size={32} className="mx-auto text-green-400 mb-2" />
              <div className="text-lg font-bold text-white">All Systems</div>
              <div className="text-sm text-gray-400">Normal</div>
            </div>
          </Card>

          <Card>
            <div className="text-center">
              <AlertTriangle size={32} className="mx-auto text-yellow-400 mb-2" />
              <div className="text-2xl font-bold text-white">
                {fraudAlerts?.suspiciousActivities?.length || 0}
              </div>
              <div className="text-sm text-gray-400">Suspicious Activities</div>
            </div>
          </Card>

          <Card>
            <div className="text-center">
              <Lock size={32} className="mx-auto text-red-400 mb-2" />
              <div className="text-2xl font-bold text-white">
                {fraudAlerts?.lockedAccounts?.length || 0}
              </div>
              <div className="text-sm text-gray-400">Locked Accounts</div>
            </div>
          </Card>

          <Card>
            <div className="text-center">
              <Activity size={32} className="mx-auto text-blue-400 mb-2" />
              <div className="text-2xl font-bold text-white">
                {fraudAlerts?.failedAttempts?.length || 0}
              </div>
              <div className="text-sm text-gray-400">Failed Attempts</div>
            </div>
          </Card>
        </div>

        {/* Suspicious Activities Log */}
        {fraudAlerts?.suspiciousActivities && fraudAlerts.suspiciousActivities.length > 0 && (
          <Card>
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <AlertTriangle size={24} className="text-yellow-400" />
              Suspicious Activities
            </h3>

            <div className="space-y-3 max-h-96 overflow-y-auto">
              {fraudAlerts.suspiciousActivities.map((alert, idx) => (
                <div
                  key={idx}
                  className={`p-4 rounded-lg border-l-4 ${
                    getSeverityColor(alert.severity) === 'bg-red-500'
                      ? 'border-red-500 bg-red-500 bg-opacity-10'
                      : getSeverityColor(alert.severity) === 'bg-yellow-500'
                      ? 'border-yellow-500 bg-yellow-500 bg-opacity-10'
                      : 'border-blue-500 bg-blue-500 bg-opacity-10'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="font-bold text-white">{alert.type}</div>
                      <div className="text-sm text-gray-300 mt-1">{alert.message}</div>
                      <div className="text-xs text-gray-400 mt-2">
                        Student ID: {alert.studentId}
                      </div>
                      <div className="text-xs text-gray-400">
                        {new Date(alert.timestamp).toLocaleString()}
                      </div>
                    </div>
                    <div className={`px-3 py-1 rounded text-white text-xs font-bold ${getSeverityColor(alert.severity)}`}>
                      {alert.severity}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Attendance Anomalies */}
        {fraudAlerts?.attendanceAnomalies && fraudAlerts.attendanceAnomalies.length > 0 && (
          <Card>
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <BarChart3 size={24} className="text-orange-400" />
              Attendance Anomalies
            </h3>

            <div className="space-y-4">
              {fraudAlerts.attendanceAnomalies.map((anomaly, idx) => (
                <div
                  key={idx}
                  className="p-4 bg-orange-500 bg-opacity-10 border border-orange-500 rounded-lg"
                >
                  <div className="font-bold text-white mb-2">
                    ⚠️ Duplicate Attendance Detected
                  </div>
                  <div className="text-sm text-gray-300 mb-3">
                    Student {anomaly.studentId} marked attendance {anomaly.count} times today
                  </div>
                  <div className="space-y-2">
                    {anomaly.records.map((record, i) => (
                      <div key={i} className="text-xs text-gray-400 bg-black bg-opacity-20 p-2 rounded">
                        <div>Time: {new Date(record.timestamp).toLocaleTimeString()}</div>
                        <div>Device: {record.deviceId}</div>
                        <div>Method: {record.verificationMethod}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Locked Accounts */}
        {fraudAlerts?.lockedAccounts && fraudAlerts.lockedAccounts.length > 0 && (
          <Card>
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <UserX size={24} className="text-red-400" />
              Locked Accounts
            </h3>

            <div className="space-y-3">
              {fraudAlerts.lockedAccounts.map((locked, idx) => (
                <div
                  key={idx}
                  className="p-4 bg-red-500 bg-opacity-10 border border-red-500 rounded-lg flex items-start justify-between"
                >
                  <div className="flex-1">
                    <div className="font-bold text-white">Student ID: {locked.studentId}</div>
                    <div className="text-sm text-gray-300 mt-1">
                      Reason: {locked.reason}
                    </div>
                    <div className="text-xs text-gray-400 mt-2">
                      Locked by: {locked.lockedBy}
                    </div>
                    <div className="text-xs text-gray-400">
                      {new Date(locked.lockedAt).toLocaleString()}
                    </div>
                  </div>
                  <button
                    onClick={() => handleUnlockAccount(locked.studentId)}
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition text-sm"
                  >
                    Unlock
                  </button>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* No Alerts */}
        {fraudAlerts && 
          fraudAlerts.suspiciousActivities?.length === 0 &&
          fraudAlerts.attendanceAnomalies?.length === 0 &&
          fraudAlerts.lockedAccounts?.length === 0 && (
          <Card className="bg-green-500 bg-opacity-10 border border-green-500">
            <div className="text-center py-8">
              <Shield size={48} className="mx-auto text-green-400 mb-4" />
              <div className="text-xl font-bold text-green-400">All Systems Secure</div>
              <div className="text-gray-400 mt-2">No suspicious activities detected</div>
            </div>
          </Card>
        )}

        {/* Security Features Info */}
        <Card>
          <h3 className="text-xl font-bold text-white mb-4">Active Security Features</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-300">
            <div className="flex gap-2">
              <span className="text-green-400">✓</span>
              <div>
                <div className="font-medium text-white">Session Management</div>
                <div className="text-xs text-gray-400">15-minute inactivity timeout</div>
              </div>
            </div>
            <div className="flex gap-2">
              <span className="text-green-400">✓</span>
              <div>
                <div className="font-medium text-white">Rate Limiting</div>
                <div className="text-xs text-gray-400">Max 3 scans per minute</div>
              </div>
            </div>
            <div className="flex gap-2">
              <span className="text-green-400">✓</span>
              <div>
                <div className="font-medium text-white">Device Lock</div>
                <div className="text-xs text-gray-400">Phone fingerprint verification</div>
              </div>
            </div>
            <div className="flex gap-2">
              <span className="text-green-400">✓</span>
              <div>
                <div className="font-medium text-white">QR Code Security</div>
                <div className="text-xs text-gray-400">20-min expiration, checksums</div>
              </div>
            </div>
            <div className="flex gap-2">
              <span className="text-green-400">✓</span>
              <div>
                <div className="font-medium text-white">Biometric Verification</div>
                <div className="text-xs text-gray-400">Fingerprint/Face ID required</div>
              </div>
            </div>
            <div className="flex gap-2">
              <span className="text-green-400">✓</span>
              <div>
                <div className="font-medium text-white">Anomaly Detection</div>
                <div className="text-xs text-gray-400">Real-time suspicious pattern detection</div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default SecurityMonitoring;
