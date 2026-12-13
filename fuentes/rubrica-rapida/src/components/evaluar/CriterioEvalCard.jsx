import React from 'react';
import { NIVELES_BASE, nivelesDeActividad } from '@/lib/calificacion';

export default function CriterioEvalCard({
  criterio,
  numNiveles,
  valor,
  onSelect,
  indice,
  total,
}) {
  const niveles = nivelesDeActividad({ num_niveles: numNiveles });
  const descriptor = valor ? criterio.niveles?.[String(valor)] : '';

  return (
    <div className="rounded-2xl border border-line bg-white p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="font-heading text-[14.5px] font-semibold leading-snug text-ink">
          <span className="mr-1.5 text-[12px] font-medium text-ink/35">
            {indice + 1}/{total}
          </span>
          {criterio.nombre}
        </p>
        <span className="shrink-0 rounded-full bg-gold-soft px-2 py-0.5 text-[11px] font-semibold text-gold-deep">
          {Number(criterio.peso) || 0} %
        </span>
      </div>
      {criterio.descripcion && (
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink/55">{criterio.descripcion}</p>
      )}

      <div className="mt-3 flex gap-1.5">
        {niveles.map((n) => {
          const activo = valor === n.valor;
          const base = NIVELES_BASE.find((b) => b.valor === n.valor);
          return (
            <button
              key={n.valor}
              type="button"
              onClick={() => onSelect(n.valor)}
              className={`tap flex min-h-[56px] flex-1 flex-col items-center justify-center rounded-xl border px-1 py-2 ${
                activo
                  ? 'border-navy bg-navy text-white shadow-[0_2px_8px_rgba(35,64,125,0.2)]'
                  : 'border-line bg-white text-ink/70'
              }`}
            >
              <span className="font-heading text-[15px] font-semibold leading-none">{n.valor}</span>
              <span
                className={`mt-1 text-center text-[9.5px] font-medium leading-tight ${
                  activo ? 'text-white/85' : 'text-ink/45'
                }`}
              >
                {base?.etiqueta}
              </span>
            </button>
          );
        })}
      </div>

      {descriptor && (
        <div className="mt-2.5 rounded-xl bg-navy-soft px-3.5 py-3">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-navy/50">
            Nivel {valor} · {NIVELES_BASE.find((b) => b.valor === valor)?.etiqueta}
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-navy">{descriptor}</p>
        </div>
      )}
    </div>
  );
}