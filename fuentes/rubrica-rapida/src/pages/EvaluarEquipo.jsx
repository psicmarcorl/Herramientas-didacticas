import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Check, Minus, Plus, Sparkles } from 'lucide-react';
import { IA_ACTIVA } from '@/lib/ia';
import { api } from '@/api/client';
import AppShell from '@/components/AppShell';
import BottomBar from '@/components/BottomBar';
import GoldButton from '@/components/GoldButton';
import ScreenHeader from '@/components/ScreenHeader';
import Segmented from '@/components/forms/Segmented';
import CriterioEvalCard from '@/components/evaluar/CriterioEvalCard';
import EvaluacionHeader from '@/components/evaluar/EvaluacionHeader';
import {
  NIVELES_BASE,
  calcularCalificacion,
  criteriosCompletos,
  formatearCalificacion,
} from '@/lib/calificacion';

export default function EvaluarEquipo() {
  const { actividadId, equipoId } = useParams();
  const navigate = useNavigate();
  const [datos, setDatos] = useState(null);
  const [niveles, setNiveles] = useState({});
  const [observacion, setObservacion] = useState('');
  const [presentes, setPresentes] = useState([]);
  const [modo, setModo] = useState('igual');
  const [ajustes, setAjustes] = useState({});
  const [existente, setExistente] = useState(null);
  const [sugiriendo, setSugiriendo] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.entities.Actividad.get(actividadId),
      api.entities.Equipo.list(),
      api.entities.Alumno.list(),
      api.entities.Grupo.list(),
      api.entities.Evaluacion.filter({ actividad_id: actividadId, equipo_id: equipoId, tipo: 'equipo' }),
    ]).then(([actividad, equipos, alumnos, grupos, evaluaciones]) => {
      const equipo = equipos.find((e) => e.id === equipoId) || null;
      const integrantes = alumnos
        .filter((a) => a.grupo_id === equipo?.grupo_id && a.equipo_numero === equipo?.numero)
        .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
      const ids = actividad.grupo_ids?.length
        ? actividad.grupo_ids
        : grupos.filter((g) => g.materia_id === actividad.materia_id).map((g) => g.id);
      const equiposActividad = equipos
        .filter((e) => ids.includes(e.grupo_id))
        .sort((a, b) => a.numero - b.numero);
      const previa = evaluaciones[0] || null;

      setDatos({
        actividad,
        equipo,
        integrantes,
        equiposActividad,
        grupo: grupos.find((g) => g.id === equipo?.grupo_id) || null,
      });

      if (previa) {
        setNiveles(previa.niveles || {});
        setObservacion(previa.observacion || '');
        setPresentes(previa.integrantes?.length ? previa.integrantes : integrantes.map((i) => i.id));
        const mapa = {};
        (previa.ajustes || []).forEach((a) => {
          mapa[a.alumno_id] = a.delta;
        });
        setAjustes(mapa);
        setModo((previa.ajustes || []).length > 0 ? 'ajustar' : 'igual');
        setExistente(previa);
      } else {
        setNiveles({});
        setObservacion('');
        setPresentes(integrantes.map((i) => i.id));
        setAjustes({});
        setModo('igual');
        setExistente(null);
      }
      setError('');
    });
  }, [actividadId, equipoId]);

  if (!datos) {
    return (
      <AppShell>
        <div className="flex flex-1 items-center justify-center">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-line border-t-navy" />
        </div>
      </AppShell>
    );
  }

  const { actividad, equipo, integrantes, equiposActividad, grupo } = datos;
  const criterios =
    actividad.modalidad === 'equipo'
      ? actividad.criterios_equipo?.length
        ? actividad.criterios_equipo
        : actividad.criterios || []
      : actividad.criterios_equipo?.length
        ? actividad.criterios_equipo
        : actividad.criterios || [];

  const indice = Math.max(0, equiposActividad.findIndex((e) => e.id === equipoId));
  const completo = criteriosCompletos(criterios, niveles, actividad.num_niveles);
  const base = calcularCalificacion(criterios, niveles, actividad);
  const completados = criterios.filter((c) => niveles[c.id] != null).length;
  const escala = Number(actividad.escala) || 10;

  const irA = (i) => {
    if (i < 0 || i >= equiposActividad.length) return;
    navigate(`/evaluar/${actividadId}/equipo/${equiposActividad[i].id}`);
  };

  const alternarPresente = (id) =>
    setPresentes((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const cambiarAjuste = (id, delta) =>
    setAjustes((prev) => {
      const actual = prev[id] || 0;
      const nuevo = Math.max(-2, Math.min(2, Math.round((actual + delta) * 10) / 10));
      return { ...prev, [id]: nuevo };
    });

  const notaDe = (id) => {
    if (!presentes.includes(id)) return null;
    const delta = modo === 'ajustar' ? ajustes[id] || 0 : 0;
    return Math.max(0, Math.min(escala, Math.round((base + delta) * 10) / 10));
  };

  const sugerir = async () => {
    setError('');
    setSugiriendo(true);
    try {
      const respuesta = await api.functions.invoke('asistenteRubrica', {
        mode: 'observacion',
        alumno: equipo ? `Equipo ${equipo.numero}` : 'El equipo',
        actividad: actividad.nombre,
        escala,
        calificacion: completo ? base : 0,
        criterios: criterios.map((c) => ({
          nombre: c.nombre,
          peso: c.peso,
          etiqueta: niveles[c.id]
            ? `${niveles[c.id]} · ${NIVELES_BASE.find((n) => n.valor === Number(niveles[c.id]))?.etiqueta}`
            : 'sin evaluar',
        })),
      });
      if (respuesta.data?.error) throw new Error(respuesta.data.error);
      setObservacion(respuesta.data.texto || '');
    } catch (e) {
      setError(e.message || 'No pudimos sugerir la retroalimentación.');
    } finally {
      setSugiriendo(false);
    }
  };

  const guardar = async () => {
    if (!completo) {
      setError('Elige un nivel en cada criterio para guardar.');
      return;
    }
    setError('');
    setGuardando(true);
    try {
      const calificaciones = integrantes
        .filter((i) => presentes.includes(i.id))
        .map((i) => ({ alumno_id: i.id, calificacion: notaDe(i.id) }));
      const payload = {
        actividad_id: actividadId,
        tipo: 'equipo',
        equipo_id: equipoId,
        grupo_id: equipo?.grupo_id || '',
        niveles,
        observacion,
        calificacion: base,
        integrantes: presentes,
        ajustes:
          modo === 'ajustar'
            ? Object.entries(ajustes)
                .filter(([id]) => presentes.includes(id))
                .map(([alumno_id, delta]) => ({ alumno_id, delta }))
            : [],
        calificaciones,
      };
      if (existente) await api.entities.Evaluacion.update(existente.id, payload);
      else await api.entities.Evaluacion.create(payload);

      if (indice < equiposActividad.length - 1) irA(indice + 1);
      else navigate(`/materia/${actividad.materia_id}/equipos?actividad=${actividadId}`);
    } catch (e) {
      setError(e.message || 'No pudimos guardar la evaluación.');
      setGuardando(false);
    }
  };

  if (!equipo) {
    return (
      <AppShell>
        <ScreenHeader title="Equipo no encontrado" backTo={`/materia/${actividad.materia_id}/equipos`} />
      </AppShell>
    );
  }

  return (
    <AppShell
      bottomBar={
        <BottomBar>
          <div className="flex items-center gap-3">
            <div className="min-w-[92px]">
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-ink/40">
                Calificación
              </p>
              <p className="font-heading text-[19px] font-semibold leading-tight text-navy">
                {completo ? formatearCalificacion(base) : 'Provisional'}
              </p>
            </div>
            <GoldButton onClick={guardar} disabled={guardando} className="flex-1">
              {guardando ? 'Guardando…' : `Guardar para ${presentes.length} integrantes`}
            </GoldButton>
          </div>
        </BottomBar>
      }
    >
      <ScreenHeader
        title={`Equipo ${equipo.numero}`}
        subtitle={grupo ? grupo.nombre : 'Sin grupo'}
        backTo={`/materia/${actividad.materia_id}/equipos?actividad=${actividadId}`}
      />

      <div className="space-y-4 px-4 pt-1">
        <EvaluacionHeader
          titulo={`Equipo ${equipo.numero}`}
          subtitulo={grupo ? grupo.nombre : 'Sin grupo'}
          actividad={actividad.nombre}
          indice={indice}
          total={equiposActividad.length}
          completados={completados}
          totalCriterios={criterios.length}
          onAnterior={() => irA(indice - 1)}
          onSiguiente={() => irA(indice + 1)}
        />

        <div className="rounded-2xl border border-line bg-white p-4">
          <p className="text-[12.5px] font-semibold text-ink/60">Integrantes presentes</p>
          <div className="mt-2 space-y-1">
            {integrantes.length === 0 && (
              <p className="text-[12.5px] text-ink/45">Este equipo no tiene integrantes asignados.</p>
            )}
            {integrantes.map((i) => {
              const presente = presentes.includes(i.id);
              const nota = notaDe(i.id);
              return (
                <button
                  key={i.id}
                  type="button"
                  onClick={() => alternarPresente(i.id)}
                  className="tap flex w-full items-center gap-2.5 rounded-lg py-2 text-left"
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                      presente ? 'border-navy bg-navy text-white' : 'border-line bg-white'
                    }`}
                  >
                    {presente && <Check className="h-3 w-3" strokeWidth={3} />}
                  </span>
                  <span
                    className={`min-w-0 flex-1 truncate text-[13px] ${
                      presente ? 'text-ink' : 'text-ink/40 line-through'
                    }`}
                  >
                    {i.nombre}
                  </span>
                  {modo === 'ajustar' && presente && (
                    <span className="flex items-center gap-1">
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          cambiarAjuste(i.id, -0.5);
                        }}
                        onKeyDown={() => {}}
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-canvas text-navy"
                      >
                        <Minus className="h-3.5 w-3.5" strokeWidth={2.5} />
                      </span>
                      <span className="w-10 text-center text-[12.5px] font-semibold text-ink">
                        {(ajustes[i.id] || 0) > 0 ? '+' : ''}
                        {(ajustes[i.id] || 0).toFixed(1)}
                      </span>
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          cambiarAjuste(i.id, 0.5);
                        }}
                        onKeyDown={() => {}}
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-canvas text-navy"
                      >
                        <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
                      </span>
                    </span>
                  )}
                  {presente && nota != null && (
                    <span className="shrink-0 rounded-full bg-green-soft px-2 py-0.5 text-[11px] font-semibold text-green-ink">
                      {formatearCalificacion(nota)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <Segmented
            className="mt-3"
            value={modo}
            onChange={setModo}
            options={[
              { value: 'igual', label: 'Igual para todos' },
              { value: 'ajustar', label: 'Ajustar por integrante' },
            ]}
          />
          {modo === 'ajustar' && (
            <p className="mt-1.5 text-[11.5px] text-ink/45">
              Ajusta ±0.5 por integrante sobre la calificación del equipo.
            </p>
          )}
        </div>

        <div className="space-y-3">
          {criterios.map((c, i) => (
            <CriterioEvalCard
              key={c.id}
              criterio={c}
              indice={i}
              total={criterios.length}
              numNiveles={actividad.num_niveles}
              valor={niveles[c.id]}
              onSelect={(valor) =>
                setNiveles((prev) => ({ ...prev, [c.id]: prev[c.id] === valor ? undefined : valor }))
              }
            />
          ))}
        </div>

        <div className="rounded-2xl border border-line bg-white p-4">
          <div className="flex items-center justify-between">
            <p className="text-[12.5px] font-semibold text-ink/60">Observación del equipo</p>
            {IA_ACTIVA && (
            <button
              type="button"
              onClick={sugerir}
              disabled={sugiriendo || completados === 0}
              className="tap flex h-9 items-center gap-1.5 rounded-lg bg-navy-soft px-3 text-[11.5px] font-semibold text-navy disabled:opacity-40"
            >
              <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
              {sugiriendo ? 'Redactando…' : 'Sugerir con IA'}
            </button>
            )}
          </div>
          <textarea
            value={observacion}
            onChange={(e) => setObservacion(e.target.value)}
            rows={4}
            placeholder="Retroalimentación para el equipo"
            className="mt-2 w-full resize-none rounded-xl border border-line bg-canvas p-3 text-[13px] leading-relaxed outline-none focus:border-navy focus:bg-white"
          />
        </div>

        {error && <p className="text-[12.5px] font-medium text-destructive">{error}</p>}
      </div>
    </AppShell>
  );
}