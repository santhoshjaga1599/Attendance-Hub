import React from 'react';
import { Clock, Calendar } from 'lucide-react';
import { formatDateTime } from '../utils/helpers';

const Navbar = ({ title = 'Dashboard' }) => {
  const currentTime = new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  const currentDate = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="bg-gray-800 border-b border-gray-700 sticky top-0 z-10">
      <div className="px-6 py-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">{title}</h1>
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 text-gray-300">
            <Calendar size={18} />
            <span className="text-sm">{currentDate}</span>
          </div>
          <div className="flex items-center gap-2 text-gray-300">
            <Clock size={18} />
            <span className="text-sm">{currentTime}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Navbar;
