import React from 'react';
import { Crown } from 'lucide-react';

const PUESTOS = [
  { pos: 2, barra: 'h-20', fondo: 'bg-navy/10', borde: 'hsl(var(--navy) / 0.3)', numero: 'text-navy' },
  { pos: 1, barra: 'h-32', fondo: 'bg-amber', borde: 'hsl(var(--amber))', numero: 'text-navy-dark' },
  { pos: 3, barra: 'h-14', fondo: 'bg-coral/15', borde: 'hsl(var(--coral) / 0.45)', numero: 'text-coral' },
];

export default function Podio({ filas, destacado }) {
  return (
    <div className="flex items-end justify-center gap-2 sm:gap-4">
      {PUESTOS.map((p) => {
        const fila = filas[p.pos - 1];
        const esYo = fila && destacado && fila.alumno === destacado;

        return (
          <div key={p.pos} className="flex flex-col items-center flex-1 max-w-[10rem]">
            <div className="w-full mb-1.5 text-center">
              {p.pos === 1 && fila && <Crown className="w-5 h-5 text-amber mx-auto mb-0.5" />}
              <div
                className={`text-sm font-bold leading-tight truncate ${esYo ? 'text-navy' : 'text-ink/80'}`}
                title={fila?.alumno}
              >
                {fila ? (esYo ? `${fila.alumno} (tú)` : fila.alumno) : 'Sin lugar'}
              </div>
              <div className={`font-display font-extrabold text-lg tabular-nums ${fila ? 'text-navy' : 'text-ink/25'}`}>
                {fila ? `${fila.max_puntaje ?? 0} pts` : '—'}
              </div>
            </div>
            <div
              className={`w-full ${p.barra} rounded-t-lg flex items-start justify-center pt-2 ${fila ? p.fondo : 'bg-navy/5'}`}
              style={{
                border: `2px solid ${fila ? p.borde : 'hsl(var(--navy) / 0.15)'}`,
                borderBottom: 'none',
              }}
            >
              <span className={`font-display font-extrabold text-2xl ${fila ? p.numero : 'text-ink/25'}`}>{p.pos}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}