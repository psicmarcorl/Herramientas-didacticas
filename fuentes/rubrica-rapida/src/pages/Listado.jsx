import React, { useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ChevronDown, Search, Users } from 'lucide-react';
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

export default function Listado() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { datos } = useEvaluacionMateria(id, params.get('actividad'));
  const [busqueda, setBusqueda] = useState('');
  const [abiertos, setAbiertos] = useState(() => (params.get('grupo') ? [params.get('grupo')] : null));

  const vista = useMemo(() => {
    if (!datos) return null;
    const { grupos, alumnos, equipos, actividad, evaluaciones } = datos;
    const ids = actividad?.grupo_ids?.length ? actividad.grupo_ids : grupos.map((g) => g.id);
    const gruposActividad = grupos.filter((g) => ids.includes(g.id));
    const alumnosActividad = alumnos
      .filter((a) => ids.includes(a.grupo_id))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    const evaluacionesAct = actividad ? evaluaciones.filter((e) => e.actividad_id === actividad.id) : [];
    const porAlumno = {};
    evaluacionesAct.filter((e) => e.tipo === 'alumno').forEach((e) => {
      if (e.alumno_id) porAlumno[e.alumno_id] = e.calificacion;
    });
    return {
      gruposActividad,
      alumnosActividad,
      equipos,
      actividad,
      porAlumno,
      evaluados: Object.keys(porAlumno).length,
      total: alumnosActividad.length,
    };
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

  const { gruposActividad, alumnosActividad, actividad, porAlumno, evaluados, total } = vista;
  const bloqueado = !!datos.soloLectura;
  const expandidos = abiertos || (gruposActividad[0] ? [gruposActividad[0].id] : []);
  const alternar = (grupoId) =>
    setAbiertos((prev) => {
      const actual = prev || expandidos;
      return actual.includes(grupoId) ? actual.filter((x) => x !== grupoId) : [...actual, grupoId];
    });

  const coincide = (nombre) => nombre.toLowerCase().includes(busqueda.trim().toLowerCase());

  return (
    <AppShell
      bottomBar={
        <BottomBar>
          <BarraListados
            actual="grupos"
            onGrupos={() => {}}
            onEquipos={() => navigate(`/materia/${id}/equipos`)}
            onNueva={() => navigate(`/nueva-rubrica?materia=${id}`)}
          />
        </BottomBar>
      }
    >
      <ScreenHeader
        title={datos.materia.nombre}
        subtitle="Grupos y alumnos"
        backTo={`/materia/${id}`}
      />

      <div className="space-y-4 px-4 pt-1">
        <Segmented
          value="grupos"
          onChange={(v) => v === 'equipos' && navigate(`/materia/${id}/equipos`)}
          options={[
            { value: 'grupos', label: 'Grupos' },
            { value: 'equipos', label: 'Equipos' },
          ]}
        />

        {bloqueado && (
          <p className="rounded-xl bg-[#EEF0F4] px-3.5 py-3 text-[12px] leading-relaxed text-[#5A6478]">
            Semestre archivado: puedes consultar el listado, pero no registrar calificaciones.
          </p>
        )}

        <RubricaActivaCard
          actividad={actividad}
          evaluados={evaluados}
          total={total}
          onVerCriterios={() => navigate(`/actividad/${actividad.id}/criterios`)}
        />

        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/30" strokeWidth={2} />
          <input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar alumno"
            className="h-11 w-full rounded-xl border border-line bg-white pl-10 pr-3 text-[14px] outline-none placeholder:text-ink/35 focus:border-navy"
          />
        </div>

        {gruposActividad.length === 0 ? (
          <EmptyState
            icon={Users}
            title="Sin grupos en esta materia"
            description="Carga tu listado desde Excel para calificar por grupo."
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
          <div className="space-y-2">
            {gruposActividad.map((grupo) => {
              const alumnosGrupo = alumnosActividad.filter(
                (a) => a.grupo_id === grupo.id && coincide(a.nombre)
              );
              const abierto = expandidos.includes(grupo.id);
              if (busqueda && alumnosGrupo.length === 0) return null;
              return (
                <div key={grupo.id} className="overflow-hidden rounded-2xl border border-line bg-white">
                  <button
                    type="button"
                    onClick={() => alternar(grupo.id)}
                    className="flex w-full items-center gap-2.5 px-4 py-3.5 text-left"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-heading text-[14px] font-semibold text-ink">
                        {grupo.nombre}
                      </span>
                      <span className="text-[11.5px] text-ink/45">
                        {alumnosActividad.filter((a) => a.grupo_id === grupo.id).length} alumnos
                      </span>
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-ink/30 transition-transform ${abierto ? 'rotate-180' : ''}`}
                      strokeWidth={2}
                    />
                  </button>

                  {(abierto || busqueda) && (
                    <div className="border-t border-line/70">
                      {alumnosGrupo.length === 0 ? (
                        <p className="px-4 py-3 text-[12.5px] text-ink/45">Sin alumnos en este grupo.</p>
                      ) : (
                        alumnosGrupo.map((alumno) => {
                          const nota = porAlumno[alumno.id];
                          return (
                            <button
                              key={alumno.id}
                              type="button"
                              onClick={() => {
                                if (bloqueado || !actividad) return;
                                navigate(`/evaluar/${actividad.id}/alumno/${alumno.id}`);
                              }}
                              disabled={bloqueado}
                              className="tap flex w-full items-center gap-2 border-b border-line/50 px-4 py-3 text-left last:border-0"
                            >
                              <span className="min-w-0 flex-1 truncate text-[13.5px] text-ink">
                                {alumno.nombre}
                              </span>
                              {nota != null ? (
                                <StatusChip
                                  status="calificado"
                                  label={formatearCalificacion(nota)}
                                />
                              ) : (
                                <StatusChip status="pendiente" />
                              )}
                            </button>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}