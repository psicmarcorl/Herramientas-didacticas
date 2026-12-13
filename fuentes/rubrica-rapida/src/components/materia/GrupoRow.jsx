import React from 'react';
import { ChevronRight, Download, Trash2, UserPlus, Users } from 'lucide-react';

export default function GrupoRow({
  grupo,
  alumnos,
  equipos,
  onClick,
  onAgregar,
  onExportar,
  onEliminar,
  exportando,
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-white">
      <div className="flex items-center">
        <button
          type="button"
          onClick={onClick}
          className="tap flex min-w-0 flex-1 items-center gap-3 px-3.5 py-3 text-left"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-soft text-navy">
            <Users className="h-4 w-4" strokeWidth={1.75} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-heading text-[14px] font-semibold text-ink">{grupo.nombre}</p>
            <p className="text-[11.5px] text-ink/50">
              {alumnos} {alumnos === 1 ? 'alumno' : 'alumnos'} · {equipos}{' '}
              {equipos === 1 ? 'equipo' : 'equipos'}
            </p>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-ink/25" strokeWidth={2} />
        </button>
        {onExportar && (
          <button
            type="button"
            onClick={onExportar}
            disabled={exportando}
            aria-label={`Exportar ${grupo.nombre} a Excel`}
            className="tap flex h-10 w-10 items-center justify-center rounded-lg text-ink/35 hover:bg-canvas hover:text-navy disabled:opacity-40"
          >
            <Download className="h-[18px] w-[18px]" strokeWidth={1.8} />
          </button>
        )}
        {onEliminar && (
          <button
            type="button"
            onClick={onEliminar}
            aria-label={`Eliminar ${grupo.nombre}`}
            className="tap mr-1 flex h-10 w-10 items-center justify-center rounded-lg text-ink/35 hover:bg-destructive/5 hover:text-destructive"
          >
            <Trash2 className="h-[18px] w-[18px]" strokeWidth={1.8} />
          </button>
        )}
      </div>
      {onAgregar && (
        <button
          type="button"
          onClick={onAgregar}
          className="tap flex w-full items-center justify-center gap-1.5 border-t border-line/70 px-3.5 py-2.5 text-[12.5px] font-semibold text-navy"
        >
          <UserPlus className="h-3.5 w-3.5" strokeWidth={2} />
          Agregar alumnos
        </button>
      )}
    </div>
  );
}