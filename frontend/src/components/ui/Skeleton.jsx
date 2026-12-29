import React from 'react';

export const SkeletonBlock = ({ className = '' }) => (
  <div className={`animate-pulse rounded-lg bg-slate-200/80 ${className}`} />
);

export const CardGridSkeleton = ({ count = 3 }) => (
  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
    {Array.from({ length: count }).map((_, idx) => (
      <div key={idx} className="card-surface p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-2 flex-1">
            <SkeletonBlock className="h-5 w-2/3" />
            <SkeletonBlock className="h-3.5 w-1/2" />
          </div>
          <SkeletonBlock className="h-6 w-16 rounded-full" />
        </div>
        <SkeletonBlock className="h-24 w-full rounded-xl" />
        <div className="flex items-center justify-between pt-2">
          <SkeletonBlock className="h-6 w-24" />
          <SkeletonBlock className="h-9 w-28 rounded-xl" />
        </div>
      </div>
    ))}
  </div>
);

export const TableSkeleton = ({ rows = 5, cols = 5 }) => (
  <div className="card-surface overflow-hidden p-5 space-y-3">
    <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {Array.from({ length: cols }).map((_, i) => (
        <SkeletonBlock key={i} className="h-4 w-full" />
      ))}
    </div>
    {Array.from({ length: rows }).map((_, rIdx) => (
      <div
        key={rIdx}
        className="grid gap-4 border-t border-slate-100 pt-3"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: cols }).map((_, cIdx) => (
          <SkeletonBlock key={cIdx} className="h-4 w-full" />
        ))}
      </div>
    ))}
  </div>
);
