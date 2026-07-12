import React from 'react';

const Loader = ({ fullScreen = false, size = 'md', className = '' }) => {
  const sizeClasses = {
    sm: 'w-6 h-6 border-2',
    md: 'w-10 h-10 border-3',
    lg: 'w-16 h-16 border-4',
  };

  const loaderContent = (
    <div className={`relative ${className}`}>
      <div
        className={`${sizeClasses[size] || sizeClasses.md} rounded-full border-white/10 border-t-purple-500 animate-spin`}
      />
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 bg-[#030014]/80 backdrop-blur-xl z-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          {loaderContent}
          <p className="text-gray-400 text-sm font-medium tracking-wide animate-pulse">
            Loading HireSense AI...
          </p>
        </div>
      </div>
    );
  }

  return loaderContent;
};

export default Loader;
