import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Users, ChevronRight, Award, Trophy } from 'lucide-react';

export default function GroupsView({ grupos, partidas, onReload, onSelectStudent }) {
  const [selectedGrupo, setSelectedGrupo] = useState(null);
  const [nuevoOpen, setNuevoOpen] = useState(false);
  const [nombre, setNombre] = useState('');
  const [codigo, setCodigo] = useState('');
  const [docente, setDocente] = useState('');
  const [guardando, setGuardando] = useState(false);

  const partidasGrupo = (grupoNombre) => partidas.filter((p) => p.grupo === grupoNombre);
  const estudiantesGrupo = (grupoNombre) => {
    const map = new Map();
    partidasGrupo(grupoNombre).forEach((p) => {
      if (!map.has(p.alumno)) map.set(p.alumno, { nombre: p.alumno, partidas: 0, mejor: 0, insignias: new Set() });
      const e = map.get(p.alumno);
      e.partidas += 1;
      e.mejor = Math.max(e.mejor, p.puntaje || 0);
      (p.insignias || []).forEach((i) => e.insignias.add(i));
    });
    return [...map.values()];
  };

  const crearGrupo = async (e) => {
    e.preventDefault();
    if (!nombre.trim() || !codigo.trim()) return;
    setGuardando(true);
    try {
      await base44.entities.Grupo.create({
        nombre: nombre.trim(),
        codigo: codigo.trim().toUpperCase(),
        docente: docente.trim(),
      });
      setNombre(''); setCodigo(''); setDocente(''); setNuevoOpen(false);
      await onReload();
    } catch (err) {
      alert(err?.message || 'No se pudo crear el grupo.');
    }
    setGuardando(false);
  };

  if (selectedGrupo) {
    const estudiantes = estudiantesGrupo(selectedGrupo);
    return (
      <div>
        <button onClick={() => setSelectedGrupo(null)} className="text-sm text-navy/60 hover:text-navy mb-3">
          ← Todos los grupos
        </button>
        <h2 className="font-display font-extrabold text-navy text-xl mb-1">{selectedGrupo}</h2>
        <p className="text-sm text-ink/60 mb-4">{estudiantes.length} estudiante(s) con partidas registradas</p>
        {estudiantes.length === 0 ? (
          <div className="card-navy p-6 text-center text-ink/50 text-sm">
            Aún no hay partidas registradas en este grupo.
          </div>
        ) : (
          <div className="space-y-2">
            {estudiantes.map((e) => (
              <button
                key={e.nombre}
                onClick={() => onSelectStudent(e.nombre, selectedGrupo)}
                className="w-full card-navy p-4 flex items-center justify-between hover:bg-navy/5 text-left"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-ink truncate">{e.nombre}</div>
                  <div className="text-xs text-ink/50 mt-0.5">
                    {e.partidas} partida(s) · Mejor: <strong className="text-navy">{e.mejor}</strong> pts
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  {e.insignias.size > 0 && (
                    <div className="flex gap-1">
                      {[...e.insignias].slice(0, 3).map((i) => (
                        <span key={i} title={i} className="w-2.5 h-2.5 rounded-full bg-amber" />
                      ))}
                    </div>
                  )}
                  <ChevronRight className="w-5 h-5 text-navy/40" />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display font-extrabold text-navy text-xl">Grupos</h2>
        <Button size="sm" className="bg-navy text-cream hover:bg-navy-dark" onClick={() => setNuevoOpen((v) => !v)}>
          <Plus className="w-4 h-4 mr-1" /> Nuevo grupo
        </Button>
      </div>

      {nuevoOpen && (
        <form onSubmit={crearGrupo} className="card-navy p-4 mb-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-navy text-sm">Nombre del grupo</Label>
              <Input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej. Grupo A" className="border-2 border-navy/30 focus:border-navy bg-surface" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-navy text-sm">Código de acceso</Label>
              <Input value={codigo} onChange={(e) => setCodigo(e.target.value.toUpperCase())} placeholder="Ej. COMUNI2026" className="border-2 border-navy/30 focus:border-navy bg-surface uppercase" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-navy text-sm">Docente (opcional)</Label>
            <Input value={docente} onChange={(e) => setDocente(e.target.value)} placeholder="Nombre del docente" className="border-2 border-navy/30 focus:border-navy bg-surface" />
          </div>
          <Button type="submit" disabled={guardando} className="bg-amber text-navy-dark hover:bg-amber/90">
            {guardando ? 'Guardando…' : 'Crear grupo'}
          </Button>
        </form>
      )}

      {grupos.length === 0 ? (
        <div className="card-navy p-6 text-center">
          <Users className="w-10 h-10 text-navy/30 mx-auto mb-2" />
          <p className="text-sm text-ink/60">Aún no hay grupos. Crea el primero para que tus estudiantes puedan jugar.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {grupos.map((g) => {
            const ests = estudiantesGrupo(g.nombre);
            const totalPartidas = partidasGrupo(g.nombre).length;
            return (
              <button
                key={g.id}
                onClick={() => setSelectedGrupo(g.nombre)}
                className="card-navy p-4 text-left hover:bg-navy/5"
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="font-display font-bold text-navy">{g.nombre}</div>
                  <span className="px-2 py-0.5 rounded-full bg-navy/10 text-navy text-xs font-mono font-semibold">{g.codigo}</span>
                </div>
                <div className="text-xs text-ink/50">
                  {ests.length} estudiante(s) · {totalPartidas} partida(s)
                </div>
                {g.docente && <div className="text-xs text-ink/40 mt-1">Docente: {g.docente}</div>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}