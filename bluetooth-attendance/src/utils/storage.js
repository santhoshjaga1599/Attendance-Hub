/**
 * LocalStorage Helper Functions
 * Centralized storage management
 */

const PREFIX = 'beacon_';

export const storage = {
  // Get data from localStorage
  getData: (key) => {
    try {
      const item = localStorage.getItem(`${PREFIX}${key}`);
      return item ? JSON.parse(item) : null;
    } catch (error) {
      console.error(`Error reading ${key}:`, error);
      return null;
    }
  },

  // Set data to localStorage
  setData: (key, value) => {
    try {
      localStorage.setItem(`${PREFIX}${key}`, JSON.stringify(value));
    } catch (error) {
      console.error(`Error writing ${key}:`, error);
    }
  },

  // Update data (merge with existing)
  updateData: (key, callback) => {
    try {
      const current = storage.getData(key) || {};
      const updated = callback(current);
      storage.setData(key, updated);
      return updated;
    } catch (error) {
      console.error(`Error updating ${key}:`, error);
    }
  },

  // Add to array in storage
  addToArray: (key, item) => {
    try {
      const items = storage.getData(key) || [];
      items.push(item);
      storage.setData(key, items);
      return items;
    } catch (error) {
      console.error(`Error adding to ${key}:`, error);
    }
  },

  // Remove from array
  removeFromArray: (key, id) => {
    try {
      const items = storage.getData(key) || [];
      const filtered = items.filter(item => item.id !== id);
      storage.setData(key, filtered);
      return filtered;
    } catch (error) {
      console.error(`Error removing from ${key}:`, error);
    }
  },

  // Clear all storage
  clear: () => {
    try {
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith(PREFIX)) {
          localStorage.removeItem(key);
        }
      });
    } catch (error) {
      console.error('Error clearing storage:', error);
    }
  },

  // Clear specific key
  remove: (key) => {
    try {
      localStorage.removeItem(`${PREFIX}${key}`);
    } catch (error) {
      console.error(`Error removing ${key}:`, error);
    }
  }
};

// Default data initialization
export const initializeStorage = () => {
  // Initialize users
  if (!storage.getData('users')) {
    storage.setData('users', [
      { id: 1, email: 'admin@sece.ac.in', password: 'admin123', role: 'admin', name: 'Admin User' },
      { id: 2, email: 'teacher@sece.ac.in', password: 'teacher123', role: 'teacher', name: 'Teacher One', classId: 1 },
      { id: 3, email: 'rajesh@sece.ac.in', password: 'student123', role: 'student', name: 'Rajesh Kumar', classId: 1, deviceId: 'DEVICE_001', registrationNumber: '24AD001' },
      { id: 4, email: 'priya@sece.ac.in', password: 'student123', role: 'student', name: 'Priya Singh', classId: 1, deviceId: 'DEVICE_002', registrationNumber: '24AD002' },
      { id: 5, email: 'amit@sece.ac.in', password: 'student123', role: 'student', name: 'Amit Patel', classId: 1, deviceId: 'DEVICE_003', registrationNumber: '24AD003' },
      { id: 6, email: 'sneha@sece.ac.in', password: 'student123', role: 'student', name: 'Sneha Gupta', classId: 1, deviceId: 'DEVICE_004', registrationNumber: '24AD004' },
      { id: 7, email: 'vikram@sece.ac.in', password: 'student123', role: 'student', name: 'Vikram Sharma', classId: 2, deviceId: 'DEVICE_005', registrationNumber: '24AD005' },
      { id: 8, email: 'ananya@sece.ac.in', password: 'student123', role: 'student', name: 'Ananya Verma', classId: 2, deviceId: 'DEVICE_006', registrationNumber: '24AD006' },
      { id: 9, email: 'aditya@sece.ac.in', password: 'student123', role: 'student', name: 'Aditya Kumar', classId: 1, deviceId: 'DEVICE_007', registrationNumber: '24AD007' },
      { id: 10, email: 'ishita@sece.ac.in', password: 'student123', role: 'student', name: 'Ishita Desai', classId: 1, deviceId: 'DEVICE_008', registrationNumber: '24AD008' },
      { id: 11, email: 'rohan@sece.ac.in', password: 'student123', role: 'student', name: 'Rohan Mishra', classId: 2, deviceId: 'DEVICE_009', registrationNumber: '24AD009' },
      { id: 12, email: 'divya@sece.ac.in', password: 'student123', role: 'student', name: 'Divya Nair', classId: 1, deviceId: 'DEVICE_010', registrationNumber: '24AD010' },
      { id: 13, email: 'sanjay@sece.ac.in', password: 'student123', role: 'student', name: 'Sanjay Reddy', classId: 2, deviceId: 'DEVICE_011', registrationNumber: '24AD011' },
      { id: 14, email: 'pooja@sece.ac.in', password: 'student123', role: 'student', name: 'Pooja Saxena', classId: 1, deviceId: 'DEVICE_012', registrationNumber: '24AD012' },
      { id: 15, email: 'nitin@sece.ac.in', password: 'student123', role: 'student', name: 'Nitin Joshi', classId: 2, deviceId: 'DEVICE_013', registrationNumber: '24AD013' },
    ]);
  }

  // Initialize students with correct IDs (3-7, aligned with users array)
  let students = storage.getData('students');
  const correctStudentIDs = [
    { id: 3, name: 'Rajesh Kumar', email: 'rajesh@sece.ac.in', classId: 1, deviceId: 'DEVICE_001', enrollDate: '2024-01-15', registrationNumber: '24AD001', semester: 3 },
    { id: 4, name: 'Priya Singh', email: 'priya@sece.ac.in', classId: 1, deviceId: 'DEVICE_002', enrollDate: '2024-01-20', registrationNumber: '24AD002', semester: 3 },
    { id: 5, name: 'Amit Patel', email: 'amit@sece.ac.in', classId: 1, deviceId: 'DEVICE_003', enrollDate: '2024-02-01', registrationNumber: '24AD003', semester: 3 },
    { id: 6, name: 'Sneha Gupta', email: 'sneha@sece.ac.in', classId: 1, deviceId: 'DEVICE_004', enrollDate: '2024-02-05', registrationNumber: '24AD004', semester: 3 },
    { id: 7, name: 'Vikram Sharma', email: 'vikram@sece.ac.in', classId: 2, deviceId: 'DEVICE_005', enrollDate: '2024-02-10', registrationNumber: '24AD005', semester: 3 },
    { id: 8, name: 'Ananya Verma', email: 'ananya@sece.ac.in', classId: 2, deviceId: 'DEVICE_006', enrollDate: '2024-02-15', registrationNumber: '24AD006', semester: 3 },
    { id: 9, name: 'Aditya Kumar', email: 'aditya@sece.ac.in', classId: 1, deviceId: 'DEVICE_007', enrollDate: '2024-02-18', registrationNumber: '24AD007', semester: 3 },
    { id: 10, name: 'Ishita Desai', email: 'ishita@sece.ac.in', classId: 1, deviceId: 'DEVICE_008', enrollDate: '2024-02-20', registrationNumber: '24AD008', semester: 3 },
    { id: 11, name: 'Rohan Mishra', email: 'rohan@sece.ac.in', classId: 2, deviceId: 'DEVICE_009', enrollDate: '2024-02-22', registrationNumber: '24AD009', semester: 3 },
    { id: 12, name: 'Divya Nair', email: 'divya@sece.ac.in', classId: 1, deviceId: 'DEVICE_010', enrollDate: '2024-02-25', registrationNumber: '24AD010', semester: 3 },
    { id: 13, name: 'Sanjay Reddy', email: 'sanjay@sece.ac.in', classId: 2, deviceId: 'DEVICE_011', enrollDate: '2024-03-01', registrationNumber: '24AD011', semester: 3 },
    { id: 14, name: 'Pooja Saxena', email: 'pooja@sece.ac.in', classId: 1, deviceId: 'DEVICE_012', enrollDate: '2024-03-05', registrationNumber: '24AD012', semester: 3 },
    { id: 15, name: 'Nitin Joshi', email: 'nitin@sece.ac.in', classId: 2, deviceId: 'DEVICE_013', enrollDate: '2024-03-08', registrationNumber: '24AD013', semester: 3 },
  ];
  
  if (!students) {
    // First initialization
    storage.setData('students', correctStudentIDs);
  } else if (students.length > 0 && students[0].id !== 3) {
    // Fix: Old IDs detected (1-5), update to new IDs (3-7)
    console.warn('⚠️  Old student IDs detected (1-5), updating to correct IDs (3-7)');
    storage.setData('students', correctStudentIDs);
    // Also migrate PIN IDs to match new structure
    migratePINIDs();
  }

  // Initialize teachers
  if (!storage.getData('teachers')) {
    storage.setData('teachers', [
      { id: 1, name: 'Teacher One', email: 'teacher1@school.com', classId: 1 },
      { id: 2, name: 'Dr. Sharma', email: 'sharma@school.com', classId: 2 },
    ]);
  }

  // Initialize classes
  if (!storage.getData('classes')) {
    storage.setData('classes', [
      { id: 1, name: 'Class 10A', subject: 'Mathematics', beaconId: 'BEACON_001', teacherId: 1, startTime: '09:00', endTime: '09:45' },
      { id: 2, name: 'Class 10B', subject: 'Physics', beaconId: 'BEACON_002', teacherId: 1, startTime: '10:00', endTime: '10:45' },
      { id: 3, name: 'Class 10C', subject: 'Chemistry', beaconId: 'BEACON_003', teacherId: 2, startTime: '11:00', endTime: '11:45' },
      { id: 4, name: 'Class 10D', subject: 'Biology', beaconId: 'BEACON_004', teacherId: 2, startTime: '12:00', endTime: '12:45' },
    ]);
  }

  // Initialize detailed attendance records
  if (!storage.getData('attendanceRecords')) {
    const records = [];
    const students = storage.getData('students') || [];
    const subjects = ['Mathematics', 'Physics', 'Chemistry', 'Biology'];
    const today = new Date();

    // Generate 90 days of attendance data for each student
    for (let dayOffset = 0; dayOffset < 90; dayOffset++) {
      const date = new Date(today);
      date.setDate(date.getDate() - dayOffset);
      const dateStr = date.toISOString().split('T')[0];

      // Skip weekends
      if (date.getDay() === 0 || date.getDay() === 6) continue;

      students.forEach(student => {
        // 4-5 classes per day
        const classCount = Math.random() > 0.4 ? 4 : 5;
        for (let i = 0; i < classCount; i++) {
          records.push({
            id: `${dateStr}-${student.id}-${i}`,
            date: dateStr,
            studentId: student.id,
            subject: subjects[i % subjects.length],
            status: Math.random() > 0.12 ? 'Present' : 'Absent', // ~88% attendance
            time: `${9 + i}:30`,
            className: `Class ${10 + i}`,
          });
        }
      });
    }

    storage.setData('attendanceRecords', records);
  }

  // Initialize attendance window status
  if (!storage.getData('attendanceWindowStatus')) {
    storage.setData('attendanceWindowStatus', {
      classId: 1,
      isOpen: false,
      startTime: null,
      endTime: null,
    });
  }

  // Initialize default PINs (pre-generated by admin for demo students)
  if (!storage.getData('studentPINs')) {
    storage.setData('studentPINs', {
      '3': {  // Rajesh Kumar (ID 3)
        pin: '6052',
        generatedAt: new Date().toISOString(),
        assignedTo: 'Rajesh Kumar',
        registrationNumber: '24AD001',
        deviceId: 'DEVICE_001',
        issuedBy: 'Admin',
        deviceLocked: false,
        status: 'ISSUED'
      },
      '4': {  // Priya Singh (ID 4)
        pin: '5832',
        generatedAt: new Date().toISOString(),
        assignedTo: 'Priya Singh',
        registrationNumber: '24AD002',
        deviceId: 'DEVICE_002',
        issuedBy: 'Admin',
        deviceLocked: false,
        status: 'ISSUED'
      },
      '5': {  // Amit Patel (ID 5)
        pin: '9147',
        generatedAt: new Date().toISOString(),
        assignedTo: 'Amit Patel',
        registrationNumber: '24AD003',
        deviceId: 'DEVICE_003',
        issuedBy: 'Admin',
        deviceLocked: false,
        status: 'ISSUED'
      },
      '6': {  // Sneha Gupta (ID 6)
        pin: '3654',
        generatedAt: new Date().toISOString(),
        assignedTo: 'Sneha Gupta',
        registrationNumber: '24AD004',
        deviceId: 'DEVICE_004',
        issuedBy: 'Admin',
        deviceLocked: false,
        status: 'ISSUED'
      },
    });
  }
};

// Migration: Move PINs from old IDs to new IDs
export const migratePINIDs = () => {
  const oldToNewMapping = {
    '1': '3',  // Student 1 → 3 (Rajesh Kumar)
    '2': '4',  // Student 2 → 4 (Priya Singh)
    '3': '5',  // Student 3 → 5 (Amit Patel)
    '4': '6',  // Student 4 → 6 (Sneha Gupta)
    '5': '7',  // Student 5 → 7 (Vikram Sharma)
  };

  const pins = storage.getData('studentPINs') || {};
  let hasMigrated = false;

  // Check if we need to migrate old IDs
  Object.keys(oldToNewMapping).forEach(oldId => {
    if (pins[oldId] && !pins[oldToNewMapping[oldId]]) {
      // Move PIN from old ID to new ID
      const newId = oldToNewMapping[oldId];
      pins[newId] = pins[oldId];
      delete pins[oldId];
      hasMigrated = true;
      console.log(`✓ Migrated PIN from ID ${oldId} to ${newId}`);
    }
  });

  if (hasMigrated) {
    storage.setData('studentPINs', pins);
    console.log('✓ PIN migration completed');
  }
};

// Force reset all storage (for debugging)
export const resetAllStorage = () => {
  console.warn('🔄 Resetting all storage...');
  storage.clear();
  initializeStorage();
  console.log('✓ Storage reset complete');
};

// Semester-wise curriculum (subjects for each semester)
export const SEMESTER_CURRICULUM = {
  1: ['Mathematics-I', 'Physics', 'Chemistry', 'Engineering Graphics'],
  2: ['Mathematics-II', 'Environmental Science', 'Programming in C', 'Physics Lab'],
  3: ['Data Structures', 'Web Development', 'Database Systems', 'Digital Logic'],
  4: ['Algorithms', 'Software Engineering', 'Operating Systems', 'Networks'],
  5: ['Microprocessors', 'Compiler Design', 'Database Design', 'Cloud Computing'],
  6: ['Machine Learning', 'Artificial Intelligence', 'Mobile Development', 'Cybersecurity'],
  7: ['Advanced ML', 'IoT Systems', 'Big Data Analytics', 'Project-I'],
  8: ['Elective-I', 'Elective-II', 'Project-II', 'Internship'],
};

// Get subjects by semester
export const getSubjectsBySemester = (semester) => {
  return SEMESTER_CURRICULUM[semester] || [];
};
