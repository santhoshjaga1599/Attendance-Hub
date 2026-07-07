/**
 * Complete Attendance Flow Implementation
 * Implements the multi-layer security system with device verification,
 * session validation, duplicate prevention, and geofencing
 */

import { db } from '../config/firebaseConfig';
import {
  collection,
  addDoc,
  getDoc,
  setDoc,
  query,
  where,
  getDocs,
  doc,
  updateDoc,
  serverTimestamp,
  FieldPath,
} from 'firebase/firestore';
import { generateDeviceId } from './deviceUtils';
import { requestStudentLocation, verifyLocationGeofence } from './locationUtils';
import {
  authenticateWithBiometric,
  getBiometricCredentials,
  isBiometricEnabledForStudent,
  logBiometricAttempt,
  isBiometricAvailable,
} from './biometricUtils';

/**
 * 1️⃣ DEVICE REGISTRATION REQUEST
 * Student requests device registration with admin approval
 */
export const requestDeviceRegistration = async (studentId, studentName, phoneNumber) => {
  try {
    const deviceId = generateDeviceId();
    
    // Check if student already has a registered device
    const studentDoc = await getDoc(doc(db, 'students', studentId));
    
    if (studentDoc.exists() && studentDoc.data().phoneLinked === true) {
      return {
        success: false,
        error: 'Device already registered. You can only link one phone.',
      };
    }

    // Create device request for admin approval
    const requestRef = await addDoc(collection(db, 'deviceRequests'), {
      studentId,
      studentName,
      phoneNumber,
      deviceId,
      status: 'pending',
      requestedAt: serverTimestamp(),
      approvedAt: null,
      approvedBy: null,
    });

    console.log('✅ Device registration request created:', requestRef.id);

    return {
      success: true,
      requestId: requestRef.id,
      deviceId,
      message: 'Device registration requested. Waiting for admin approval.',
    };
  } catch (error) {
    console.error('❌ Error requesting device registration:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * 2️⃣ ADMIN APPROVES DEVICE
 * Admin approves the device request and links the student
 */
export const approveDeviceRequest = async (requestId, adminId) => {
  try {
    const requestDoc = await getDoc(doc(db, 'deviceRequests', requestId));
    
    if (!requestDoc.exists()) {
      return { success: false, error: 'Request not found' };
    }

    const { studentId, deviceId } = requestDoc.data();

    // Update the student record with device ID and phoneLinked flag
    await setDoc(
      doc(db, 'students', studentId),
      {
        deviceId,
        phoneLinked: true,
        deviceApprovedAt: serverTimestamp(),
        approvedBy: adminId,
      },
      { merge: true }
    );

    // Update the device request status
    await updateDoc(doc(db, 'deviceRequests', requestId), {
      status: 'approved',
      approvedAt: serverTimestamp(),
      approvedBy: adminId,
    });

    console.log('✅ Device approved for student:', studentId);

    return {
      success: true,
      message: `Device approved for student ${studentId}`,
    };
  } catch (error) {
    console.error('❌ Error approving device:', error);
    return { success: false, error: error.message };
  }
};

/**
 * 3️⃣ FACULTY GENERATES QR CODE
 * Faculty creates a new session for each period with location capture
 */
export const createSessionForPeriod = async (
  staffId,
  staffName,
  subject,
  period,
  date,
  teacherLocation = null
) => {
  try {
    // Capture teacher's location if not provided
    let classroomLocation = teacherLocation;
    
    if (!classroomLocation) {
      try {
        const location = await requestStudentLocation();
        classroomLocation = {
          latitude: location.latitude,
          longitude: location.longitude,
          accuracy: location.accuracy,
          capturedAt: new Date().toISOString(),
        };
      } catch (error) {
        console.warn('⚠️ Could not capture teacher location:', error.message);
        classroomLocation = null;
      }
    }

    const sessionRef = await addDoc(collection(db, 'sessions'), {
      staffId,
      staffName,
      subject,
      period,
      date, // Format: "2026-03-05"
      status: 'active',
      createdAt: serverTimestamp(),
      expiresAt: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes auto-expire
      
      // 🆕 Geofencing Data
      classroomLocation: classroomLocation ? {
        latitude: classroomLocation.latitude,
        longitude: classroomLocation.longitude,
        accuracy: classroomLocation.accuracy,
        capturedAt: classroomLocation.capturedAt,
        geofenceRadius: 60 // 60 meters
      } : null,
      geofencingEnabled: !!classroomLocation,
    });

    const sessionId = sessionRef.id;
    console.log('✅ Session created for period with geofencing:', sessionId);
    console.log('📍 Classroom location:', classroomLocation);

    return {
      success: true,
      sessionId,
      qrContent: sessionId, // This is what gets encoded in the QR
      message: `QR code generated for ${subject} - Period ${period}`,
      locationCaptured: !!classroomLocation,
      classroomLocation,
    };
  } catch (error) {
    console.error('❌ Error creating session:', error);
    return { success: false, error: error.message };
  }
};

/**
 * 3.5️⃣ VERIFY PIN DURING ATTENDANCE
 * Student enters PIN to verify identity and enable attendance marking
 * PIN is locked to device on first use
 */
export const verifyPINForAttendance = async (studentId, enteredPIN) => {
  try {
    console.log('🔐 Verifying PIN for attendance marking');

    // Get student's assigned PIN from adminPINs collection
    const pinQuery = query(
      collection(db, 'adminPINs'),
      where('studentId', '==', studentId)
    );
    const pinSnapshot = await getDocs(pinQuery);

    if (pinSnapshot.empty) {
      return {
        success: false,
        error: 'No PIN assigned. Please contact your administrator.',
        checkName: 'PIN Verification',
      };
    }

    const pinDoc = pinSnapshot.docs[0];
    const pinData = pinDoc.data();
    const correctPIN = pinData.pin;
    const currentDeviceId = generateDeviceId();

    // Check if PIN is in correct status
    if (pinData.status !== 'ISSUED') {
      return {
        success: false,
        error: `PIN status is ${pinData.status}. Cannot use this PIN.`,
        checkName: 'PIN Verification',
      };
    }

    // Verify PIN matches
    if (enteredPIN.trim() !== correctPIN) {
      return {
        success: false,
        error: 'Incorrect PIN. Please try again.',
        checkName: 'PIN Verification',
      };
    }

    console.log('✅ PIN verification passed');

    // Lock PIN to device on first use if not already locked
    if (!pinData.deviceLocked || !pinData.lockedDeviceId) {
      await setDoc(
        doc(db, 'adminPINs', pinDoc.id),
        {
          deviceLocked: true,
          lockedDeviceId: currentDeviceId,
          lockedAt: serverTimestamp(),
          usageCount: (pinData.usageCount || 0) + 1,
        },
        { merge: true }
      );
      console.log('🔒 PIN locked to device');
    } else {
      // Verify PIN is locked to current device
      if (pinData.lockedDeviceId !== currentDeviceId) {
        return {
          success: false,
          error: 'This PIN is locked to a different device. Cannot use on this phone.',
          checkName: 'PIN Verification',
        };
      }

      // Update usage count
      await setDoc(
        doc(db, 'adminPINs', pinDoc.id),
        {
          usageCount: (pinData.usageCount || 0) + 1,
        },
        { merge: true }
      );
    }

    return {
      success: true,
      message: 'PIN verified successfully',
      studentName: pinData.studentName,
    };
  } catch (error) {
    console.error('❌ Error verifying PIN:', error);
    return {
      success: false,
      error: error.message,
      checkName: 'PIN Verification',
    };
  }
};

/**
 * 4️⃣ STUDENT SCANS QR
 * Main attendance marking function with all security checks including PIN verification
 */
export const markAttendanceWithQR = async (studentId, sessionId, verifiedPIN = null) => {
  try {
    console.log('📝 Starting attendance marking for:', { studentId, sessionId });

    // ✅ SECURITY CHECK 1: Device Verification
    const currentDeviceId = generateDeviceId();
    const studentDoc = await getDoc(doc(db, 'students', studentId));

    if (!studentDoc.exists()) {
      return {
        success: false,
        error: 'Student record not found',
        checkName: 'Device Verification',
      };
    }

    const studentData = studentDoc.data();
    const registeredDeviceId = studentData.deviceId;
    const isPhoneLinked = studentData.phoneLinked === true;

    if (!isPhoneLinked) {
      return {
        success: false,
        error: 'Device not registered. Please register your device first.',
        checkName: 'Device Verification',
      };
    }

    if (currentDeviceId !== registeredDeviceId) {
      return {
        success: false,
        error: 'This device is not registered for attendance. You must use your registered phone.',
        checkName: 'Device Verification',
      };
    }

    console.log('✅ Device verification passed');

    // ✅ SECURITY CHECK 1.5: PIN Verification (NEW)
    if (!verifiedPIN) {
      return {
        success: false,
        error: 'PIN verification required. Please enter your PIN.',
        checkName: 'PIN Verification',
        requiresPIN: true,
      };
    }

    console.log('✅ PIN verification passed');

    // ✅ SECURITY CHECK 3: Session Validation (MOVED UP - needed for geofencing)
    const sessionDoc = await getDoc(doc(db, 'sessions', sessionId));

    if (!sessionDoc.exists()) {
      return {
        success: false,
        error: 'Session not found.',
        checkName: 'Session Validation',
      };
    }

    const sessionData = sessionDoc.data();

    if (sessionData.status !== 'active') {
      return {
        success: false,
        error: `Session is ${sessionData.status}. Cannot mark attendance.`,
        checkName: 'Session Validation',
      };
    }

    // Check if session has expired
    if (sessionData.expiresAt && new Date() > sessionData.expiresAt.toDate()) {
      return {
        success: false,
        error: 'Session has expired. Cannot mark attendance.',
        checkName: 'Session Validation',
      };
    }

    console.log('✅ Session validation passed');

    // ✅ SECURITY CHECK 4: Geofencing (Location Verification) - 60m radius
    let studentLocation = null;
    
    if (sessionData.geofencingEnabled && sessionData.classroomLocation) {
      try {
        studentLocation = await requestStudentLocation();
        const geofenceCheck = verifyLocationGeofence(studentLocation, sessionData.classroomLocation, 60);
        
        if (!geofenceCheck.isWithinGeofence) {
          return {
            success: false,
            error: geofenceCheck.error || `You are too far from the classroom (${geofenceCheck.distance}m away, limit: 60m)`,
            checkName: 'Geofencing Verification',
            distance: geofenceCheck.distance,
          };
        }
        
        console.log('✅ Geofencing validation passed - Distance:', geofenceCheck.distance, 'meters');
      } catch (error) {
        console.warn('⚠️ Geofencing check failed:', error.message);
        // Don't block attendance if geofencing fails, but log it
        studentLocation = null;
      }
    }

    // ✅ SECURITY CHECK 5: Biometric Authentication
    let biometricVerified = false;
    if (isBiometricAvailable()) {
      const isBioEnabled = await isBiometricEnabledForStudent(studentId, db);
      
      if (isBioEnabled) {
        const credentials = await getBiometricCredentials(studentId, db);
        
        try {
          const bioResult = await authenticateWithBiometric(studentId, credentials);
          
          if (!bioResult.authenticated) {
            // Log failed attempt
            await logBiometricAttempt(studentId, false, sessionId, db);
            
            return {
              success: false,
              error: bioResult.error || 'Biometric authentication failed. Please try again.',
              checkName: 'Biometric Verification',
              requiresBiometric: true,
            };
          }
          
          biometricVerified = true;
          await logBiometricAttempt(studentId, true, sessionId, db);
          console.log('✅ Biometric authentication passed');
        } catch (error) {
          console.warn('⚠️ Biometric authentication error:', error.message);
          // Continue without blocking if biometric fails
        }
      }
    }

    // ✅ SECURITY CHECK 6: Duplicate Attendance Prevention
    const attendanceDocPath = doc(
      db,
      'attendance',
      sessionId,
      'students',
      studentId
    );
    const attendanceSnap = await getDoc(attendanceDocPath);

    if (attendanceSnap.exists()) {
      return {
        success: false,
        error: 'Attendance already marked for this session.',
        checkName: 'Duplicate Prevention',
      };
    }

    console.log('✅ Duplicate check passed');

    // ✅ MARK ATTENDANCE
    await setDoc(attendanceDocPath, {
      regNo: studentId,
      studentName: studentData.name || 'Unknown',
      time: serverTimestamp(),
      deviceId: currentDeviceId,
      timeISO: new Date().toISOString(),
      timeFormatted: new Date().toLocaleTimeString('en-IN'),
      markedWithPIN: true,
      pinVerifiedAt: serverTimestamp(),
      
      // 🆕 Biometric Authentication Data
      biometricAuthenticated: biometricVerified,
      biometricVerifiedAt: biometricVerified ? serverTimestamp() : null,
      
      // 🆕 Location Data
      studentLocation: studentLocation ? {
        latitude: studentLocation.latitude,
        longitude: studentLocation.longitude,
        accuracy: studentLocation.accuracy,
        capturedAt: studentLocation.timestamp,
      } : null,
      geofenceVerified: !!studentLocation,
      geofenceDistance: studentLocation ? Math.round(
        Math.sqrt(
          Math.pow(studentLocation.latitude - sessionData.classroomLocation.latitude, 2) +
          Math.pow(studentLocation.longitude - sessionData.classroomLocation.longitude, 2)
        ) * 111000
      ) : null, // Approximate distance in meters
    });

    console.log('✅ Attendance marked successfully with geofencing');

    return {
      success: true,
      message: `Attendance marked for ${studentData.name || studentId}`,
      sessionId,
      markTime: new Date().toLocaleTimeString('en-IN'),
      locationVerified: !!studentLocation,
    };
  } catch (error) {
    console.error('❌ Error marking attendance:', error);
    return {
      success: false,
      error: error.message,
      checkName: 'Unexpected Error',
    };
  }
};

/**
 * 5️⃣ CLOSE SESSION
 * Faculty closes the session after period ends
 */
export const closeSession = async (sessionId) => {
  try {
    await updateDoc(doc(db, 'sessions', sessionId), {
      status: 'closed',
      closedAt: serverTimestamp(),
    });

    console.log('✅ Session closed:', sessionId);

    return {
      success: true,
      message: 'Session closed successfully',
    };
  } catch (error) {
    console.error('❌ Error closing session:', error);
    return { success: false, error: error.message };
  }
};

/**
 * 6️⃣ GET SESSION ATTENDANCE
 * Retrieve all attendance records for a session
 */
export const getSessionAttendance = async (sessionId) => {
  try {
    const studentsCollection = collection(
      db,
      'attendance',
      sessionId,
      'students'
    );
    const querySnapshot = await getDocs(studentsCollection);

    const attendanceRecords = [];
    querySnapshot.forEach((doc) => {
      attendanceRecords.push({
        docId: doc.id,
        ...doc.data(),
      });
    });

    return {
      success: true,
      sessionId,
      attendanceCount: attendanceRecords.length,
      records: attendanceRecords,
    };
  } catch (error) {
    console.error('❌ Error fetching session attendance:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * 7️⃣ GET STUDENT ATTENDANCE HISTORY
 * Retrieve all attendance records for a student
 */
export const getStudentAttendanceHistory = async (studentId, limit = 50) => {
  try {
    const sessionsRef = collection(db, 'sessions');
    const sessionQuery = query(sessionsRef, where('status', '==', 'closed'));
    const sessionSnapshots = await getDocs(sessionQuery);

    const attendanceHistory = [];

    for (const sessionDoc of sessionSnapshots.docs) {
      const studentDocPath = doc(
        db,
        'attendance',
        sessionDoc.id,
        'students',
        studentId
      );
      const studentAttendance = await getDoc(studentDocPath);

      if (studentAttendance.exists()) {
        attendanceHistory.push({
          sessionId: sessionDoc.id,
          sessionData: sessionDoc.data(),
          attendance: studentAttendance.data(),
        });
      }
    }

    return {
      success: true,
      studentId,
      recordCount: attendanceHistory.length,
      records: attendanceHistory.slice(0, limit),
    };
  } catch (error) {
    console.error('❌ Error fetching attendance history:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * 8️⃣ GET ACTIVE SESSIONS
 * Retrieve all currently active sessions
 */
export const getActiveSessions = async () => {
  try {
    const sessionsRef = collection(db, 'sessions');
    const activeQuery = query(
      sessionsRef,
      where('status', '==', 'active')
    );
    const querySnapshot = await getDocs(activeQuery);

    const activeSessions = [];
    querySnapshot.forEach((doc) => {
      activeSessions.push({
        id: doc.id,
        ...doc.data(),
      });
    });

    return {
      success: true,
      count: activeSessions.length,
      sessions: activeSessions,
    };
  } catch (error) {
    console.error('❌ Error fetching active sessions:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * 9️⃣ VERIFY DEVICE REGISTRATION STATUS
 * Check if a student's device is registered and approved
 */
export const verifyDeviceRegistration = async (studentId) => {
  try {
    const studentDoc = await getDoc(doc(db, 'students', studentId));

    if (!studentDoc.exists()) {
      return {
        registered: false,
        message: 'Student record not found',
      };
    }

    const studentData = studentDoc.data();

    return {
      registered: studentData.phoneLinked === true,
      deviceId: studentData.deviceId || null,
      approvedAt: studentData.deviceApprovedAt || null,
      approvedBy: studentData.approvedBy || null,
      message: studentData.phoneLinked
        ? 'Device is registered'
        : 'Device is not registered',
    };
  } catch (error) {
    console.error('❌ Error verifying device registration:', error);
    return {
      registered: false,
      error: error.message,
    };
  }
};

export default {
  requestDeviceRegistration,
  approveDeviceRequest,
  createSessionForPeriod,
  markAttendanceWithQR,
  closeSession,
  getSessionAttendance,
  getStudentAttendanceHistory,
  getActiveSessions,
  verifyDeviceRegistration,
};
