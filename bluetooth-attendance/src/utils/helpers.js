/**
 * Helper Functions
 */

export const formatDate = (date) => {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatTime = (date) => {
  return new Date(date).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

export const formatDateTime = (date) => {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

export const generateId = () => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

export const generateDeviceId = () => {
  return `DEVICE_${Math.random().toString(36).substr(2, 5).toUpperCase()}`;
};

export const generateBeaconId = () => {
  return `BEACON_${Math.random().toString(36).substr(2, 5).toUpperCase()}`;
};

export const getRandomRSSI = () => {
  // RSSI values range from -40 (close) to -100 (far)
  return Math.floor(Math.random() * (- 40 - (-100) + 1)) + (-100);
};

export const calculateAttendancePercentage = (present, total) => {
  if (total === 0) return 0;
  return Math.round((present / total) * 100);
};

export const generateCSV = (headers, data) => {
  const csvContent = [
    headers.join(','),
    ...data.map(row => headers.map(header => row[header] || '').join(','))
  ].join('\n');

  return csvContent;
};

export const downloadCSV = (csvContent, filename) => {
  const element = document.createElement('a');
  element.setAttribute('href', 'data:text/csv;charset=utf-8,' + encodeURIComponent(csvContent));
  element.setAttribute('download', filename);
  element.style.display = 'none';
  document.body.appendChild(element);
  element.click();
  document.body.removeChild(element);
};

export const isTimeInWindow = (checkTime, windowStart, windowEnd) => {
  if (!windowStart || !windowEnd) return true;
  
  const [checkHour, checkMin] = checkTime.split(':').map(Number);
  const [startHour, startMin] = windowStart.split(':').map(Number);
  const [endHour, endMin] = windowEnd.split(':').map(Number);

  const checkMs = checkHour * 60 + checkMin;
  const startMs = startHour * 60 + startMin;
  const endMs = endHour * 60 + endMin;

  return checkMs >= startMs && checkMs <= endMs;
};
