import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Ear, Zap, RefreshCw, BookOpen, Trophy, FileText, MessageSquare, Pencil } from 'lucide-react';

const INSIGNIA_ICON = {
  'Oído fino': Ear,
  'Sin atajos': Zap,
  'De vuelta al ruedo': RefreshCw,
  'Lector atento': BookOpen,
};

export default function StudentDetail({ alumno, grupoNombre, onBack }) {
  const [partidas, setPartidas] = useState([]);
  const [reescrituras, setReescrituras] = useState([]);
  const [reflexiones, setReflexiones] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [p, r, ref] = await Promise.all([
          base44.entities.Partida.filter({ alumno, grupo: grupoNombre }, { sort: '-fecha', limit: 100 }),
          base44.entities.Reescritura.filter({ alumno, grupo: grupoNombre }, { sort: '-created_date', limit: 200 }),
          base44.entities.Reflexion.filter({ alumno, grupo: grupoNombre }, { sort: '-created_date', limit: 50 }),
        ]);
        setPartidas(p.items || []);
        setReescrituras(r.items || []);
        setReflexiones(ref.items || []);
      } catch {}
      setLoading(false);
    })();
  }, [alumno, grupoNombre]);

  if (loading) {
    return (
      <div className="min-h-screen dotted-bg flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-navy/20 border-t-navy rounded-full animate-spin" />
      </div>
    );
  }

  const mejor = partidas.reduce((m, p) => Math.max(m, p.puntaje || 0), 0);
  const todasInsignias = new Set();
  partidas.forEach((p) => (p.insignias || []).forEach((i) => todasInsignias.add(i)));

  return (
    <div className="min-h-screen dotted-bg">
      <header className="bg-navy text-cream shadow-md sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
          <button onClick={onBack} className="text-cream/80 hover:text-cream text-sm">← Volver</button>
          <div className="min-w-0">
            <div className="font-display font-extrabold text-lg truncate">{alumno}</div>
            <div className="text-[11px] text-cream/60">{grupoNombre}</div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-5 space-y-5">
        <div className="grid grid-cols-3 gap-2">
          <div className="card-navy p-3 text-center">
            <div className="font-display font-extrabold text-navy text-2xl">{partidas.length}</div>
            <div className="text-[11px] text-ink/60 uppercase font-semibold">Partidas</div>
          </div>
          <div className="card-navy p-3 text-center" style={{ borderColor: 'hsl(var(--amber))' }}>
            <div className="font-display font-extrabold text-amber text-2xl">{mejor}</div>
            <div className="text-[11px] text-ink/60 uppercase font-semibold">Mejor puntaje</div>
          </div>
          <div className="card-navy p-3 text-center" style={{ borderColor: 'hsl(var(--mint))' }}>
            <div className="font-display font-extrabold text-mint text-2xl">{todasInsignias.size}</div>
            <div className="text-[11px] text-ink/60 uppercase font-semibold">Insignias</div>
          </div>
        </div>

        {todasInsignias.size > 0 && (
          <div className="flex flex-wrap gap-2">
            {[...todasInsignias].map((i) => {
              const Icon = INSIGNIA_ICON[i] || Trophy;
              return (
                <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber/15 text-navy text-sm font-semibold" style={{ border: '1px solid hsl(var(--amber) / 0.4)' }}>
                  <Icon className="w-4 h-4 text-amber" /> {i}
                </span>
              );
            })}
          </div>
        )}

        <section>
          <h3 className="font-display font-bold text-navy text-lg mb-2 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber" /> Partidas
          </h3>
          {partidas.length === 0 ? (
            <p className="text-sm text-ink/50">Sin partidas registradas.</p>
          ) : (
            <div className="space-y-2">
              {partidas.map((p) => (
                <div key={p.id} className="card-navy p-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-ink/50">
                      {p.fecha ? new Date(p.fecha).toLocaleString('es-MX') : ''}
                    </span>
                    <span className="font-display font-extrabold text-navy text-lg">{p.puntaje} pts</span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-ink/70">
                    <span>Nivel {p.nivel_alcanzado}</span>
                    <span className="text-mint">✓ {p.atrapadas?.length || 0} atrapadas</span>
                    <span className="text-coral">✗ {p.escapadas?.length || 0} escapadas</span>
                    <span className="text-amber">⚠ {p.errores?.length || 0} errores</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <h3 className="font-display font-bold text-navy text-lg mb-2 flex items-center gap-2">
            <Pencil className="w-5 h-5 text-amber" /> Reescrituras
          </h3>
          {reescrituras.length === 0 ? (
            <p className="text-sm text-ink/50">Sin reescrituras registradas.</p>
          ) : (
            <div className="space-y-2">
              {reescrituras.map((r) => {
                const color =
                  r.resultado_ia === 'Descolonizada' ? 'mint' :
                  r.resultado_ia === 'Maquillada' ? 'amber' : 'coral';
                return (
                  <div key={r.id} className="card-navy p-3">
                    <div className="text-xs text-ink/50 mb-1">Frase: “{r.frase_original}”</div>
                    <div className="text-sm font-semibold text-ink mb-1.5">→ “{r.texto_reescrito}”</div>
                    <span
                      className="inline-block px-2 py-0.5 rounded-full text-xs font-semibold"
                      style={{ backgroundColor: `hsl(var(--${color}) / 0.15)`, color: `hsl(var(--${color}))` }}
                    >
                      {r.resultado_ia}
                    </span>
                    {r.modo === 'autoevaluacion' && (
                      <span className="ml-1.5 text-[11px] text-ink/50">(autoevaluación del alumno)</span>
                    )}
                    {r.retroalimentacion && <p className="text-xs text-ink/70 mt-1.5 leading-snug">{r.retroalimentacion}</p>}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section>
          <h3 className="font-display font-bold text-navy text-lg mb-2 flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-amber" /> Reflexiones
          </h3>
          {reflexiones.length === 0 ? (
            <p className="text-sm text-ink/50">Sin reflexiones registradas.</p>
          ) : (
            <div className="space-y-2">
              {reflexiones.map((ref) => (
                <div key={ref.id} className="card-navy p-3">
                  <div className="text-xs text-ink/50 mb-2">
                    {ref.fecha ? new Date(ref.fecha).toLocaleString('es-MX') : ''}
                  </div>
                  <div className="text-sm mb-2">
                    <div className="font-semibold text-navy text-xs mb-0.5">¿Qué frase te sorprendió más no haber detectado?</div>
                    <p className="text-ink/80 leading-snug">{ref.respuesta_1}</p>
                  </div>
                  <div className="text-sm">
                    <div className="font-semibold text-navy text-xs mb-0.5">¿Cuál has dicho o escuchado en tu casa o escuela?</div>
                    <p className="text-ink/80 leading-snug">{ref.respuesta_2}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}