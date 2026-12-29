import React from 'react';
import { CarFront } from 'lucide-react';

const Logo = ({ light = false, size = 'md' }) => {
  const iconSize = size === 'lg' ? 'h-11 w-11' : size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  const titleSize = size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-sm' : 'text-base';

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`${iconSize} flex items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-teal-700 text-white shadow-md shadow-teal-900/20`}
      >
        <CarFront className={size === 'lg' ? 'h-6 w-6' : 'h-5 w-5'} strokeWidth={2.2} />
      </div>
      <div className="leading-tight">
        <div
          className={`font-display font-extrabold tracking-tight ${titleSize} ${
            light ? 'text-white' : 'text-navy-900'
          }`}
        >
          XYZ <span className={light ? 'text-teal-400' : 'text-teal-600'}>Travels</span>
        </div>
        <div
          className={`text-[10px] font-semibold uppercase tracking-widest ${
            light ? 'text-slate-300/80' : 'text-slate-500'
          }`}
        >
          ATA Portal
        </div>
      </div>
    </div>
  );
};

export default Logo;
