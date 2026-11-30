import React from 'react';

const BADGE_STYLES = {
  PRESENT: 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-500/10',
  ABSENT: 'bg-rose-50 text-rose-700 border-rose-200 ring-rose-500/10',
  LATE: 'bg-amber-50 text-amber-700 border-amber-200 ring-amber-500/10',
  EXCUSED: 'bg-indigo-50 text-indigo-700 border-indigo-200 ring-indigo-500/10',
  UNMARKED: 'bg-slate-100 text-slate-600 border-slate-200 ring-slate-500/10',
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  IN_PROGRESS: 'bg-blue-50 text-blue-700 border-blue-200',
  COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CANCELLED: 'bg-slate-100 text-slate-500 border-slate-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200'
};

export const Badge = ({ status = 'UNMARKED', label, className = '' }) => {
  const normalized = String(status).toUpperCase();
  const style = BADGE_STYLES[normalized] || BADGE_STYLES.UNMARKED;

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ring-1 ${style} ${className}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5 opacity-80" />
      {label || normalized}
    </span>
  );
};
