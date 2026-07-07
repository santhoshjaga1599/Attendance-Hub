import React from 'react';

const Card = ({ children, className = '', title = null, icon: Icon = null }) => {
  return (
    <div className={`bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-700 ${className}`}>
      {(title || Icon) && (
        <div className="flex items-center gap-3 mb-4">
          {Icon && <Icon size={24} className="text-blue-500" />}
          {title && <h2 className="text-lg font-semibold text-white">{title}</h2>}
        </div>
      )}
      {children}
    </div>
  );
};

export default Card;

