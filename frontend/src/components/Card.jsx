import React from 'react';
import { motion as Motion } from 'framer-motion';

const Card = ({ children, bg, className = '' }) => {
  return (
    <Motion.div
      className={`bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 transition-all hover:shadow-md hover:border-blue-200 dark:hover:border-blue-500 ${
        bg || ''
      } ${className}`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.25 }}
    >
      {children}
    </Motion.div>
  );
};

export default Card;
