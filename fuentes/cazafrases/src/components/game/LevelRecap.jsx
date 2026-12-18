import React, { useState } from 'react';
import { Check, X, AlertCircle, ChevronDown, ArrowRight, Target } from 'lucide-react';
import { Button } from '@/components/ui/button';

function PhraseRow({ frase, tipo, isOpen, onToggle }) {
  const isNeutral = tipo === 'error';
  return (
    <div className="rounded-lg overflow-hidden" style={{ border: '1px solid hsl(var(--navy) / 0.2)' }}>
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 bg-surface hover:bg-navy/5 transition-colors text-left"
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div
            className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${
              tipo === 'bien' ? 'bg-mint/15 text-mint' : tipo === 'escapo' ? 'bg-coral/15 text-coral' : 'bg-amber/20 text-amber'
            }`}
          >
            {tipo === 'bien' ? <Check className="w-4 h-4" /> : tipo === 'escapo' ? <X className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          </div>
          <span className="text-sm font-semibold text-ink leading-tight">{frase.texto}</span>
        </div>
        <ChevronDown className={`w-4 h-4 text-navy/50 flex-shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      {isOpen && (
        <div className="px-4 pb-4 pt-1 bg-cream/40 space-y-2.5">
          {isNeutral ? (
            <div className="text-sm text-ink/80 leading-snug py-1">
              Esta frase <strong>no era colonizadora</strong>: era neutral y no había que atraparla. Cuidado: algunas frases parecen colonizadoras pero no lo son; lee con atención.
            </div>
          ) : (
            <>
              {frase.categoria && (
                <div className="flex gap-2">
                  <span className="text-xs font-bold text-navy/60 uppercase tracking-wide w-20 flex-shrink-0">Categoría</span>
                  <span className="inline-block px-2 py-0.5 rounded-full bg-navy text-cream text-xs font-semibold">{frase.categoria}</span>
                </div>
              )}
              {frase.por_que && (
                <div className="flex gap-2">
                  <span className="text-xs font-bold text-navy/60 uppercase tracking-wide w-20 flex-shrink-0">¿Por qué?</span>
                  <span className="text-sm text-ink leading-snug">{frase.por_que}</span>
                </div>
              )}
              {frase.alternativa && (
                <div className="flex gap-2">
                  <span className="text-xs font-bold text-navy/60 uppercase tracking-wide w-20 flex-shrink-0">Alternativa</span>
                  <span className="text-sm text-mint font-medium leading-snug">“{frase.alternativa}”</span>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default function LevelRecap({ result, nivel, onContinue }) {
  const [openId, setOpenId] = useState(null);
  const nombreNivel = { 1: 'Lo evidente', 2: 'Lo normalizado', 3: 'Lo disfrazado' }[nivel];

  const toggle = (key) => setOpenId(openId === key ? null : key);

  return (
    <div className="fixed inset-0 dotted-bg overflow-y-auto">
      <div className="max-w-2xl mx-auto px-4 py-6 min-h-full flex flex-col">
        <div className="text-center mb-5">
          <div className="inline-block px-3 py-1 rounded-full bg-navy text-cream text-xs font-bold mb-2">
            Nivel {nivel} · {nombreNivel}
          </div>
          <h2 className="font-display font-extrabold text-navy text-2xl sm:text-3xl">Revisión del nivel</h2>
          <p className="text-sm text-ink/60 mt-1">
            Toca cada frase para ver por qué es colonizadora y una alternativa.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-5">
          <div className="card-navy p-3 text-center" style={{ borderColor: 'hsl(var(--mint))' }}>
            <div className="font-display font-extrabold text-mint text-2xl">{result.atrapadas.length}</div>
            <div className="text-[11px] font-semibold text-ink/60 uppercase">Bien atrapadas</div>
          </div>
          <div className="card-navy p-3 text-center" style={{ borderColor: 'hsl(var(--coral))' }}>
            <div className="font-display font-extrabold text-coral text-2xl">{result.escapadas.length}</div>
            <div className="text-[11px] font-semibold text-ink/60 uppercase">Se escaparon</div>
          </div>
          <div className="card-navy p-3 text-center" style={{ borderColor: 'hsl(var(--amber))' }}>
            <div className="font-display font-extrabold text-amber text-2xl">{result.errores.length}</div>
            <div className="text-[11px] font-semibold text-ink/60 uppercase">Por error</div>
          </div>
        </div>

        <div className="space-y-4 flex-1">
          {result.atrapadas.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-mint mb-2 flex items-center gap-1.5">
                <Check className="w-4 h-4" /> Bien atrapadas ({result.atrapadas.length})
              </h3>
              <div className="space-y-2">
                {result.atrapadas.map((f, i) => (
                  <PhraseRow key={`b-${i}`} frase={f} tipo="bien" isOpen={openId === `b-${i}`} onToggle={() => toggle(`b-${i}`)} />
                ))}
              </div>
            </div>
          )}

          {result.escapadas.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-coral mb-2 flex items-center gap-1.5">
                <X className="w-4 h-4" /> Se escaparon ({result.escapadas.length})
              </h3>
              <div className="space-y-2">
                {result.escapadas.map((f, i) => (
                  <PhraseRow key={`e-${i}`} frase={f} tipo="escapo" isOpen={openId === `e-${i}`} onToggle={() => toggle(`e-${i}`)} />
                ))}
              </div>
            </div>
          )}

          {result.errores.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-amber mb-2 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4" /> Atrapadas por error ({result.errores.length})
              </h3>
              <div className="space-y-2">
                {result.errores.map((f, i) => (
                  <PhraseRow key={`r-${i}`} frase={f} tipo="error" isOpen={openId === `r-${i}`} onToggle={() => toggle(`r-${i}`)} />
                ))}
              </div>
            </div>
          )}

          {result.escapadas.length > 0 && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-navy/5" style={{ border: '1px solid hsl(var(--navy) / 0.2)' }}>
              <Target className="w-5 h-5 text-navy flex-shrink-0 mt-0.5" />
              <p className="text-sm text-ink/80 leading-snug">
                Para desbloquear el siguiente nivel, elige una frase que se te escapó y reescríbela sin pensamiento colonizador.
              </p>
            </div>
          )}
        </div>

        <div className="sticky bottom-0 mt-5 pt-3 bg-cream/80 backdrop-blur-sm -mx-4 px-4 pb-2">
          <Button onClick={onContinue} className="w-full h-13 py-3.5 text-base font-bold bg-navy text-cream hover:bg-navy-dark shadow-md">
            {result.escapadas.length > 0 ? 'Ir al reto de reescritura' : 'Continuar'} <ArrowRight className="w-5 h-5 ml-2" />
          </Button>
        </div>
      </div>
    </div>
  );
}