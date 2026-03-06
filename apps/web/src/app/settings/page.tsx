'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import AuthGuard from '@/components/AuthGuard';
import Sidebar from '@/components/Sidebar';

interface UserProfile {
  email: string;
  display_name: string | null;
  timezone: string;
  notify_time: string;
  notify_push: boolean;
  notify_email: boolean;
}

export default function SettingsPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    api.getProfile()
      .then((res) => setProfile(res.data))
      .catch((err) => console.error('Failed to load profile:', err))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    setMessage('');

    try {
      await api.updateProfile({
        display_name: profile.display_name,
        timezone: profile.timezone,
        notify_time: profile.notify_time,
        notify_push: profile.notify_push,
        notify_email: profile.notify_email,
      });
      setMessage('Settings saved');
      setTimeout(() => setMessage(''), 3000);
    } catch (err: any) {
      setMessage(`Error: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const updateField = (field: string, value: string | boolean) => {
    setProfile((prev) => prev ? { ...prev, [field]: value } : prev);
  };

  return (
    <AuthGuard>
      <div className="flex min-h-screen">
        <Sidebar />
        <main className="flex-1 p-6 max-w-2xl">
          <h1 className="text-2xl font-bold mb-6">Settings</h1>

          {loading ? (
            <div className="text-muted">Loading...</div>
          ) : !profile ? (
            <div className="text-muted">Failed to load profile</div>
          ) : (
            <div className="space-y-6">
              {/* Account */}
              <div className="bg-card border border-border rounded-lg p-5">
                <h2 className="text-sm font-semibold text-muted uppercase tracking-wider mb-4">Account</h2>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm text-muted mb-1">Email</label>
                    <input
                      type="email"
                      value={profile.email}
                      disabled
                      className="w-full px-4 py-3 bg-background border border-border rounded-lg text-muted cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-muted mb-1">Display Name</label>
                    <input
                      type="text"
                      value={profile.display_name || ''}
                      onChange={(e) => updateField('display_name', e.target.value)}
                      className="w-full px-4 py-3 bg-card border border-border rounded-lg focus:outline-none focus:border-primary text-foreground"
                      placeholder="Your name"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-muted mb-1">Timezone</label>
                    <input
                      type="text"
                      value={profile.timezone}
                      onChange={(e) => updateField('timezone', e.target.value)}
                      className="w-full px-4 py-3 bg-card border border-border rounded-lg focus:outline-none focus:border-primary text-foreground"
                    />
                  </div>
                </div>
              </div>

              {/* Notifications */}
              <div className="bg-card border border-border rounded-lg p-5">
                <h2 className="text-sm font-semibold text-muted uppercase tracking-wider mb-4">Notifications</h2>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm text-muted mb-1">Preferred Time</label>
                    <input
                      type="time"
                      value={profile.notify_time}
                      onChange={(e) => updateField('notify_time', e.target.value)}
                      className="w-full px-4 py-3 bg-card border border-border rounded-lg focus:outline-none focus:border-primary text-foreground"
                    />
                  </div>

                  <label className="flex items-center justify-between py-2 cursor-pointer">
                    <span className="text-sm">Push Notifications</span>
                    <input
                      type="checkbox"
                      checked={profile.notify_push}
                      onChange={(e) => updateField('notify_push', e.target.checked)}
                      className="accent-primary w-5 h-5"
                    />
                  </label>

                  <label className="flex items-center justify-between py-2 cursor-pointer">
                    <span className="text-sm">Email Notifications</span>
                    <input
                      type="checkbox"
                      checked={profile.notify_email}
                      onChange={(e) => updateField('notify_email', e.target.checked)}
                      className="accent-primary w-5 h-5"
                    />
                  </label>
                </div>
              </div>

              {/* Save */}
              <div className="flex items-center gap-4">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="px-6 py-3 bg-primary hover:bg-primary-hover text-white font-medium rounded-lg transition-colors disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Settings'}
                </button>
                {message && (
                  <span className={`text-sm ${message.startsWith('Error') ? 'text-red-400' : 'text-green-400'}`}>
                    {message}
                  </span>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </AuthGuard>
  );
}
