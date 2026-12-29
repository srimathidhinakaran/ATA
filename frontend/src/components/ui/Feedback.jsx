import React from 'react';
import { Loader2 } from 'lucide-react';

export const PageLoader = ({ label = 'Loading...' }) => (
  <div className="flex min-h-[280px] flex-col items-center justify-center gap-3 text-slate-500">
    <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
    <p className="text-sm font-medium">{label}</p>
  </div>
);

export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-12 text-center">
    {Icon && (
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-xs ring-1 ring-slate-200">
        <Icon className="h-6 w-6" />
      </div>
    )}
    <h4 className="text-base font-bold text-navy-900">{title}</h4>
    {description && <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);
