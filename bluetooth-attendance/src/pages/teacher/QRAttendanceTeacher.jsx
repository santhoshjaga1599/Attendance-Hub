import React, { useState } from 'react';
import Navbar from '../../components/Navbar';
import Card from '../../components/Card';
import QRCodeGenerator from '../../components/QRCodeGenerator';
import { requestStudentLocation, getMockClassroomLocation } from '../../utils/locationUtils';

const QRAttendanceTeacher = () => {
  const [selectedPeriod, setSelectedPeriod] = useState('1');
  const [className] = useState('Class A');
  const [classroomLocation, setClassroomLocation] = useState(null);
  const [locationMessage, setLocationMessage] = useState(null);
  const [locationLoading, setLocationLoading] = useState(false);

  const periods = [
    { id: '1', name: 'Period 1', time: '9:00 - 10:00 AM' },
    { id: '2', name: 'Period 2', time: '10:00 - 11:00 AM' },
    { id: '3', name: 'Period 3', time: '11:00 - 12:00 PM' },
    { id: '4', name: 'Period 4', time: '12:00 - 1:00 PM' },
    { id: '5', name: 'Period 5', time: '1:00 - 2:00 PM' },
  ];

  const selectedPeriodData = periods.find(p => p.id === selectedPeriod);

  // Capture classroom location using GPS
  const handleCaptureLocation = async () => {
    setLocationLoading(true);
    setLocationMessage(null);
    
    try {
      const location = await requestStudentLocation();
      setClassroomLocation({
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy,
        name: className,
        capturedAt: location.timestamp
      });
      setLocationMessage({
        type: 'success',
        text: `✓ Classroom location captured (${location.accuracy.toFixed(0)}m accuracy)`
      });
    } catch (error) {
      // Fallback to mock location for testing
      const mockLocation = getMockClassroomLocation();
      setClassroomLocation(mockLocation);
      setLocationMessage({
        type: 'warning',
        text: `⚠ Using test location (GPS unavailable). In production, enable location permission.`
      });
    } finally {
      setLocationLoading(false);
    }
  };

  const handleUseCurrentLocation = () => {
    const mockLocation = getMockClassroomLocation();
    setClassroomLocation(mockLocation);
    setLocationMessage({
      type: 'info',
      text: '📍 Using test classroom location. For production, capture real GPS location above.'
    });
  };

  return (
    <div className="min-h-screen bg-gray-900">
      <Navbar title="Generate QR Code Attendance" />

      <div className="p-6 max-w-6xl mx-auto">
        {/* Instructions Card */}
        <Card className="mb-6 bg-blue-500 bg-opacity-10 border border-blue-500">
          <div className="flex gap-3">
            <div className="text-4xl">📱</div>
            <div>
              <h3 className="font-bold text-white mb-2">How to Use QR Code Attendance</h3>
              <ol className="text-gray-300 text-sm space-y-1 list-decimal list-inside">
                <li>Select the time period below</li>
                <li>Click "Generate New QR Code"</li>
                <li>Display the QR code on your screen or print it</li>
                <li>Students scan it to mark attendance</li>
                <li>QR code automatically expires after the period ends</li>
              </ol>
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Period Selection */}
          <div className="lg:col-span-1">
            <Card>
              <h3 className="font-bold text-white mb-4">Select Period</h3>
              <div className="space-y-3">
                {periods.map(period => (
                  <button
                    key={period.id}
                    onClick={() => setSelectedPeriod(period.id)}
                    className={`w-full p-3 rounded-lg text-left transition ${
                      selectedPeriod === period.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                    }`}
                  >
                    <div className="font-medium">{period.name}</div>
                    <div className="text-xs">{period.time}</div>
                  </button>
                ))}
              </div>
            </Card>

            {/* Stats */}
            <Card className="mt-6">
              <h3 className="font-bold text-white mb-4">Today's Stats</h3>
              <div className="space-y-3">
                <div>
                  <div className="text-gray-400 text-sm">Period</div>
                  <div className="text-2xl font-bold text-white">{selectedPeriodData?.name}</div>
                </div>
                <div>
                  <div className="text-gray-400 text-sm">Class</div>
                  <div className="text-lg font-bold text-white">{className}</div>
                </div>
                <div>
                  <div className="text-gray-400 text-sm">Date</div>
                  <div className="text-lg font-bold text-white">{new Date().toLocaleDateString()}</div>
                </div>
              </div>
            </Card>

            {/* Location Setup */}
            <Card className="mt-6 bg-purple-500 bg-opacity-10 border border-purple-500">
              <h3 className="font-bold text-white mb-4">📍 Classroom Location</h3>
              <div className="space-y-3">
                {classroomLocation ? (
                  <div className="bg-gray-800 p-3 rounded border border-green-500 border-opacity-30">
                    <div className="text-green-400 text-sm font-medium mb-1">✓ Location Set</div>
                    <div className="text-xs text-gray-300">
                      <div>{classroomLocation.name}</div>
                      <div className="text-gray-400">{classroomLocation.latitude.toFixed(4)}, {classroomLocation.longitude.toFixed(4)}</div>
                      {classroomLocation.accuracy && (
                        <div className="text-gray-500 text-xs">Accuracy: {classroomLocation.accuracy.toFixed(0)}m</div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-gray-400 text-sm">No location set. Students can mark from anywhere!</div>
                )}
                
                <button
                  onClick={handleCaptureLocation}
                  disabled={locationLoading}
                  className="w-full px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded text-sm font-medium transition disabled:opacity-50"
                >
                  {locationLoading ? '⏳ Capturing...' : '📡 Capture GPS Location'}
                </button>
                
                <button
                  onClick={handleUseCurrentLocation}
                  className="w-full px-3 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded text-sm font-medium transition"
                >
                  Use Test Location
                </button>

                {locationMessage && (
                  <div className={`text-xs p-2 rounded ${
                    locationMessage.type === 'success' ? 'bg-green-500 bg-opacity-20 text-green-300' :
                    locationMessage.type === 'warning' ? 'bg-yellow-500 bg-opacity-20 text-yellow-300' :
                    'bg-blue-500 bg-opacity-20 text-blue-300'
                  }`}>
                    {locationMessage.text}
                  </div>
                )}
              </div>
            </Card>
          </div>

          {/* Right Column - QR Generator */}
          <div className="lg:col-span-2">
            <QRCodeGenerator
              classId="CLASS_A_001"
              className={className}
              period={selectedPeriod}
              classroomLocation={classroomLocation}
            />
          </div>
        </div>

        {/* Security Features Info */}
        <Card className="mt-6">
          <h3 className="font-bold text-white mb-4">Student Security Features</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-300">
            <div className="flex gap-2">
              <span className="text-green-400 font-bold">✓</span>
              <div>
                <div className="font-medium text-white">QR Code Verification</div>
                <div className="text-xs text-gray-400">Each QR code is unique</div>
              </div>
            </div>
            <div className="flex gap-2">
              <span className="text-green-400 font-bold">✓</span>
              <div>
                <div className="font-medium text-white">PIN Protection</div>
                <div className="text-xs text-gray-400">4-digit PIN required</div>
              </div>
            </div>
            <div className="flex gap-2">
              <span className="text-green-400 font-bold">✓</span>
              <div>
                <div className="font-medium text-white">Biometric Auth</div>
                <div className="text-xs text-gray-400">Fingerprint/Face ID</div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default QRAttendanceTeacher;
