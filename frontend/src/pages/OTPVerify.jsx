import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { ShieldCheck, ShieldAlert, ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';
import Button from '../components/Button';

const OTPVerify = () => {
  const { verifyOtp } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  // Retrieve email from location state
  useEffect(() => {
    if (location.state && location.state.email) {
      setEmail(location.state.email);
    } else {
      showToast('Session expired. Please request OTP again.', 'warning');
      navigate('/forgot-password');
    }
  }, [location, navigate, showToast]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      otp: '',
    }
  });

  const onSubmit = async (data) => {
    setLoading(true);
    const result = await verifyOtp(email, data.otp);
    setLoading(false);

    if (result.success) {
      showToast('OTP verified successfully!', 'success');
      // Navigate to reset password with email
      navigate('/reset-password', { state: { email } });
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
          <h2 className="text-2xl font-bold text-white tracking-tight">Verify OTP</h2>
          <p className="text-gray-400 text-sm mt-1">We have sent a verification code to your email</p>
        </div>

        <div className="glass-panel border border-white/5 rounded-3xl p-8 shadow-2xl">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <p className="text-sm text-gray-400 mb-4 leading-relaxed">
                Please enter the 6-digit verification code sent to <strong className="text-white">{email}</strong>.
              </p>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">
                OTP Code
              </label>
              <div className="relative">
                <ShieldCheck className="absolute left-4 top-3.5 w-4 h-4 text-gray-500" />
                <input
                  type="text"
                  maxLength={6}
                  placeholder="123456"
                  className={`w-full glass-input rounded-xl pl-11 pr-4 py-3 text-sm focus:outline-none focus:border-purple-500 tracking-[0.3em] font-mono text-center transition-all ${
                    errors.otp ? 'border-rose-500/50 focus:border-rose-500' : 'border-white/10'
                  }`}
                  {...register('otp', { 
                    required: 'OTP code is required',
                    pattern: { value: /^[0-9]{6}$/, message: 'OTP must be exactly 6 digits' }
                  })}
                />
              </div>
              {errors.otp && (
                <span className="text-rose-400 text-xs mt-1.5 flex items-center gap-1">
                  <ShieldAlert className="w-3 h-3" />
                  {errors.otp.message}
                </span>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-full py-3"
              loading={loading}
            >
              Verify Code
            </Button>
          </form>

          <div className="text-center mt-6 pt-6 border-t border-white/5">
            <Link to="/forgot-password" className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors">
              <ArrowLeft className="w-4 h-4" />
              Change Email
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default OTPVerify;
