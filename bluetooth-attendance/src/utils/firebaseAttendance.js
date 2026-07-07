/**
 * Firebase Attendance Storage Utilities
 * Handles storing attendance records with comprehensive JSON structure
 */

import { db } from '../config/firebaseConfig';
import { collection, addDoc, query, where, getDocs } from 'firebase/firestore';

/**
 * Structure for complete attendance record to store in Firebase
 */
export const createAttendanceRecord = (
  studentId,
  studentName,
  qrCode,
  deviceInfo,
  biometricData,
  locationInfo = null
) => {
  const now = new Date();
  
  return {
    // Basic Info
    studentId,
    studentName,
    status: 'present',
    
    // DateTime
    timestamp: now.toISOString(),
    date: now.toLocaleDateString('en-IN'),
    time: now.toLocaleTimeString('en-IN'),
    dateObj: now,
    
    // QR Code Info
    qrCodeId: qrCode?.id,
    qrCodePeriod: qrCode?.period,
    qrCodeTeacher: qrCode?.teacherName,
    qrCodeVerified: true,
    
    // Device Information
    device: {
      deviceId: deviceInfo?.deviceId,
      deviceName: deviceInfo?.deviceName,
      platform: deviceInfo?.platform,
      screen: deviceInfo?.screen,
      timezone: deviceInfo?.timezone,
      userAgent: deviceInfo?.userAgent,
    },
    
    // Biometric Verification
    biometric: {
      type: biometricData?.biometric?.type || 'none',
      method: biometricData?.biometric?.method,
      verified: biometricData?.biometric?.verified === true,
      verifiedAt: biometricData?.biometric?.timestamp,
    },
    
    // PIN Verification
    pinVerified: true,
    
    // Location (if available)
    location: locationInfo ? {
      latitude: locationInfo.latitude,
      longitude: locationInfo.longitude,
      accuracy: locationInfo.accuracy,
      capturedAt: locationInfo.capturedAt,
      geofenceVerified: true,
    } : null,
    
    // Security Metadata
    security: {
      sessionId: generateSessionId(),
      securityLevel: 'CRITICAL',
      verificationMethods: ['QR', 'PIN', 'BIOMETRIC', 'DEVICE_ID'],
      allChecksPassed: true,
      accountLocked: false,
      suspiciousActivity: false,
    },
    
    // Metadata
    version: '1.0',
    dataFormat: 'JSON',
  };
};

/**
 * Save attendance record to Firebase Firestore
 */
export const saveAttendanceToFirebase = async (attendanceRecord) => {
  try {
    const attendanceRef = collection(db, 'attendanceRecords');
    const docRef = await addDoc(attendanceRef, attendanceRecord);
    
    console.log('✅ Attendance saved to Firebase:', docRef.id);
    return {
      success: true,
      docId: docRef.id,
      record: attendanceRecord,
    };
  } catch (error) {
    console.error('❌ Error saving attendance to Firebase:', error);
    throw new Error('Failed to save attendance: ' + error.message);
  }
};

/**
 * Get student's attendance records from Firebase
 */
export const getStudentAttendanceFromFirebase = async (studentId) => {
  try {
    const attendanceRef = collection(db, 'attendanceRecords');
    const q = query(attendanceRef, where('studentId', '==', studentId));
    const querySnapshot = await getDocs(q);
    
    const records = [];
    querySnapshot.forEach(doc => {
      records.push({
        id: doc.id,
        ...doc.data(),
      });
    });
    
    return records;
  } catch (error) {
    console.error('❌ Error fetching attendance from Firebase:', error);
    return [];
  }
};

/**
 * Get today's attendance for a student
 */
export const getTodayAttendanceFromFirebase = async (studentId) => {
  try {
    const today = new Date().toLocaleDateString('en-IN');
    const allRecords = await getStudentAttendanceFromFirebase(studentId);
    
    return allRecords.filter(record => record.date === today);
  } catch (error) {
    console.error('❌ Error fetching today\'s attendance:', error);
    return [];
  }
};

/**
 * Generate unique session ID
 */
const generateSessionId = () => {
  return `SESSION_${Date.now()}_${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
};

/**
 * Format attendance record for display
 */
export const formatAttendanceRecord = (record) => {
  return {
    id: record.id,
    studentName: record.studentName,
    date: record.date,
    time: record.time,
    status: record.status,
    device: record.device?.deviceName,
    biometric: record.biometric?.type,
    location: record.location ? '✓' : '✗',
  };
};
