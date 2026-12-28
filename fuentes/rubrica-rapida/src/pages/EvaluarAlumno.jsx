import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { IA_ACTIVA } from '@/lib/ia';
import { api } from '@/api/client';
import AppShell from '@/components/AppShell';
import BottomBar from '@/components/BottomBar';
import GoldButton from '@/components/GoldButton';
import ScreenHeader from '@/components/ScreenHeader';
import CriterioEvalCard from '@/components/evaluar/CriterioEvalCard';
import EvaluacionHeader from '@/components/evaluar/EvaluacionHeader';
import {
  NIVELES_BASE,
  calcularCalificacion,
  criteriosCompletos,
  formatearCalificacion,
} from '@/lib/calificacion';

export default function EvaluarAlumno() {
  const { actividadId, alumnoId } = useParams();
  const navigate = useNavigate();
  const [datos, setDatos] = useState(null);
  const [niveles, setNiveles] = useState({});
  const [observacion, setObservacion] = useState('');
  const [existente, setExistente] = useState(null);
  const [sugiriendo, setSugiriendo] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.entities.Actividad.get(actividadId),
      api.entities.Grupo.list(),
      api.entities.Alumno.list(),
      api.entities.Evaluacion.filter({ actividad_id: actividadId, alumno_id: alumnoId, tipo: 'alumno' }),
    ]).then(([actividad, grupos, alumnos, evaluaciones]) => {
      const ids = actividad.grupo_ids?.length
        ? actividad.grupo_ids
        : grupos.filter((g) => g.materia_id === actividad.materia_id).map((g) => g.id);
      const roster = alumnos
        .filter((a) => ids.includes(a.grupo_id))
        .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
      const alumno = alumnos.find((a) => a.id === alumnoId) || null;
      const previa = evaluaciones[0] || null;
      setDatos({
        actividad,
        roster,
        alumno,
        grupo: grupos.find((g) => g.id === alumno?.grupo_id) || null,
      });
      if (previa) {
        setNiveles(previa.niveles || {});
        setObservacion(previa.observacion || '');
        setExistente(previa);
      } else {
        setNiveles({});
        setObservacion('');
        setExistente(null);
      }
      setError('');
    });
  }, [actividadId, alumnoId]);

  if (!datos) {
    return (
      <AppShell>
        <div className="flex flex-1 items-center justify-center">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-line border-t-navy" />
        </div>
      </AppShell>
    );
  }

  const { actividad, roster, alumno, grupo } = datos;
  const criterios = actividad.criterios || [];
  const indice = Math.max(0, roster.findIndex((a) => a.id === alumnoId));
  const completo = criteriosCompletos(criterios, niveles, actividad.num_niveles);
  const calificacion = calcularCalificacion(criterios, niveles, actividad);
  const completados = criterios.filter((c) => niveles[c.id] != null).length;

  const irA = (i) => {
    if (i < 0 || i >= roster.length) return;
    navigate(`/evaluar/${actividadId}/alumno/${roster[i].id}`);
  };

  const sugerir = async () => {
    setError('');
    setSugiriendo(true);
    try {
      const respuesta = await api.functions.invoke('asistenteRubrica', {
        mode: 'observacion',
        actividad: actividad.nombre,
        escala: actividad.escala,
        calificacion: completo ? calificacion : 0,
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
      const payload = {
        actividad_id: actividadId,
        tipo: 'alumno',
        alumno_id: alumnoId,
        grupo_id: alumno?.grupo_id || '',
        niveles,
        observacion,
        calificacion,
      };
      if (existente) await api.entities.Evaluacion.update(existente.id, payload);
      else await api.entities.Evaluacion.create(payload);

      if (indice < roster.length - 1) irA(indice + 1);
      else navigate(`/materia/${actividad.materia_id}/grupos?actividad=${actividadId}`);
    } catch (e) {
      setError(e.message || 'No pudimos guardar la evaluación.');
      setGuardando(false);
    }
  };

  if (!alumno) {
    return (
      <AppShell>
        <ScreenHeader title="Alumno no encontrado" backTo={`/materia/${actividad.materia_id}/grupos`} />
      </AppShell>
    );
  }

  return (
    <AppShell
      bottomBar={
        <BottomBar>
          <div className="flex items-center gap-3">
            <div className="min-w-[86px]">
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-ink/40">
                Calificación
              </p>
              <p className="font-heading text-[19px] font-semibold leading-tight text-navy">
                {completo ? formatearCalificacion(calificacion) : 'Provisional'}
              </p>
            </div>
            <GoldButton onClick={guardar} disabled={guardando} className="flex-1">
              {guardando ? 'Guardando…' : 'Guardar y siguiente'}
            </GoldButton>
          </div>
        </BottomBar>
      }
    >
      <ScreenHeader
        title={alumno.nombre}
        subtitle={grupo ? grupo.nombre : 'Sin grupo'}
        backTo={`/materia/${actividad.materia_id}/grupos?actividad=${actividadId}`}
      />

      <div className="space-y-4 px-4 pt-1">
        <EvaluacionHeader
          titulo={alumno.nombre}
          subtitulo={grupo ? grupo.nombre : 'Sin grupo'}
          actividad={actividad.nombre}
          indice={indice}
          total={roster.length}
          completados={completados}
          totalCriterios={criterios.length}
          onAnterior={() => irA(indice - 1)}
          onSiguiente={() => irA(indice + 1)}
        />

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
            <p className="text-[12.5px] font-semibold text-ink/60">Observación</p>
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
            placeholder="Retroalimentación para el alumno"
            className="mt-2 w-full resize-none rounded-xl border border-line bg-canvas p-3 text-[13px] leading-relaxed outline-none focus:border-navy focus:bg-white"
          />
        </div>

        {error && <p className="text-[12.5px] font-medium text-destructive">{error}</p>}
      </div>
    </AppShell>
  );
}