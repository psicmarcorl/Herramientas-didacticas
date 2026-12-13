import React from 'react';

const VARIANTS = {
  calificado: 'bg-green-soft text-green-ink border-transparent',
  pendiente: 'bg-[#EEF0F4] text-[#5A6478] border-transparent',
  borrador: 'bg-gold-soft text-gold-deep border-transparent',
  en_curso: 'bg-navy-soft text-navy border-transparent',
  cerrada: 'bg-green-soft text-green-ink border-transparent',
  neutral: 'bg-white text-ink/60 border-line',
};

const LABELS = {
  calificado: 'Calificado',
  pendiente: 'Pendiente',
  borrador: 'Borrador',
  en_curso: 'En curso',
  cerrada: 'Cerrada',
};

export default function StatusChip({ status = 'pendiente', label, className = '' }) {
  const variant = VARIANTS[status] ? status : 'pendiente';
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-[11.5px] font-medium leading-none tracking-[0.01em] ${
        VARIANTS[variant]
      } ${className}`}
    >
      {label ?? LABELS[variant] ?? status}
    </span>
  );
}