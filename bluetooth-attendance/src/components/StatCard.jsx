import React from 'react';
import { motion } from 'framer-motion';
import AnimatedCounter from './AnimatedCounter';

const StatCard = ({ icon: Icon, title, value, suffix = '', color = 'blue', delay = 0 }) => {
  const colorMap = {
    blue: 'from-blue-500/20 to-blue-600/20 border-blue-500/30',
    green: 'from-green-500/20 to-green-600/20 border-green-500/30',
    red: 'from-red-500/20 to-red-600/20 border-red-500/30',
    purple: 'from-purple-500/20 to-purple-600/20 border-purple-500/30',
  };

  const iconColorMap = {
    blue: 'text-blue-400',
    green: 'text-green-400',
    red: 'text-red-400',
    purple: 'text-purple-400',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      whileHover={{ scale: 1.05, transition: { duration: 0.2 } }}
      className={`bg-gradient-to-br ${colorMap[color]} rounded-2xl p-6 border backdrop-blur-md shadow-lg hover:shadow-xl transition-all duration-300`}
    >
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-slate-400 text-sm font-medium mb-2">{title}</p>
          <h3 className="text-3xl font-bold text-white">
            <AnimatedCounter to={value} suffix={suffix} duration={1.5} />
          </h3>
        </div>
        <div className={`${iconColorMap[color]} text-4xl opacity-80`}>
          {Icon && <Icon />}
        </div>
      </div>
    </motion.div>
  );
};

export default StatCard;
