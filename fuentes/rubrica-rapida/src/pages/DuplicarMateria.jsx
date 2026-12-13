import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Check } from 'lucide-react';
import { api } from '@/api/client';
import AppShell from '@/components/AppShell';
import BottomBar from '@/components/BottomBar';
import GoldButton from '@/components/GoldButton';
import ScreenHeader from '@/components/ScreenHeader';
import Field from '@/components/forms/Field';

export default function DuplicarMateria() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [datos, setDatos] = useState(null);
  const [semestreId, setSemestreId] = useState('');
  const [nuevoSemestre, setNuevoSemestre] = useState('');
  const [nombre, setNombre] = useState('');
  const [copiarGrupos, setCopiarGrupos] = useState(true);
  const [copiarEquipos, setCopiarEquipos] = useState(true);
  const [copiarActividades, setCopiarActividades] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.entities.Materia.get(id),
      api.entities.Semestre.list('-created_date'),
      api.entities.Grupo.filter({ materia_id: id }),
      api.entities.Actividad.filter({ materia_id: id }),
    ]).then(([materia, semestres, grupos, actividades]) => {
      setDatos({ materia, semestres, grupos, actividades });
      setNombre(`${materia.nombre} (copia)`);
      const otro = semestres.find((s) => !s.archivado && s.id !== materia.semestre_id);
      setSemestreId(otro?.id || '');
    });
  }, [id]);

  const duplicar = async () => {
    setError('');
    if (!nombre.trim()) {
      setError('Escribe el nombre de la nueva materia.');
      return;
    }
    setGuardando(true);
    try {
      let destino = semestreId;
      if (nuevoSemestre.trim()) {
        const s = await api.entities.Semestre.create({ nombre: nuevoSemestre.trim(), archivado: false });
        destino = s.id;
      }
      if (!destino) {
        setError('Elige o crea un semestre destino.');
        setGuardando(false);
        return;
      }
      const materia = datos.materia;
      const nueva = await api.entities.Materia.create({
        semestre_id: destino,
        nombre: nombre.trim(),
        institucion: materia.institucion,
        programa: materia.programa || '',
      });

      if (copiarGrupos) {
        const [equipos, alumnos] = await Promise.all([
          api.entities.Equipo.list(),
          api.entities.Alumno.list(),
        ]);
        const mapa = {};
        for (const g of datos.grupos) {
          const creado = await api.entities.Grupo.create({ materia_id: nueva.id, nombre: g.nombre });
          mapa[g.id] = creado.id;
        }
        if (copiarEquipos) {
          const propios = equipos.filter((e) => mapa[e.grupo_id]);
          if (propios.length > 0) {
            await api.entities.Equipo.bulkCreate(
              propios.map((e) => ({ grupo_id: mapa[e.grupo_id], numero: e.numero }))
            );
          }
        }
        const listaAlumnos = alumnos.filter((a) => mapa[a.grupo_id]);
        if (listaAlumnos.length > 0) {
          await api.entities.Alumno.bulkCreate(
            listaAlumnos.map((a) => ({
              grupo_id: mapa[a.grupo_id],
              nombre: a.nombre,
              equipo_numero: a.equipo_numero,
            }))
          );
        }
      }

      if (copiarActividades && datos.actividades.length > 0) {
        await api.entities.Actividad.bulkCreate(
          datos.actividades.map((a) => ({
            materia_id: nueva.id,
            nombre: a.nombre,
            descripcion: a.descripcion || '',
            modalidad: a.modalidad,
            grupo_ids: [],
            escala: a.escala,
            num_niveles: a.num_niveles,
            estado: 'borrador',
            criterios: a.criterios || [],
            criterios_equipo: a.criterios_equipo || [],
          }))
        );
      }

      navigate(`/materia/${nueva.id}`);
    } catch (e) {
      setError(e.message || 'No pudimos duplicar la materia.');
      setGuardando(false);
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

  const opciones = [
    {
      id: 'grupos',
      titulo: 'Grupos y listados',
      detalle: `${datos.grupos.length} grupos con sus alumnos`,
      valor: copiarGrupos,
      set: setCopiarGrupos,
    },
    {
      id: 'equipos',
      titulo: 'Equipos',
      detalle: 'Se copian los equipos de cada grupo',
      valor: copiarEquipos && copiarGrupos,
      set: setCopiarEquipos,
      disabled: !copiarGrupos,
    },
    {
      id: 'actividades',
      titulo: 'Actividades y rúbricas',
      detalle: `${datos.actividades.length} actividades quedan como borrador, solo con criterios`,
      valor: copiarActividades,
      set: setCopiarActividades,
    },
  ];

  return (
    <AppShell
      bottomBar={
        <BottomBar>
          <GoldButton onClick={duplicar} disabled={guardando}>
            {guardando ? 'Duplicando…' : 'Duplicar materia'}
          </GoldButton>
        </BottomBar>
      }
    >
      <ScreenHeader
        title="Duplicar materia"
        subtitle={datos.materia.nombre}
        backTo={`/materia/${id}`}
      />

      <div className="space-y-5 px-4 pt-1">
        <Field label="Semestre destino">
          <div className="space-y-2">
            {datos.semestres
              .filter((s) => !s.archivado)
              .map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSemestreId(s.id);
                    setNuevoSemestre('');
                  }}
                  className={`tap flex h-11 w-full items-center justify-between rounded-xl border px-4 text-[14px] ${
                    semestreId === s.id && !nuevoSemestre
                      ? 'border-navy bg-navy-soft font-medium text-navy'
                      : 'border-line bg-white text-ink/70'
                  }`}
                >
                  {s.nombre}
                </button>
              ))}
            <input
              value={nuevoSemestre}
              onChange={(e) => setNuevoSemestre(e.target.value)}
              placeholder="O crea uno nuevo: Ene–Jun 2027"
              className="h-11 w-full rounded-xl border border-dashed border-navy/30 bg-white px-4 text-[13.5px] outline-none placeholder:text-ink/35 focus:border-navy"
            />
          </div>
        </Field>

        <Field label="Nombre de la nueva materia">
          <input
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            className="h-12 w-full rounded-xl border border-line bg-white px-4 text-[15px] outline-none focus:border-navy"
          />
        </Field>

        <Field label="¿Qué copiar?">
          <div className="space-y-2">
            {opciones.map((o) => (
              <button
                key={o.id}
                type="button"
                disabled={o.disabled}
                onClick={() => o.set(!o.valor)}
                className={`tap flex w-full items-center gap-3 rounded-xl border p-3.5 text-left ${
                  o.valor ? 'border-navy bg-navy-soft' : 'border-line bg-white'
                } ${o.disabled ? 'opacity-40' : ''}`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                    o.valor ? 'border-navy bg-navy text-white' : 'border-line bg-white'
                  }`}
                >
                  {o.valor && <Check className="h-3 w-3" strokeWidth={3} />}
                </span>
                <span className="min-w-0">
                  <span className="block font-heading text-[14px] font-semibold text-ink">{o.titulo}</span>
                  <span className="mt-0.5 block text-[12px] leading-snug text-ink/50">{o.detalle}</span>
                </span>
              </button>
            ))}
          </div>
        </Field>

        <p className="rounded-xl bg-navy-soft/70 px-3.5 py-3 text-[12px] leading-relaxed text-navy">
          Las calificaciones y observaciones nunca se copian. La materia original queda intacta.
        </p>

        {error && <p className="text-[12.5px] font-medium text-destructive">{error}</p>}
      </div>
    </AppShell>
  );
}