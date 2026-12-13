import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ExternalLink, Sparkles } from 'lucide-react';
import AppShell from '@/components/AppShell';
import BottomBar from '@/components/BottomBar';
import GoldButton from '@/components/GoldButton';
import GhostButton from '@/components/GhostButton';
import ScreenHeader from '@/components/ScreenHeader';
import Field from '@/components/forms/Field';
import { guardarAjustesIA, leerAjustesIA, modelosDisponibles, MODELOS_PREFERIDOS } from '@/lib/ia';

const ENTRADA =
  'h-12 w-full rounded-xl border border-line bg-white px-4 text-[15px] outline-none placeholder:text-ink/30 focus:border-navy';

export default function Ajustes() {
  const navigate = useNavigate();
  const [cargando, setCargando] = useState(true);
  const [clave, setClave] = useState('');
  const [modelo, setModelo] = useState('');
  const [ver, setVer] = useState(false);
  const [modelos, setModelos] = useState([]);
  const [probando, setProbando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState({ tipo: '', texto: '' });

  useEffect(() => {
    leerAjustesIA()
      .then((a) => {
        setClave(a.gemini_clave || '');
        setModelo(a.gemini_modelo || '');
      })
      .finally(() => setCargando(false));
  }, []);

  const probar = async () => {
    setProbando(true);
    setAviso({ tipo: '', texto: '' });
    try {
      const lista = await modelosDisponibles(clave.trim());
      const ordenados = [
        ...MODELOS_PREFERIDOS.filter((m) => lista.includes(m)),
        ...lista.filter((m) => !MODELOS_PREFERIDOS.includes(m)),
      ];
      setModelos(ordenados);
      if (!modelo || !ordenados.includes(modelo)) setModelo(ordenados[0] || '');
      setAviso({
        tipo: 'ok',
        texto: ordenados.length
          ? `La clave funciona. Hay ${ordenados.length} modelos disponibles.`
          : 'La clave funciona, pero no se encontraron modelos Flash.',
      });
    } catch (e) {
      setAviso({ tipo: 'error', texto: e.message });
    } finally {
      setProbando(false);
    }
  };

  const guardar = async () => {
    setGuardando(true);
    setAviso({ tipo: '', texto: '' });
    try {
      await guardarAjustesIA({ gemini_clave: clave, gemini_modelo: modelo });
      setAviso({ tipo: 'ok', texto: 'Ajustes guardados.' });
      setTimeout(() => navigate(-1), 600);
    } catch (e) {
      setAviso({ tipo: 'error', texto: e.message || 'No se pudo guardar.' });
    } finally {
      setGuardando(false);
    }
  };

  return (
    <AppShell
      bottomBar={
        <BottomBar>
          <GoldButton onClick={guardar} disabled={cargando || guardando}>
            {guardando ? 'Guardando…' : 'Guardar ajustes'}
          </GoldButton>
        </BottomBar>
      }
    >
      <ScreenHeader title="Ajustes" subtitle="Asistente de IA (Gemini)" backTo="/" />

      {cargando ? (
        <div className="flex flex-1 items-center justify-center">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-line border-t-navy" />
        </div>
      ) : (
        <div className="space-y-5 px-4 pt-1">
          <div className="rounded-2xl border border-line bg-white p-4 text-[13.5px] leading-relaxed text-ink/70">
            <p className="flex items-center gap-2 font-heading font-semibold text-ink">
              <Sparkles className="h-4 w-4 text-gold-deep" /> Cómo obtener tu clave gratis
            </p>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              <li>Entra a Google AI Studio con tu cuenta de Google.</li>
              <li>Toca «Create API key» (Crear clave de API).</li>
              <li>Copia la clave y pégala aquí abajo.</li>
            </ol>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1 font-semibold text-navy underline"
            >
              Abrir Google AI Studio <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <p className="mt-3 text-[12px] text-ink/50">
              El plan gratuito tiene un límite diario de usos. En ese plan Google puede usar lo que se le
              envía para mejorar sus productos; por eso la app nunca manda nombres de alumnos a la IA.
              La clave se guarda en tu cuenta y solo tú puedes leerla.
            </p>
          </div>

          <Field label="Clave de Gemini">
            <div className="relative">
              <input
                type={ver ? 'text' : 'password'}
                autoComplete="off"
                spellCheck={false}
                value={clave}
                onChange={(e) => setClave(e.target.value)}
                placeholder="AIza…"
                className={`${ENTRADA} pr-12`}
              />
              <button
                type="button"
                aria-label={ver ? 'Ocultar clave' : 'Mostrar clave'}
                onClick={() => setVer((v) => !v)}
                className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center text-ink/40"
              >
                {ver ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </Field>

          <GhostButton onClick={probar} disabled={!clave.trim() || probando}>
            {probando ? 'Probando…' : 'Probar clave'}
          </GhostButton>

          <Field
            label="Modelo"
            hint="Si el modelo elegido no está disponible o agotó su cupo del día, la app prueba con otro automáticamente."
          >
            <select value={modelo} onChange={(e) => setModelo(e.target.value)} className={ENTRADA}>
              <option value="">Automático (recomendado)</option>
              {[...new Set([...(modelo ? [modelo] : []), ...(modelos.length ? modelos : MODELOS_PREFERIDOS)])].map(
                (m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ),
              )}
            </select>
          </Field>

          {aviso.texto && (
            <p
              className={`rounded-xl px-4 py-3 text-[13.5px] ${
                aviso.tipo === 'error' ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-800'
              }`}
            >
              {aviso.texto}
            </p>
          )}
        </div>
      )}
    </AppShell>
  );
}
