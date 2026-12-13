import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/api/client';
import AppShell from '@/components/AppShell';
import BottomBar from '@/components/BottomBar';
import GoldButton from '@/components/GoldButton';
import ScreenHeader from '@/components/ScreenHeader';
import Field from '@/components/forms/Field';

const INSTITUCIONES = ['UPN 112', 'UG', 'Otra'];
const OPCIONES = [
  { id: 'excel', titulo: 'Cargar Excel', detalle: 'Sube tu lista .xlsx o .csv y detectamos las columnas.' },
  { id: 'manual', titulo: 'Escribir nombres a mano', detalle: 'Un alumno por línea de texto' },
  { id: 'copiar', titulo: 'Copiar de otra materia', detalle: 'Trae grupos, equipos y alumnos de una materia anterior.' },
  { id: 'despues', titulo: 'Agregar después', detalle: 'Crea la materia y llena el listado cuando quieras.' },
];

export default function NuevaMateria() {
  const navigate = useNavigate();
  const [datos, setDatos] = useState(null);
  const [nombre, setNombre] = useState('');
  const [institucion, setInstitucion] = useState('UPN 112');
  const [programa, setPrograma] = useState('');
  const [semestreId, setSemestreId] = useState('');
  const [nuevoSemestre, setNuevoSemestre] = useState('');
  const [llenado, setLlenado] = useState('excel');
  const [origenId, setOrigenId] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    Promise.all([api.entities.Semestre.list('-created_date'), api.entities.Materia.list()]).then(
      ([semestres, materias]) => {
        setDatos({ semestres, materias });
        const vigente = semestres.find((s) => !s.archivado);
        if (vigente) setSemestreId(vigente.id);
      }
    );
  }, []);

  const crear = async () => {
    setError('');
    if (!nombre.trim()) {
      setError('Escribe el nombre de la materia.');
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
        setError('Elige o crea un semestre.');
        setGuardando(false);
        return;
      }
      const materia = await api.entities.Materia.create({
        semestre_id: destino,
        nombre: nombre.trim(),
        institucion,
        programa: programa.trim(),
      });

      if (llenado === 'copiar' && origenId) {
        const [grupos, equipos, alumnos] = await Promise.all([
          api.entities.Grupo.filter({ materia_id: origenId }),
          api.entities.Equipo.list(),
          api.entities.Alumno.list(),
        ]);
        const mapa = {};
        for (const g of grupos) {
          const nuevo = await api.entities.Grupo.create({ materia_id: materia.id, nombre: g.nombre });
          mapa[g.id] = nuevo.id;
        }
        const equiposOrigen = equipos.filter((e) => mapa[e.grupo_id]);
        if (equiposOrigen.length > 0) {
          await api.entities.Equipo.bulkCreate(
            equiposOrigen.map((e) => ({ grupo_id: mapa[e.grupo_id], numero: e.numero }))
          );
        }
        const alumnosOrigen = alumnos.filter((a) => mapa[a.grupo_id]);
        if (alumnosOrigen.length > 0) {
          await api.entities.Alumno.bulkCreate(
            alumnosOrigen.map((a) => ({
              grupo_id: mapa[a.grupo_id],
              nombre: a.nombre,
              equipo_numero: a.equipo_numero,
            }))
          );
        }
        navigate(`/materia/${materia.id}`);
        return;
      }

      if (llenado === 'excel') {
        navigate(`/materia/${materia.id}/listado`);
        return;
      }
      if (llenado === 'manual') {
        navigate(`/materia/${materia.id}/nombres`);
        return;
      }
      navigate(`/materia/${materia.id}`);
    } catch (e) {
      setError(e.message || 'No pudimos crear la materia.');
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

  return (
    <AppShell
      bottomBar={
        <BottomBar>
          <GoldButton onClick={crear} disabled={guardando}>
            {guardando ? 'Creando…' : 'Crear materia'}
          </GoldButton>
        </BottomBar>
      }
    >
      <ScreenHeader title="Nueva materia" subtitle="Datos generales y listados" backTo="/" />

      <div className="space-y-5 px-4 pt-1">
        <Field label="Nombre de la materia">
          <input
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ética profesional"
            className="h-12 w-full rounded-xl border border-line bg-white px-4 text-[15px] outline-none placeholder:text-ink/30 focus:border-navy"
          />
        </Field>

        <Field label="Institución">
          <div className="grid grid-cols-3 gap-2">
            {INSTITUCIONES.map((i) => (
              <button
                key={i}
                type="button"
                onClick={() => setInstitucion(i)}
                className={`tap h-11 rounded-xl border text-[13.5px] font-medium ${
                  institucion === i
                    ? 'border-navy bg-navy-soft text-navy'
                    : 'border-line bg-white text-ink/60'
                }`}
              >
                {i}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Programa (opcional)">
          <input
            value={programa}
            onChange={(e) => setPrograma(e.target.value)}
            placeholder="Licenciatura en Pedagogía"
            className="h-12 w-full rounded-xl border border-line bg-white px-4 text-[15px] outline-none placeholder:text-ink/30 focus:border-navy"
          />
        </Field>

        <Field label="Semestre">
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
                  {semestreId === s.id && !nuevoSemestre && <span className="text-[11px]">Activo</span>}
                </button>
              ))}
            <input
              value={nuevoSemestre}
              onChange={(e) => setNuevoSemestre(e.target.value)}
              placeholder="O escribe un semestre nuevo: Ene–Jun 2027"
              className="h-11 w-full rounded-xl border border-dashed border-navy/30 bg-white px-4 text-[13.5px] outline-none placeholder:text-ink/35 focus:border-navy"
            />
          </div>
        </Field>

        <Field label="¿Cómo llenas tus listados?">
          <div className="space-y-2">
            {OPCIONES.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => setLlenado(o.id)}
                className={`tap w-full rounded-xl border p-3.5 text-left ${
                  llenado === o.id ? 'border-navy bg-navy-soft' : 'border-line bg-white'
                }`}
              >
                <p className="font-heading text-[14px] font-semibold text-ink">{o.titulo}</p>
                <p className="mt-0.5 text-[12px] leading-snug text-ink/50">{o.detalle}</p>
              </button>
            ))}
          </div>
        </Field>

        {llenado === 'copiar' && (
          <Field label="Materia de origen">
            {datos.materias.length === 0 ? (
              <p className="text-[12.5px] text-ink/50">Todavía no tienes otras materias.</p>
            ) : (
              <select
                value={origenId}
                onChange={(e) => setOrigenId(e.target.value)}
                className="h-12 w-full rounded-xl border border-line bg-white px-3 text-[14px] outline-none focus:border-navy"
              >
                <option value="">Elige una materia</option>
                {datos.materias.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nombre}
                  </option>
                ))}
              </select>
            )}
          </Field>
        )}

        {error && <p className="text-[12.5px] font-medium text-destructive">{error}</p>}
      </div>
    </AppShell>
  );
}