import React, { useState, useEffect } from 'react';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import './styles.css';

/**
 * Main App Component
 * Handles authentication state and navigation between Login and Dashboard
 */
function App() {
  const [studentName, setStudentName] = useState(null);
  const [loading, setLoading] = useState(true);

  /**
   * Check if student name exists in localStorage on app load
   * If exists, skip login and go directly to dashboard
   */
  useEffect(() => {
    const savedName = localStorage.getItem('studentName');
    if (savedName) {
      setStudentName(savedName);
    }
    setLoading(false);
  }, []);

  /**
   * Handle login - save student name to localStorage and update state
   */
  const handleLogin = (name) => {
    localStorage.setItem('studentName', name);
    setStudentName(name);
  };

  /**
   * Handle logout - clear student name from localStorage and return to login
   */
  const handleLogout = () => {
    localStorage.removeItem('studentName');
    setStudentName(null);
  };

  if (loading) {
    return (
      <div className="app-container loading-container">
        <div className="loader"></div>
      </div>
    );
  }

  return (
    <div className="app-container">
      {studentName ? (
        <Dashboard studentName={studentName} onLogout={handleLogout} />
      ) : (
        <Login onLogin={handleLogin} />
      )}
    </div>
  );
}

export default App;
