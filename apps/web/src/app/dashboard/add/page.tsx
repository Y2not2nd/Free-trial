'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { api } from '@/lib/api';
import AuthGuard from '@/components/AuthGuard';
import Sidebar from '@/components/Sidebar';

const CATEGORIES = ['streaming', 'productivity', 'dev_tools', 'finance', 'health', 'education', 'other'];

export default function AddTrialPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const today = format(new Date(), 'yyyy-MM-dd');

  const [form, setForm] = useState({
    service_name: '',
    category: 'other',
    start_date: today,
    end_date: '',
    cost_after_trial: '',
    cancellation_url: '',
    notes: '',
    remind_t3: true,
    remind_t1: true,
    remind_t0: false,
  });

  const updateField = (field: string, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const payload: any = {
        service_name: form.service_name,
        category: form.category,
        start_date: form.start_date,
        end_date: form.end_date,
        source: 'web',
        remind_t3: form.remind_t3,
        remind_t1: form.remind_t1,
        remind_t0: form.remind_t0,
      };

      if (form.cost_after_trial) {
        payload.cost_after_trial = parseFloat(form.cost_after_trial);
      }
      if (form.cancellation_url) {
        payload.cancellation_url = form.cancellation_url;
      }
      if (form.notes) {
        payload.notes = form.notes;
      }

      await api.createTrial(payload);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Failed to create trial');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthGuard>
      <div className="flex min-h-screen">
        <Sidebar />
        <main className="flex-1 p-6 max-w-2xl">
          <h1 className="text-2xl font-bold mb-6">Add Trial</h1>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm text-muted mb-1">Service Name *</label>
              <input
                type="text"
                value={form.service_name}
                onChange={(e) => updateField('service_name', e.target.value)}
                required
                className="w-full px-4 py-3 bg-card border border-border rounded-lg focus:outline-none focus:border-primary text-foreground"
                placeholder="e.g. Netflix, Notion, Figma"
              />
            </div>

            <div>
              <label className="block text-sm text-muted mb-1">Category</label>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => updateField('category', cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors border ${
                      form.category === cat
                        ? 'bg-primary text-white border-primary'
                        : 'bg-card text-muted border-border hover:border-muted'
                    }`}
                  >
                    {cat.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-muted mb-1">Start Date *</label>
                <input
                  type="date"
                  value={form.start_date}
                  onChange={(e) => updateField('start_date', e.target.value)}
                  required
                  className="w-full px-4 py-3 bg-card border border-border rounded-lg focus:outline-none focus:border-primary text-foreground"
                />
              </div>
              <div>
                <label className="block text-sm text-muted mb-1">End Date *</label>
                <input
                  type="date"
                  value={form.end_date}
                  onChange={(e) => updateField('end_date', e.target.value)}
                  required
                  className="w-full px-4 py-3 bg-card border border-border rounded-lg focus:outline-none focus:border-primary text-foreground"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm text-muted mb-1">Cost After Trial (USD)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.cost_after_trial}
                onChange={(e) => updateField('cost_after_trial', e.target.value)}
                className="w-full px-4 py-3 bg-card border border-border rounded-lg focus:outline-none focus:border-primary text-foreground"
                placeholder="e.g. 9.99"
              />
            </div>

            <div>
              <label className="block text-sm text-muted mb-1">Cancellation URL</label>
              <input
                type="url"
                value={form.cancellation_url}
                onChange={(e) => updateField('cancellation_url', e.target.value)}
                className="w-full px-4 py-3 bg-card border border-border rounded-lg focus:outline-none focus:border-primary text-foreground"
                placeholder="https://..."
              />
            </div>

            <div>
              <label className="block text-sm text-muted mb-1">Notes</label>
              <textarea
                value={form.notes}
                onChange={(e) => updateField('notes', e.target.value)}
                rows={3}
                className="w-full px-4 py-3 bg-card border border-border rounded-lg focus:outline-none focus:border-primary text-foreground resize-none"
                placeholder="Any notes..."
              />
            </div>

            <div>
              <label className="block text-sm text-muted mb-2">Reminders</label>
              <div className="flex gap-4">
                {[
                  { key: 'remind_t3', label: '3 days before' },
                  { key: 'remind_t1', label: '1 day before' },
                  { key: 'remind_t0', label: 'Day of expiry' },
                ].map(({ key, label }) => (
                  <label key={key} className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form[key as keyof typeof form] as boolean}
                      onChange={(e) => updateField(key, e.target.checked)}
                      className="accent-primary w-4 h-4"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3 bg-primary hover:bg-primary-hover text-white font-medium rounded-lg transition-colors disabled:opacity-50"
              >
                {loading ? 'Saving...' : 'Save Trial'}
              </button>
              <button
                type="button"
                onClick={() => router.back()}
                className="px-6 py-3 bg-card border border-border text-muted hover:text-foreground rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </main>
      </div>
    </AuthGuard>
  );
}
