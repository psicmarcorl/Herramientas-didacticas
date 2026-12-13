import React from 'react';

export default function ProgressBar({ value = 0, max = 100, tone = 'gold', className = '' }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  const fill = tone === 'gold' ? 'bg-gold' : tone === 'navy' ? 'bg-navy' : 'bg-green-ink';

  return (
    <div className={`h-1.5 w-full overflow-hidden rounded-full ${tone === 'gold' ? 'bg-white/25' : 'bg-line'} ${className}`}>
      <div className={`h-full rounded-full transition-all duration-500 ${fill}`} style={{ width: `${pct}%` }} />
    </div>
  );
}