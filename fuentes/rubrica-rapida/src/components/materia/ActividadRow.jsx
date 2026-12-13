import React from 'react';
import { ChevronRight, Trash2 } from 'lucide-react';
import { claveEstado, etiquetaEstado } from '@/lib/calificacion';
import StatusChip from '@/components/StatusChip';

export default function ActividadRow({ actividad, avance, promedio, onClick, onEliminar }) {
  const chip = claveEstado(actividad.estado);
  const label = etiquetaEstado(actividad.estado, actividad.estado === 'cerrada' ? promedio : null);

  return (
    <div className="flex items-center rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(24,33,58,0.04)]">
      <button
        type="button"
        onClick={onClick}
        className="tap flex min-w-0 flex-1 items-center gap-3 p-4 text-left"
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="font-heading text-[14.5px] font-semibold leading-snug text-ink">{actividad.nombre}</p>
            <StatusChip status={chip} label={label} />
          </div>
          <p className="mt-1.5 text-[12px] text-ink/50">
            alumnos {avance.alumnos.hechos}/{avance.alumnos.total} · equipos {avance.equipos.hechos}/
            {avance.equipos.total}
          </p>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-ink/25" strokeWidth={2} />
      </button>
      {onEliminar && (
        <button
          type="button"
          onClick={onEliminar}
          aria-label={`Eliminar ${actividad.nombre}`}
          className="tap mr-2 flex h-10 w-10 items-center justify-center rounded-lg text-ink/35 hover:bg-destructive/5 hover:text-destructive"
        >
          <Trash2 className="h-[18px] w-[18px]" strokeWidth={1.8} />
        </button>
      )}
    </div>
  );
}