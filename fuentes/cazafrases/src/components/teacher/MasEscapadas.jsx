import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { AlertTriangle } from 'lucide-react';

export default function MasEscapadas({ grupos, partidas }) {
  const [grupoSel, setGrupoSel] = useState('todos');

  const partidasFiltradas = grupoSel === 'todos' ? partidas : partidas.filter((p) => p.grupo === grupoSel);

  const conteo = new Map();
  partidasFiltradas.forEach((p) => {
    (p.escapadas || []).forEach((f) => {
      const key = f.texto;
      if (!conteo.has(key)) conteo.set(key, { texto: f.texto, categoria: f.categoria, por_que: f.por_que, alternativa: f.alternativa, veces: 0 });
      conteo.get(key).veces += 1;
    });
  });
  const ranking = [...conteo.values()].sort((a, b) => b.veces - a.veces).slice(0, 15);

  return (
    <div>
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <h2 className="font-display font-extrabold text-navy text-xl flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-coral" /> Las que más se escapan
        </h2>
        <select
          value={grupoSel}
          onChange={(e) => setGrupoSel(e.target.value)}
          className="px-3 py-2 rounded-lg bg-surface text-navy text-sm font-semibold"
          style={{ border: '2px solid hsl(var(--navy) / 0.25)' }}
        >
          <option value="todos">Todos los grupos</option>
          {grupos.map((g) => (
            <option key={g.id} value={g.nombre}>{g.nombre}</option>
          ))}
        </select>
      </div>

      {ranking.length === 0 ? (
        <div className="card-navy p-6 text-center text-ink/50 text-sm">
          Aún no hay frases escapadas registradas {grupoSel !== 'todos' ? 'en este grupo' : ''}.
        </div>
      ) : (
        <div className="space-y-2">
          {ranking.map((f, i) => (
            <div key={i} className="card-navy p-3 flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-coral/15 text-coral font-display font-extrabold flex items-center justify-center flex-shrink-0 text-sm">
                {i + 1}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ink leading-snug">“{f.texto}”</span>
                  <span className="px-2 py-0.5 rounded-full bg-coral/15 text-coral text-xs font-bold flex-shrink-0">
                    {f.veces} vez(es)
                  </span>
                </div>
                {f.categoria && (
                  <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-navy/10 text-navy text-[11px] font-semibold">{f.categoria}</span>
                )}
                {f.por_que && <p className="text-xs text-ink/60 mt-1 leading-snug">{f.por_que}</p>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}