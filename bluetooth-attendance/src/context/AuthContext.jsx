import React, { createContext, useContext, useState, useEffect } from 'react';
import { storage, initializeStorage } from '../utils/storage';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Clear old cache completely
    const PREFIX = 'beacon_';
    Object.keys(localStorage).forEach(key => {
      if (key.startsWith(PREFIX)) {
        localStorage.removeItem(key);
      }
    });
    
    // Force reinitialize storage with fresh data
    initializeStorage();

    // Check for logged-in user
    const savedUser = storage.getData('currentUser');
    if (savedUser) {
      setUser(savedUser);
    }
    setLoading(false);
  }, []);

  const login = (email, password, role) => {
    const users = storage.getData('users') || [];
    
    // Debug logging
    console.log('🔍 Login attempt:', { email, password, role });
    console.log('📊 Total users in system:', users.length);
    
    // Show all users with emails
    const userList = users.map(u => (`✓ ${u.name} (${u.email}) - ${u.role}`));
    console.table(userList);
    
    const foundUser = users.find(
      u => {
        const emailMatch = u.email === email;
        const passwordMatch = u.password === password;
        const roleMatch = u.role === role;
        
        if (u.email === email) {
          console.log(`✓ Email match for ${email}: password=${passwordMatch ? '✓' : '✗'}, role=${roleMatch ? '✓' : '✗'}`);
        }
        
        return emailMatch && passwordMatch && roleMatch;
      }
    );

    if (foundUser) {
      console.log('✅ Login successful for:', foundUser.name);
      const userData = {
        id: foundUser.id,
        email: foundUser.email,
        role: foundUser.role,
        name: foundUser.name,
        classId: foundUser.classId,
        registrationNumber: foundUser.registrationNumber,
        deviceId: foundUser.deviceId,
      };
      setUser(userData);
      storage.setData('currentUser', userData);
      return true;
    }
    
    console.log('❌ Login failed - user not found');
    return false;
  };

  const logout = () => {
    setUser(null);
    storage.remove('currentUser');
  };

  return (
    <AuthContext.Provider value={{ user, currentUser: user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
