'use client';

import { differenceInDays, parseISO } from 'date-fns';

export function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    active: 'bg-green-500/15 text-green-400',
    cancelled: 'bg-gray-500/15 text-gray-400',
    converted: 'bg-orange-500/15 text-orange-400',
    expired: 'bg-red-500/15 text-red-400',
    kept: 'bg-blue-500/15 text-blue-400',
  };

  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${colors[status] || colors.active}`}>
      {status}
    </span>
  );
}

export function DaysLeftBadge({ endDate, status }: { endDate: string; status: string }) {
  if (status !== 'active') return null;

  const days = differenceInDays(parseISO(endDate), new Date());

  let color = 'bg-green-500/15 text-green-400';
  if (days <= 0) color = 'bg-red-500/15 text-red-400';
  else if (days <= 3) color = 'bg-red-500/15 text-red-400';
  else if (days <= 7) color = 'bg-amber-500/15 text-amber-400';

  const label = days <= 0 ? 'Expired' : days === 1 ? '1 day left' : `${days} days left`;

  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${color}`}>
      {label}
    </span>
  );
}
