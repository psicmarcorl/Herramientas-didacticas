import React from 'react';

export default function Field({ label, hint, children }) {
  return (
    <div>
      <label className="mb-1.5 block px-1 text-[12.5px] font-semibold text-ink/60">{label}</label>
      {children}
      {hint && <p className="mt-1.5 px-1 text-[11.5px] text-ink/45">{hint}</p>}
    </div>
  );
}