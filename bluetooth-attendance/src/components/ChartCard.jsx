import React from 'react';
import { motion } from 'framer-motion';

const ChartCard = ({ title, children, delay = 0 }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-6 shadow-xl border border-slate-700/50 hover:border-blue-500/50 transition-all duration-300"
    >
      {title && (
        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <div className="w-1 h-6 bg-gradient-to-r from-blue-400 to-blue-600 rounded-full"></div>
          {title}
        </h3>
      )}
      <div className="w-full overflow-x-auto">
        {children}
      </div>
    </motion.div>
  );
};

export default ChartCard;
