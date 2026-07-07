import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

const AnimatedCounter = ({ from = 0, to, duration = 2, suffix = '', prefix = '' }) => {
  const [count, setCount] = useState(from);

  useEffect(() => {
    let start = from;
    const range = to - from;
    const increment = range / (duration * 60); // 60 FPS
    let current = start;

    const timer = setInterval(() => {
      current += increment;
      if ((range > 0 && current >= to) || (range < 0 && current <= to)) {
        setCount(Math.round(to));
        clearInterval(timer);
      } else {
        setCount(Math.round(current));
      }
    }, 1000 / 60);

    return () => clearInterval(timer);
  }, [from, to, duration]);

  return (
    <motion.span
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      {prefix}{count.toLocaleString()}{suffix}
    </motion.span>
  );
};

export default AnimatedCounter;
