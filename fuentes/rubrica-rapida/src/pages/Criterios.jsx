import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Lock, Plus, RefreshCw, Sparkles } from 'lucide-react';
import { api } from '@/api/client';
import AppShell from '@/components/AppShell';
import BottomBar from '@/components/BottomBar';
import GoldButton from '@/components/GoldButton';
import ScreenHeader from '@/components/ScreenHeader';
import Segmented from '@/components/forms/Segmented';
import CriterioEditor from '@/components/criterios/CriterioEditor';
import { pesoTotal } from '@/lib/calificacion';
import { IA_ACTIVA } from '@/lib/ia';

const nuevoCriterio = (numNiveles) => ({
  id: `c${Date.now().toString(36)}${Math.floor(Math.random() * 999)}`,
  nombre: 'Nuevo criterio',
  descripcion: '',
  peso: 0,
  niveles: {},
});

export default function Criterios() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [actividad, setActividad] = useState(null);
  const [conEvaluaciones, setConEvaluaciones] = useState(false);
  const [pestana, setPestana] = useState('alumno');
  const [criterios, setCriterios] = useState([]);
  const [criteriosEquipo, setCriteriosEquipo] = useState([]);
  const [reescribiendo, setReescribiendo] = useState('');
  const [regenerando, setRegenerando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.entities.Actividad.get(id),
      api.entities.Evaluacion.count({ actividad_id: id }),
    ]).then(([act, total]) => {
      setActividad(act);
      setConEvaluaciones(total > 0);
      setCriterios(act.criterios || []);
      setCriteriosEquipo(
        act.criterios_equipo?.length ? act.criterios_equipo : (act.criterios || []).map((c) => ({ ...c }))
      );
    });
  }, [id]);

  if (!actividad) {
    return (
      <AppShell>
        <div className="flex flex-1 items-center justify-center">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-line border-t-navy" />
        </div>
      </AppShell>
    );
  }

  const esEquipo = actividad.modalidad === 'ambos' && pestana === 'equipo';
  const lista = esEquipo ? criteriosEquipo : criterios;
  const setLista = esEquipo ? setCriteriosEquipo : setCriterios;
  const total = pesoTotal(lista);
  const valido = total === 100 && lista.length > 0;
  const bloqueado = conEvaluaciones;

  const actualizar = (indice, criterio) => {
    const copia = [...lista];
    copia[indice] = criterio;
    setLista(copia);
  };

  const mover = (indice, delta) => {
    const destino = indice + delta;
    if (destino < 0 || destino >= lista.length) return;
    const copia = [...lista];
    [copia[indice], copia[destino]] = [copia[destino], copia[indice]];
    setLista(copia);
  };

  const eliminar = (indice) => setLista(lista.filter((_, i) => i !== indice));

  const reescribir = async (indice) => {
    setError('');
    setReescribiendo(lista[indice].id);
    try {
      const respuesta = await api.functions.invoke('asistenteRubrica', {
        mode: 'reescribir',
        actividad: actividad.descripcion || actividad.nombre,
        criterio: lista[indice],
        numNiveles: actividad.num_niveles,
      });
      if (respuesta.data?.error) throw new Error(respuesta.data.error);
      const nuevo = respuesta.data.criterio;
      actualizar(indice, {
        ...lista[indice],
        nombre: nuevo.nombre || lista[indice].nombre,
        descripcion: nuevo.descripcion || lista[indice].descripcion,
        niveles: { ...(lista[indice].niveles || {}), ...(nuevo.niveles || {}) },
      });
    } catch (e) {
      setError(e.message || 'No pudimos reescribir el criterio.');
    } finally {
      setReescribiendo('');
    }
  };

  const regenerar = async () => {
    setError('');
    setRegenerando(true);
    try {
      const respuesta = await api.functions.invoke('asistenteRubrica', {
        mode: 'criterios',
        actividad: actividad.descripcion || actividad.nombre,
        modalidad: esEquipo ? 'equipo' : 'alumno',
        numCriterios: lista.length,
        numNiveles: actividad.num_niveles,
        escala: actividad.escala,
      });
      if (respuesta.data?.error) throw new Error(respuesta.data.error);
      setLista(respuesta.data.criterios || []);
    } catch (e) {
      setError(e.message || 'No pudimos regenerar la rúbrica.');
    } finally {
      setRegenerando(false);
    }
  };

  const guardar = async () => {
    setError('');
    if (!valido) {
      setError('El peso total debe sumar 100 %.');
      return;
    }
    setGuardando(true);
    try {
      await api.entities.Actividad.update(id, {
        criterios,
        criterios_equipo: actividad.modalidad === 'ambos' ? criteriosEquipo : actividad.criterios_equipo || [],
        estado: actividad.estado === 'borrador' ? 'en_curso' : actividad.estado,
      });
      navigate(`/materia/${actividad.materia_id}/grupos?actividad=${id}`);
    } catch (e) {
      setError(e.message || 'No pudimos guardar la rúbrica.');
      setGuardando(false);
    }
  };

  return (
    <AppShell
      bottomBar={
        <BottomBar>
          <GoldButton
            onClick={bloqueado ? () => navigate(`/materia/${actividad.materia_id}/grupos?actividad=${id}`) : guardar}
            disabled={guardando || (!bloqueado && !valido)}
          >
            {guardando ? 'Guardando…' : bloqueado ? 'Ir a evaluar' : 'Guardar y usar esta rúbrica'}
          </GoldButton>
        </BottomBar>
      }
    >
      <ScreenHeader
        title={actividad.nombre}
        subtitle={actividad.descripcion || 'Criterios de la rúbrica'}
        backTo={`/materia/${actividad.materia_id}`}
      />

      <div className="space-y-4 px-4 pt-1">
        {actividad.modalidad === 'ambos' && !bloqueado && (
          <Segmented
            value={pestana}
            onChange={setPestana}
            options={[
              { value: 'alumno', label: 'Rúbrica de alumnos' },
              { value: 'equipo', label: 'Rúbrica de equipos' },
            ]}
          />
        )}

        {bloqueado ? (
          <div className="flex items-start gap-2.5 rounded-xl bg-[#EEF0F4] px-3.5 py-3">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#5A6478]" strokeWidth={1.8} />
            <p className="text-[12px] leading-relaxed text-[#5A6478]">
              Ya hay evaluaciones registradas con esta rúbrica, así que los criterios quedan bloqueados para no
              alterar las calificaciones.
            </p>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-white px-3.5 py-3">
            <p className="flex items-center gap-1.5 text-[12px] font-medium text-ink/60">
              {IA_ACTIVA && <Sparkles className="h-3.5 w-3.5 text-gold-deep" strokeWidth={2} />}
              {IA_ACTIVA ? 'Propuesta de la IA' : 'Escribe tus criterios y sus niveles'}
            </p>
            <span
              className={`rounded-full px-2.5 py-1 text-[11.5px] font-semibold ${
                valido ? 'bg-green-soft text-green-ink' : 'bg-destructive/10 text-destructive'
              }`}
            >
              Peso total {total} %
            </span>
          </div>
        )}

        <div className="space-y-3">
          {lista.map((c, i) => (
            <CriterioEditor
              key={c.id}
              criterio={c}
              indice={i}
              numNiveles={actividad.num_niveles}
              bloqueado={bloqueado}
              reescribiendo={reescribiendo === c.id}
              onChange={(nuevo) => actualizar(i, nuevo)}
              onEliminar={() => eliminar(i)}
              onSubir={() => mover(i, -1)}
              onBajar={() => mover(i, 1)}
              onReescribir={IA_ACTIVA ? () => reescribir(i) : undefined}
            />
          ))}
        </div>

        {!bloqueado && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setLista([...lista, nuevoCriterio(actividad.num_niveles)])}
              className="tap flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-line bg-white text-[13px] font-semibold text-navy"
            >
              <Plus className="h-4 w-4" strokeWidth={2.25} />
              Agregar criterio
            </button>
            {IA_ACTIVA && (
            <button
              type="button"
              onClick={regenerar}
              disabled={regenerando}
              className="tap flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-line bg-white text-[13px] font-semibold text-navy disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${regenerando ? 'animate-spin' : ''}`} strokeWidth={2} />
              {regenerando ? 'Regenerando…' : 'Regenerar todo'}
            </button>
            )}
          </div>
        )}

        {error && <p className="text-[12.5px] font-medium text-destructive">{error}</p>}
      </div>
    </AppShell>
  );
}