import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { useForm } from 'react-hook-form';
import GlassCard from '../components/GlassCard';
import Button from '../components/Button';
import api from '../services/api';
import { User, ShieldAlert, KeyRound, AlertTriangle, Image as ImageIcon } from 'lucide-react';

const Profile = () => {
  const { user, profile, updateProfile, updateUser, logout } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('general');
  const [profileLoading, setProfileLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Forms
  const {
    register: registerGeneral,
    handleSubmit: handleGeneralSubmit,
    formState: { errors: generalErrors },
  } = useForm({
    defaultValues: {
      full_name: profile?.full_name || '',
      email: user?.email || '',
      mobile_number: user?.mobile_number || '',
      bio: profile?.bio || '',
      skills: profile?.skills || '',
      experience_years: profile?.experience_years || '',
      job_role: profile?.job_role || '',
    }
  });

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPasswordForm,
    watch: watchPassword,
    formState: { errors: passwordErrors },
  } = useForm({
    defaultValues: {
      old_password: '',
      new_password: '',
      confirm_new_password: '',
    }
  });

  const {
    register: registerDelete,
    handleSubmit: handleDeleteSubmit,
    formState: { errors: deleteErrors },
  } = useForm();

  const onUpdateGeneral = async (data) => {
    setProfileLoading(true);
    try {
      const res = await api.put('/profile/update', data);
      updateUser(res.data.user);
      updateProfile(res.data.profile);
      showToast('Profile updated successfully!', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update profile.', 'error');
    } finally {
      setProfileLoading(false);
    }
  };

  const onChangePassword = async (data) => {
    setPasswordLoading(true);
    try {
      const res = await api.put('/profile/change-password', data);
      showToast('Password changed successfully!', 'success');
      resetPasswordForm();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to change password.', 'error');
    } finally {
      setPasswordLoading(false);
    }
  };

  const onDeleteAccount = async (data) => {
    setDeleteLoading(true);
    try {
      await api.delete('/profile/delete', { data });
      showToast('Your account was successfully deleted.', 'info');
      logout();
    } catch (err) {
      showToast(err.response?.data?.message || 'Incorrect password.', 'error');
    } finally {
      setDeleteLoading(false);
      setShowDeleteModal(false);
    }
  };

  const handleAvatarSelect = async (avatarUrl) => {
    try {
      const res = await api.post('/profile/upload-image', { image_url: avatarUrl });
      updateProfile(res.data.profile);
      showToast('Profile image updated!', 'success');
    } catch (err) {
      showToast('Failed to update avatar.', 'error');
    }
  };

  const presetAvatars = [
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
  ];

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold text-white tracking-tight">Profile Settings</h2>
        <p className="text-sm text-gray-400">Configure your profile details and security credentials.</p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-white/5 gap-6">
        {[
          { id: 'general', name: 'General Details', icon: User },
          { id: 'password', name: 'Security & Password', icon: KeyRound },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 pb-4 text-sm font-semibold border-b-2 transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'border-purple-500 text-purple-400'
                  : 'border-transparent text-gray-400 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.name}
            </button>
          );
        })}
      </div>

      {/* General Details Tab */}
      {activeTab === 'general' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Avatar Settings */}
          <GlassCard className="space-y-6 h-fit" hover={false}>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Profile Avatar</h3>
            <div className="flex flex-col items-center">
              <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-500 text-white font-extrabold text-3xl flex items-center justify-center shadow-lg mb-4 overflow-hidden border border-white/10">
                {profile?.profile_image ? (
                  <img src={profile.profile_image} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  profile?.full_name?.charAt(0).toUpperCase() || user?.username?.charAt(0).toUpperCase()
                )}
              </div>
              <p className="text-xs text-gray-400 text-center mb-4">Choose a preset avatar</p>
              <div className="grid grid-cols-4 gap-2">
                {presetAvatars.map((url, i) => (
                  <button
                    key={i}
                    onClick={() => handleAvatarSelect(url)}
                    className="w-10 h-10 rounded-lg overflow-hidden border border-transparent hover:border-purple-500 transition-all cursor-pointer"
                  >
                    <img src={url} alt={`Avatar Preset ${i}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          </GlassCard>

          {/* Form */}
          <GlassCard className="md:col-span-2" hover={false}>
            <form onSubmit={handleGeneralSubmit(onUpdateGeneral)} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">
                    Full Name
                  </label>
                  <input
                    type="text"
                    className="w-full glass-input rounded-xl px-4 py-2.5 text-sm border-white/10"
                    {...registerGeneral('full_name', { required: 'Name is required' })}
                  />
                  {generalErrors.full_name && (
                    <span className="text-rose-400 text-xs mt-1 block">{generalErrors.full_name.message}</span>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">
                    Job Role Focus
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Full Stack Engineer"
                    className="w-full glass-input rounded-xl px-4 py-2.5 text-sm border-white/10"
                    {...registerGeneral('job_role')}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">
                    Email Address
                  </label>
                  <input
                    type="email"
                    className="w-full glass-input rounded-xl px-4 py-2.5 text-sm border-white/10"
                    {...registerGeneral('email', { required: 'Email is required' })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">
                    Mobile Number
                  </label>
                  <input
                    type="text"
                    className="w-full glass-input rounded-xl px-4 py-2.5 text-sm border-white/10"
                    {...registerGeneral('mobile_number')}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">
                    Key Technical Skills
                  </label>
                  <input
                    type="text"
                    placeholder="React, Flask, Node.js, SQL"
                    className="w-full glass-input rounded-xl px-4 py-2.5 text-sm border-white/10"
                    {...registerGeneral('skills')}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">
                    Years of Experience
                  </label>
                  <input
                    type="number"
                    className="w-full glass-input rounded-xl px-4 py-2.5 text-sm border-white/10"
                    {...registerGeneral('experience_years')}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">
                  Short Bio
                </label>
                <textarea
                  rows={4}
                  placeholder="Tell us about yourself..."
                  className="w-full glass-input rounded-xl px-4 py-2.5 text-sm border-white/10"
                  {...registerGeneral('bio')}
                />
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" variant="primary" loading={profileLoading}>
                  Save Profile Changes
                </Button>
              </div>
            </form>
          </GlassCard>

        </div>
      )}

      {/* Password & Security Tab */}
      {activeTab === 'password' && (
        <div className="space-y-6">
          <GlassCard hover={false}>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-6">Change Security Password</h3>
            <form onSubmit={handlePasswordSubmit(onChangePassword)} className="space-y-5 max-w-xl">
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">
                  Current Password
                </label>
                <input
                  type="password"
                  className="w-full glass-input rounded-xl px-4 py-2.5 text-sm border-white/10"
                  {...registerPassword('old_password', { required: 'Old password is required' })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">
                    New Password
                  </label>
                  <input
                    type="password"
                    className="w-full glass-input rounded-xl px-4 py-2.5 text-sm border-white/10"
                    {...registerPassword('new_password', { required: 'New password is required' })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    className="w-full glass-input rounded-xl px-4 py-2.5 text-sm border-white/10"
                    {...registerPassword('confirm_new_password', {
                      required: 'Please confirm new password',
                      validate: (val) => val === watchPassword('new_password') || 'Passwords do not match',
                    })}
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" variant="primary" loading={passwordLoading}>
                  Update Password
                </Button>
              </div>
            </form>
          </GlassCard>

          {/* Danger Zone */}
          <GlassCard hover={false} className="border-rose-500/20 bg-rose-950/5">
            <h3 className="text-sm font-bold text-rose-400 uppercase tracking-wider mb-2 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Danger Zone
            </h3>
            <p className="text-xs text-gray-400 max-w-md mb-4 leading-relaxed">
              Once you delete your account, all details, reports, logs, and interview sessions will be permanently purged. This action is irreversible.
            </p>
            <Button
              onClick={() => setShowDeleteModal(true)}
              variant="danger"
              className="text-xs"
            >
              Delete My HireSense Account
            </Button>
          </GlassCard>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-6">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-md glass-panel border border-white/10 rounded-3xl p-8 space-y-6 shadow-2xl relative"
          >
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-white">Confirm Account Deletion</h3>
              <p className="text-xs text-gray-400 leading-normal">
                To confirm deletion, please type your account password below.
              </p>
            </div>

            <form onSubmit={handleDeleteSubmit(onDeleteAccount)} className="space-y-4">
              <div>
                <input
                  type="password"
                  placeholder="Enter your password"
                  className="w-full glass-input rounded-xl px-4 py-2.5 text-sm border-white/10"
                  {...registerDelete('password', { required: 'Password is required' })}
                />
                {deleteErrors.password && (
                  <span className="text-rose-400 text-xs mt-1 block">{deleteErrors.password.message}</span>
                )}
              </div>

              <div className="flex gap-3 justify-end">
                <Button
                  onClick={() => setShowDeleteModal(false)}
                  variant="outline"
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="danger"
                  className="text-xs"
                  loading={deleteLoading}
                >
                  Confirm Delete
                </Button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

    </div>
  );
};

export default Profile;
