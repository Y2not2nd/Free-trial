'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { format, parseISO, differenceInDays } from 'date-fns';
import { api } from '@/lib/api';
import AuthGuard from '@/components/AuthGuard';
import Sidebar from '@/components/Sidebar';
import { StatusBadge, DaysLeftBadge } from '@/components/TrialStatusBadge';

interface Trial {
  id: string;
  service_name: string;
  category: string;
  start_date: string;
  end_date: string;
  cost_after_trial: number | null;
  currency: string;
  billing_cycle: string | null;
  cancellation_url: string | null;
  status: string;
  source: string;
  notes: string | null;
  remind_t3: boolean;
  remind_t1: boolean;
  remind_t0: boolean;
  created_at: string;
}

export default function TrialDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [trial, setTrial] = useState<Trial | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchTrial = async () => {
    try {
      const res = await api.getTrial(params.id as string);
      setTrial(res.data);
    } catch (err) {
      console.error('Failed to fetch trial:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrial();
  }, [params.id]);

  const handleStatusChange = async (newStatus: string) => {
    if (!trial) return;
    setActionLoading(true);
    try {
      await api.updateTrial(trial.id, { status: newStatus });
      await fetchTrial();
    } catch (err: any) {
      alert(err.message || 'Failed to update status');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!trial || !confirm('Are you sure you want to delete this trial?')) return;
    setActionLoading(true);
    try {
      await api.deleteTrial(trial.id);
      router.push('/dashboard');
    } catch (err: any) {
      alert(err.message || 'Failed to delete trial');
      setActionLoading(false);
    }
  };

  const InfoRow = ({ label, value }: { label: string; value: React.ReactNode }) => (
    <div className="flex justify-between py-3 border-b border-border">
      <span className="text-muted text-sm">{label}</span>
      <span className="text-sm text-right">{value || <span className="text-muted/50">—</span>}</span>
    </div>
  );

  return (
    <AuthGuard>
      <div className="flex min-h-screen">
        <Sidebar />
        <main className="flex-1 p-6 max-w-2xl">
          {loading ? (
            <div className="text-center py-20 text-muted">Loading...</div>
          ) : !trial ? (
            <div className="text-center py-20 text-muted">Trial not found</div>
          ) : (
            <>
              {/* Header */}
              <div className="flex items-start justify-between mb-6">
                <div>
                  <button
                    onClick={() => router.push('/dashboard')}
                    className="text-muted text-sm hover:text-foreground mb-2 inline-block"
                  >
                    &larr; Back to Dashboard
                  </button>
                  <h1 className="text-2xl font-bold">{trial.service_name}</h1>
                  <div className="flex items-center gap-2 mt-2">
                    <StatusBadge status={trial.status} />
                    <DaysLeftBadge endDate={trial.end_date} status={trial.status} />
                  </div>
                </div>
              </div>

              {/* Details */}
              <div className="bg-card border border-border rounded-lg p-5 mb-6">
                <h2 className="text-sm font-semibold text-muted uppercase tracking-wider mb-3">Details</h2>
                <InfoRow label="Start Date" value={format(parseISO(trial.start_date), 'MMM d, yyyy')} />
                <InfoRow label="End Date" value={format(parseISO(trial.end_date), 'MMM d, yyyy')} />
                <InfoRow label="Category" value={<span className="capitalize">{trial.category}</span>} />
                <InfoRow
                  label="Cost After Trial"
                  value={trial.cost_after_trial
                    ? `${trial.currency === 'USD' ? '$' : trial.currency} ${Number(trial.cost_after_trial).toFixed(2)}${trial.billing_cycle ? ` / ${trial.billing_cycle}` : ''}`
                    : null}
                />
                <InfoRow label="Source" value={trial.source} />
                <InfoRow
                  label="Cancellation URL"
                  value={trial.cancellation_url ? (
                    <a
                      href={trial.cancellation_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      Open &rarr;
                    </a>
                  ) : null}
                />
                <InfoRow label="Notes" value={trial.notes} />
              </div>

              {/* Reminders */}
              <div className="bg-card border border-border rounded-lg p-5 mb-6">
                <h2 className="text-sm font-semibold text-muted uppercase tracking-wider mb-3">Reminders</h2>
                <div className="flex gap-6 text-sm">
                  <span className={trial.remind_t3 ? 'text-green-400' : 'text-muted/50'}>
                    T-3 {trial.remind_t3 ? 'On' : 'Off'}
                  </span>
                  <span className={trial.remind_t1 ? 'text-green-400' : 'text-muted/50'}>
                    T-1 {trial.remind_t1 ? 'On' : 'Off'}
                  </span>
                  <span className={trial.remind_t0 ? 'text-green-400' : 'text-muted/50'}>
                    T-0 {trial.remind_t0 ? 'On' : 'Off'}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="bg-card border border-border rounded-lg p-5">
                <h2 className="text-sm font-semibold text-muted uppercase tracking-wider mb-3">Actions</h2>
                <div className="flex flex-wrap gap-3">
                  {trial.status === 'active' ? (
                    <>
                      <button
                        onClick={() => handleStatusChange('cancelled')}
                        disabled={actionLoading}
                        className="px-4 py-2 bg-red-500/15 text-red-400 hover:bg-red-500/25 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                      >
                        Mark Cancelled
                      </button>
                      <button
                        onClick={() => handleStatusChange('converted')}
                        disabled={actionLoading}
                        className="px-4 py-2 bg-orange-500/15 text-orange-400 hover:bg-orange-500/25 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                      >
                        Converted to Paid
                      </button>
                      <button
                        onClick={() => handleStatusChange('kept')}
                        disabled={actionLoading}
                        className="px-4 py-2 bg-blue-500/15 text-blue-400 hover:bg-blue-500/25 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                      >
                        Keeping It
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => handleStatusChange('active')}
                      disabled={actionLoading}
                      className="px-4 py-2 bg-green-500/15 text-green-400 hover:bg-green-500/25 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                    >
                      Reactivate
                    </button>
                  )}
                  <button
                    onClick={handleDelete}
                    disabled={actionLoading}
                    className="px-4 py-2 bg-card border border-red-500/30 text-red-400 hover:bg-red-500/10 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </AuthGuard>
  );
}
