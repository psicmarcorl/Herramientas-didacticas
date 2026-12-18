import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { loadSession, clearSession } from '@/lib/gameSession';
import GameStage from '@/components/game/GameStage';
import LevelRecap from '@/components/game/LevelRecap';
import RewriteChallenge from '@/components/game/RewriteChallenge';
import Reflection from '@/components/game/Reflection';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Ear,
  Zap,
  RefreshCw,
  BookOpen,
  Trophy,
  RotateCcw,
  Home as HomeIcon,
  Lightbulb,
  Plus,
  Loader2,
} from 'lucide-react';

const INSIGNIA_ICON = {
  'Oído fino': Ear,
  'Sin atajos': Zap,
  'De vuelta al ruedo': RefreshCw,
  'Lector atento': BookOpen,
};

async function cargarFrases(nivel) {
  const res = await base44.entities.Frase.filter({ nivel, activa: true, aprobada: true }, { limit: 200 });
  const all = res.items || [];
  const coloniales = all.filter((f) => f.es_colonial);
  const neutrales = all.filter((f) => !f.es_colonial);
  const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);
  const nCol = Math.min(10, coloniales.length);
  const nNeu = Math.min(5, neutrales.length);
  return [...shuffle(coloniales).slice(0, nCol), ...shuffle(neutrales).slice(0, nNeu)].sort(() => Math.random() - 0.5);
}

export default function Juego() {
  const navigate = useNavigate();
  const session = loadSession();
  const [stage, setStage] = useState('jugando');
  const [nivel, setNivel] = useState(1);
  const [frasesNivel, setFrasesNivel] = useState([]);
  const [totalScore, setTotalScore] = useState(0);
  const [nivelResults, setNivelResults] = useState([]);
  const [pendingResult, setPendingResult] = useState(null);
  const [descolonizadasPrimerIntento, setDescolonizadasPrimerIntento] = useState(0);
  const [insignias, setInsignias] = useState([]);
  const [loadingFrases, setLoadingFrases] = useState(true);
  const savedRef = useRef(false);

  useEffect(() => {
    if (!session) {
      navigate('/');
      return;
    }
    setLoadingFrases(true);
    cargarFrases(1).then((f) => {
      setFrasesNivel(f);
      setLoadingFrases(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onLevelComplete = (result) => {
    const res = { ...result, nivel };
    setNivelResults((prev) => [...prev, res]);
    setPendingResult(res);
    setTotalScore((s) => s + result.levelScore);
    setStage('recap');
  };

  const avanzar = () => {
    const last = nivelResults[nivelResults.length - 1];
    if (nivel < 3 && last.livesLeft > 0) {
      const next = nivel + 1;
      setNivel(next);
      setLoadingFrases(true);
      cargarFrases(next).then((f) => {
        setFrasesNivel(f);
        setLoadingFrases(false);
        setStage('jugando');
      });
    } else if (nivel === 3) {
      setStage('reflexion');
    } else {
      setStage('fin');
    }
  };

  const onRecapContinue = () => {
    if (pendingResult.escapadas.length > 0) {
      setStage('reescritura');
    } else {
      avanzar();
    }
  };

  const onRewriteSuccess = (primerIntento) => {
    if (primerIntento) setDescolonizadasPrimerIntento((n) => n + 1);
    setTotalScore((s) => s + 20);
    avanzar();
  };

  const onRewriteSkip = () => {
    avanzar();
  };

  const onReflectionDone = () => {
    setStage('fin');
  };

  // Guardar partida y calcular insignias al llegar al fin
  useEffect(() => {
    if (stage !== 'fin' || savedRef.current) return;
    savedRef.current = true;
    (async () => {
      // Se guarda solo lo necesario de cada frase.
      const resumen = (f) => ({ texto: f.texto, nivel: f.nivel, categoria: f.categoria || '', es_colonial: !!f.es_colonial });
      const allAtrapadas = nivelResults.flatMap((r) => r.atrapadas).map(resumen);
      const allEscapadas = nivelResults.flatMap((r) => r.escapadas).map(resumen);
      const allErrores = nivelResults.flatMap((r) => r.errores).map(resumen);
      const nivel3 = nivelResults.find((r) => r.nivel === 3);
      const oidoFino = nivel3 && nivel3.escapadas.length === 0;
      const lectorAtento = nivelResults.length === 3 && allErrores.length === 0;
      const sinAtajos = descolonizadasPrimerIntento >= 3;
      let deVuelta = false;
      try {
        const prior = await base44.entities.Partida.count({ alumno: session.alumno, grupo: session.grupoNombre });
        deVuelta = prior + 1 >= 5;
      } catch {}
      const g = [];
      if (oidoFino) g.push('Oído fino');
      if (sinAtajos) g.push('Sin atajos');
      if (deVuelta) g.push('De vuelta al ruedo');
      if (lectorAtento) g.push('Lector atento');
      setInsignias(g);
      try {
        await base44.entities.Partida.create({
          alumno: session.alumno,
          grupo: session.grupoNombre,
          codigo: session.grupoCodigo,
          fecha: new Date().toISOString(),
          nivel_alcanzado: nivel,
          puntaje: totalScore,
          atrapadas: allAtrapadas,
          escapadas: allEscapadas,
          errores: allErrores,
          insignias: g,
        });
      } catch {}
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  const reiniciar = () => {
    savedRef.current = false;
    setStage('jugando');
    setNivel(1);
    setTotalScore(0);
    setNivelResults([]);
    setPendingResult(null);
    setDescolonizadasPrimerIntento(0);
    setInsignias([]);
    setLoadingFrases(true);
    cargarFrases(1).then((f) => {
      setFrasesNivel(f);
      setLoadingFrases(false);
    });
  };

  if (!session) return null;

  if (loadingFrases && stage === 'jugando') {
    return (
      <div className="fixed inset-0 dotted-bg-dark flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 text-amber animate-spin mx-auto mb-3" />
          <p className="text-cream/70 text-sm">Preparando nivel {nivel}…</p>
        </div>
      </div>
    );
  }

  if (stage === 'jugando') {
    return <GameStage nivel={nivel} frases={frasesNivel} scoreBase={totalScore} onComplete={onLevelComplete} />;
  }

  if (stage === 'recap' && pendingResult) {
    return <LevelRecap result={pendingResult} nivel={nivel} onContinue={onRecapContinue} />;
  }

  if (stage === 'reescritura' && pendingResult) {
    return (
      <RewriteChallenge
        escapadas={pendingResult.escapadas}
        alumno={session.alumno}
        grupo={session.grupoNombre}
        codigo={session.grupoCodigo}
        onSuccess={onRewriteSuccess}
        onSkip={onRewriteSkip}
      />
    );
  }

  if (stage === 'reflexion') {
    return <Reflection alumno={session.alumno} grupo={session.grupoNombre} codigo={session.grupoCodigo} onComplete={onReflectionDone} />;
  }

  return <FinJuego score={totalScore} insignias={insignias} nivel={nivel} session={session} onReiniciar={reiniciar} onRanking={() => navigate('/ranking')} onInicio={() => { clearSession(); navigate('/'); }} />;
}

function FinJuego({ score, insignias, nivel, session, onReiniciar, onInicio, onRanking }) {
  const [proponiendo, setProponiendo] = useState(false);
  const [pTexto, setPTexto] = useState('');
  const [pNivel, setPNivel] = useState('1');
  const [pCategoria, setPCategoria] = useState('');
  const [pPorQue, setPPorQue] = useState('');
  const [pAlternativa, setPAlternativa] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  const proponer = async () => {
    if (!pTexto.trim()) return;
    setEnviando(true);
    try {
      await base44.entities.Frase.create({
        texto: pTexto.trim(),
        nivel: Number(pNivel),
        es_colonial: true,
        categoria: pCategoria.trim(),
        por_que: pPorQue.trim(),
        alternativa: pAlternativa.trim(),
        activa: false,
        propuesta_por: session.alumno,
        aprobada: false,
        codigo: session.grupoCodigo,
      });
      setEnviado(true);
      setPTexto('');
      setPCategoria('');
      setPPorQue('');
      setPAlternativa('');
    } catch {}
    setEnviando(false);
  };

  return (
    <div className="fixed inset-0 dotted-bg overflow-y-auto">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-full bg-amber flex items-center justify-center mx-auto mb-3 shadow-lg">
            <Trophy className="w-9 h-9 text-navy-dark" />
          </div>
          <h2 className="font-display font-extrabold text-navy text-3xl">¡Partida terminada!</h2>
          <p className="text-sm text-ink/60 mt-1">Llegaste al nivel {nivel}, {session.alumno}.</p>
        </div>

        <div className="card-navy p-6 text-center mb-5">
          <div className="text-xs font-bold text-navy/60 uppercase tracking-wider">Puntuación final</div>
          <div className="font-display font-extrabold text-navy text-6xl mt-1 tabular-nums">{score}</div>
        </div>

        <div className="mb-5">
          <h3 className="text-sm font-bold text-navy mb-2 text-center">Insignias obtenidas</h3>
          <div className="grid grid-cols-2 gap-2">
            {['Oído fino', 'Sin atajos', 'De vuelta al ruedo', 'Lector atento'].map((nombre) => {
              const Icon = INSIGNIA_ICON[nombre];
              const ganada = insignias.includes(nombre);
              return (
                <div
                  key={nombre}
                  className={`flex items-center gap-2.5 p-3 rounded-lg ${ganada ? 'bg-amber/15' : 'bg-surface/50'}`}
                  style={{ border: `1px solid ${ganada ? 'hsl(var(--amber) / 0.5)' : 'hsl(var(--navy) / 0.12)'}` }}
                >
                  <Icon className={`w-6 h-6 flex-shrink-0 ${ganada ? 'text-amber' : 'text-ink/25'}`} />
                  <div className="min-w-0">
                    <div className={`text-sm font-bold leading-tight ${ganada ? 'text-navy' : 'text-ink/40'}`}>{nombre}</div>
                    <div className="text-[11px] text-ink/50 leading-tight">{ganada ? '¡Obtenida!' : 'No esta vez'}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card-navy p-4 mb-5">
          <button
            onClick={() => setProponiendo((v) => !v)}
            className="w-full flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-amber" />
              <span className="font-semibold text-navy">Proponer una frase nueva</span>
            </div>
            <Plus className={`w-5 h-5 text-navy/50 transition-transform ${proponiendo ? 'rotate-45' : ''}`} />
          </button>
          {proponiendo && (
            <div className="mt-4 space-y-3">
              {enviado && (
                <p className="text-sm text-mint font-medium">¡Gracias! Tu propuesta quedó enviada para que tu docente la revise.</p>
              )}
              <div className="space-y-1.5">
                <Label className="text-navy text-sm">Frase colonizadora</Label>
                <Textarea value={pTexto} onChange={(e) => setPTexto(e.target.value)} placeholder="Escribe la frase…" className="border-2 border-navy/30 focus:border-navy bg-surface" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-navy text-sm">Nivel</Label>
                  <Select value={pNivel} onValueChange={setPNivel}>
                    <SelectTrigger className="border-2 border-navy/30 bg-surface"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1 · Lo evidente</SelectItem>
                      <SelectItem value="2">2 · Lo normalizado</SelectItem>
                      <SelectItem value="3">3 · Lo disfrazado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-navy text-sm">Categoría</Label>
                  <Input value={pCategoria} onChange={(e) => setPCategoria(e.target.value)} placeholder="Ej. Racismo" className="border-2 border-navy/30 focus:border-navy bg-surface" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-navy text-sm">¿Por qué es colonizadora?</Label>
                <Input value={pPorQue} onChange={(e) => setPPorQue(e.target.value)} placeholder="Explica brevemente" className="border-2 border-navy/30 focus:border-navy bg-surface" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-navy text-sm">Alternativa</Label>
                <Input value={pAlternativa} onChange={(e) => setPAlternativa(e.target.value)} placeholder="Una forma no colonizadora" className="border-2 border-navy/30 focus:border-navy bg-surface" />
              </div>
              <Button onClick={proponer} disabled={enviando} className="w-full bg-navy text-cream hover:bg-navy-dark">
                {enviando ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
                Enviar propuesta
              </Button>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Button onClick={onReiniciar} className="w-full h-13 py-3.5 text-base font-bold bg-amber text-navy-dark hover:bg-amber/90 shadow-md">
            <RotateCcw className="w-5 h-5 mr-2" /> Jugar de nuevo
          </Button>
          <Button onClick={onRanking} variant="outline" className="w-full h-12 py-3 text-base font-bold border-2 border-navy/30 text-navy hover:bg-navy/5">
            <Trophy className="w-5 h-5 mr-2" /> Ver el podio
          </Button>
          <Button onClick={onInicio} variant="ghost" className="w-full text-navy/70">
            <HomeIcon className="w-4 h-4 mr-2" /> Volver al inicio
          </Button>
        </div>
      </div>
    </div>
  );
}