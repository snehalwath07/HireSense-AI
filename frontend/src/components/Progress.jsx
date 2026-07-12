import React from 'react';

const Progress = ({ value = 0, max = 100, className = '', height = 'h-2' }) => {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

  return (
    <div className={`w-full bg-white/5 rounded-full overflow-hidden ${height} ${className}`}>
      <div
        className="h-full bg-gradient-to-r from-purple-500 via-indigo-500 to-teal-400 transition-all duration-500 ease-out rounded-full"
        style={{ width: `${percentage}%` }}
      />
    </div>
  );
};

export default Progress;
