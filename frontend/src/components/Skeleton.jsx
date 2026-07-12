import React from 'react';

const Skeleton = ({ className = '', variant = 'rect', width, height }) => {
  const getShapeClass = () => {
    switch (variant) {
      case 'circle':
        return 'rounded-full';
      case 'text':
        return 'rounded-md h-4 w-full';
      default:
        return 'rounded-xl';
    }
  };

  const style = {
    width: width || undefined,
    height: height || undefined,
  };

  return (
    <div
      style={style}
      className={`relative overflow-hidden bg-white/5 animate-pulse ${getShapeClass()} ${className}`}
    >
      <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/5 to-transparent animate-[shimmer_1.5s_infinite]" />
    </div>
  );
};

export default Skeleton;
