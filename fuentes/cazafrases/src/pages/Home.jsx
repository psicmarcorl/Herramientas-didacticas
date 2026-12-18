import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { saveSession } from '@/lib/gameSession';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertTriangle, GraduationCap, Lock, ArrowRight, BookOpen, Heart, Target, Ear, Zap, RefreshCw, Trophy } from 'lucide-react';

const INSIGNIAS = [
  { nombre: 'Oído fino', icon: Ear, desc: 'Nivel 3 sin frases escapadas' },
  { nombre: 'Sin atajos', icon: Zap, desc: '3 reescrituras descolonizadas al primer intento' },
  { nombre: 'De vuelta al ruedo', icon: RefreshCw, desc: 'Jugar 5 partidas' },
  { nombre: 'Lector atento', icon: BookOpen, desc: 'Una partida sin atrapar frases neutrales' },
];

export default function Home() {
  const navigate = useNavigate();
  const [nombre, setNombre] = useState('');
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const iniciar = async (e) => {
    e.preventDefault();
    setError('');
    if (!nombre.trim() || !codigo.trim()) {
      setError('Escribe tu nombre y el código de tu grupo.');
      return;
    }
    setLoading(true);
    try {
      const res = await base44.entities.Grupo.filter({ codigo: codigo.trim() }, { limit: 1 });
      const grupo = res.items?.[0];
      if (!grupo) {
        setError('Código de grupo no encontrado. Verifica con tu docente.');
        setLoading(false);
        return;
      }
      saveSession({
        alumno: nombre.trim(),
        grupoCodigo: grupo.codigo,
        grupoNombre: grupo.nombre,
        grupoId: grupo.id,
      });
      navigate('/juego');
    } catch (err) {
      setError('No pudimos validar el código. Intenta de nuevo.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen dotted-bg flex flex-col">
      <div className="absolute top-4 right-4 z-10">
        <Button variant="ghost" size="sm" className="text-navy hover:text-navy-dark" onClick={() => navigate('/docente')}>
          <Lock className="w-4 h-4 mr-1.5" />
          Acceso Docente
        </Button>
      </div>

      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-lg">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-16 h-16 rounded-2xl bg-navy text-cream flex items-center justify-center mb-4 shadow-lg" style={{ border: '2px solid hsl(var(--navy-dark))' }}>
              <GraduationCap className="w-9 h-9" />
            </div>
            <div className="text-xs font-semibold tracking-widest text-navy/70 uppercase mb-1">UPN 112 · Celaya</div>
            <h1 className="font-display font-extrabold text-navy leading-none" style={{ fontSize: 'clamp(2.5rem, 9vw, 4.5rem)' }}>
              Cazafrases
            </h1>
            <p className="font-display font-semibold text-navy-dark/80 mt-1 text-lg">Descoloniza tu lenguaje</p>
          </div>

          <div className="card-navy p-5 sm:p-6 shadow-xl">
            <div className="flex items-start gap-2 mb-4 p-3 rounded-lg" style={{ backgroundColor: 'hsl(var(--coral) / 0.12)', border: '1px solid hsl(var(--coral) / 0.4)' }}>
              <AlertTriangle className="w-5 h-5 text-coral flex-shrink-0 mt-0.5" />
              <p className="text-sm text-ink leading-snug">
                Este juego contiene expresiones discriminatorias que se usan con fines críticos y educativos.
              </p>
            </div>

            <div className="space-y-2 mb-5">
              <p className="text-sm text-ink/80 leading-relaxed">
                Las <strong>frases caen</strong> desde la parte superior. <strong>Toca</strong> las que cargan pensamiento colonizador para atraparlas y <strong>deja pasar</strong> las demás. Son tres niveles y tres vidas en cada uno.
              </p>
            </div>

            <form onSubmit={iniciar} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="nombre" className="text-navy font-semibold">Tu nombre</Label>
                <Input
                  id="nombre"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Escribe tu nombre"
                  className="h-12 text-base border-2 border-navy/30 focus:border-navy bg-surface"
                  autoComplete="off"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="codigo" className="text-navy font-semibold">Código de tu grupo</Label>
                <Input
                  id="codigo"
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value.toUpperCase())}
                  placeholder="Ej. COMUNI2026"
                  className="h-12 text-base border-2 border-navy/30 focus:border-navy bg-surface uppercase tracking-wider"
                  autoComplete="off"
                />
              </div>

              {error && (
                <p className="text-sm text-coral font-medium">{error}</p>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="w-full h-14 text-lg font-bold bg-amber text-navy-dark hover:bg-amber/90 shadow-md"
              >
                {loading ? 'Cargando…' : <>EMPEZAR A JUGAR <ArrowRight className="w-5 h-5 ml-2" /></>}
              </Button>
            </form>
          </div>

          <Button
            variant="outline"
            onClick={() => navigate('/ranking')}
            className="w-full mt-3 h-12 text-base font-bold border-2 border-navy/30 text-navy hover:bg-navy/5"
          >
            <Trophy className="w-5 h-5 mr-2" /> Ver el podio y los puntajes
          </Button>

          <div className="mt-6">
            <div className="text-xs font-semibold text-navy/60 uppercase tracking-wider mb-2 text-center">Insignias que puedes ganar</div>
            <div className="grid grid-cols-2 gap-2">
              {INSIGNIAS.map((ins) => (
                <div key={ins.nombre} className="flex items-center gap-2 p-2.5 rounded-lg bg-surface/70" style={{ border: '1px solid hsl(var(--navy) / 0.15)' }}>
                  <ins.icon className="w-4 h-4 text-amber flex-shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-navy leading-tight">{ins.nombre}</div>
                    <div className="text-[11px] text-ink/60 leading-tight">{ins.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <footer className="text-center text-xs text-navy/50 pb-4 px-4">
        Comunicación, cultura y educación · Universidad Pedagógica Nacional, Unidad 112 Celaya
      </footer>
    </div>
  );
}