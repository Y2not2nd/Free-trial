'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { format, parseISO } from 'date-fns';
import { api } from '@/lib/api';
import AuthGuard from '@/components/AuthGuard';
import Sidebar from '@/components/Sidebar';
import { StatusBadge, DaysLeftBadge } from '@/components/TrialStatusBadge';

const STATUS_FILTERS = ['active', 'all', 'cancelled', 'converted', 'expired'];

interface Trial {
  id: string;
  service_name: string;
  category: string;
  start_date: string;
  end_date: string;
  cost_after_trial: number | null;
  currency: string;
  status: string;
  source: string;
}

export default function DashboardPage() {
  const [trials, setTrials] = useState<Trial[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState('active');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('end_date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [loading, setLoading] = useState(true);

  const fetchTrials = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {
        sort_by: sortBy,
        sort_order: sortOrder,
        per_page: '50',
      };
      if (status !== 'all') params.status = status;
      if (search.trim()) params.search = search.trim();

      const res = await api.getTrials(params);
      setTrials(res.data || []);
      setTotal(res.total || 0);
    } catch (err) {
      console.error('Failed to fetch trials:', err);
    } finally {
      setLoading(false);
    }
  }, [status, search, sortBy, sortOrder]);

  useEffect(() => {
    fetchTrials();
  }, [fetchTrials]);

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const SortIcon = ({ field }: { field: string }) => {
    if (sortBy !== field) return <span className="text-border ml-1">&#x2195;</span>;
    return <span className="text-primary ml-1">{sortOrder === 'asc' ? '&#x25B2;' : '&#x25BC;'}</span>;
  };

  const activeCount = trials.filter(t => t.status === 'active').length;

  return (
    <AuthGuard>
      <div className="flex min-h-screen">
        <Sidebar />
        <main className="flex-1 p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold">Dashboard</h1>
              <p className="text-muted text-sm mt-1">
                {total} trial{total !== 1 ? 's' : ''}{status !== 'all' ? ` (${status})` : ''}
              </p>
            </div>
            <Link
              href="/dashboard/add"
              className="px-4 py-2.5 bg-primary hover:bg-primary-hover text-white font-medium rounded-lg transition-colors text-sm"
            >
              + Add Trial
            </Link>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3 mb-5">
            <div className="flex gap-1 bg-card rounded-lg p-1 border border-border">
              {STATUS_FILTERS.map((s) => (
                <button
                  key={s}
                  onClick={() => setStatus(s)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors ${
                    status === s
                      ? 'bg-primary text-white'
                      : 'text-muted hover:text-foreground'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search trials..."
              className="px-3 py-2 bg-card border border-border rounded-lg text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-primary w-56"
            />
          </div>

          {/* Table */}
          {loading ? (
            <div className="text-center py-20 text-muted">Loading...</div>
          ) : trials.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-muted text-lg">No trials found</p>
              <p className="text-muted/60 text-sm mt-1">
                {status === 'active' ? 'Add your first trial to get started.' : 'Try changing the filter.'}
              </p>
            </div>
          ) : (
            <div className="border border-border rounded-lg overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="bg-card border-b border-border text-left text-xs text-muted uppercase tracking-wider">
                    <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('service_name')}>
                      Service <SortIcon field="service_name" />
                    </th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('end_date')}>
                      End Date <SortIcon field="end_date" />
                    </th>
                    <th className="px-4 py-3">Days Left</th>
                    <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('cost_after_trial')}>
                      Cost <SortIcon field="cost_after_trial" />
                    </th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {trials.map((trial) => (
                    <tr
                      key={trial.id}
                      className="border-b border-border hover:bg-card/50 transition-colors cursor-pointer"
                    >
                      <td className="px-4 py-3">
                        <Link href={`/dashboard/${trial.id}`} className="font-medium hover:text-primary transition-colors">
                          {trial.service_name}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-sm text-muted capitalize">{trial.category}</td>
                      <td className="px-4 py-3 text-sm">
                        {format(parseISO(trial.end_date), 'MMM d, yyyy')}
                      </td>
                      <td className="px-4 py-3">
                        <DaysLeftBadge endDate={trial.end_date} status={trial.status} />
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {trial.cost_after_trial
                          ? `${trial.currency === 'USD' ? '$' : trial.currency} ${Number(trial.cost_after_trial).toFixed(2)}`
                          : <span className="text-muted">—</span>
                        }
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={trial.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>
    </AuthGuard>
  );
}
