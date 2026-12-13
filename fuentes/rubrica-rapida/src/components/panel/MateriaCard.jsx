import React from 'react';
import { ChevronRight } from 'lucide-react';

export default function MateriaCard({ materia, stats, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="tap flex w-full items-center gap-3 rounded-2xl border border-line bg-white p-4 text-left shadow-[0_1px_2px_rgba(24,33,58,0.04)]"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate font-heading text-[15px] font-semibold text-ink">{materia.nombre}</p>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[12px] text-ink/55">
          <span className="rounded-md bg-navy-soft px-1.5 py-0.5 font-medium text-navy">
            {materia.institucion}
          </span>
          {materia.programa && (
            <>
              <span className="text-ink/25">·</span>
              <span className="truncate">{materia.programa}</span>
            </>
          )}
        </div>
        <p className="mt-2 text-[12px] text-ink/50">
          {stats.grupos} {stats.grupos === 1 ? 'grupo' : 'grupos'} · {stats.alumnos}{' '}
          {stats.alumnos === 1 ? 'alumno' : 'alumnos'} · {stats.actividades}{' '}
          {stats.actividades === 1 ? 'actividad' : 'actividades'}
        </p>
      </div>
      <ChevronRight className="h-5 w-5 shrink-0 text-ink/25" strokeWidth={1.75} />
    </button>
  );
}