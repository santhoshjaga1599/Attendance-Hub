/**
 * Device Detection and Management Utilities
 * Captures device fingerprint, ID, biometric capabilities, etc.
 */

/**
 * Generate unique device ID based on device fingerprint
 */
export const generateDeviceId = () => {
  try {
    const nav = window.navigator;
    const screen = window.screen;
    
    const browserData = {
      userAgent: nav.userAgent,
      language: nav.language,
      screenResolution: `${screen.width}x${screen.height}`,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      colorDepth: screen.colorDepth,
      platform: nav.platform,
      timestamp: Date.now(),
    };

    const dataString = JSON.stringify(browserData);
    let hash = 0;
    for (let i = 0; i < dataString.length; i++) {
      const char = dataString.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }

    return `DEVICE_${Math.abs(hash).toString(16).toUpperCase().slice(0, 12)}`;
  } catch (error) {
    console.error('Error generating device ID:', error);
    return `DEVICE_${Math.random().toString(36).substr(2, 12).toUpperCase()}`;
  }
};

/**
 * Get comprehensive device info
 */
export const getCurrentDeviceInfo = () => {
  const deviceId = generateDeviceId();
  const nav = navigator;
  
  return {
    deviceId,
    deviceName: getDeviceName(),
    userAgent: nav.userAgent,
    language: nav.language,
    platform: nav.platform,
    screen: {
      width: window.screen.width,
      height: window.screen.height,
      colorDepth: window.screen.colorDepth,
    },
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    timestamp: new Date().toISOString(),
    biometricAvailable: checkBiometricAvailability(),
  };
};

/**
 * Get device name based on user agent
 */
export const getDeviceName = () => {
  const userAgent = navigator.userAgent;
  
  if (/iPhone/.test(userAgent)) return 'Apple iPhone';
  if (/iPad/.test(userAgent)) return 'Apple iPad';
  if (/Android/.test(userAgent)) return 'Android Device';
  if (/Windows/.test(userAgent)) return 'Windows PC';
  if (/Mac/.test(userAgent)) return 'Apple Mac';
  if (/Linux/.test(userAgent)) return 'Linux';
  
  return 'Unknown Device';
};

/**
 * Check if device supports biometric authentication
 */
export const checkBiometricAvailability = () => {
  const hasTouchID = navigator.webauthn !== undefined;
  const hasWebAuthn = typeof PublicKeyCredential !== 'undefined';
  
  return {
    webAuthn: hasWebAuthn,
    touchID: hasTouchID,
    available: hasWebAuthn || hasTouchID,
  };
};

/**
 * Get device capabilities for storage
 */
export const getDeviceCapabilities = () => {
  return {
    biometric: checkBiometricAvailability(),
    camera: navigator.mediaDevices?.getUserMedia !== undefined,
    geolocation: navigator.geolocation !== undefined,
    storage: localStorage !== undefined,
  };
};

/**
 * Verify if device matches registered device
 */
export const verifyDevice = (storedDeviceId, currentDeviceId) => {
  return storedDeviceId === currentDeviceId;
};

/**
 * Check if biometric is available
 */
export const isBiometricAvailable = () => {
  if (window.PublicKeyCredential !== undefined && 
      window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable !== undefined) {
    return window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  }
  return Promise.resolve(false);
};

/**
 * Simulate biometric authentication (since real biometric API is very limited)
 * In production, would use WebAuthn API for real biometric support
 */
export const simulateBiometricAuth = async (enrolledBiometric, currentBiometric) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      // Simple comparison for demo
      // In production, would use secure biometric matching
      const match = enrolledBiometric === currentBiometric;
      resolve(match);
    }, 800);
  });
};
