import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { Mail, ArrowLeft, ShieldAlert } from 'lucide-react';
import { motion } from 'framer-motion';
import Button from '../components/Button';

const ForgotPassword = () => {
  const { forgotPassword } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      email: '',
    }
  });

  const onSubmit = async (data) => {
    setLoading(true);
    const result = await forgotPassword(data.email);
    setLoading(false);

    if (result.success) {
      showToast(result.message || 'OTP sent successfully!', 'success');
      // Pass email along in navigation state
      navigate('/otp-verify', { state: { email: data.email } });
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
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-500 flex items-center justify-center font-bold text-white shadow-lg shadow-purple-500/20 text-lg mb-3">
            H
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Forgot Password</h2>
          <p className="text-gray-400 text-sm mt-1">Reset your credentials securely</p>
        </div>

        <div className="glass-panel border border-white/5 rounded-3xl p-8 shadow-2xl">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <p className="text-sm text-gray-400 mb-4 leading-relaxed">
                Enter the email address associated with your account, and we will send you a 6-digit OTP code to verify your identity.
              </p>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">
                Email Address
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

            <Button
              type="submit"
              variant="primary"
              className="w-full py-3"
              loading={loading}
            >
              Send OTP Code
            </Button>
          </form>

          <div className="text-center mt-6 pt-6 border-t border-white/5">
            <Link to="/login" className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors">
              <ArrowLeft className="w-4 h-4" />
              Back to Login
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default ForgotPassword;
