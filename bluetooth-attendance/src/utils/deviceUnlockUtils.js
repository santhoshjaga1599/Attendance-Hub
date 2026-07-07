/**
 * Device Unlock Verification Utilities
 * Requires phone lockscreen, fingerprint, or face recognition verification
 * Uses Web Authentication API (WebAuthn/FIDO2) for secure device-level authentication
 */

/**
 * Check if device supports unlock verification
 * @returns {boolean} True if WebAuthn API is available
 */
export const isDeviceUnlockAvailable = () => {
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
 * Request device unlock verification (fingerprint, face, or PIN)
 * This is a security check to ensure the device is unlocked by the authorized user
 * @param {string} studentId - Student identifier
 * @returns {Promise<{success: boolean, verified: boolean, method?: string, timestamp?: string, error?: string}>}
 */
export const requestDeviceUnlockVerification = async (studentId) => {
  try {
    if (!isDeviceUnlockAvailable()) {
      return {
        success: false,
        verified: false,
        error: 'Device unlock verification not supported on this device'
      };
    }

    // Generate challenge for authentication
    const challenge = crypto.getRandomValues(new Uint8Array(32));

    // Prepare authentication options
    const options = {
      challenge: challenge,
      timeout: 60000,
      userVerification: 'preferred', // Can use fingerprint/face/PIN
      mediation: 'optional'
    };

    console.log('🔐 Requesting device unlock verification...');
    console.log('Student ID:', studentId);
    console.log('Options:', options);

    // Request authentication (will trigger biometric or device PIN)
    const assertion = await navigator.credentials.get({
      publicKey: options,
      // The browser will use any available authenticator (fingerprint, face, PIN, etc.)
    });

    if (!assertion) {
      return {
        success: false,
        verified: false,
        error: 'Device unlock verification cancelled by user'
      };
    }

    // Determine verification method based on available authenticators
    let verificationMethod = 'Device Authentication';
    
    // Check what type of authenticator was used
    try {
      const transports = assertion.response?.transports || [];
      if (transports.includes('internal')) {
        // Platform authenticator (device's built-in biometric/PIN)
        verificationMethod = 'Device Biometric/PIN';
      } else if (transports.includes('usb')) {
        verificationMethod = 'USB Security Key';
      } else if (transports.includes('nfc')) {
        verificationMethod = 'NFC Device';
      } else if (transports.includes('ble')) {
        verificationMethod = 'Bluetooth Device';
      }
    } catch (e) {
      console.log('Unable to determine authenticator type');
    }

    console.log('✅ Device unlock verification successful!');
    console.log('Method:', verificationMethod);

    return {
      success: true,
      verified: true,
      method: verificationMethod,
      timestamp: new Date().toISOString(),
      credentialId: arrayBufferToBase64(assertion.id)
    };

  } catch (error) {
    console.error('❌ Device unlock verification error:', error);

    // Handle specific error cases
    let errorMessage = 'Device verification failed';
    
    if (error.name === 'NotAllowedError') {
      errorMessage = 'Verification cancelled or timeout exceeded';
    } else if (error.name === 'InvalidStateError') {
      errorMessage = 'No compatible authenticators found on this device';
    } else if (error.name === 'NotSupportedError') {
      errorMessage = 'Device unlock verification not supported';
    } else if (error.name === 'SecurityError') {
      errorMessage = 'Security error: Cannot verify device in this context';
    }

    return {
      success: false,
      verified: false,
      error: errorMessage
    };
  }
};

/**
 * Quick device unlock verification (with timeout and retry logic)
 * @param {string} studentId - Student identifier
 * @param {number} maxAttempts - Maximum verification attempts (default: 3)
 * @returns {Promise<{success: boolean, verified: boolean, attempts: number, error?: string}>}
 */
export const quickDeviceUnlockVerification = async (studentId, maxAttempts = 3) => {
  let attempts = 0;

  while (attempts < maxAttempts) {
    attempts++;
    
    console.log(`🔐 Device unlock verification attempt ${attempts}/${maxAttempts}`);
    
    const result = await requestDeviceUnlockVerification(studentId);
    
    if (result.verified) {
      return {
        success: true,
        verified: true,
        attempts: attempts
      };
    }

    // If cancelled on first attempt, don't retry
    if (attempts === 1 && result.error?.includes('cancelled')) {
      return {
        success: false,
        verified: false,
        attempts: attempts,
        error: result.error
      };
    }

    // On failure, optionally retry
    if (attempts < maxAttempts) {
      console.log(`⚠️ Verification failed. Attempt ${attempts + 1} available.`);
      // Could add delay here: await new Promise(r => setTimeout(r, 1000));
    }
  }

  return {
    success: false,
    verified: false,
    attempts: attempts,
    error: `Device unlock verification failed after ${maxAttempts} attempts`
  };
};

/**
 * Store device unlock verification record
 * @param {string} studentId - Student identifier
 * @param {Object} verificationData - Verification result data
 */
export const storeDeviceUnlockRecord = (studentId, verificationData) => {
  try {
    const records = JSON.parse(localStorage.getItem('deviceUnlockRecords') || '{}');
    
    if (!records[studentId]) {
      records[studentId] = [];
    }

    records[studentId].push({
      ...verificationData,
      timestamp: new Date().toISOString(),
      sessionId: window.sessionStorage.getItem('sessionId') || 'unknown'
    });

    // Keep only last 20 records per student
    if (records[studentId].length > 20) {
      records[studentId] = records[studentId].slice(-20);
    }

    localStorage.setItem('deviceUnlockRecords', JSON.stringify(records));
    
    console.log('✅ Device unlock record stored');
    return true;
  } catch (error) {
    console.error('Error storing device unlock record:', error);
    return false;
  }
};

/**
 * Get device unlock verification history for a student
 * @param {string} studentId - Student identifier
 * @returns {Array} Array of verification records
 */
export const getDeviceUnlockHistory = (studentId) => {
  try {
    const records = JSON.parse(localStorage.getItem('deviceUnlockRecords') || '{}');
    return records[studentId] || [];
  } catch (error) {
    console.error('Error retrieving device unlock history:', error);
    return [];
  }
};

/**
 * Check if student has recent valid device unlock verification
 * Uses verification within last 5 minutes as valid
 * @param {string} studentId - Student identifier
 * @param {number} validityMinutes - How many minutes to consider verification valid (default: 5)
 * @returns {boolean} True if recent valid verification exists
 */
export const hasRecentDeviceUnlockVerification = (studentId, validityMinutes = 5) => {
  try {
    const history = getDeviceUnlockHistory(studentId);
    
    if (history.length === 0) return false;

    const lastVerification = history[history.length - 1];
    const lastVerificationTime = new Date(lastVerification.timestamp);
    const now = new Date();
    const minutesDiff = (now - lastVerificationTime) / (1000 * 60);

    const isRecent = minutesDiff <= validityMinutes;
    const isSuccessful = lastVerification.verified === true;

    console.log(`Last device unlock verification: ${minutesDiff.toFixed(1)} minutes ago (Valid: ${isRecent && isSuccessful})`);

    return isRecent && isSuccessful;
  } catch (error) {
    console.error('Error checking recent verification:', error);
    return false;
  }
};
