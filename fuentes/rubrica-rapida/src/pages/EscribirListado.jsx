import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Users } from 'lucide-react';
import { api } from '@/api/client';
import AppShell from '@/components/AppShell';
import BottomBar from '@/components/BottomBar';
import ScreenHeader from '@/components/ScreenHeader';
import Field from '@/components/forms/Field';

const normalizar = (t) => String(t || '').replace(/\s+/g, ' ').trim();
const clave = (t) => normalizar(t).toLowerCase();

const parsear = (texto) => {
  const filas = [];
  texto.split(/\r?\n/).forEach((linea) => {
    const limpia = linea.trim();
    if (!limpia) return;
    const corte = limpia.match(/^(.*?)\s*;\s*(\d+)\s*$/);
    const nombre = normalizar(corte ? corte[1] : limpia);
    if (!nombre) return;
    const numero = corte ? Number(corte[2]) : null;
    filas.push({ nombre, equipo: Number.isFinite(numero) && numero > 0 ? numero : null });
  });
  return filas.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
};

export default function EscribirListado() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [materias, setMaterias] = useState(null);
  const [materiaId, setMateriaId] = useState(id);
  const [grupo, setGrupo] = useState(params.get('grupo') || '');
  const [texto, setTexto] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.entities.Materia.list().then((lista) => {
      setMaterias(lista);
      if (!lista.some((m) => m.id === id) && lista.length > 0) setMateriaId(lista[0].id);
    });
  }, [id]);

  const filas = useMemo(() => parsear(texto), [texto]);

  const repetidos = useMemo(() => {
    const conteo = {};
    filas.forEach((f) => {
      const k = clave(f.nombre);
      conteo[k] = (conteo[k] || 0) + 1;
    });
    return filas.filter((f) => conteo[clave(f.nombre)] > 1).map((f) => f.nombre);
  }, [filas]);

  const nombreGrupo = normalizar(grupo);

  const guardar = async () => {
    setError('');
    if (!materiaId) {
      setError('Elige una materia.');
      return;
    }
    if (!nombreGrupo) {
      setError('Escribe el nombre del grupo.');
      return;
    }
    if (filas.length === 0) return;
    setGuardando(true);
    try {
      const [grupos, equipos, alumnos] = await Promise.all([
        api.entities.Grupo.filter({ materia_id: materiaId }),
        api.entities.Equipo.list(),
        api.entities.Alumno.list(),
      ]);

      let grupoId = grupos.find((g) => clave(g.nombre) === clave(nombreGrupo))?.id;
      if (!grupoId) {
        const creado = await api.entities.Grupo.create({ materia_id: materiaId, nombre: nombreGrupo });
        grupoId = creado.id;
      }

      const porNombre = {};
      alumnos
        .filter((a) => a.grupo_id === grupoId)
        .forEach((a) => {
          porNombre[clave(a.nombre)] = a;
        });
      const equiposClave = new Set(equipos.map((e) => `${e.grupo_id}|${e.numero}`));

      const nuevosEquipos = [];
      const nuevosAlumnos = [];

      for (const fila of filas) {
        if (fila.equipo && !equiposClave.has(`${grupoId}|${fila.equipo}`)) {
          equiposClave.add(`${grupoId}|${fila.equipo}`);
          nuevosEquipos.push({ grupo_id: grupoId, numero: fila.equipo });
        }
        const existente = porNombre[clave(fila.nombre)];
        if (existente) {
          if ((existente.equipo_numero || null) !== (fila.equipo || null)) {
            await api.entities.Alumno.update(existente.id, { equipo_numero: fila.equipo });
          }
        } else {
          nuevosAlumnos.push({ grupo_id: grupoId, nombre: fila.nombre, equipo_numero: fila.equipo });
        }
      }

      if (nuevosEquipos.length > 0) await api.entities.Equipo.bulkCreate(nuevosEquipos);
      if (nuevosAlumnos.length > 0) await api.entities.Alumno.bulkCreate(nuevosAlumnos);

      navigate(`/materia/${materiaId}`);
    } catch (e) {
      setError(e.message || 'No pudimos guardar el listado.');
      setGuardando(false);
    }
  };

  if (!materias) {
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
          <button
            type="button"
            onClick={guardar}
            disabled={filas.length === 0 || guardando || !nombreGrupo}
            className="tap flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-navy px-4 font-heading text-[14.5px] font-semibold text-white disabled:opacity-40"
          >
            <span className="truncate">
              {guardando
                ? 'Guardando…'
                : filas.length
                  ? `Guardar ${filas.length} ${filas.length === 1 ? 'alumno' : 'alumnos'}${
                      nombreGrupo ? ` en ${nombreGrupo}` : ''
                    }`
                  : 'Guardar alumnos'}
            </span>
          </button>
        </BottomBar>
      }
    >
      <ScreenHeader
        title="Escribir lista de alumnos"
        subtitle="Un alumno por línea de texto"
        backTo={`/materia/${materiaId}`}
      />

      <div className="space-y-4 px-4 pt-1">
        <Field label="Grupo">
          <input
            value={grupo}
            onChange={(e) => setGrupo(e.target.value)}
            placeholder="3.º B"
            className="h-12 w-full rounded-xl border border-line bg-white px-4 text-[15px] outline-none placeholder:text-ink/30 focus:border-navy"
          />
        </Field>

        <Field label="Materia">
          {materias.length === 0 ? (
            <p className="text-[12.5px] text-ink/50">Todavía no tienes materias.</p>
          ) : (
            <select
              value={materiaId}
              onChange={(e) => setMateriaId(e.target.value)}
              className="h-12 w-full rounded-xl border border-line bg-white px-3 text-[14px] outline-none focus:border-navy"
            >
              {materias.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nombre}
                </option>
              ))}
            </select>
          )}
        </Field>

        <Field
          label="Un alumno por línea"
          hint='Formato sugerido "Apellidos, Nombre". Si la línea termina en "; 2" se asigna al equipo 2.'
        >
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder={'Cano Vega, Iván\nHernández Ruiz, Ana; 2\nLópez Mena, Diego'}
            className="min-h-[168px] w-full resize-y rounded-xl border border-line bg-white p-4 text-[14px] leading-relaxed outline-none placeholder:text-ink/25 focus:border-navy"
          />
        </Field>

        {error && (
          <p className="rounded-xl bg-destructive/10 px-3 py-2.5 text-[12.5px] font-medium text-destructive">
            {error}
          </p>
        )}

        {repetidos.length > 0 && (
          <div className="flex items-start gap-2 rounded-xl bg-gold-soft px-3.5 py-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-gold-deep" strokeWidth={2} />
            <p className="text-[12px] leading-relaxed text-ink/70">
              Hay nombres repetidos: {repetidos.join(', ')}. Se guardará uno solo de cada uno.
            </p>
          </div>
        )}

        {filas.length > 0 && (
          <div className="overflow-hidden rounded-2xl border border-line bg-white">
            <div className="flex items-center justify-between border-b border-line bg-canvas px-3.5 py-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink/45">
                Vista previa
              </span>
              <span className="text-[12px] font-semibold text-navy">
                {filas.length} {filas.length === 1 ? 'alumno' : 'alumnos'}
              </span>
            </div>
            <div className="max-h-[34vh] overflow-y-auto">
              {filas.map((f, i) => (
                <div
                  key={`${f.nombre}-${i}`}
                  className="flex items-center gap-2 border-b border-line/60 px-3.5 py-2 last:border-0"
                >
                  <Users className="h-3.5 w-3.5 shrink-0 text-ink/25" strokeWidth={1.75} />
                  <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-ink">{f.nombre}</span>
                  {f.equipo && (
                    <span className="rounded-full bg-navy-soft px-2 py-0.5 text-[11px] font-semibold text-navy">
                      Equipo {f.equipo}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}