import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function EvaluacionHeader({
  titulo,
  subtitulo,
  actividad,
  indice,
  total,
  completados,
  totalCriterios,
  onAnterior,
  onSiguiente,
}) {
  return (
    <div className="space-y-3">
      <div>
        <p className="font-heading text-[19px] font-semibold leading-tight tracking-[-0.01em] text-ink">
          {titulo}
        </p>
        <p className="mt-0.5 text-[12.5px] text-ink/55">{subtitulo}</p>
        <p className="mt-1 text-[11.5px] font-medium uppercase tracking-[0.06em] text-navy/60">{actividad}</p>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-line bg-white px-1.5 py-1">
        <button
          type="button"
          aria-label="Anterior"
          onClick={onAnterior}
          disabled={indice === 0}
          className="tap flex h-10 w-10 items-center justify-center rounded-lg text-navy disabled:text-ink/20"
        >
          <ChevronLeft className="h-5 w-5" strokeWidth={2} />
        </button>
        <span className="text-[12.5px] font-medium text-ink/60">
          {indice + 1} de {total}
        </span>
        <button
          type="button"
          aria-label="Siguiente"
          onClick={onSiguiente}
          disabled={indice >= total - 1}
          className="tap flex h-10 w-10 items-center justify-center rounded-lg text-navy disabled:text-ink/20"
        >
          <ChevronRight className="h-5 w-5" strokeWidth={2} />
        </button>
      </div>

      <div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-line">
          <div
            className="h-full rounded-full bg-navy transition-all duration-300"
            style={{ width: `${totalCriterios ? (completados / totalCriterios) * 100 : 0}%` }}
          />
        </div>
        <p className="mt-1.5 text-[11.5px] text-ink/45">
          {completados} de {totalCriterios} criterios calificados
        </p>
      </div>
    </div>
  );
}