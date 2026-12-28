import React, { useCallback, useEffect, useState } from 'react';
import { IA_ACTIVA } from '@/lib/ia';
import { useNavigate } from 'react-router-dom';
import { BookOpen, GraduationCap, LogOut, Settings } from 'lucide-react';
import { api } from '@/api/client';
import { useAuth } from '@/lib/AuthContext';
import AppShell from '@/components/AppShell';
import BottomBar from '@/components/BottomBar';
import GoldButton from '@/components/GoldButton';
import EmptyState from '@/components/EmptyState';
import { Image } from '@/components/ui/image';
import SemestreChips from '@/components/panel/SemestreChips';
import ContinueCard from '@/components/panel/ContinueCard';
import QuickAccess from '@/components/panel/QuickAccess';
import MateriaCard from '@/components/panel/MateriaCard';
import NuevoSemestreDialog from '@/components/panel/NuevoSemestreDialog';
import ArchivadosDialog from '@/components/panel/ArchivadosDialog';

const CLAVE = 'rubricaRapida.semestre';

export default function Panel() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [datos, setDatos] = useState(null);
  const [activoId, setActivoId] = useState(() => localStorage.getItem(CLAVE));
  const [nuevoSemestre, setNuevoSemestre] = useState(false);
  const [archivados, setArchivados] = useState(false);

  const cargar = useCallback(async () => {
    const [semestres, materias, grupos, equipos, alumnos, actividades] = await Promise.all([
      api.entities.Semestre.list('-created_date'),
      api.entities.Materia.list(),
      api.entities.Grupo.list(),
      api.entities.Equipo.list(),
      api.entities.Alumno.list(),
      api.entities.Actividad.list('-updated_date'),
    ]);

    const [evalAgregado] = await Promise.all([
      api.entities.Evaluacion.aggregate({ groupBy: 'actividad_id' }),
    ]);
    const conteoEval = {};
    (evalAgregado?.rows || []).forEach((r) => {
      conteoEval[r.actividad_id] = r.count;
    });

    setDatos({ semestres, materias, grupos, equipos, alumnos, actividades, conteoEval });
  }, []);

  useEffect(() => {
    let vivo = true;
    cargar().finally(() => {
      if (!vivo) return;
    });
    return () => {
      vivo = false;
    };
  }, [cargar]);

  const seleccionar = (id) => {
    setActivoId(id);
    localStorage.setItem(CLAVE, id);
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

  const { semestres, materias, grupos, equipos, alumnos, actividades, conteoEval } = datos;
  const vigentes = semestres.filter((s) => !s.archivado);
  const archivadosLista = semestres.filter((s) => s.archivado);
  const activo = semestres.find((s) => s.id === activoId) || vigentes[0] || null;
  const soloLectura = !!activo?.archivado;

  const materiasSemestre = activo ? materias.filter((m) => m.semestre_id === activo.id) : [];
  const idsMaterias = materiasSemestre.map((m) => m.id);
  const gruposSemestre = grupos.filter((g) => idsMaterias.includes(g.materia_id));

  const alumnosPorGrupo = {};
  alumnos.forEach((a) => {
    alumnosPorGrupo[a.grupo_id] = (alumnosPorGrupo[a.grupo_id] || 0) + 1;
  });

  const tarjetasMateria = materiasSemestre.map((m) => {
    const gs = grupos.filter((g) => g.materia_id === m.id);
    return {
      ...m,
      stats: {
        grupos: gs.length,
        alumnos: gs.reduce((t, g) => t + (alumnosPorGrupo[g.id] || 0), 0),
        actividades: actividades.filter((a) => a.materia_id === m.id).length,
      },
    };
  });

  const enCurso = actividades.find((a) => a.estado === 'en_curso');
  let continuar = null;
  if (enCurso) {
    const gruposActividad = grupos.filter((g) => enCurso.grupo_ids?.includes(g.id));
    const totalAlumnos = gruposActividad.reduce((t, g) => t + (alumnosPorGrupo[g.id] || 0), 0);
    const materia = materias.find((m) => m.id === enCurso.materia_id);
    continuar = {
      titulo: enCurso.nombre,
      detalle: materia ? materia.nombre : 'Actividad',
      hechos: conteoEval[enCurso.id] || 0,
      total: totalAlumnos,
      actividad: enCurso,
    };
  }

  const chipsGrupos = gruposSemestre.slice(0, 6).map((g) => {
    const materia = materias.find((m) => m.id === g.materia_id);
    return { id: g.id, label: `${g.nombre} · ${materia?.nombre || ''}`, grupo: g };
  });
  const chipsEquipos = equipos
    .filter((e) => gruposSemestre.some((g) => g.id === e.grupo_id))
    .slice(0, 6)
    .map((e) => {
      const grupo = grupos.find((g) => g.id === e.grupo_id);
      return { id: e.id, label: `Equipo ${e.numero} · ${grupo?.nombre || ''}`, equipo: e, grupo };
    });

  const archivar = async () => {
    if (!activo) return;
    await api.entities.Semestre.update(activo.id, { archivado: true });
    localStorage.removeItem(CLAVE);
    setActivoId(null);
    await cargar();
  };

  const crearSemestre = async (nombre) => {
    const nuevo = await api.entities.Semestre.create({ nombre, archivado: false });
    seleccionar(nuevo.id);
    await cargar();
  };

  const restaurar = async (semestre) => {
    await api.entities.Semestre.update(semestre.id, { archivado: false });
    seleccionar(semestre.id);
    setArchivados(false);
    await cargar();
  };

  return (
    <AppShell
      bottomBar={
        <BottomBar>
          <GoldButton onClick={() => navigate('/nueva-rubrica')} disabled={soloLectura}>
            Nueva rúbrica
          </GoldButton>
        </BottomBar>
      }
    >
      <header className="px-4 pb-3 pt-5">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <Image
                src={`${import.meta.env.BASE_URL}icono.svg`}
                alt="Rúbrica Rápida"
                className="h-10 w-10 shrink-0 rounded-[10px]"
              />
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-deep">
                Rúbrica Rápida
              </p>
            </div>
            <h1 className="mt-1.5 font-heading text-[26px] font-semibold leading-[1.15] tracking-[-0.02em] text-ink">
              Tu evaluación,
              <br />
              en unos minutos.
            </h1>
          </div>
          <div className="mt-1 flex">
          {IA_ACTIVA && (
          <button
            type="button"
            aria-label="Ajustes"
            onClick={() => navigate('/ajustes')}
            className="tap flex h-11 w-11 items-center justify-center rounded-full text-ink/40 hover:bg-white"
          >
            <Settings className="h-5 w-5" strokeWidth={1.6} />
          </button>
          )}
          <button
            type="button"
            aria-label="Cerrar sesión"
            onClick={() => logout(true)}
            className="tap flex h-11 w-11 items-center justify-center rounded-full text-ink/40 hover:bg-white"
          >
            <LogOut className="h-5 w-5" strokeWidth={1.6} />
          </button>
          </div>
        </div>
      </header>

      <div className="space-y-6 px-4">
        <section>
          <SemestreChips
            semestres={[...vigentes, ...(activo?.archivado ? [activo] : [])]}
            activeId={activo?.id}
            onSelect={seleccionar}
            onCreate={() => setNuevoSemestre(true)}
          />
          <div className="mt-2.5 flex items-center gap-3 px-1">
            <button
              type="button"
              onClick={archivar}
              disabled={!activo}
              className="text-[12.5px] font-medium text-navy/70 underline-offset-4 hover:underline disabled:text-ink/25"
            >
              Archivar este semestre
            </button>
            <span className="h-3 w-px bg-line" />
            <button
              type="button"
              onClick={() => setArchivados(true)}
              className="text-[12.5px] font-medium text-navy/70 underline-offset-4 hover:underline"
            >
              Ver archivados ({archivadosLista.length})
            </button>
          </div>
        </section>

        {!activo && (
          <EmptyState
            icon={GraduationCap}
            title="Empieza por tu semestre"
            description="Crea un semestre para organizar tus materias, listados y rúbricas."
            action={
              <button
                type="button"
                onClick={() => setNuevoSemestre(true)}
                className="tap h-11 w-full rounded-xl bg-navy font-heading text-[14px] font-semibold text-white"
              >
                Crear semestre
              </button>
            }
          />
        )}

        {activo && (
          <>
            <ContinueCard
              ultima={continuar}
              onOpen={() => {
                if (continuar) navigate(`/materia/${continuar.actividad.materia_id}/grupos`);
              }}
              onNew={() => navigate('/nueva-rubrica')}
            />

            <QuickAccess
              grupos={chipsGrupos}
              equipos={chipsEquipos}
              onOpenGrupo={(g) => navigate(`/materia/${g.grupo.materia_id}/grupos?grupo=${g.grupo.id}`)}
              onOpenEquipo={(e) => navigate(`/materia/${e.grupo?.materia_id}/equipos?grupo=${e.grupo?.id}`)}
            />

            <section>
              <div className="mb-2 flex items-center justify-between px-1">
                <h2 className="text-[11.5px] font-semibold uppercase tracking-[0.09em] text-ink/40">
                  Materias · {activo.nombre}
                </h2>
                {tarjetasMateria.length > 0 && (
                  <button
                    type="button"
                    onClick={() => navigate('/materia/nueva')}
                    className="text-[12.5px] font-semibold text-navy"
                  >
                    + Nueva materia
                  </button>
                )}
              </div>

              {tarjetasMateria.length === 0 ? (
                <EmptyState
                  icon={BookOpen}
                  title="Aún no tienes materias"
                  description="Crea tu primera materia, carga tu listado y empieza a evaluar con rúbricas."
                  action={
                    <button
                      type="button"
                      onClick={() => navigate('/materia/nueva')}
                      className="tap h-11 w-full rounded-xl bg-navy font-heading text-[14px] font-semibold text-white"
                    >
                      Nueva materia
                    </button>
                  }
                />
              ) : (
                <div className="space-y-2.5">
                  {tarjetasMateria.map((m) => (
                    <MateriaCard
                      key={m.id}
                      materia={m}
                      stats={m.stats}
                      onClick={() => navigate(`/materia/${m.id}`)}
                    />
                  ))}
                  <button
                    type="button"
                    onClick={() => navigate('/materia/nueva')}
                    className="tap h-11 w-full rounded-xl border border-dashed border-navy/30 bg-white/60 font-heading text-[13.5px] font-semibold text-navy"
                  >
                    + Nueva materia
                  </button>
                </div>
              )}
            </section>
          </>
        )}
      </div>

      <NuevoSemestreDialog open={nuevoSemestre} onOpenChange={setNuevoSemestre} onCreate={crearSemestre} />
      <ArchivadosDialog
        open={archivados}
        onOpenChange={setArchivados}
        semestres={archivadosLista.map((s) => ({
          ...s,
          resumen: `${materias.filter((m) => m.semestre_id === s.id).length} materias`,
        }))}
        onAbrir={(s) => {
          seleccionar(s.id);
          setArchivados(false);
        }}
        onRestaurar={restaurar}
      />
    </AppShell>
  );
}