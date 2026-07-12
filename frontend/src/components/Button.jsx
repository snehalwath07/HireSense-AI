import React from 'react';
import { Loader2 } from 'lucide-react';

const Button = ({
  children,
  className = '',
  variant = 'primary',
  loading = false,
  disabled = false,
  type = 'button',
  onClick,
  ...props
}) => {
  const getVariantClasses = () => {
    switch (variant) {
      case 'primary':
        return 'gradient-btn text-white font-semibold shadow-lg hover:shadow-primary-500/25';
      case 'secondary':
        return 'bg-white/10 hover:bg-white/15 text-white border border-white/10 backdrop-blur-md';
      case 'outline':
        return 'bg-transparent hover:bg-white/5 text-gray-200 hover:text-white border border-gray-600 hover:border-gray-400';
      case 'danger':
        return 'bg-gradient-to-r from-rose-600 to-red-500 hover:from-rose-500 hover:to-red-400 text-white font-semibold shadow-md';
      default:
        return 'bg-primary-600 hover:bg-primary-500 text-white';
    }
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={`px-5 py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-2 cursor-pointer transition-all duration-200 active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed ${getVariantClasses()} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin text-white" />}
      {children}
    </button>
  );
};

export default Button;
