import React, { useState, useEffect, useRef } from 'react';
import { Heart } from 'lucide-react';

const LEVEL_CONFIG = {
  1: { nombre: 'Lo evidente', duracion: 9000, spawnInterval: 2000 },
  2: { nombre: 'Lo normalizado', duracion: 6500, spawnInterval: 1700 },
  3: { nombre: 'Lo disfrazado', duracion: 4800, spawnInterval: 1400 },
};

export default function GameStage({ nivel, frases, scoreBase, onComplete }) {
  const config = LEVEL_CONFIG[nivel];
  const areaRef = useRef(null);
  const [height, setHeight] = useState(500);
  const [active, setActive] = useState([]);
  const [now, setNow] = useState(performance.now());
  const [lives, setLives] = useState(3);
  const [levelScore, setLevelScore] = useState(0);
  const [pops, setPops] = useState([]);
  const [flash, setFlash] = useState(null);
  const resolved = useRef({ atrapadas: [], escapadas: [], errores: [], pasadas: [] });
  const livesRef = useRef(3);
  const finished = useRef(false);
  const idCounter = useRef(0);

  useEffect(() => {
    const measure = () => setHeight(areaRef.current?.clientHeight || 500);
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  useEffect(() => {
    const timers = frases.map((f, i) => setTimeout(() => spawn(f), i * config.spawnInterval));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const spawn = (frase) => {
    idCounter.current++;
    const x = 6 + Math.random() * 72;
    setActive((prev) => [...prev, { id: idCounter.current, frase, x, spawnedAt: performance.now() }]);
  };

  useEffect(() => {
    let raf;
    const loop = () => {
      setNow(performance.now());
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const addPop = (x, y, text, type) => {
    const id = idCounter.current++;
    setPops((prev) => [...prev, { id, x, y, text, type }]);
    setTimeout(() => setPops((prev) => prev.filter((p) => p.id !== id)), 800);
  };

  const catchPhrase = (p, e) => {
    e?.stopPropagation();
    if (finished.current) return;
    const y = ((now - p.spawnedAt) / config.duracion) * height;
    if (p.frase.es_colonial) {
      resolved.current.atrapadas.push(p.frase);
      setLevelScore((s) => s + 10);
      addPop(p.x, y, '+10', 'good');
      setFlash({ type: 'good', key: idCounter.current++ });
    } else {
      resolved.current.errores.push(p.frase);
      setLevelScore((s) => s - 5);
      addPop(p.x, y, '-5', 'bad');
      setFlash({ type: 'bad', key: idCounter.current++ });
    }
    setActive((prev) => prev.filter((x) => x.id !== p.id));
  };

  useEffect(() => {
    if (finished.current) return;
    const remaining = [];
    let fellEscapada = 0;
    for (const p of active) {
      const elapsed = now - p.spawnedAt;
      if (elapsed >= config.duracion) {
        if (p.frase.es_colonial) {
          resolved.current.escapadas.push(p.frase);
          fellEscapada++;
        } else {
          resolved.current.pasadas.push(p.frase);
        }
      } else {
        remaining.push(p);
      }
    }
    if (fellEscapada > 0) {
      livesRef.current = Math.max(0, livesRef.current - fellEscapada);
      setLives(livesRef.current);
    }
    if (remaining.length !== active.length) setActive(remaining);

    const total =
      resolved.current.atrapadas.length +
      resolved.current.escapadas.length +
      resolved.current.errores.length +
      resolved.current.pasadas.length;

    if (total >= frases.length || livesRef.current <= 0) {
      finished.current = true;
      // No devolver cleanup: este efecto se re-ejecuta en cada fotograma y
      // cancelaría el temporizador antes de que cierre el nivel.
      setTimeout(() => {
        onComplete({
          atrapadas: resolved.current.atrapadas,
          escapadas: resolved.current.escapadas,
          errores: resolved.current.errores,
          levelScore,
          livesLeft: livesRef.current,
        });
      }, 500);
      return;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now]);

  const progress = Math.round(
    ((resolved.current.atrapadas.length + resolved.current.escapadas.length + resolved.current.errores.length + resolved.current.pasadas.length) /
      frases.length) *
      100
  );

  return (
    <div className="fixed inset-0 flex flex-col dotted-bg-dark">
      <div className="flex items-center justify-between px-4 py-3 bg-navy-dark text-cream shadow-md z-20">
        <div className="flex items-center gap-3">
          <div className="px-2.5 py-1 rounded-full bg-amber text-navy-dark text-xs font-bold">
            Nivel {nivel}
          </div>
          <span className="text-sm font-semibold text-cream/90 hidden sm:inline">{config.nombre}</span>
        </div>
        <div className="flex items-center gap-1">
          {[0, 1, 2].map((i) => (
            <Heart
              key={i}
              className={`w-6 h-6 ${i < lives ? 'text-coral fill-coral' : 'text-cream/25'}`}
            />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-cream/60 uppercase tracking-wider">Puntos</span>
          <span className="font-display font-extrabold text-amber text-2xl tabular-nums">
            {scoreBase + levelScore}
          </span>
        </div>
      </div>

      <div className="px-4 pt-1 pb-2 bg-navy-dark">
        <div className="h-1.5 rounded-full bg-cream/15 overflow-hidden">
          <div className="h-full bg-amber rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div ref={areaRef} className="relative flex-1 overflow-hidden">
        {flash && (
          <div
            key={flash.key}
            className="pointer-events-none absolute inset-0 z-0"
            style={{
              animation: flash.type === 'good' ? 'pulse-catch 0.4s ease-out' : 'pulse-miss 0.4s ease-out',
              backgroundColor: flash.type === 'good' ? 'hsl(var(--mint) / 0.10)' : 'hsl(var(--coral) / 0.12)',
            }}
          />
        )}

        {active.map((p) => {
          const elapsed = now - p.spawnedAt;
          const y = Math.min((elapsed / config.duracion) * height, height - 80);
          return (
            <button
              key={p.id}
              onClick={(e) => catchPhrase(p, e)}
              className="falling absolute z-10 card-navy px-3 py-2.5 shadow-lg flex items-center justify-center text-center"
              style={{
                left: `${p.x}%`,
                top: `${y}px`,
                maxWidth: '42%',
                transform: 'translateX(-50%)',
                touchAction: 'manipulation',
              }}
            >
              <span className="text-[15px] font-semibold text-ink leading-tight">{p.frase.texto}</span>
            </button>
          );
        })}

        {pops.map((pop) => (
          <div
            key={pop.id}
            className="pointer-events-none absolute z-30 font-display font-extrabold text-2xl"
            style={{
              left: `${pop.x}%`,
              top: `${pop.y}px`,
              transform: 'translateX(-50%)',
              color: pop.type === 'good' ? 'hsl(var(--mint))' : 'hsl(var(--coral))',
              animation: 'pulse-catch 0.8s ease-out forwards',
              textShadow: '0 2px 8px rgba(0,0,0,0.4)',
            }}
          >
            {pop.text}
          </div>
        ))}

        {active.length === 0 && !finished.current && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <p className="text-cream/40 text-sm">Prepárate…</p>
          </div>
        )}
      </div>
    </div>
  );
}