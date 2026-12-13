import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Check, FileSpreadsheet } from 'lucide-react';
import { api } from '@/api/client';
import AppShell from '@/components/AppShell';
import BottomBar from '@/components/BottomBar';
import GoldButton from '@/components/GoldButton';
import ScreenHeader from '@/components/ScreenHeader';
import EmptyState from '@/components/EmptyState';

const TIPOS = [
  { id: 'grupo', titulo: 'Grupo guardado', detalle: 'Evalúa uno o varios grupos de tu materia' },
  { id: 'equipos', titulo: 'Equipos guardados', detalle: 'Evalúa por equipo con los integrantes cargados' },
  { id: 'nuevo', titulo: 'Grupo o equipos nuevos', detalle: 'Excel o nombres escritos a mano' },
];

export default function BaseRubrica() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [datos, setDatos] = useState(null);
  const [materiaId, setMateriaId] = useState(params.get('materia') || '');
  const [tipo, setTipo] = useState('grupo');
  const [gruposSel, setGruposSel] = useState([]);
  const [usarBase, setUsarBase] = useState(false);
  const [baseId, setBaseId] = useState('');

  useEffect(() => {
    Promise.all([
      api.entities.Materia.list(),
      api.entities.Grupo.list(),
      api.entities.Actividad.list('-updated_date'),
    ]).then(([materias, grupos, actividades]) => {
      setDatos({ materias, grupos, actividades });
      if (!materiaId && materias.length === 1) setMateriaId(materias[0].id);
    });
  }, []);

  if (!datos) {
    return (
      <AppShell>
        <div className="flex flex-1 items-center justify-center">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-line border-t-navy" />
        </div>
      </AppShell>
    );
  }

  const materia = datos.materias.find((m) => m.id === materiaId);
  const gruposMateria = datos.grupos.filter((g) => g.materia_id === materiaId);
  const actividadesBase = datos.actividades.filter((a) => a.estado !== 'borrador');

  const continuar = () => {
    if (!materia) return;
    if (tipo === 'nuevo') {
      navigate(`/materia/${materia.id}/listado`);
      return;
    }
    const query = new URLSearchParams();
    if (tipo === 'grupo' && gruposSel.length > 0) query.set('grupos', gruposSel.join(','));
    query.set('modalidad', tipo === 'equipos' ? 'equipo' : 'alumno');
    if (usarBase && baseId) query.set('base', baseId);
    navigate(`/materia/${materia.id}/rubrica-ia?${query.toString()}`);
  };

  return (
    <AppShell
      bottomBar={
        <BottomBar>
          <GoldButton onClick={continuar} disabled={!materia}>
            Continuar
          </GoldButton>
        </BottomBar>
      }
    >
      <ScreenHeader title="Nueva rúbrica" subtitle="Elige la base antes de crearla" backTo="/" />

      <div className="space-y-5 px-4 pt-1">
        <section>
          <h2 className="mb-2 px-1 text-[12.5px] font-semibold text-ink/60">Materia</h2>
          {datos.materias.length === 0 ? (
            <EmptyState
              compact
              title="Primero crea una materia"
              description="Las rúbricas viven dentro de una materia con sus grupos y listados."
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
            <div className="space-y-2">
              {datos.materias.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setMateriaId(m.id);
                    setGruposSel([]);
                  }}
                  className={`tap flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left ${
                    materiaId === m.id ? 'border-navy bg-navy-soft' : 'border-line bg-white'
                  }`}
                >
                  <span className="min-w-0">
                    <span className="block truncate font-heading text-[14px] font-semibold text-ink">
                      {m.nombre}
                    </span>
                    <span className="text-[11.5px] text-ink/50">{m.institucion}</span>
                  </span>
                  {materiaId === m.id && <Check className="h-4 w-4 text-navy" strokeWidth={2.5} />}
                </button>
              ))}
            </div>
          )}
        </section>

        {materia && (
          <section>
            <h2 className="mb-2 px-1 text-[12.5px] font-semibold text-ink/60">Listado a evaluar</h2>
            <div className="space-y-2">
              {TIPOS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTipo(t.id)}
                  className={`tap w-full rounded-xl border p-3.5 text-left ${
                    tipo === t.id ? 'border-navy bg-navy-soft' : 'border-line bg-white'
                  }`}
                >
                  <p className="font-heading text-[14px] font-semibold text-ink">{t.titulo}</p>
                  <p className="mt-0.5 text-[12px] leading-snug text-ink/50">{t.detalle}</p>
                </button>
              ))}
            </div>

            {tipo === 'grupo' && (
              <div className="mt-3">
                {gruposMateria.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => navigate(`/materia/${materia.id}/listado`)}
                    className="tap flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-navy/30 text-[13px] font-medium text-navy"
                  >
                    <FileSpreadsheet className="h-4 w-4" strokeWidth={1.75} />
                    Cargar listado primero
                  </button>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {gruposMateria.map((g) => {
                      const activo = gruposSel.includes(g.id);
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() =>
                            setGruposSel((prev) =>
                              prev.includes(g.id) ? prev.filter((x) => x !== g.id) : [...prev, g.id]
                            )
                          }
                          className={`tap h-10 rounded-full border px-3.5 text-[13px] font-medium ${
                            activo ? 'border-navy bg-navy text-white' : 'border-line bg-white text-ink/70'
                          }`}
                        >
                          {g.nombre}
                        </button>
                      );
                    })}
                  </div>
                )}
                <p className="mt-2 px-1 text-[11.5px] text-ink/45">
                  {gruposSel.length === 0 ? 'Si no eliges, se usan todos los grupos.' : `${gruposSel.length} seleccionados`}
                </p>
              </div>
            )}
          </section>
        )}

        {materia && (
          <section>
            <button
              type="button"
              onClick={() => setUsarBase((v) => !v)}
              className="flex w-full items-start gap-3 rounded-xl border border-line bg-white p-3.5 text-left"
            >
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                  usarBase ? 'border-navy bg-navy text-white' : 'border-line bg-white'
                }`}
              >
                {usarBase && <Check className="h-3 w-3" strokeWidth={3} />}
              </span>
              <span>
                <span className="block font-heading text-[14px] font-semibold text-ink">
                  Partir de una rúbrica anterior
                </span>
                <span className="mt-0.5 block text-[12px] text-ink/50">
                  Copia los criterios de una actividad previa y ajústalos.
                </span>
              </span>
            </button>

            {usarBase && (
              <select
                value={baseId}
                onChange={(e) => setBaseId(e.target.value)}
                className="mt-2 h-12 w-full rounded-xl border border-line bg-white px-3 text-[14px] outline-none focus:border-navy"
              >
                <option value="">Elige una actividad</option>
                {actividadesBase.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nombre}
                  </option>
                ))}
              </select>
            )}
          </section>
        )}
      </div>
    </AppShell>
  );
}