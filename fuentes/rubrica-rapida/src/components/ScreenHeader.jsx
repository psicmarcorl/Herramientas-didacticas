import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function ScreenHeader({ title, subtitle, backTo, right, sticky = false }) {
  const navigate = useNavigate();

  return (
    <header
      className={`px-4 pb-2 pt-4 ${
        sticky ? 'sticky top-0 z-30 bg-canvas/95 backdrop-blur-md' : ''
      }`}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          aria-label="Volver"
          onClick={() => (backTo ? navigate(backTo) : navigate(-1))}
          className="tap -ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-navy hover:bg-navy/5"
        >
          <ArrowLeft className="h-5 w-5" strokeWidth={1.75} />
        </button>
        <div className="min-w-0 flex-1 pt-1.5">
          <h1 className="truncate font-heading text-[19px] font-semibold leading-tight tracking-[-0.01em] text-ink">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-0.5 truncate text-[13px] leading-snug text-ink/55">{subtitle}</p>
          )}
        </div>
        {right && <div className="shrink-0 pt-1">{right}</div>}
      </div>
    </header>
  );
}