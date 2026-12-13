import React from 'react';

export default function Segmented({ options, value, onChange, className = '' }) {
  return (
    <div className={`flex rounded-xl border border-line bg-white p-1 ${className}`}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`tap h-10 flex-1 rounded-lg px-2 text-[12.5px] font-medium leading-tight ${
            value === o.value ? 'bg-navy text-white' : 'text-ink/60'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}