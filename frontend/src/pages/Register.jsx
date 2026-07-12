import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { Eye, EyeOff, Lock, Mail, User, Phone, ShieldAlert, Check } from 'lucide-react';
import { motion } from 'framer-motion';
import Button from '../components/Button';

const Register = () => {
  const { register: signup } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [passwordValue, setPasswordValue] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      full_name: '',
      username: '',
      email: '',
      mobile_number: '',
      password: '',
      confirm_password: '',
      role: 'candidate',
    }
  });

  // Watch password value to calculate strength
  const watchPassword = watch('password', '');

  const getPasswordStrength = (pwd) => {
    if (!pwd) return { score: 0, label: 'None', color: 'bg-white/10' };
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[!@#$%^&*(),.?":{}|<>]/.test(pwd)) score++;

    switch (score) {
      case 1:
        return { score, label: 'Weak', color: 'bg-rose-500', text: 'text-rose-400' };
      case 2:
      case 3:
        return { score, label: 'Medium', color: 'bg-amber-500', text: 'text-amber-400' };
      case 4:
        return { score, label: 'Strong', color: 'bg-emerald-500', text: 'text-emerald-400' };
      default:
        return { score: 0, label: 'Weak', color: 'bg-rose-500', text: 'text-rose-400' };
    }
  };

  const strength = getPasswordStrength(watchPassword);

  const onSubmit = async (data) => {
    setLoading(true);
    const result = await signup(data);
    setLoading(false);

    if (result.success) {
      showToast(result.message || 'Account created successfully!', 'success');
      navigate('/login');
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
        className="w-full max-w-lg my-12"
      >
        {/* Header Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-500 flex items-center justify-center font-bold text-white shadow-lg shadow-purple-500/20 text-lg mb-3">
            H
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Create Account</h2>
          <p className="text-gray-400 text-sm mt-1">Start your AI-powered recruitment assessment</p>
        </div>

        {/* Form Card */}
        <div className="glass-panel border border-white/5 rounded-3xl p-8 shadow-2xl">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            
            {/* Grid for Name & Username */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-4 top-3.5 w-4 h-4 text-gray-500" />
                  <input
                    type="text"
                    placeholder="John Doe"
                    className={`w-full glass-input rounded-xl pl-11 pr-4 py-3 text-sm focus:outline-none focus:border-purple-500 transition-all ${
                      errors.full_name ? 'border-rose-500/50 focus:border-rose-500' : 'border-white/10'
                    }`}
                    {...register('full_name', { required: 'Full name is required' })}
                  />
                </div>
                {errors.full_name && (
                  <span className="text-rose-400 text-xs mt-1.5 flex items-center gap-1">
                    <ShieldAlert className="w-3 h-3" />
                    {errors.full_name.message}
                  </span>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">
                  Username
                </label>
                <div className="relative">
                  <User className="absolute left-4 top-3.5 w-4 h-4 text-gray-500" />
                  <input
                    type="text"
                    placeholder="johndoe12"
                    className={`w-full glass-input rounded-xl pl-11 pr-4 py-3 text-sm focus:outline-none focus:border-purple-500 transition-all ${
                      errors.username ? 'border-rose-500/50 focus:border-rose-500' : 'border-white/10'
                    }`}
                    {...register('username', { 
                      required: 'Username is required',
                      minLength: { value: 4, message: 'Minimum 4 characters required' }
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
            </div>

            {/* Email & Mobile Number Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-4 top-3.5 w-4 h-4 text-gray-500" />
                  <input
                    type="email"
                    placeholder="john@example.com"
                    className={`w-full glass-input rounded-xl pl-11 pr-4 py-3 text-sm focus:outline-none focus:border-purple-500 transition-all ${
                      errors.email ? 'border-rose-500/50 focus:border-rose-500' : 'border-white/10'
                    }`}
                    {...register('email', { 
                      required: 'Email is required',
                      pattern: { value: /^\S+@\S+$/i, message: 'Invalid email address' }
                    })}
                  />
                </div>
                {errors.email && (
                  <span className="text-rose-400 text-xs mt-1.5 flex items-center gap-1">
                    <ShieldAlert className="w-3 h-3" />
                    {errors.email.message}
                  </span>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">
                  Mobile Number
                </label>
                <div className="relative">
                  <Phone className="absolute left-4 top-3.5 w-4 h-4 text-gray-500" />
                  <input
                    type="tel"
                    placeholder="+1 555-0199"
                    className={`w-full glass-input rounded-xl pl-11 pr-4 py-3 text-sm focus:outline-none focus:border-purple-500 transition-all ${
                      errors.mobile_number ? 'border-rose-500/50 focus:border-rose-500' : 'border-white/10'
                    }`}
                    {...register('mobile_number', { required: 'Mobile number is required' })}
                  />
                </div>
                {errors.mobile_number && (
                  <span className="text-rose-400 text-xs mt-1.5 flex items-center gap-1">
                    <ShieldAlert className="w-3 h-3" />
                    {errors.mobile_number.message}
                  </span>
                )}
              </div>
            </div>

            {/* Select Role */}
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">
                Register as
              </label>
              <div className="grid grid-cols-3 gap-3">
                {['Candidate', 'Recruiter', 'HR'].map((roleName) => {
                  const val = roleName.toLowerCase();
                  return (
                    <label
                      key={val}
                      className="border border-white/10 rounded-xl p-3 flex flex-col items-center justify-center cursor-pointer hover:bg-white/5 transition-all relative"
                    >
                      <input
                        type="radio"
                        value={val}
                        className="sr-only"
                        {...register('role')}
                      />
                      <span className="text-sm font-semibold text-white">{roleName}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Password & Confirm Password Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-4 top-3.5 w-4 h-4 text-gray-500" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    className={`w-full glass-input rounded-xl pl-11 pr-11 py-3 text-sm focus:outline-none focus:border-purple-500 transition-all ${
                      errors.password ? 'border-rose-500/50 focus:border-rose-500' : 'border-white/10'
                    }`}
                    {...register('password', { required: 'Password is required' })}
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

              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-4 top-3.5 w-4 h-4 text-gray-500" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    className={`w-full glass-input rounded-xl pl-11 pr-11 py-3 text-sm focus:outline-none focus:border-purple-500 transition-all ${
                      errors.confirm_password ? 'border-rose-500/50 focus:border-rose-500' : 'border-white/10'
                    }`}
                    {...register('confirm_password', {
                      required: 'Please confirm your password',
                      validate: (value) => value === watchPassword || 'Passwords do not match',
                    })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-4 top-3.5 text-gray-500 hover:text-white cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.confirm_password && (
                  <span className="text-rose-400 text-xs mt-1.5 flex items-center gap-1">
                    <ShieldAlert className="w-3 h-3" />
                    {errors.confirm_password.message}
                  </span>
                )}
              </div>
            </div>

            {/* Password Strength Indicator */}
            {watchPassword && (
              <div className="space-y-1.5 pt-1">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-gray-400 font-medium">Password Strength:</span>
                  <span className={`font-bold ${strength.text}`}>{strength.label}</span>
                </div>
                <div className="flex gap-1.5 h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                  <div className={`h-full ${strength.color} transition-all duration-300`} style={{ width: `${(strength.score / 4) * 100}%` }} />
                </div>
                <span className="text-[10px] text-gray-500 leading-normal block">
                  Must be at least 8 characters, containing uppercase, lowercase, numbers, and special characters.
                </span>
              </div>
            )}

            {/* Submit Button */}
            <Button
              type="submit"
              variant="primary"
              className="w-full py-3 mt-4"
              loading={loading}
            >
              Create Account
            </Button>
          </form>

          <div className="text-center mt-6 pt-6 border-t border-white/5">
            <p className="text-sm text-gray-400">
              Already have an account?{' '}
              <Link to="/login" className="text-purple-400 hover:text-purple-300 font-bold transition-colors">
                Sign In
              </Link>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Register;
