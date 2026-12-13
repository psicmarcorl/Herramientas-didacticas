import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ClipboardList, Copy, Download, FileSpreadsheet, Plus, Users } from 'lucide-react';
import { api } from '@/api/client';
import AppShell from '@/components/AppShell';
import BottomBar from '@/components/BottomBar';
import GoldButton from '@/components/GoldButton';
import GhostButton from '@/components/GhostButton';
import ScreenHeader from '@/components/ScreenHeader';
import EmptyState from '@/components/EmptyState';
import GrupoRow from '@/components/materia/GrupoRow';
import ActividadRow from '@/components/materia/ActividadRow';
import ConfirmarEliminar from '@/components/materia/ConfirmarEliminar';
import { exportarAExcel } from '@/lib/exportarExcel';

export default function Materia() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [datos, setDatos] = useState(null);
  const [exportando, setExportando] = useState(null);
  const [eliminando, setEliminando] = useState(null);
  const [borrando, setBorrando] = useState(false);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    const materia = await api.entities.Materia.get(id);
    const [semestres, grupos, equipos, alumnos, actividades] = await Promise.all([
      api.entities.Semestre.list(),
      api.entities.Grupo.filter({ materia_id: id }),
      api.entities.Equipo.list(),
      api.entities.Alumno.list(),
      api.entities.Actividad.filter({ materia_id: id }, { sort: '-updated_date' }).then((p) => p.items || []),
    ]);
    const actividadIds = actividades.map((a) => a.id);
    let evAlumnos = [];
    let evEquipos = [];
    if (actividadIds.length > 0) {
      const [a1, a2] = await Promise.all([
        api.entities.Evaluacion.aggregate({
          query: { actividad_id: { $in: actividadIds }, tipo: 'alumno' },
          groupBy: 'actividad_id',
          avg: ['calificacion'],
        }),
        api.entities.Evaluacion.aggregate({
          query: { actividad_id: { $in: actividadIds }, tipo: 'equipo' },
          groupBy: 'actividad_id',
          avg: ['calificacion'],
        }),
      ]);
      evAlumnos = a1?.rows || [];
      evEquipos = a2?.rows || [];
    }
    setDatos({
      materia,
      semestre: semestres.find((s) => s.id === materia.semestre_id) || null,
      grupos,
      equipos,
      alumnos,
      actividades,
      evAlumnos,
      evEquipos,
    });
  }, [id]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const exportar = async (grupoId) => {
    setError('');
    setExportando(grupoId || 'materia');
    try {
      await exportarAExcel({ materiaId: id, grupoId });
    } catch (e) {
      setError(e.message || 'No pudimos exportar el listado.');
    } finally {
      setExportando(null);
    }
  };

  const eliminar = async () => {
    if (!eliminando) return;
    setError('');
    setBorrando(true);
    try {
      if (eliminando.tipo === 'grupo') {
        await Promise.all([
          api.entities.Alumno.deleteMany({ grupo_id: eliminando.id }),
          api.entities.Equipo.deleteMany({ grupo_id: eliminando.id }),
          api.entities.Evaluacion.deleteMany({ grupo_id: eliminando.id }),
        ]);
        await api.entities.Grupo.delete(eliminando.id);
      } else {
        await api.entities.Evaluacion.deleteMany({ actividad_id: eliminando.id });
        await api.entities.Actividad.delete(eliminando.id);
      }
      setEliminando(null);
      await cargar();
    } catch (e) {
      setError(e.message || 'No pudimos eliminar el registro.');
    } finally {
      setBorrando(false);
    }
  };

  if (!datos) {
    return (
      <AppShell>
        <div className="flex flex-1 items-center justify-center">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-line border-t-navy" />
        </div>
      </AppShell>
    );
  }

  const { materia, semestre, grupos, equipos, alumnos, actividades } = datos;
  const soloLectura = !!semestre?.archivado;

  const alumnosDe = (grupoId) => alumnos.filter((a) => a.grupo_id === grupoId).length;
  const equiposDe = (grupoId) => equipos.filter((e) => e.grupo_id === grupoId).length;

  const avanceDe = (actividad) => {
    const ids = actividad.grupo_ids?.length ? actividad.grupo_ids : grupos.map((g) => g.id);
    const gruposAct = grupos.filter((g) => ids.includes(g.id));
    const totalAlumnos = gruposAct.reduce((t, g) => t + alumnosDe(g.id), 0);
    const totalEquipos = gruposAct.reduce((t, g) => t + equiposDe(g.id), 0);
    const alumnoRow = datos.evAlumnos.find((r) => r.actividad_id === actividad.id);
    const equipoRow = datos.evEquipos.find((r) => r.actividad_id === actividad.id);
    return {
      alumnos: { hechos: alumnoRow?.count || 0, total: totalAlumnos },
      equipos: { hechos: equipoRow?.count || 0, total: totalEquipos },
      promedio: alumnoRow?.avg_calificacion ?? equipoRow?.avg_calificacion ?? null,
    };
  };

  return (
    <AppShell
      bottomBar={
        <BottomBar className="space-y-2">
          <GoldButton onClick={() => navigate(`/nueva-rubrica?materia=${id}`)} disabled={soloLectura}>
            Nueva actividad con rúbrica
          </GoldButton>
          <GhostButton
            icon={Copy}
            onClick={() => navigate(`/materia/${id}/duplicar`)}
            className="h-11 bg-transparent"
          >
            Duplicar materia a otro semestre
          </GhostButton>
        </BottomBar>
      }
    >
      <ScreenHeader
        title={materia.nombre}
        subtitle={`${materia.institucion}${materia.programa ? ` · ${materia.programa}` : ''}`}
        backTo="/"
        right={
          soloLectura ? (
            <span className="rounded-full bg-[#EEF0F4] px-2.5 py-1 text-[11px] font-medium text-[#5A6478]">
              Solo lectura
            </span>
          ) : null
        }
      />

      <div className="space-y-6 px-4 pt-2">
        <section>
          <div className="mb-2 flex items-center justify-between px-1">
            <h2 className="text-[11.5px] font-semibold uppercase tracking-[0.09em] text-ink/40">Grupos</h2>
            <div className="flex items-center gap-2">
              <span className="text-[11.5px] text-ink/40">
                {alumnos.length} alumnos · {equipos.length} equipos
              </span>
              {grupos.length > 0 && (
                <button
                  type="button"
                  onClick={() => exportar()}
                  disabled={exportando === 'materia'}
                  className="tap flex h-8 items-center gap-1 rounded-lg bg-navy-soft px-2.5 text-[11.5px] font-semibold text-navy disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" strokeWidth={2} />
                  {exportando === 'materia' ? 'Exportando…' : 'Excel'}
                </button>
              )}
            </div>
          </div>
          {grupos.length === 0 ? (
            <EmptyState
              icon={Users}
              compact
              title="Sin listados todavía"
              description="Carga tu lista de alumnos desde Excel o CSV para empezar a evaluar."
            />
          ) : (
            <div className="space-y-2">
              {grupos.map((g) => (
                <GrupoRow
                  key={g.id}
                  grupo={g}
                  alumnos={alumnosDe(g.id)}
                  equipos={equiposDe(g.id)}
                  onClick={() => navigate(`/materia/${id}/grupos?grupo=${g.id}`)}
                  onAgregar={
                    soloLectura
                      ? undefined
                      : () => navigate(`/materia/${id}/nombres?grupo=${encodeURIComponent(g.nombre)}`)
                  }
                  onExportar={() => exportar(g.id)}
                  exportando={exportando === g.id}
                  onEliminar={
                    soloLectura
                      ? undefined
                      : () => setEliminando({ tipo: 'grupo', id: g.id, nombre: g.nombre })
                  }
                />
              ))}
            </div>
          )}

          {!soloLectura && (
            <button
              type="button"
              onClick={() => navigate(`/materia/${id}/listado`)}
              className="tap mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-navy/30 bg-white/60 font-heading text-[13.5px] font-medium text-navy"
            >
              <FileSpreadsheet className="h-4 w-4" strokeWidth={1.75} />
              Agregar listado (Excel o nombres escritos)
            </button>
          )}
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between px-1">
            <h2 className="text-[11.5px] font-semibold uppercase tracking-[0.09em] text-ink/40">
              Actividades y rúbricas
            </h2>
            <span className="text-[11.5px] text-ink/40">{actividades.length}</span>
          </div>
          {actividades.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="Aún no hay rúbricas"
              description="Crea una actividad con rúbrica y evalúa desde el celular en minutos."
              action={
                <button
                  type="button"
                  onClick={() => navigate(`/nueva-rubrica?materia=${id}`)}
                  disabled={soloLectura}
                  className="tap flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-navy font-heading text-[14px] font-semibold text-white disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" strokeWidth={2.25} />
                  Nueva actividad
                </button>
              }
            />
          ) : (
            <div className="space-y-2.5">
              {actividades.map((a) => {
                const avance = avanceDe(a);
                return (
                  <ActividadRow
                    key={a.id}
                    actividad={a}
                    avance={avance}
                    promedio={avance.promedio}
                    onClick={() =>
                      a.estado === 'borrador' && !soloLectura
                        ? navigate(`/actividad/${a.id}/criterios`)
                        : navigate(`/materia/${id}/grupos?actividad=${a.id}`)
                    }
                    onEliminar={
                      soloLectura
                        ? undefined
                        : () => setEliminando({ tipo: 'actividad', id: a.id, nombre: a.nombre })
                    }
                  />
                );
              })}
            </div>
          )}
        </section>

        {error && <p className="text-[12.5px] font-medium text-destructive">{error}</p>}
      </div>

      <ConfirmarEliminar
        abierto={!!eliminando}
        borrando={borrando}
        titulo={eliminando?.tipo === 'grupo' ? 'Eliminar grupo' : 'Eliminar rúbrica'}
        descripcion={
          eliminando?.tipo === 'grupo'
            ? `Se borrarán «${eliminando?.nombre}» con sus alumnos, equipos y evaluaciones. Esta acción no se puede deshacer.`
            : `Se borrará «${eliminando?.nombre}» con sus criterios y evaluaciones. Esta acción no se puede deshacer.`
        }
        onCancelar={() => setEliminando(null)}
        onConfirmar={eliminar}
      />
    </AppShell>
  );
}