import React from 'react';
import { ChevronRight, ClipboardList } from 'lucide-react';

export default function RubricaActivaCard({ actividad, evaluados, total, onVerCriterios }) {
  if (!actividad) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-white/60 p-4">
        <p className="flex items-center gap-2 font-heading text-[13.5px] font-semibold text-ink/70">
          <ClipboardList className="h-4 w-4 text-navy/50" strokeWidth={1.75} />
          Sin rúbrica activa
        </p>
        <p className="mt-1 text-[12.5px] leading-relaxed text-ink/50">
          Crea una rúbrica para empezar a calificar a tus alumnos.
        </p>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl bg-navy p-4 text-white shadow-[0_6px_20px_rgba(35,64,125,0.22)]">
      <div className="absolute -right-6 -top-8 h-24 w-24 rounded-full bg-white/5" />
      <div className="relative">
        <p className="text-[10.5px] font-medium uppercase tracking-[0.12em] text-white/55">Rúbrica activa</p>
        <p className="mt-1 font-heading text-[15.5px] font-semibold leading-snug">{actividad.nombre}</p>
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/25">
          <div
            className="h-full rounded-full bg-gold transition-all duration-500"
            style={{ width: `${total ? Math.min(100, (evaluados / total) * 100) : 0}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between">
          <p className="text-[11.5px] text-white/65">
            {evaluados} de {total} calificados
          </p>
          <button
            type="button"
            onClick={onVerCriterios}
            className="flex items-center gap-0.5 text-[11.5px] font-semibold text-gold"
          >
            Ver criterios
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.5} />
          </button>
        </div>
      </div>
    </div>
  );
}