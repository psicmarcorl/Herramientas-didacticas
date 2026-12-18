import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { evaluarReescritura, SinIA } from '@/functions/evaluarReescritura';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Check, RefreshCw, Loader2, Sparkles, ArrowRight, AlertTriangle } from 'lucide-react';

const RESULTADO_STYLE = {
  Descolonizada: { color: 'mint', label: 'Descolonizada', icon: Check },
  Maquillada: { color: 'amber', label: 'Maquillada', icon: AlertTriangle },
  'Reproduce la colonialidad': { color: 'coral', label: 'Reproduce la colonialidad', icon: AlertTriangle },
};

// Retroalimentación de la autoevaluación (cuando la IA no está disponible).
const AUTO_FEEDBACK = {
  Descolonizada: 'Elegiste «Descolonizada». Compárala una vez más con la alternativa sugerida: tu docente revisará tu reescritura.',
  Maquillada: 'Elegiste «Maquillada». Pista: no basta con cambiar palabras; quita la idea de que un grupo vale más que otro.',
  'Reproduce la colonialidad': 'Elegiste «Reproduce la colonialidad». Pista: relee por qué la frase es colonizadora y parte de la dignidad de las personas.',
};

export default function RewriteChallenge({ escapadas, alumno, grupo, codigo, onSuccess, onSkip }) {
  const [selected, setSelected] = useState(null);
  const [texto, setTexto] = useState('');
  const [intento, setIntento] = useState(1);
  const [resultado, setResultado] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [autoevaluar, setAutoevaluar] = useState(false); // la IA no está disponible

  const guardar = async (data, modo) => {
    await base44.entities.Reescritura.create({
      alumno,
      grupo,
      codigo,
      frase_original: selected.texto,
      texto_reescrito: texto.trim(),
      resultado_ia: data.resultado,
      retroalimentacion: data.retroalimentacion,
      intento,
      modo,
    });
  };

  const autoevaluarComo = async (resultadoElegido) => {
    setError('');
    setLoading(true);
    const data = { resultado: resultadoElegido, retroalimentacion: AUTO_FEEDBACK[resultadoElegido] };
    try {
      await guardar(data, 'autoevaluacion');
      setResultado(data);
    } catch {
      setError('No pudimos guardar tu reescritura. Intenta de nuevo.');
    }
    setLoading(false);
  };

  const evaluar = async () => {
    setError('');
    if (!texto.trim()) {
      setError('Escribe tu reescritura.');
      return;
    }
    if (autoevaluar) return;
    setLoading(true);
    try {
      const res = await evaluarReescritura({
        frase_original: selected.texto,
        texto_reescrito: texto.trim(),
        categoria: selected.categoria,
        por_que: selected.por_que,
        alternativa: selected.alternativa,
      });
      const data = res.data;
      if (data?.error) {
        setError(data.error);
        setLoading(false);
        return;
      }
      await guardar(data, 'ia');
      setResultado(data);
      setLoading(false);
    } catch (err) {
      if (err instanceof SinIA) {
        // Sin IA: el alumno se compara con la alternativa sugerida y elige el resultado.
        setAutoevaluar(true);
      } else {
        setError('No pudimos evaluar tu reescritura. Intenta de nuevo.');
      }
      setLoading(false);
    }
  };

  const reintentar = () => {
    setTexto('');
    setResultado(null);
    setIntento((i) => i + 1);
  };

  if (!selected) {
    return (
      <div className="fixed inset-0 dotted-bg overflow-y-auto">
        <div className="max-w-2xl mx-auto px-4 py-6 min-h-full flex flex-col">
          <div className="text-center mb-5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber/20 text-amber text-xs font-bold mb-2">
              <Sparkles className="w-3.5 h-3.5" /> Reto de reescritura
            </div>
            <h2 className="font-display font-extrabold text-navy text-2xl sm:text-3xl">Elige una frase para reescribir</h2>
            <p className="text-sm text-ink/60 mt-1">Selecciona una que se te escapó y reformúlala sin pensamiento colonizador.</p>
          </div>

          <div className="space-y-2 flex-1">
            {escapadas.map((f, i) => (
              <button
                key={i}
                onClick={() => setSelected(f)}
                className="w-full text-left card-navy p-4 hover:bg-navy/5 transition-colors"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-ink leading-snug">“{f.texto}”</span>
                  <ArrowRight className="w-4 h-4 text-navy/40 flex-shrink-0" />
                </div>
                {f.categoria && (
                  <span className="inline-block mt-2 px-2 py-0.5 rounded-full bg-navy/10 text-navy text-[11px] font-semibold">{f.categoria}</span>
                )}
              </button>
            ))}
          </div>

          <div className="sticky bottom-0 pt-3 bg-cream/80 backdrop-blur-sm -mx-4 px-4 pb-2">
            <Button variant="ghost" onClick={onSkip} className="w-full text-navy/60">
              Saltar y continuar
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const estilo = resultado ? RESULTADO_STYLE[resultado.resultado] : null;

  return (
    <div className="fixed inset-0 dotted-bg overflow-y-auto">
      <div className="max-w-2xl mx-auto px-4 py-6 min-h-full flex flex-col">
        <div className="mb-4">
          <button onClick={() => { setSelected(null); setResultado(null); setTexto(''); setIntento(1); }} className="text-sm text-navy/60 hover:text-navy">
            ← Elegir otra frase
          </button>
        </div>

        <div className="card-navy p-4 mb-4">
          <div className="text-xs font-bold text-navy/60 uppercase tracking-wide mb-1">Frase original</div>
          <p className="text-base font-semibold text-ink leading-snug">“{selected.texto}”</p>
          {selected.categoria && (
            <span className="inline-block mt-2 px-2 py-0.5 rounded-full bg-navy text-cream text-xs font-semibold">{selected.categoria}</span>
          )}
          {selected.por_que && <p className="text-sm text-ink/70 mt-2 leading-snug">{selected.por_que}</p>}
        </div>

        <div className="space-y-2 flex-1">
          <Label htmlFor="rewrite" className="text-navy font-semibold">
            Tu reescritura {intento > 1 && <span className="text-ink/50 font-normal">(intento {intento})</span>}
          </Label>
          <Textarea
            id="rewrite"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Escribe aquí la frase reformulada, sin pensamiento colonizador…"
            className="min-h-[120px] text-base border-2 border-navy/30 focus:border-navy bg-surface"
            disabled={loading || resultado?.resultado === 'Descolonizada'}
          />
          {error && <p className="text-sm text-coral font-medium">{error}</p>}
        </div>

        {autoevaluar && !resultado && (
          <div className="card-navy p-4 mt-4 space-y-3">
            <p className="text-sm text-ink/80 leading-snug">
              La revisión automática no está disponible en este momento. Compara tu reescritura con esta alternativa y elige cómo quedó.
            </p>
            {selected.alternativa && (
              <div className="p-3 rounded-lg bg-mint/10 text-sm text-ink">
                <span className="font-semibold text-navy">Alternativa sugerida: </span>“{selected.alternativa}”
              </div>
            )}
            <div className="grid gap-2">
              {Object.keys(RESULTADO_STYLE).map((r) => (
                <Button
                  key={r}
                  variant="outline"
                  disabled={loading || !texto.trim()}
                  onClick={() => autoevaluarComo(r)}
                  className="justify-start border-2 font-semibold"
                  style={{ borderColor: `hsl(var(--${RESULTADO_STYLE[r].color}))`, color: `hsl(var(--${RESULTADO_STYLE[r].color}))` }}
                >
                  {r}
                </Button>
              ))}
            </div>
          </div>
        )}

        {resultado && estilo && (
          <div className="card-navy p-4 mt-4" style={{ borderColor: `hsl(var(--${estilo.color}))` }}>
            <div className="flex items-center gap-2 mb-2">
              <estilo.icon className={`w-5 h-5 text-${estilo.color}`} style={{ color: `hsl(var(--${estilo.color}))` }} />
              <span className="font-display font-bold text-lg" style={{ color: `hsl(var(--${estilo.color}))` }}>{estilo.label}</span>
            </div>
            <p className="text-sm text-ink/80 leading-snug">{resultado.retroalimentacion}</p>
            {resultado.resultado === 'Descolonizada' && (
              <div className="mt-3 p-2.5 rounded-lg bg-mint/10 text-center">
                <span className="font-display font-extrabold text-mint text-xl">+20 puntos</span>
              </div>
            )}
          </div>
        )}

        <div className="sticky bottom-0 pt-3 bg-cream/80 backdrop-blur-sm -mx-4 px-4 pb-2 space-y-2">
          {resultado?.resultado === 'Descolonizada' ? (
            <Button onClick={() => onSuccess(intento === 1)} className="w-full h-13 py-3.5 text-base font-bold bg-mint text-white hover:bg-mint/90 shadow-md">
              <Check className="w-5 h-5 mr-2" /> ¡Descolonizada! Continuar
            </Button>
          ) : resultado ? (
            <Button onClick={reintentar} className="w-full h-13 py-3.5 text-base font-bold bg-navy text-cream hover:bg-navy-dark shadow-md">
              <RefreshCw className="w-5 h-5 mr-2" /> Intentar de nuevo
            </Button>
          ) : (
            !autoevaluar && <Button onClick={evaluar} disabled={loading} className="w-full h-13 py-3.5 text-base font-bold bg-amber text-navy-dark hover:bg-amber/90 shadow-md">
              {loading ? <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Evaluando…</> : 'Evaluar mi reescritura'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}