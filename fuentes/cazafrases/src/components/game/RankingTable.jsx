import React from 'react';

export default function RankingTable({ filas, desde = 1, destacado }) {
  return (
    <div className="card-navy overflow-hidden">
      <div className="grid grid-cols-[2.5rem_1fr_5rem_4.5rem] items-center gap-2 px-4 py-2.5 bg-navy/5">
        <span className="text-[11px] font-bold uppercase tracking-wide text-navy/60">#</span>
        <span className="text-[11px] font-bold uppercase tracking-wide text-navy/60">Alumno</span>
        <span className="text-[11px] font-bold uppercase tracking-wide text-navy/60 text-right">Mejor</span>
        <span className="text-[11px] font-bold uppercase tracking-wide text-navy/60 text-right">Partidas</span>
      </div>
      {filas.map((f, i) => {
        const esYo = destacado && f.alumno === destacado;
        return (
          <div
            key={f.alumno}
            className={`grid grid-cols-[2.5rem_1fr_5rem_4.5rem] items-center gap-2 px-4 py-2.5 border-t border-navy/10 ${
              esYo ? 'bg-amber/15' : ''
            }`}
          >
            <span className="font-display font-bold text-navy/60 tabular-nums">{desde + i}</span>
            <span className="text-sm font-semibold text-ink truncate">
              {f.alumno}
              {esYo && <span className="ml-1.5 text-[11px] font-bold text-navy">(tú)</span>}
            </span>
            <span className="font-display font-extrabold text-navy text-right tabular-nums">{f.max_puntaje ?? 0}</span>
            <span className="text-sm text-ink/60 text-right tabular-nums">{f.count ?? 0}</span>
          </div>
        );
      })}
    </div>
  );
}