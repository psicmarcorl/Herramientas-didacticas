import React from 'react';
import { Users, UsersRound } from 'lucide-react';

export default function QuickAccess({ grupos = [], equipos = [], onOpenGrupo, onOpenEquipo }) {
  const items = [
    ...grupos.map((g) => ({ key: `g-${g.id}`, kind: 'grupo', label: g.label, onClick: () => onOpenGrupo(g) })),
    ...equipos.map((e) => ({ key: `e-${e.id}`, kind: 'equipo', label: e.label, onClick: () => onOpenEquipo(e) })),
  ];

  return (
    <section>
      <h2 className="mb-2 px-1 text-[11.5px] font-semibold uppercase tracking-[0.09em] text-ink/40">
        Acceso rápido a listados guardados
      </h2>
      {items.length === 0 ? (
        <p className="px-1 text-[12.5px] leading-relaxed text-ink/45">
          Aquí verás tus grupos y equipos guardados para abrirlos directo.
        </p>
      ) : (
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {items.map((item) => {
            const Icon = item.kind === 'grupo' ? Users : UsersRound;
            return (
              <button
                key={item.key}
                type="button"
                onClick={item.onClick}
                className="tap flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-[13px] font-medium text-ink/75"
              >
                <Icon className="h-[15px] w-[15px] text-navy/60" strokeWidth={1.75} />
                {item.label}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}