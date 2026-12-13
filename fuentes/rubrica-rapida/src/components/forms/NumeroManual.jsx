import React from 'react';

export default function NumeroManual({ value, onChange, min = 1, max = 99, sufijo }) {
  const limitar = (texto) => {
    const n = Math.round(Number(texto));
    if (Number.isNaN(n)) return min;
    return Math.min(max, Math.max(min, n));
  };

  return (
    <div className="mt-2 flex items-center gap-2 px-1">
      <span className="text-[11.5px] text-ink/45">o escribe</span>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        onChange={(e) => {
          if (e.target.value === '') return;
          onChange(limitar(e.target.value));
        }}
        className="h-10 w-16 rounded-lg border border-line bg-white px-2 text-center text-[14px] font-semibold text-ink outline-none focus:border-navy"
      />
      {sufijo && <span className="text-[11.5px] text-ink/45">{sufijo}</span>}
    </div>
  );
}