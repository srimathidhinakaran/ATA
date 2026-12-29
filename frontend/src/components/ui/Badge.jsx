import React from 'react';

const VARIANT_MAP = {
  'Available': 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  'Confirmed': 'bg-sky-50 text-sky-700 ring-sky-600/20',
  'Driver Allotted': 'bg-teal-50 text-teal-700 ring-teal-600/20',
  'Completed': 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  'Paid': 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  'SUCCESS': 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  'PAYMENT': 'bg-sky-50 text-sky-700 ring-sky-600/20',
  'REFUND': 'bg-purple-50 text-purple-700 ring-purple-600/20',
  'Refunded': 'bg-purple-50 text-purple-700 ring-purple-600/20',
  'Pending Payment': 'bg-amber-50 text-amber-700 ring-amber-600/20',
  'Pending': 'bg-amber-50 text-amber-700 ring-amber-600/20',
  'Maintenance': 'bg-amber-50 text-amber-700 ring-amber-600/20',
  'On Leave': 'bg-amber-50 text-amber-700 ring-amber-600/20',
  'Cancelled': 'bg-rose-50 text-rose-700 ring-rose-600/20',
  'Unavailable': 'bg-rose-50 text-rose-700 ring-rose-600/20',
  'Failed': 'bg-rose-50 text-rose-700 ring-rose-600/20',
  'FAILED': 'bg-rose-50 text-rose-700 ring-rose-600/20',
  'AC': 'bg-teal-50 text-teal-700 ring-teal-600/20',
  'Non-AC': 'bg-slate-100 text-slate-700 ring-slate-500/20',
  'Active': 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  'Inactive': 'bg-slate-100 text-slate-600 ring-slate-500/20',
};

const Badge = ({ children, variant, className = '' }) => {
  const key = variant || children;
  const style = VARIANT_MAP[key] || 'bg-slate-100 text-slate-700 ring-slate-500/20';
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${style} ${className}`}
    >
      {children}
    </span>
  );
};

export default Badge;
