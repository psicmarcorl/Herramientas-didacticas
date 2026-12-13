import React from 'react';
import { Plus } from 'lucide-react';

export default function SemestreChips({ semestres = [], activeId, onSelect, onCreate }) {
  return (
    <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
      {semestres.map((s) => {
        const active = s.id === activeId;
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => onSelect(s.id)}
            className={`tap h-10 shrink-0 rounded-full px-4 text-[13.5px] font-medium ${
              active
                ? 'bg-navy text-white shadow-[0_2px_8px_rgba(35,64,125,0.25)]'
                : 'border border-line bg-white text-ink/70'
            }`}
          >
            {s.nombre}
          </button>
        );
      })}
      <button
        type="button"
        onClick={onCreate}
        className="tap flex h-10 shrink-0 items-center gap-1 rounded-full border border-dashed border-navy/35 bg-white px-3.5 text-[13.5px] font-medium text-navy"
      >
        <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
        Semestre
      </button>
    </div>
  );
}