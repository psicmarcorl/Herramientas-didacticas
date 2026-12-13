import React from 'react';

export default function GhostButton({ children, onClick, icon: Icon, className = '', disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`tap flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 font-heading text-[14.5px] font-medium text-navy disabled:opacity-40 ${className}`}
    >
      {Icon && <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />}
      <span className="truncate">{children}</span>
    </button>
  );
}