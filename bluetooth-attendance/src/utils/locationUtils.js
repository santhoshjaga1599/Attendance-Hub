/**
 * Location Geofencing Utilities
 * Ensures students can only mark attendance when physically present in classroom
 */

const DEFAULT_GEOFENCE_RADIUS = 60; // 60 meters from classroom center

/**
 * Calculate distance between two coordinates using Haversine formula
 * Returns distance in meters
 */
export const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c; // Distance in km
  return distance * 1000; // Convert to meters
};

/**
 * Verify if student is within classroom geofence
 * Returns { isWithinGeofence: boolean, distance: number, error?: string }
 */
export const verifyLocationGeofence = (studentLocation, classroomLocation, radiusMeters = DEFAULT_GEOFENCE_RADIUS) => {
  if (!studentLocation || !studentLocation.latitude || !studentLocation.longitude) {
    return {
      isWithinGeofence: false,
      distance: null,
      error: 'Student location not available'
    };
  }

  if (!classroomLocation || !classroomLocation.latitude || !classroomLocation.longitude) {
    return {
      isWithinGeofence: false,
      distance: null,
      error: 'Classroom location not configured'
    };
  }

  const distance = calculateDistance(
    studentLocation.latitude,
    studentLocation.longitude,
    classroomLocation.latitude,
    classroomLocation.longitude
  );

  return {
    isWithinGeofence: distance <= radiusMeters,
    distance: Math.round(distance),
    radiusMeters,
    error: distance > radiusMeters ? `You are ${Math.round(distance)}m away from classroom (limit: ${radiusMeters}m)` : null
  };
};

/**
 * Request location from browser via Geolocation API
 * Returns Promise with { latitude, longitude, accuracy, timestamp }
 */
export const requestStudentLocation = async () => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation not supported on this device'));
      return;
    }

    const options = {
      enableHighAccuracy: true, // Use GPS if available
      timeout: 10000,
      maximumAge: 0 // Don't use cached location
    };

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: new Date().toISOString(),
          source: 'GPS'
        });
      },
      (error) => {
        reject(new Error(`Location request failed: ${error.message}`));
      },
      options
    );
  });
};

/**
 * Get mock location for testing (simulates classroom)
 * Used for demo/testing when GPS not available
 */
export const getMockClassroomLocation = () => {
  // Default test location (school building)
  return {
    latitude: 28.7041,
    longitude: 77.1025,
    name: 'School Building',
    radiusMeters: 60
  };
};

/**
 * Validate student location is within geofence range
 * Checks if student is within 60m of teacher's location
 */
export const validateGeofenceLocation = async (teacherLocation, radiusMeters = 60) => {
  try {
    const studentLocation = await requestStudentLocation();
    const geofenceCheck = verifyLocationGeofence(studentLocation, teacherLocation, radiusMeters);
    
    return {
      success: geofenceCheck.isWithinGeofence,
      studentLocation,
      distance: geofenceCheck.distance,
      radiusMeters: geofenceCheck.radiusMeters,
      error: geofenceCheck.error,
      message: geofenceCheck.isWithinGeofence 
        ? `✅ Location verified: ${geofenceCheck.distance}m from classroom` 
        : `❌ ${geofenceCheck.error}`
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
      message: `📍 Location error: ${error.message}`
    };
  }
};

/**
 * Store classroom location for QR code session
 */
export const storeQRSessionLocation = (qrCodeId, location) => {
  const sessions = JSON.parse(localStorage.getItem('qrSessions') || '{}');
  sessions[qrCodeId] = {
    ...location,
    generatedAt: new Date().toISOString()
  };
  localStorage.setItem('qrSessions', JSON.stringify(sessions));
};

/**
 * Retrieve classroom location from QR code session
 */
export const getQRSessionLocation = (qrCodeId) => {
  const sessions = JSON.parse(localStorage.getItem('qrSessions') || '{}');
  return sessions[qrCodeId] || null;
};

/**
 * Format location string for display
 */
export const formatLocation = (latitude, longitude) => {
  return `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
};

/**
 * Check if location data is fresh (within last 1 minute)
 */
export const isLocationFresh = (timestamp, maxAgeMins = 1) => {
  if (!timestamp) return false;
  const locationTime = new Date(timestamp).getTime();
  const now = new Date().getTime();
  const ageInMins = (now - locationTime) / 60000;
  return ageInMins <= maxAgeMins;
};

export const locationUtils = {
  calculateDistance,
  verifyLocationGeofence,
  requestStudentLocation,
  getMockClassroomLocation,
  storeQRSessionLocation,
  getQRSessionLocation,
  formatLocation,
  isLocationFresh,
  DEFAULT_GEOFENCE_RADIUS
};
