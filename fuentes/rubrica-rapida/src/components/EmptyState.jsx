import React from 'react';

export default function EmptyState({ icon: Icon, title, description, action, compact = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white/60 text-center ${
        compact ? 'px-5 py-7' : 'px-6 py-10'
      }`}
    >
      {Icon && (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-navy-soft text-navy">
          <Icon className="h-5 w-5" strokeWidth={1.6} />
        </div>
      )}
      <p className="font-heading text-[14.5px] font-semibold text-ink">{title}</p>
      {description && (
        <p className="mt-1 max-w-[260px] text-[13px] leading-relaxed text-ink/55">{description}</p>
      )}
      {action && <div className="mt-4 w-full max-w-[240px]">{action}</div>}
    </div>
  );
}