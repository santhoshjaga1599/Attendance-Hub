import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Radio, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Toast from '../components/Toast';

const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('student');
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const demoAccounts = [
    { email: 'admin@sece.ac.in', password: 'admin123', role: 'admin', name: 'Admin' },
    { email: 'teacher@sece.ac.in', password: 'teacher123', role: 'teacher', name: 'Teacher' },
    { email: 'rajesh@sece.ac.in', password: 'student123', role: 'student', name: 'Rajesh Kumar' },
  ];

  const handleLogin = (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    setTimeout(() => {
      if (!email || !password) {
        setError('Please fill in all fields');
        setIsLoading(false);
        return;
      }

      const success = login(email, password, role);
      if (success) {
        setToast({ message: 'Login successful!', type: 'success' });
        setTimeout(() => {
          navigate(`/${role.toLowerCase()}`);
        }, 500);
      } else {
        setError('Invalid credentials');
        setIsLoading(false);
      }
    }, 500);
  };

  const fillDemo = (account) => {
    setEmail(account.email);
    setPassword(account.password);
    setRole(account.role);
    setError('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
      {toast && (
        <div className="fixed top-4 right-4">
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        </div>
      )}

      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-700 rounded-full flex items-center justify-center">
              <Radio className="text-white" size={32} />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-white mb-2">AttendanceHub</h1>
          <p className="text-gray-400">Smart Attendance Management System</p>
        </div>

        {/* Login Card */}
        <div className="bg-gray-800 rounded-2xl shadow-2xl border border-gray-700 p-8 animate-fade-in">
          <form onSubmit={handleLogin}>
            {/* Role Selection */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-300 mb-3">Select Role</label>
              <div className="grid grid-cols-3 gap-3">
                {['student', 'teacher', 'admin'].map(r => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`py-2 px-4 rounded-lg font-medium transition-all duration-200 capitalize ${
                      role === r
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* Email */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-300 mb-2">Official Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-200"
                placeholder="Enter official email (e.g., rajesh@sece.ac.in)"
              />
            </div>

            {/* Password */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-300 mb-2">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-200"
                placeholder="Enter password"
              />
            </div>

            {/* Error */}
            {error && (
              <div className="mb-6 p-3 bg-red-600 bg-opacity-20 border border-red-500 rounded-lg flex items-center gap-2 text-red-400">
                <AlertCircle size={18} />
                <span className="text-sm">{error}</span>
              </div>
            )}

            {/* Login Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2 px-4 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Logging in...' : 'Login'}
            </button>
          </form>

          {/* Demo Accounts */}
          <div className="mt-8 pt-6 border-t border-gray-700">
            <p className="text-sm text-gray-400 text-center mb-4">Demo Accounts:</p>
            <div className="space-y-2">
              {demoAccounts.map((account, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => fillDemo(account)}
                  className="w-full text-left p-3 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors duration-200"
                >
                  <div className="text-sm font-medium text-white">{account.name}</div>
                  <div className="text-xs text-gray-400">
                    {account.email} / {account.password} ({account.role})
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-gray-400 text-xs mt-8">
          This is a demo system. Data is stored locally in your browser.
        </p>
      </div>
    </div>
  );
};

export default Login;
