import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { Eye, EyeOff, Lock, Mail, ShieldAlert, Cpu } from 'lucide-react';
import { motion } from 'framer-motion';
import Button from '../components/Button';

const Login = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      username: '',
      password: '',
      rememberMe: false
    }
  });

  // Where to redirect after login
  const from = location.state?.from?.pathname || '/dashboard';

  const onSubmit = async (data) => {
    setLoading(true);
    const result = await login(data.username, data.password);
    setLoading(false);

    if (result.success) {
      showToast('Logged in successfully!', 'success');
      
      // Save rememberMe flag if checked
      if (data.rememberMe) {
        localStorage.setItem('remember_me', 'true');
      } else {
        localStorage.removeItem('remember_me');
      }

      navigate(from, { replace: true });
    } else {
      showToast(result.message, 'error');
    }
  };

  return (
    <div className="min-h-screen bg-[#030014] flex items-center justify-center p-6 relative overflow-hidden">
      
      {/* Background Aurora Glows */}
      <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] rounded-full bg-purple-500/10 blur-[130px]" />
      <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] rounded-full bg-indigo-500/10 blur-[130px]" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        {/* Header Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-500 flex items-center justify-center font-bold text-white shadow-lg shadow-purple-500/20 text-lg mb-3">
            H
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Welcome back</h2>
          <p className="text-gray-400 text-sm mt-1">Access the HireSense AI candidate engine</p>
        </div>

        {/* Form Card */}
        <div className="glass-panel border border-white/5 rounded-3xl p-8 shadow-2xl">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            
            {/* Username / Email field */}
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">
                Username or Email
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-3.5 w-4 h-4 text-gray-500" />
                <input
                  type="text"
                  placeholder="Enter email or username"
                  className={`w-full glass-input rounded-xl pl-11 pr-4 py-3 text-sm focus:outline-none focus:border-purple-500 transition-all ${
                    errors.username ? 'border-rose-500/50 focus:border-rose-500' : 'border-white/10'
                  }`}
                  {...register('username', { 
                    required: 'Email or Username is required' 
                  })}
                />
              </div>
              {errors.username && (
                <span className="text-rose-400 text-xs mt-1.5 flex items-center gap-1">
                  <ShieldAlert className="w-3 h-3" />
                  {errors.username.message}
                </span>
              )}
            </div>

            {/* Password field */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-widest">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs text-purple-400 hover:text-purple-300 font-medium transition-colors">
                  Forgot Password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-3.5 w-4 h-4 text-gray-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••••••"
                  className={`w-full glass-input rounded-xl pl-11 pr-11 py-3 text-sm focus:outline-none focus:border-purple-500 transition-all ${
                    errors.password ? 'border-rose-500/50 focus:border-rose-500' : 'border-white/10'
                  }`}
                  {...register('password', { 
                    required: 'Password is required' 
                  })}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-3.5 text-gray-500 hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <span className="text-rose-400 text-xs mt-1.5 flex items-center gap-1">
                  <ShieldAlert className="w-3 h-3" />
                  {errors.password.message}
                </span>
              )}
            </div>

            {/* Remember Me */}
            <div className="flex items-center">
              <input
                id="rememberMe"
                type="checkbox"
                className="w-4 h-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500/20 bg-slate-900 border-white/15"
                {...register('rememberMe')}
              />
              <label htmlFor="rememberMe" className="ml-2 text-sm text-gray-400 cursor-pointer select-none">
                Remember this device
              </label>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              variant="primary"
              className="w-full py-3 mt-2"
              loading={loading}
            >
              Sign In
            </Button>
          </form>

          <div className="text-center mt-6 pt-6 border-t border-white/5">
            <p className="text-sm text-gray-400">
              New to HireSense?{' '}
              <Link to="/register" className="text-purple-400 hover:text-purple-300 font-bold transition-colors">
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;
