import React from 'react';
import { LayoutGrid, Sparkles, UsersRound } from 'lucide-react';

export default function BarraListados({ actual, onGrupos, onEquipos, onNueva }) {
  const base = 'tap flex h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl text-[10.5px] font-semibold';
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onGrupos}
        className={`${base} ${actual === 'grupos' ? 'bg-navy-soft text-navy' : 'text-ink/45'}`}
      >
        <LayoutGrid className="h-[18px] w-[18px]" strokeWidth={1.8} />
        Grupos
      </button>
      <button
        type="button"
        onClick={onNueva}
        className="tap flex h-12 flex-[1.5] items-center justify-center gap-1.5 rounded-xl bg-gold px-3 font-heading text-[13.5px] font-semibold text-ink shadow-[0_1px_2px_rgba(24,33,58,0.12)]"
      >
        <Sparkles className="h-4 w-4" strokeWidth={2} />
        Nueva rúbrica
      </button>
      <button
        type="button"
        onClick={onEquipos}
        className={`${base} ${actual === 'equipos' ? 'bg-navy-soft text-navy' : 'text-ink/45'}`}
      >
        <UsersRound className="h-[18px] w-[18px]" strokeWidth={1.8} />
        Equipos
      </button>
    </div>
  );
}