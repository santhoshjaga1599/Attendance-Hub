import React, { useState } from 'react';
import { FaSignInAlt } from 'react-icons/fa';

/**
 * Login Component
 * Simple and modern login screen for student name entry
 * Features:
 * - Student name input with validation
 * - Modern gradient background
 * - Glassmorphism card design
 * - Responsive layout
 */
function Login({ onLogin }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  /**
   * Handle form submission
   * Validates input and calls onLogin callback
   */
  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Validate input
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Please enter your name');
      return;
    }
    
    if (trimmedName.length < 2) {
      setError('Name must be at least 2 characters');
      return;
    }

    // Clear error and call login handler
    setError('');
    onLogin(trimmedName);
  };

  /**
   * Handle input change and clear errors
   */
  const handleChange = (e) => {
    setName(e.target.value);
    if (error) setError('');
  };

  return (
    <div className="login-wrapper">
      <div className="gradient-bg"></div>
      
      <div className="login-container glass-card">
        <div className="login-content">
          {/* Logo/Title */}
          <div className="login-header">
            <div className="logo-icon">
              <FaSignInAlt />
            </div>
            <h1>Attendance System</h1>
            <p className="subtitle">Bluetooth Beacon Scanner</p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label htmlFor="name" className="form-label">
                Student Name
              </label>
              <input
                type="text"
                id="name"
                className="form-input"
                placeholder="Enter your full name"
                value={name}
                onChange={handleChange}
                autoFocus
              />
              {error && (
                <span className="error-message">
                  ⚠️ {error}
                </span>
              )}
            </div>

            <button type="submit" className="btn btn-primary btn-large">
              <FaSignInAlt className="btn-icon" />
              Continue to Dashboard
            </button>
          </form>

          {/* Footer Info */}
          <div className="login-footer">
            <p className="info-text">
              Your attendance data is stored locally on your device
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
