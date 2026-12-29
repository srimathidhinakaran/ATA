import React from 'react';

const ACCENT_STYLES = {
  teal: 'bg-teal-50 text-teal-600 ring-teal-100',
  navy: 'bg-navy-900/10 text-navy-900 ring-navy-900/10',
  sky: 'bg-sky-50 text-sky-600 ring-sky-100',
  amber: 'bg-amber-50 text-amber-600 ring-amber-100',
  rose: 'bg-rose-50 text-rose-600 ring-rose-100',
  emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
  indigo: 'bg-indigo-50 text-indigo-600 ring-indigo-100',
};

const StatCard = ({ title, value, subtitle, icon: Icon, accent = 'teal', badge }) => {
  return (
    <div className="card-surface p-5 transition hover:border-teal-200 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
          <p className="mt-2 font-display text-2xl font-extrabold tracking-tight text-navy-900 truncate">
            {value}
          </p>
        </div>
        {Icon && (
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ${ACCENT_STYLES[accent] || ACCENT_STYLES.teal}`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {(subtitle || badge) && (
        <div className="mt-3 flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="truncate">{subtitle}</span>
          {badge}
        </div>
      )}
    </div>
  );
};

export default StatCard;
