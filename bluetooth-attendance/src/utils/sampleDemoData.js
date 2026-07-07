/**
 * Sample Student Demo Records Generator
 * Use this to populate sample data for testing the complete system
 */

export const generateSampleStudentDemoRecords = () => {
  // Using actual registered students with official college email
  const sampleStudents = [
    {
      id: 3,
      name: "Rajesh Kumar",
      email: "rajesh@sece.ac.in",
      registrationNumber: "24AD001",
      phone: "9876543210",
      class: "Class 1",
      enrollmentDate: "2024-01-15",
      role: "student",
      username: "student1",
      password: "student123"
    },
    {
      id: 4,
      name: "Priya Singh",
      email: "priya@sece.ac.in",
      registrationNumber: "24AD002",
      phone: "9876543211",
      class: "Class 1",
      enrollmentDate: "2024-01-20",
      role: "student",
      username: "student2",
      password: "student123"
    },
    {
      id: 5,
      name: "Amit Patel",
      email: "amit@sece.ac.in",
      registrationNumber: "24AD003",
      phone: "9876543212",
      class: "Class 1",
      enrollmentDate: "2024-02-01",
      role: "student",
      username: "student3",
      password: "student123"
    },
    {
      id: 6,
      name: "Sneha Gupta",
      email: "sneha@sece.ac.in",
      registrationNumber: "24AD004",
      phone: "9876543213",
      class: "Class 1",
      enrollmentDate: "2024-02-05",
      role: "student",
      username: "student4",
      password: "student123"
    }
  ];

  // Generate PINs (Admin assigned)
  const studentPINs = {
    "100": {
      studentId: 100,
      pin: "7429",  // Rajesh Kumar's PIN
      status: "ACTIVE",
      deviceLocked: true,
      lockedDeviceId: "device_abc123xy",
      lockedAt: "2025-02-20T14:45:00Z",
      generatedBy: "teacher@school.edu",
      generatedAt: "2025-02-20T10:30:00Z",
      cannotBeChanged: true
    },
    "101": {
      studentId: 101,
      pin: "5832",  // Priya Singh's PIN
      status: "ACTIVE",
      deviceLocked: true,
      lockedDeviceId: "device_def456uv",
      lockedAt: "2025-02-21T09:15:00Z",
      generatedBy: "teacher@school.edu",
      generatedAt: "2025-02-21T08:00:00Z",
      cannotBeChanged: true
    },
    "102": {
      studentId: 102,
      pin: "9147",  // Arjun Patel's PIN
      status: "ISSUED",  // Not yet locked (student hasn't registered)
      deviceLocked: false,
      generatedBy: "teacher@school.edu",
      generatedAt: "2025-02-22T11:20:00Z",
      cannotBeChanged: true
    },
    "103": {
      studentId: 103,
      pin: "3654",  // Neha Sharma's PIN
      status: "ISSUED",  // Not yet locked (student hasn't registered)
      deviceLocked: false,
      generatedBy: "teacher@school.edu",
      generatedAt: "2025-02-22T14:30:00Z",
      cannotBeChanged: true
    }
  };

  // Student Registration Data (After Security Setup)
  const student100Data = {
    id: 100,
    name: "Rajesh Kumar",
    registrationNumber: "DEMO-001",
    pin: "7429",
    biometricEnrolled: true,           // With biometric
    phonePasswordSet: false,
    biometricCapabilities: {
      hasFaceRecognition: true,        // ✓ Has face recognition
      hasFingerprint: true              // ✓ Has fingerprint
    },
    biometricTemplate: "encrypted_biometric_data_rajesh...",
    biometricType: "FINGERPRINT",
    biometricEnrolledAt: "2025-02-20T14:47:00Z",
    registeredDeviceId: "device_abc123xy",
    registrationDate: "2025-02-20T14:45:00Z",
    verified: true,
    pinDeviceLocked: true,
    pinLockedAt: "2025-02-20T14:45:00Z",
    pinCannotBeChanged: true
  };

  const student101Data = {
    id: 101,
    name: "Priya Singh",
    registrationNumber: "DEMO-002",
    pin: "5832",
    biometricEnrolled: false,          // Without biometric - using phone password
    phonePasswordSet: true,
    biometricCapabilities: {
      hasFaceRecognition: false,       // ✗ NO face recognition
      hasFingerprint: false             // ✗ NO fingerprint
    },
    phonePasswordHash: "YmFzZTY0X2VuY29kZWRfcGFzc3dvcmRfaGFzaA==",  // Encoded "phone_password_hash"
    registeredDeviceId: "device_def456uv",
    registrationDate: "2025-02-21T09:20:00Z",
    verified: true,
    pinDeviceLocked: true,
    pinLockedAt: "2025-02-21T09:15:00Z",
    pinCannotBeChanged: true,
    adminNote: "Student Priya Singh (DEMO-002) does not have biometric - using phone password for verification"
  };

  const attendanceRecords = [
    // Rajesh Kumar's attendance
    {
      id: "att_001",
      studentId: 100,
      studentName: "Rajesh Kumar",
      registrationNumber: "DEMO-001",
      date: "2025-02-20",
      time: "09:15:00",
      subject: "Mathematics",
      status: "PRESENT",
      verificationMethod: "BIOMETRIC",
      pinVerified: true,
      biometricVerified: true,
      deviceId: "device_abc123xy"
    },
    {
      id: "att_002",
      studentId: 100,
      studentName: "Rajesh Kumar",
      registrationNumber: "DEMO-001",
      date: "2025-02-21",
      time: "10:45:00",
      subject: "English",
      status: "PRESENT",
      verificationMethod: "BIOMETRIC",
      pinVerified: true,
      biometricVerified: true,
      deviceId: "device_abc123xy"
    },
    {
      id: "att_003",
      studentId: 100,
      studentName: "Rajesh Kumar",
      registrationNumber: "DEMO-001",
      date: "2025-02-22",
      time: "11:30:00",
      subject: "Science",
      status: "ABSENT",
      verificationMethod: "BIOMETRIC",
      pinVerified: false,
      biometricVerified: false,
      deviceId: "device_abc123xy"
    },

    // Priya Singh's attendance (with phone password)
    {
      id: "att_004",
      studentId: 101,
      studentName: "Priya Singh",
      registrationNumber: "DEMO-002",
      date: "2025-02-21",
      time: "09:20:00",
      subject: "Mathematics",
      status: "PRESENT",
      verificationMethod: "PHONE_PASSWORD",  // Verified via phone password
      pinVerified: true,
      phonePasswordVerified: true,
      deviceId: "device_def456uv"
    },
    {
      id: "att_005",
      studentId: 101,
      studentName: "Priya Singh",
      registrationNumber: "DEMO-002",
      date: "2025-02-22",
      time: "10:50:00",
      subject: "English",
      status: "PRESENT",
      verificationMethod: "PHONE_PASSWORD",
      pinVerified: true,
      phonePasswordVerified: true,
      deviceId: "device_def456uv"
    }
  ];

  const deviceResetLog = [
    {
      id: "reset_001",
      timestamp: "2025-02-15T10:00:00Z",
      studentId: 100,
      studentName: "Rajesh Kumar",
      registrationNumber: "DEMO-001",
      action: "DEVICE_RESET",
      reason: "Student lost phone / Got new device",
      resetBy: "teacher@school.edu",
      oldDeviceId: "device_old_rajesh",
      newDeviceId: "device_abc123xy",
      status: "COMPLETED"
    }
  ];

  // Student 102 - Partial biometric (only fingerprint, no face)
  const student102Data = {
    id: 102,
    name: "Arjun Patel",
    registrationNumber: "DEMO-003",
    pin: "9147",
    biometricEnrolled: false,
    phonePasswordSet: false,
    biometricCapabilities: {
      hasFaceRecognition: false,       // ✗ Only fingerprint
      hasFingerprint: true              // ✓ Has fingerprint
    },
    registeredDeviceId: null,
    registrationDate: null,
    verified: false,
    pinDeviceLocked: false,
    adminNote: "Student has only fingerprint - doesn't have both face and fingerprint"
  };

  // Student 103 - No biometric (uses phone password only)
  const student103Data = {
    id: 103,
    name: "Neha Sharma",
    registrationNumber: "DEMO-004",
    pin: "3654",
    biometricEnrolled: false,
    phonePasswordSet: false,
    biometricCapabilities: {
      hasFaceRecognition: false,       // ✗ NO face recognition
      hasFingerprint: false             // ✗ NO fingerprint
    },
    registeredDeviceId: null,
    registrationDate: null,
    verified: false,
    pinDeviceLocked: false,
    adminNote: "Student with no biometric capabilities - uses phone password only"
  };

  return {
    students: sampleStudents,
    studentPINs,
    student_100: student100Data,  // Rajesh - with both biometrics
    student_101: student101Data,  // Priya - without biometric (phone password)
    student_102: student102Data,  // Arjun - partial biometric (only fingerprint)
    student_103: student103Data,  // Neha - no biometric (phone password)
    attendanceRecords,
    deviceResetLog
  };
};

/**
 * Helper function to load sample data into storage
 * Call this on first app load or during testing
 */
export const loadSampleDemoData = (storage) => {
  try {
    const demoData = generateSampleStudentDemoRecords();

    // Load students
    const existingStudents = storage.getData('students') || [];
    const newStudents = [...existingStudents, ...demoData.students];
    storage.setData('students', newStudents);

    // Load PINs
    const existingPINs = storage.getData('studentPINs') || {};
    const updatedPINs = { ...existingPINs, ...demoData.studentPINs };
    storage.setData('studentPINs', updatedPINs);

    // Load student registration data
    storage.setData('student_100', demoData.student_100);
    storage.setData('student_101', demoData.student_101);
    storage.setData('student_102', demoData.student_102);
    storage.setData('student_103', demoData.student_103);

    // Load attendance records
    const existingRecords = storage.getData('attendanceRecords') || [];
    const newRecords = [...existingRecords, ...demoData.attendanceRecords];
    storage.setData('attendanceRecords', newRecords);

    // Load device reset log
    const existingResets = storage.getData('deviceResetLog') || [];
    const newResets = [...existingResets, ...demoData.deviceResetLog];
    storage.setData('deviceResetLog', newResets);

    console.log('✓ Sample demo data loaded successfully!');
    console.log('Available Demo Students:');
    console.log('  1. Rajesh Kumar (DEMO-001) - With BOTH Face & Fingerprint ✓');
    console.log('  2. Priya Singh (DEMO-002) - NO Biometric (Phone Password) ✗');
    console.log('  3. Arjun Patel (DEMO-003) - ONLY Fingerprint (Phone Password) ⚠️');
    console.log('  4. Neha Sharma (DEMO-004) - NO Biometric (Phone Password) ✗');

    return true;
  } catch (error) {
    console.error('Error loading sample demo data:', error);
    return false;
  }
};

/**
 * Demo Credentials for Testing
 * 
 * Admin Login:
 *   Email: admin@school.edu
 *   Password: admin123
 *
 * Teacher Login:
 *   Email: teacher@school.edu
 *   Password: teacher123
 *
 * Student Logins:
 *   Student 1 (Rajesh Kumar) - WITH BOTH BIOMETRICS ✓
 *     Email: rajesh.kumar@school.edu
 *     ID: 100
 *     Roll No: DEMO-001
 *     PIN: 7429 (masked as ••••)
 *     Face Recognition: YES ✓
 *     Fingerprint: YES ✓
 *     Verification: BOTH Face or Fingerprint
 *     Will see: Biometric enrollment screen
 *
 *   Student 2 (Priya Singh) - NO BIOMETRIC ✗
 *     Email: priya.singh@school.edu
 *     ID: 101
 *     Roll No: DEMO-002
 *     PIN: 5832 (masked as ••••)
 *     Face Recognition: NO ✗
 *     Fingerprint: NO ✗
 *     Verification: Phone Password only
 *     Will see: Phone password setup screen (NO biometric option)
 *
 *   Student 3 (Arjun Patel) - PARTIAL BIOMETRIC ⚠️
 *     Email: arjun.patel@school.edu
 *     ID: 102
 *     Roll No: DEMO-003
 *     PIN: 9147 (masked as ••••)
 *     Face Recognition: NO ✗
 *     Fingerprint: YES ✓
 *     Verification: Phone Password only (doesn't have BOTH)
 *     Will see: Phone password setup screen (NO biometric option)
 *     Status: PIN assigned but student hasn't completed setup yet
 *
 *   Student 4 (Neha Sharma) - NO BIOMETRIC ✗
 *     Email: neha.sharma@school.edu
 *     ID: 103
 *     Roll No: DEMO-004
 *     PIN: 3654 (masked as ••••)
 *     Face Recognition: NO ✗
 *     Fingerprint: NO ✗
 *     Verification: Phone Password only
 *     Will see: Phone password setup screen (NO biometric option)
 *     Status: PIN assigned but student hasn't completed setup yet
 *
 * KEY LOGIC:
 * =========
 * IF student has BOTH face AND fingerprint:
 *   → Show ONLY Biometric enrollment screen
 *   → Student enrolls with fingerprint/face
 *   → NO phone password option shown
 *
 * ELSE (if missing either face or fingerprint):
 *   → Show ONLY Phone password setup screen
 *   → Student sets 4+ digit phone password
 *   → NO biometric option shown
 *   → Admin is notified via student record
 */
