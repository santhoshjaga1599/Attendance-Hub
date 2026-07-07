/**
 * Biometric Authentication Utilities
 * Uses Web Authentication API (WebAuthn/FIDO2)
 * Supports Fingerprint, Face ID, and Platform Authentication
 */

/**
 * Check if device supports biometric authentication
 * @returns {boolean} True if biometric API is available
 */
export const isBiometricAvailable = () => {
  return window.PublicKeyCredential !== undefined &&
    navigator.credentials !== undefined;
};

/**
 * Convert ArrayBuffer to Base64 string
 * @param {ArrayBuffer} buffer
 * @returns {string} Base64 encoded string
 */
const arrayBufferToBase64 = (buffer) => {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  bytes.forEach(byte => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
};

/**
 * Convert Base64 string to ArrayBuffer
 * @param {string} base64
 * @returns {ArrayBuffer}
 */
const base64ToArrayBuffer = (base64) => {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
};

/**
 * Register biometric credential for a student
 * @param {string} studentId - Unique student identifier
 * @param {string} studentName - Student's full name
 * @returns {Promise<{success: boolean, credentialId: string, error?: string}>}
 */
export const registerBiometric = async (studentId, studentName) => {
  try {
    if (!isBiometricAvailable()) {
      return {
        success: false,
        error: 'Biometric authentication not supported on this device'
      };
    }

    // Generate challenge (random bytes)
    const challenge = crypto.getRandomValues(new Uint8Array(32));

    // Create credential registration options
    const options = {
      challenge: challenge,
      rp: {
        name: 'Attendance Hub',
        id: window.location.hostname
      },
      user: {
        id: new TextEncoder().encode(studentId),
        name: studentId,
        displayName: studentName
      },
      pubKeyCredParams: [
        { alg: -7, type: 'public-key' },  // ES256
        { alg: -257, type: 'public-key' } // RS256
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform', // Use device's biometric
        userVerification: 'required',
        residentKey: 'preferred'
      },
      timeout: 60000,
      attestation: 'direct'
    };

    // Create credential
    const credential = await navigator.credentials.create({ publicKey: options });

    if (!credential) {
      return {
        success: false,
        error: 'Biometric registration cancelled'
      };
    }

    // Store credential ID for later verification
    const credentialId = arrayBufferToBase64(credential.id);

    return {
      success: true,
      credentialId: credentialId,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    return {
      success: false,
      error: error.message || 'Biometric registration failed'
    };
  }
};

/**
 * Authenticate user with biometric
 * Triggers fingerprint/face recognition prompt
 * @param {string} studentId - Student identifier
 * @param {Array} credentials - Array of registered credential IDs
 * @returns {Promise<{success: boolean, authenticated: boolean, timestamp: string, error?: string}>}
 */
export const authenticateWithBiometric = async (studentId, credentials = []) => {
  try {
    if (!isBiometricAvailable()) {
      return {
        success: false,
        authenticated: false,
        error: 'Biometric authentication not supported on this device'
      };
    }

    // Generate challenge
    const challenge = crypto.getRandomValues(new Uint8Array(32));

    // Create assertion options
    const options = {
      challenge: challenge,
      timeout: 60000,
      userVerification: 'required'
    };

    // Add credential IDs if available
    if (credentials && credentials.length > 0) {
      options.allowCredentials = credentials.map(credId => ({
        type: 'public-key',
        id: base64ToArrayBuffer(credId),
        authenticators: ['platform']
      }));
    }

    // Request biometric authentication
    const assertion = await navigator.credentials.get({ publicKey: options });

    if (!assertion) {
      return {
        success: false,
        authenticated: false,
        error: 'Biometric authentication cancelled'
      };
    }

    return {
      success: true,
      authenticated: true,
      credentialId: arrayBufferToBase64(assertion.id),
      timestamp: new Date().toISOString(),
      type: getBiometricType()
    };
  } catch (error) {
    const errorMessage = error.name === 'NotAllowedError' 
      ? 'Biometric authentication cancelled or failed'
      : error.name === 'InvalidStateError'
      ? 'No biometric credentials registered'
      : error.message;

    return {
      success: false,
      authenticated: false,
      error: errorMessage
    };
  }
};

/**
 * Get the type of biometric available on device
 * @returns {string} 'fingerprint', 'face', 'iris', or 'unknown'
 */
export const getBiometricType = () => {
  // Detection based on user agent
  const ua = navigator.userAgent.toLowerCase();
  
  if (ua.includes('android') && ua.includes('faceunlock')) {
    return 'face';
  }
  if (ua.includes('iphone') || ua.includes('ipad')) {
    return 'face'; // iOS uses Face ID
  }
  
  // Default for Android devices
  if (ua.includes('android')) {
    return 'fingerprint';
  }
  
  return 'platform-authentication';
};

/**
 * Store biometric credential in Firebase
 * @param {string} studentId
 * @param {string} credentialId
 * @param {Object} db - Firebase database reference
 * @returns {Promise<boolean>}
 */
export const storeBiometricCredential = async (studentId, credentialId, db) => {
  try {
    const docRef = db.collection('students').doc(studentId);
    await docRef.update({
      biometricCredentials: {
        credentialId: credentialId,
        registeredAt: new Date().toISOString(),
        biometricType: getBiometricType(),
        status: 'active'
      },
      biometricEnabled: true
    });
    return true;
  } catch (error) {
    console.error('Failed to store biometric credential:', error);
    return false;
  }
};

/**
 * Retrieve stored biometric credentials for student
 * @param {string} studentId
 * @param {Object} db - Firebase database reference
 * @returns {Promise<Array|null>}
 */
export const getBiometricCredentials = async (studentId, db) => {
  try {
    const docSnap = await db.collection('students').doc(studentId).get();
    if (docSnap.exists && docSnap.data().biometricCredentials) {
      return [docSnap.data().biometricCredentials.credentialId];
    }
    return null;
  } catch (error) {
    console.error('Failed to retrieve biometric credentials:', error);
    return null;
  }
};

/**
 * Check if student has biometric enabled
 * @param {string} studentId
 * @param {Object} db - Firebase database reference
 * @returns {Promise<boolean>}
 */
export const isBiometricEnabledForStudent = async (studentId, db) => {
  try {
    const docSnap = await db.collection('students').doc(studentId).get();
    return docSnap.exists && docSnap.data().biometricEnabled === true;
  } catch (error) {
    console.error('Failed to check biometric status:', error);
    return false;
  }
};

/**
 * Log biometric authentication attempt in Firebase
 * @param {string} studentId
 * @param {boolean} success
 * @param {string} sessionId
 * @param {Object} db - Firebase database reference
 * @returns {Promise<void>}
 */
export const logBiometricAttempt = async (studentId, success, sessionId, db) => {
  try {
    const logsCollectionRef = db.collection('biometricLogs');
    await logsCollectionRef.add({
      studentId: studentId,
      sessionId: sessionId,
      success: success,
      timestamp: new Date().toISOString(),
      biometricType: getBiometricType(),
      userAgent: navigator.userAgent
    });
  } catch (error) {
    console.error('Failed to log biometric attempt:', error);
  }
};

/**
 * Request permission for biometric access (if needed)
 * @returns {Promise<boolean>}
 */
export const requestBiometricPermission = async () => {
  try {
    if (!isBiometricAvailable()) {
      return false;
    }
    // Permission is automatically requested when calling create/get
    return true;
  } catch (error) {
    console.error('Failed to request biometric permission:', error);
    return false;
  }
};

export default {
  isBiometricAvailable,
  registerBiometric,
  authenticateWithBiometric,
  getBiometricType,
  storeBiometricCredential,
  getBiometricCredentials,
  isBiometricEnabledForStudent,
  logBiometricAttempt,
  requestBiometricPermission
};
