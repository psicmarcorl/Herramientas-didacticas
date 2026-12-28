import React from 'react';
import { ChevronDown, ChevronUp, Sparkles, Trash2 } from 'lucide-react';
import { NIVELES_BASE, nivelesDeActividad } from '@/lib/calificacion';

export default function CriterioEditor({
  criterio,
  indice,
  numNiveles,
  bloqueado,
  reescribiendo,
  onChange,
  onEliminar,
  onSubir,
  onBajar,
  onReescribir,
}) {
  const niveles = nivelesDeActividad({ num_niveles: numNiveles });

  const set = (campo, valor) => onChange({ ...criterio, [campo]: valor });
  const setNivel = (valor, texto) =>
    onChange({ ...criterio, niveles: { ...(criterio.niveles || {}), [String(valor)]: texto } });

  return (
    <div className="rounded-2xl border border-line bg-white p-3.5">
      <div className="flex items-center gap-2">
        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-navy-soft text-[12px] font-semibold text-navy">
          {indice + 1}
        </span>
        <span className="rounded-full bg-gold-soft px-2 py-0.5 text-[11px] font-semibold text-gold-deep">
          {Number(criterio.peso) || 0} %
        </span>
        {!bloqueado && (
          <div className="ml-auto flex items-center gap-0.5">
            <button
              type="button"
              aria-label="Subir criterio"
              onClick={onSubir}
              className="tap flex h-9 w-9 items-center justify-center rounded-lg text-ink/40 hover:bg-canvas"
            >
              <ChevronUp className="h-4 w-4" strokeWidth={2} />
            </button>
            <button
              type="button"
              aria-label="Bajar criterio"
              onClick={onBajar}
              className="tap flex h-9 w-9 items-center justify-center rounded-lg text-ink/40 hover:bg-canvas"
            >
              <ChevronDown className="h-4 w-4" strokeWidth={2} />
            </button>
            <button
              type="button"
              aria-label="Eliminar criterio"
              onClick={onEliminar}
              className="tap flex h-9 w-9 items-center justify-center rounded-lg text-ink/40 hover:bg-destructive/5 hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" strokeWidth={1.8} />
            </button>
          </div>
        )}
      </div>

      <input
        value={criterio.nombre}
        onChange={(e) => set('nombre', e.target.value)}
        disabled={bloqueado}
        placeholder="Nombre del criterio"
        className="mt-2.5 h-11 w-full rounded-lg border border-line bg-canvas px-3 font-heading text-[14px] font-semibold text-ink outline-none focus:border-navy focus:bg-white disabled:bg-canvas/60"
      />
      <textarea
        value={criterio.descripcion || ''}
        onChange={(e) => set('descripcion', e.target.value)}
        disabled={bloqueado}
        rows={2}
        placeholder="Descripción para el estudiante"
        className="mt-2 w-full resize-none rounded-lg border border-line bg-canvas p-3 text-[13px] leading-relaxed outline-none focus:border-navy focus:bg-white disabled:bg-canvas/60"
      />

      <div className="mt-2 flex items-center gap-2">
        <label className="text-[11.5px] font-medium text-ink/50" htmlFor={`peso-${criterio.id}`}>
          Peso
        </label>
        <input
          id={`peso-${criterio.id}`}
          type="number"
          inputMode="numeric"
          min="0"
          max="100"
          value={criterio.peso}
          onChange={(e) => set('peso', Number(e.target.value))}
          disabled={bloqueado}
          className="h-10 w-20 rounded-lg border border-line bg-canvas px-2.5 text-center text-[14px] font-semibold text-ink outline-none focus:border-navy focus:bg-white disabled:bg-canvas/60"
        />
        <span className="text-[12px] text-ink/45">%</span>
        {!bloqueado && onReescribir && (
          <button
            type="button"
            onClick={onReescribir}
            disabled={reescribiendo}
            className="tap ml-auto flex h-9 items-center gap-1.5 rounded-lg bg-navy-soft px-3 text-[11.5px] font-semibold text-navy disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
            {reescribiendo ? 'Escribiendo…' : 'Reescribir con IA'}
          </button>
        )}
      </div>

      <div className="mt-3 space-y-2 border-t border-line/70 pt-3">
        {niveles.map((n) => {
          const base = NIVELES_BASE.find((b) => b.valor === n.valor);
          return (
            <div key={n.valor}>
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.05em] text-ink/40">
                {n.valor} · {base?.etiqueta}
              </p>
              <textarea
                value={criterio.niveles?.[String(n.valor)] || ''}
                onChange={(e) => setNivel(n.valor, e.target.value)}
                disabled={bloqueado}
                rows={2}
                placeholder="Descriptor de este nivel"
                className="w-full resize-none rounded-lg border border-line bg-white p-2.5 text-[12.5px] leading-relaxed outline-none focus:border-navy disabled:bg-canvas/40"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}