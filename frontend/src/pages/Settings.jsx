import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../components/Toast';
import GlassCard from '../components/GlassCard';
import Button from '../components/Button';
import Loader from '../components/Loader';
import api from '../services/api';
import { Globe, Bell, Eye, ShieldCheck, Sun, Moon } from 'lucide-react';

const Settings = () => {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchSettings = async () => {
    try {
      const res = await api.get('/settings');
      setSettings(res.data);
    } catch (err) {
      showToast('Failed to load user settings.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleToggle = (key) => {
    setSettings((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleLanguageChange = (e) => {
    const language = e.target.value;
    setSettings((prev) => ({
      ...prev,
      language,
    }));
  };

  const handleThemeChange = (newTheme) => {
    setSettings((prev) => ({
      ...prev,
      theme: newTheme,
    }));
    setTheme(newTheme); // Apply theme immediately
  };

  const saveSettings = async () => {
    setActionLoading(true);
    try {
      const res = await api.put('/settings/update', settings);
      setSettings(res.data.settings);
      showToast('Settings saved successfully!', 'success');
    } catch (err) {
      showToast('Failed to save settings.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-2xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold text-white tracking-tight">Platform Settings</h2>
        <p className="text-sm text-gray-400">Configure your default theme, language, and notification logs.</p>
      </div>

      <GlassCard className="space-y-6" hover={false}>
        
        {/* Theme Preference */}
        <div className="flex items-center justify-between py-2 border-b border-white/5 pb-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Sun className="w-4 h-4 text-purple-400" />
              Theme Mode
            </h3>
            <p className="text-xs text-gray-400">Select application visual environment.</p>
          </div>
          <div className="flex gap-2">
            {['dark', 'light'].map((t) => (
              <button
                key={t}
                onClick={() => handleThemeChange(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-all cursor-pointer ${
                  settings?.theme === t
                    ? 'bg-purple-600 text-white'
                    : 'bg-white/5 text-gray-400 hover:text-white'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Language Preference */}
        <div className="flex items-center justify-between py-2 border-b border-white/5 pb-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-purple-400" />
              Default Language
            </h3>
            <p className="text-xs text-gray-400">Set the default UI language.</p>
          </div>
          <select
            value={settings?.language || 'en'}
            onChange={handleLanguageChange}
            className="bg-slate-900 border border-white/10 rounded-xl px-3 py-1.5 text-xs font-semibold text-white focus:outline-none focus:border-purple-500"
          >
            <option value="en">English (US)</option>
            <option value="es">Español</option>
            <option value="fr">Français</option>
            <option value="de">Deutsch</option>
          </select>
        </div>

        {/* Notifications Preference */}
        <div className="flex items-center justify-between py-2 border-b border-white/5 pb-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-purple-400" />
              Email Alerts
            </h3>
            <p className="text-xs text-gray-400">Receive instant updates regarding interview invitations.</p>
          </div>
          <button
            onClick={() => handleToggle('notifications_enabled')}
            className={`w-11 h-6 rounded-full transition-colors relative focus:outline-none cursor-pointer ${
              settings?.notifications_enabled ? 'bg-purple-600' : 'bg-white/10'
            }`}
          >
            <span
              className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform ${
                settings?.notifications_enabled ? 'transform translate-x-5' : ''
              }`}
            />
          </button>
        </div>

        {/* Privacy Preference */}
        <div className="flex items-center justify-between py-2 border-b border-white/5 pb-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Eye className="w-4 h-4 text-purple-400" />
              Profile Visibility
            </h3>
            <p className="text-xs text-gray-400">Allow hiring managers to view assessment summaries.</p>
          </div>
          <button
            onClick={() => handleToggle('privacy_profile_visible')}
            className={`w-11 h-6 rounded-full transition-colors relative focus:outline-none cursor-pointer ${
              settings?.privacy_profile_visible ? 'bg-purple-600' : 'bg-white/10'
            }`}
          >
            <span
              className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform ${
                settings?.privacy_profile_visible ? 'transform translate-x-5' : ''
              }`}
            />
          </button>
        </div>

        {/* Security Preference */}
        <div className="flex items-center justify-between py-2 pb-2">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-purple-400" />
              Two-Factor Authentication
            </h3>
            <p className="text-xs text-gray-400">Protect account with secondary code logs.</p>
          </div>
          <button
            onClick={() => handleToggle('security_two_factor')}
            className={`w-11 h-6 rounded-full transition-colors relative focus:outline-none cursor-pointer ${
              settings?.security_two_factor ? 'bg-purple-600' : 'bg-white/10'
            }`}
          >
            <span
              className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform ${
                settings?.security_two_factor ? 'transform translate-x-5' : ''
              }`}
            />
          </button>
        </div>

        {/* Save button */}
        <div className="flex justify-end pt-4 border-t border-white/5">
          <Button onClick={saveSettings} variant="primary" loading={actionLoading}>
            Save Configuration Settings
          </Button>
        </div>

      </GlassCard>
    </div>
  );
};

export default Settings;
