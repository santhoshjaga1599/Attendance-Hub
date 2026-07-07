/**
 * Advanced Security Utilities
 * Prevents fraud, PIN sharing, device misuse, etc.
 */

import { storage } from './storage';

/**
 * Session Management - Prevent unauthorized app use
 */
export const SessionManager = {
  // Set session timeout (15 minutes inactivity)
  SESSION_TIMEOUT: 15 * 60 * 1000,

  startSession: () => {
    const session = {
      startTime: Date.now(),
      lastActivity: Date.now(),
      deviceId: generateDeviceFingerprint(),
      location: null,
    };
    storage.setData('session', session);
    return session;
  },

  updateActivity: () => {
    const session = storage.getData('session') || {};
    session.lastActivity = Date.now();
    storage.setData('session', session);
  },

  isSessionExpired: () => {
    const session = storage.getData('session');
    if (!session) return true;
    
    const inactiveTime = Date.now() - session.lastActivity;
    return inactiveTime > SessionManager.SESSION_TIMEOUT;
  },

  endSession: () => {
    storage.remove('session');
  },

  verifySessionDevice: () => {
    const session = storage.getData('session');
    const currentDevice = generateDeviceFingerprint();
    
    return session && session.deviceId === currentDevice;
  },
};

/**
 * Device Fingerprinting - Prevent usage on different devices
 */
export const generateDeviceFingerprint = () => {
  try {
    const nav = window.navigator;
    const screen = window.screen;
    
    const fingerprint = {
      ua: nav.userAgent,
      lang: nav.language,
      screen: `${screen.width}x${screen.height}`,
      depth: screen.colorDepth,
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
      platform: nav.platform,
      memory: nav.deviceMemory,
      cores: nav.hardwareConcurrency,
    };

    let hash = 0;
    const str = JSON.stringify(fingerprint);
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    
    return `DEVICE_${Math.abs(hash).toString(16).toUpperCase().padStart(12, '0')}`;
  } catch (error) {
    return `DEVICE_${Math.random().toString(36).substr(2, 12).toUpperCase()}`;
  }
};

/**
 * Rate Limiting - Prevent rapid multiple scans (spam/fraud detection)
 */
export const RateLimiter = {
  MAX_SCANS_PER_MINUTE: 3,
  MAX_FAILED_ATTEMPTS: 5,
  LOCKOUT_DURATION: 5 * 60 * 1000, // 5 minutes

  recordScan: (studentId) => {
    const scans = storage.getData(`scans_${studentId}`) || [];
    const now = Date.now();
    
    // Remove old scans (older than 1 minute)
    const recentScans = scans.filter(s => now - s < 60000);
    recentScans.push(now);
    
    storage.setData(`scans_${studentId}`, recentScans);
    return recentScans;
  },

  isRateLimited: (studentId) => {
    const scans = storage.getData(`scans_${studentId}`) || [];
    const now = Date.now();
    const recentScans = scans.filter(s => now - s < 60000);
    
    return recentScans.length > RateLimiter.MAX_SCANS_PER_MINUTE;
  },

  recordFailedAttempt: (studentId) => {
    const attempts = storage.getData(`failed_attempts_${studentId}`) || [];
    const now = Date.now();
    attempts.push(now);
    storage.setData(`failed_attempts_${studentId}`, attempts);
    
    return attempts.filter(a => now - a < 3600000).length; // Last 1 hour
  },

  isLockedOut: (studentId) => {
    const lockout = storage.getData(`lockout_${studentId}`);
    if (!lockout) return false;
    
    const now = Date.now();
    const isLocked = now - lockout < RateLimiter.LOCKOUT_DURATION;
    
    if (!isLocked) {
      storage.remove(`lockout_${studentId}`);
      storage.remove(`failed_attempts_${studentId}`);
    }
    
    return isLocked;
  },

  lockAccount: (studentId) => {
    storage.setData(`lockout_${studentId}`, Date.now());
  },

  resetFailedAttempts: (studentId) => {
    storage.remove(`failed_attempts_${studentId}`);
  },
};

/**
 * QR Code Security - Time-limited codes, no screenshots
 */
export const QRCodeSecurity = {
  QR_VALIDITY_DURATION: 10 * 60 * 1000, // 10 minutes - Each period gets unique QR

  generateSecureQRCode: (classId, period, teacherName = 'Teacher') => {
    const code = {
      id: `QR_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      classId,
      period,
      teacherName,
      timestamp: Date.now(),
      expiresAt: Date.now() + QRCodeSecurity.QR_VALIDITY_DURATION,
      usageCount: 0,
      maxUsage: 100, // Max 100 scans per QR code
      checksumHash: generateQRChecksum(),
    };
    
    return code;
  },

  getTimeRemaining: (qrCode) => {
    if (!qrCode) return 0;
    
    const now = Date.now();
    const timeLeft = qrCode.expiresAt - now;
    
    return Math.max(0, timeLeft);
  },

  getRemainingMinutesAndSeconds: (qrCode) => {
    const timeLeftMs = QRCodeSecurity.getTimeRemaining(qrCode);
    const minutes = Math.floor(timeLeftMs / 60000);
    const seconds = Math.floor((timeLeftMs % 60000) / 1000);
    
    return { minutes, seconds, isExpired: timeLeftMs <= 0 };
  },

  getQRExpiryStatus: (qrCode) => {
    if (!qrCode) {
      return { status: 'INVALID', message: '❌ Invalid QR Code', color: 'red' };
    }

    const now = Date.now();
    const timeLeft = qrCode.expiresAt - now;

    if (timeLeft <= 0) {
      return { 
        status: 'EXPIRED',
        message: '⏰ Your time is over - QR code has expired',
        color: 'red',
        timeExpired: true
      };
    }

    const { minutes, seconds } = QRCodeSecurity.getRemainingMinutesAndSeconds(qrCode);

    if (minutes === 0 && seconds <= 120) {
      return {
        status: 'EXPIRING_SOON',
        message: `⏰ Hurry! Only ${seconds} seconds left`,
        color: 'yellow',
        timeRemaining: `${seconds}s`
      };
    }

    return {
      status: 'VALID',
      message: `✓ QR Valid - ${minutes}:${String(seconds).padStart(2, '0')} remaining`,
      color: 'green',
      timeRemaining: `${minutes}:${String(seconds).padStart(2, '0')}`
    };
  },

  isQRCodeValid: (qrCode) => {
    if (!qrCode) return false;
    
    const now = Date.now();
    const isExpired = now > qrCode.expiresAt;
    const checksumValid = qrCode.checksumHash === generateQRChecksum();
    const notExceeded = qrCode.usageCount < qrCode.maxUsage;
    
    return !isExpired && checksumValid && notExceeded;
  },

  recordQRUsage: (qrCode) => {
    qrCode.usageCount += 1;
    return qrCode;
  },

  preventScreenshot: () => {
    // Prevent right-click
    document.addEventListener('contextmenu', (e) => e.preventDefault());
    
    // Prevent keyboard shortcuts for screenshot
    document.addEventListener('keydown', (e) => {
      if ((e.key === 'Print') || (e.key === 's' && e.ctrlKey)) {
        e.preventDefault();
        return false;
      }
    });
    
    // Add watermark (optional)
    const watermark = document.createElement('div');
    watermark.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%) rotate(-45deg);
      font-size: 4rem;
      opacity: 0.05;
      z-index: 1;
      pointer-events: none;
      color: black;
    `;
    watermark.textContent = '© CONFIDENTIAL';
    document.body.appendChild(watermark);
  },
};

const generateQRChecksum = () => {
  const date = new Date();
  const dateString = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
  let hash = 0;
  for (let i = 0; i < dateString.length; i++) {
    hash = ((hash << 5) - hash) + dateString.charCodeAt(i);
    hash = hash & hash;
  }
  return Math.abs(hash).toString(16);
};

/**
 * Biometric Anti-Spoofing - Prevent fake fingerprints
 */
export const BiometricAntiSpoofing = {
  LIVENESS_THRESHOLD: 0.85,

  detectLiveness: async () => {
    // Simulate liveness detection
    // In production, use WebAuthn API or similar
    return new Promise((resolve) => {
      setTimeout(() => {
        // Random liveness score (in production, analyze video)
        const livenessScore = 0.9;
        resolve(livenessScore > BiometricAntiSpoofing.LIVENESS_THRESHOLD);
      }, 1000);
    });
  },

  detectMultipleFaces: (frameData) => {
    // Detect if multiple faces in frame (prevent group spoofing)
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      ctx.putImageData(frameData, 0, 0);
      
      // Placeholder: would use ML model to detect faces
      return false; // No multiple faces detected
    } catch (error) {
      return false;
    }
  },

  challengeResponse: async () => {
    // Random challenge: blink, smile, turn head, etc.
    const challenges = ['Blink twice', 'Smile', 'Turn head left', 'Nod'];
    const challenge = challenges[Math.floor(Math.random() * challenges.length)];
    
    return {
      challenge,
      timeout: 5000,
      expectedResponse: challenge,
    };
  },
};

/**
 * Location Verification (optional, requires permission)
 */
export const LocationVerification = {
  isLocationEnabled: () => {
    return 'geolocation' in navigator;
  },

  getCurrentLocation: () => {
    return new Promise((resolve, reject) => {
      if (!LocationVerification.isLocationEnabled()) {
        reject(new Error('Geolocation not available'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
          });
        },
        (error) => {
          reject(error);
        }
      );
    });
  },

  calculateDistance: (lat1, lon1, lat2, lon2) => {
    // Haversine formula for distance between two points
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in km
  },

  verifyLocationReasonable: (studentLocation, classLocation, maxDistanceKm = 0.1) => {
    // Verify student is within 100 meters of classroom
    const distance = LocationVerification.calculateDistance(
      studentLocation.latitude,
      studentLocation.longitude,
      classLocation.latitude,
      classLocation.longitude
    );
    
    return distance <= maxDistanceKm;
  },
};

/**
 * Suspicious Activity Detection
 */
export const SuspiciousActivityDetector = {
  checkSuspiciousPatterns: (studentId) => {
    const alerts = [];

    // Check 1: Multiple devices used
    const session = storage.getData('session');
    const student = storage.getData(`student_${studentId}`);
    
    if (student && student.registeredDeviceId !== session?.deviceId) {
      alerts.push({
        type: 'DEVICE_MISMATCH',
        severity: 'HIGH',
        message: 'Attendance marked from unregistered device',
      });
    }

    // Check 2: Rapid consecutive scans
    const scans = storage.getData(`scans_${studentId}`) || [];
    if (scans.length > 0) {
      const timeDiff = Date.now() - scans[scans.length - 1];
      if (timeDiff < 5000) { // Less than 5 seconds
        alerts.push({
          type: 'RAPID_SCANS',
          severity: 'MEDIUM',
          message: 'Multiple scans detected within seconds',
        });
      }
    }

    // Check 3: Failed biometric attempts
    const failures = storage.getData(`biometric_failures_${studentId}`) || 0;
    if (failures > 3) {
      alerts.push({
        type: 'FAILED_BIOMETRIC',
        severity: 'HIGH',
        message: 'Multiple failed biometric verifications',
      });
    }

    // Check 4: IP/Location changes
    const session2 = storage.getData(`last_session_${studentId}`);
    if (session2 && session?.location && session2.location) {
      const distance = LocationVerification.calculateDistance(
        session2.location.latitude,
        session2.location.longitude,
        session.location.latitude,
        session.location.longitude
      );
      
      if (distance > 100) { // More than 100km change
        alerts.push({
          type: 'LOCATION_ANOMALY',
          severity: 'MEDIUM',
          message: 'Location significantly changed since last login',
        });
      }
    }

    return alerts;
  },

  logSuspiciousActivity: (studentId, activity) => {
    const logs = storage.getData('suspicious_activity_log') || [];
    logs.push({
      studentId,
      ...activity,
      timestamp: new Date().toISOString(),
    });
    
    // Keep only last 1000 entries
    if (logs.length > 1000) {
      logs.shift();
    }
    
    storage.setData('suspicious_activity_log', logs);
  },
};

/**
 * Admin Monitoring Dashboard Data
 */
export const AdminMonitoring = {
  getSuspiciousActivities: () => {
    return storage.getData('suspicious_activity_log') || [];
  },

  getAttendanceAnomalies: () => {
    const records = storage.getData('attendanceRecords') || [];
    const anomalies = [];

    // Find same student with multiple QR codes in same period
    const grouped = {};
    records.forEach(r => {
      if (!grouped[r.studentId]) grouped[r.studentId] = [];
      grouped[r.studentId].push(r);
    });

    Object.entries(grouped).forEach(([studentId, recs]) => {
      const today = new Date().toDateString();
      const todayRecs = recs.filter(r => new Date(r.timestamp).toDateString() === today);
      
      if (todayRecs.length > 1) {
        anomalies.push({
          type: 'DUPLICATE_ATTENDANCE',
          studentId,
          count: todayRecs.length,
          records: todayRecs,
        });
      }
    });

    return anomalies;
  },

  getFraudAlerts: () => {
    return {
      suspiciousActivities: AdminMonitoring.getSuspiciousActivities(),
      attendanceAnomalies: AdminMonitoring.getAttendanceAnomalies(),
      failedAttempts: storage.getData('failed_biometric_attempts') || [],
      lockedAccounts: storage.getData('locked_accounts') || [],
    };
  },
};

/**
 * Emergency Account Lock
 */
export const EmergencyLock = {
  lockAccount: (studentId, reason) => {
    const locked = storage.getData('locked_accounts') || [];
    locked.push({
      studentId,
      reason,
      lockedAt: new Date().toISOString(),
      lockedBy: 'ADMIN',
    });
    storage.setData('locked_accounts', locked);
  },

  unlockAccount: (studentId) => {
    let locked = storage.getData('locked_accounts') || [];
    locked = locked.filter(l => l.studentId !== studentId);
    storage.setData('locked_accounts', locked);
  },

  isAccountLocked: (studentId) => {
    const locked = storage.getData('locked_accounts') || [];
    return locked.some(l => l.studentId === studentId);
  },
};
