import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Loader2, Send } from 'lucide-react';

export default function Reflection({ alumno, grupo, codigo, onComplete }) {
  const [r1, setR1] = useState('');
  const [r2, setR2] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const guardar = async () => {
    setError('');
    if (!r1.trim() || !r2.trim()) {
      setError('Responde las dos preguntas para terminar.');
      return;
    }
    setLoading(true);
    try {
      await base44.entities.Reflexion.create({
        alumno,
        grupo,
        codigo,
        respuesta_1: r1.trim(),
        respuesta_2: r2.trim(),
        fecha: new Date().toISOString(),
      });
      onComplete();
    } catch (err) {
      setError('No pudimos guardar tu reflexión. Intenta de nuevo.');
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 dotted-bg overflow-y-auto">
      <div className="max-w-2xl mx-auto px-4 py-6 min-h-full flex flex-col">
        <div className="text-center mb-6">
          <h2 className="font-display font-extrabold text-navy text-2xl sm:text-3xl">Cierre y reflexión</h2>
          <p className="text-sm text-ink/60 mt-1">Tu reflexión se guarda para que tu docente la lea.</p>
        </div>

        <div className="space-y-5 flex-1">
          <div className="card-navy p-4 space-y-2">
            <Label className="text-navy font-semibold text-base leading-snug block">
              ¿Qué frase te sorprendió más no haber detectado?
            </Label>
            <Textarea
              value={r1}
              onChange={(e) => setR1(e.target.value)}
              placeholder="Escribe tu reflexión…"
              className="min-h-[110px] text-base border-2 border-navy/30 focus:border-navy bg-surface"
            />
          </div>

          <div className="card-navy p-4 space-y-2">
            <Label className="text-navy font-semibold text-base leading-snug block">
              ¿Cuál de estas frases has dicho o escuchado en tu casa o en la escuela?
            </Label>
            <Textarea
              value={r2}
              onChange={(e) => setR2(e.target.value)}
              placeholder="Escribe tu reflexión…"
              className="min-h-[110px] text-base border-2 border-navy/30 focus:border-navy bg-surface"
            />
          </div>

          {error && <p className="text-sm text-coral font-medium">{error}</p>}
        </div>

        <div className="sticky bottom-0 pt-3 bg-cream/80 backdrop-blur-sm -mx-4 px-4 pb-2">
          <Button onClick={guardar} disabled={loading} className="w-full h-13 py-3.5 text-base font-bold bg-navy text-cream hover:bg-navy-dark shadow-md">
            {loading ? <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Guardando…</> : <><Send className="w-5 h-5 mr-2" /> Guardar reflexión</>}
          </Button>
        </div>
      </div>
    </div>
  );
}