import React, { useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { UsersRound } from 'lucide-react';
import AppShell from '@/components/AppShell';
import BottomBar from '@/components/BottomBar';
import ScreenHeader from '@/components/ScreenHeader';
import EmptyState from '@/components/EmptyState';
import StatusChip from '@/components/StatusChip';
import Segmented from '@/components/forms/Segmented';
import RubricaActivaCard from '@/components/evaluar/RubricaActivaCard';
import BarraListados from '@/components/evaluar/BarraListados';
import { formatearCalificacion } from '@/lib/calificacion';
import { useEvaluacionMateria } from '@/hooks/useEvaluacionMateria';

export default function Equipos() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { datos } = useEvaluacionMateria(id, params.get('actividad'));
  const [grupoFiltro, setGrupoFiltro] = useState(params.get('grupo') || 'todos');

  const vista = useMemo(() => {
    if (!datos) return null;
    const { grupos, equipos, alumnos, actividad, evaluaciones } = datos;
    const ids = actividad?.grupo_ids?.length ? actividad.grupo_ids : grupos.map((g) => g.id);
    const gruposActividad = grupos.filter((g) => ids.includes(g.id));
    const equiposActividad = equipos
      .filter((e) => ids.includes(e.grupo_id))
      .sort((a, b) => a.numero - b.numero);
    const evaluacionesAct = actividad ? evaluaciones.filter((e) => e.actividad_id === actividad.id) : [];
    const porEquipo = {};
    evaluacionesAct.filter((e) => e.tipo === 'equipo').forEach((e) => {
      if (e.equipo_id) porEquipo[e.equipo_id] = e.calificacion;
    });
    return { gruposActividad, equiposActividad, alumnos, actividad, porEquipo };
  }, [datos]);

  if (!vista) {
    return (
      <AppShell>
        <div className="flex flex-1 items-center justify-center">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-line border-t-navy" />
        </div>
      </AppShell>
    );
  }

  const { gruposActividad, equiposActividad, alumnos, actividad, porEquipo } = vista;
  const bloqueado = !!datos.soloLectura;
  const visibles =
    grupoFiltro === 'todos' ? equiposActividad : equiposActividad.filter((e) => e.grupo_id === grupoFiltro);
  const evaluados = Object.keys(porEquipo).length;

  return (
    <AppShell
      bottomBar={
        <BottomBar>
          <BarraListados
            actual="equipos"
            onGrupos={() => navigate(`/materia/${id}/grupos`)}
            onEquipos={() => {}}
            onNueva={() => navigate(`/nueva-rubrica?materia=${id}`)}
          />
        </BottomBar>
      }
    >
      <ScreenHeader title={datos.materia.nombre} subtitle="Equipos" backTo={`/materia/${id}`} />

      <div className="space-y-4 px-4 pt-1">
        <Segmented
          value="equipos"
          onChange={(v) => v === 'grupos' && navigate(`/materia/${id}/grupos`)}
          options={[
            { value: 'grupos', label: 'Grupos' },
            { value: 'equipos', label: 'Equipos' },
          ]}
        />

        {bloqueado && (
          <p className="rounded-xl bg-[#EEF0F4] px-3.5 py-3 text-[12px] leading-relaxed text-[#5A6478]">
            Semestre archivado: puedes consultar los equipos, pero no registrar calificaciones.
          </p>
        )}

        <RubricaActivaCard
          actividad={actividad}
          evaluados={evaluados}
          total={equiposActividad.length}
          onVerCriterios={() => navigate(`/actividad/${actividad.id}/criterios`)}
        />

        {gruposActividad.length > 1 && (
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
            <button
              type="button"
              onClick={() => setGrupoFiltro('todos')}
              className={`tap h-9 shrink-0 rounded-full border px-3.5 text-[12.5px] font-medium ${
                grupoFiltro === 'todos' ? 'border-navy bg-navy text-white' : 'border-line bg-white text-ink/60'
              }`}
            >
              Todos
            </button>
            {gruposActividad.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGrupoFiltro(g.id)}
                className={`tap h-9 shrink-0 rounded-full border px-3.5 text-[12.5px] font-medium ${
                  grupoFiltro === g.id ? 'border-navy bg-navy text-white' : 'border-line bg-white text-ink/60'
                }`}
              >
                {g.nombre}
              </button>
            ))}
          </div>
        )}

        {visibles.length === 0 ? (
          <EmptyState
            icon={UsersRound}
            title="Sin equipos todavía"
            description="Carga un listado con la columna Equipo para calificar por equipo."
            action={
              <button
                type="button"
                onClick={() => navigate(`/materia/${id}/listado`)}
                className="tap h-11 w-full rounded-xl bg-navy font-heading text-[14px] font-semibold text-white"
              >
                Cargar listado
              </button>
            }
          />
        ) : (
          <div className="space-y-2.5">
            {visibles.map((equipo) => {
              const integrantes = alumnos
                .filter((a) => a.grupo_id === equipo.grupo_id && a.equipo_numero === equipo.numero)
                .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
              const grupo = gruposActividad.find((g) => g.id === equipo.grupo_id);
              const nota = porEquipo[equipo.id];
              return (
                <button
                  key={equipo.id}
                  type="button"
                  onClick={() => {
                    if (bloqueado || !actividad) return;
                    navigate(`/evaluar/${actividad.id}/equipo/${equipo.id}`);
                  }}
                  disabled={bloqueado}
                  className="tap w-full rounded-2xl border border-line bg-white p-4 text-left"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-heading text-[14.5px] font-semibold text-ink">Equipo {equipo.numero}</p>
                      <p className="text-[11.5px] text-ink/45">{grupo?.nombre}</p>
                    </div>
                    {nota != null ? (
                      <StatusChip status="calificado" label={formatearCalificacion(nota)} />
                    ) : (
                      <StatusChip status="pendiente" />
                    )}
                  </div>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-ink/60">
                    {integrantes.length > 0
                      ? integrantes.map((i) => i.nombre).join(' · ')
                      : 'Sin integrantes asignados'}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}