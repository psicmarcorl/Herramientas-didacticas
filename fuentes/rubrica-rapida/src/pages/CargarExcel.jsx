import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '@/api/client';
import AppShell from '@/components/AppShell';
import BottomBar from '@/components/BottomBar';
import GoldButton from '@/components/GoldButton';
import GhostButton from '@/components/GhostButton';
import ScreenHeader from '@/components/ScreenHeader';
import { descargarPlantilla, filasDeListado, parsearCSV } from '@/lib/csv';

const resumen = (filas) => {
  const grupos = new Set(filas.map((f) => f.grupo));
  const equipos = new Set(filas.filter((f) => f.equipo).map((f) => `${f.grupo}|${f.equipo}`));
  return { grupos: grupos.size, alumnos: filas.length, equipos: equipos.size };
};

export default function CargarExcel() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [materia, setMateria] = useState(null);
  const [filas, setFilas] = useState([]);
  const [archivo, setArchivo] = useState('');
  const [cargando, setCargando] = useState(false);
  const [importando, setImportando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.entities.Materia.get(id).then(setMateria);
  }, [id]);

  const leerArchivo = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setFilas([]);
    setArchivo(file.name);
    setCargando(true);
    try {
      if (/\.csv$/i.test(file.name)) {
        const texto = await file.text();
        setFilas(filasDeListado(parsearCSV(texto)));
      } else {
        const respuesta = await api.functions.invoke('extraerListado', { file });
        if (respuesta.data?.error) throw new Error(respuesta.data.error);
        setFilas(respuesta.data?.filas || []);
      }
    } catch (err) {
      setError(err.message || 'No pudimos leer el archivo.');
    } finally {
      setCargando(false);
    }
  };

  const importar = async () => {
    if (filas.length === 0) return;
    setImportando(true);
    setError('');
    try {
      const [grupos, equipos, alumnos] = await Promise.all([
        api.entities.Grupo.filter({ materia_id: id }),
        api.entities.Equipo.list(),
        api.entities.Alumno.list(),
      ]);
      const gruposPorNombre = {};
      grupos.forEach((g) => {
        gruposPorNombre[g.nombre.trim().toLowerCase()] = g.id;
      });
      const alumnosPorClave = {};
      alumnos.forEach((a) => {
        alumnosPorClave[`${a.grupo_id}|${a.nombre.trim().toLowerCase()}`] = a;
      });
      const equiposClave = new Set(equipos.map((e) => `${e.grupo_id}|${e.numero}`));

      const nuevosAlumnos = [];
      const equiposNuevos = [];

      for (const fila of filas) {
        const claveGrupo = fila.grupo.trim().toLowerCase();
        let grupoId = gruposPorNombre[claveGrupo];
        if (!grupoId) {
          const creado = await api.entities.Grupo.create({ materia_id: id, nombre: fila.grupo.trim() });
          grupoId = creado.id;
          gruposPorNombre[claveGrupo] = grupoId;
        }
        const claveEquipo = `${grupoId}|${fila.equipo}`;
        if (fila.equipo && !equiposClave.has(claveEquipo)) {
          equiposNuevos.push({ grupo_id: grupoId, numero: fila.equipo });
          equiposClave.add(claveEquipo);
        }
        const claveAlumno = `${grupoId}|${fila.alumno.trim().toLowerCase()}`;
        const existente = alumnosPorClave[claveAlumno];
        if (existente) {
          if ((existente.equipo_numero || null) !== (fila.equipo || null)) {
            await api.entities.Alumno.update(existente.id, { equipo_numero: fila.equipo });
          }
        } else {
          nuevosAlumnos.push({ grupo_id: grupoId, nombre: fila.alumno.trim(), equipo_numero: fila.equipo });
        }
      }

      if (equiposNuevos.length > 0) await api.entities.Equipo.bulkCreate(equiposNuevos);
      if (nuevosAlumnos.length > 0) await api.entities.Alumno.bulkCreate(nuevosAlumnos);

      navigate(`/materia/${id}`);
    } catch (err) {
      setError(err.message || 'No pudimos importar el listado.');
      setImportando(false);
    }
  };

  const stats = resumen(filas);

  return (
    <AppShell
      bottomBar={
        <BottomBar>
          <GoldButton onClick={importar} disabled={filas.length === 0 || importando}>
            {importando ? 'Importando…' : filas.length ? `Importar ${filas.length} alumnos` : 'Importar'}
          </GoldButton>
        </BottomBar>
      }
    >
      <ScreenHeader
        title="Cargar listado"
        subtitle={materia ? materia.nombre : 'Excel o CSV'}
        backTo={materia ? `/materia/${id}` : '/'}
      />

      <div className="space-y-4 px-4 pt-1">
        <label className="tap flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-navy/30 bg-white px-4 py-8 text-center">
          <input type="file" accept=".xlsx,.xls,.csv" onChange={leerArchivo} className="hidden" />
          <p className="font-heading text-[15px] font-semibold text-ink">
            {cargando ? 'Leyendo archivo…' : 'Elegir archivo'}
          </p>
          <p className="max-w-[260px] text-[12.5px] leading-relaxed text-ink/50">
            Archivos .xlsx o .csv con las columnas Grupo, Alumno y Equipo (opcional).
          </p>
          {archivo && <p className="text-[12px] font-medium text-navy">{archivo}</p>}
        </label>

        <button
          type="button"
          onClick={descargarPlantilla}
          className="text-[12.5px] font-semibold text-navy underline-offset-4 hover:underline"
        >
          Descargar plantilla
        </button>

        <GhostButton onClick={() => navigate(`/materia/${id}/nombres`)} className="h-11">
          ¿Sin Excel? Escribe los nombres a mano
        </GhostButton>

        {error && (
          <p className="rounded-xl bg-destructive/10 px-3 py-2.5 text-[12.5px] font-medium text-destructive">
            {error}
          </p>
        )}

        {filas.length > 0 && (
          <>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Grupos', valor: stats.grupos },
                { label: 'Alumnos', valor: stats.alumnos },
                { label: 'Equipos', valor: stats.equipos },
              ].map((s) => (
                <div key={s.label} className="rounded-xl border border-line bg-white px-3 py-2.5 text-center">
                  <p className="font-heading text-[18px] font-semibold text-navy">{s.valor}</p>
                  <p className="text-[11px] uppercase tracking-[0.06em] text-ink/45">{s.label}</p>
                </div>
              ))}
            </div>

            <div className="overflow-hidden rounded-2xl border border-line bg-white">
              <div className="grid grid-cols-[1fr_1.6fr_0.7fr] gap-2 border-b border-line bg-canvas px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.04em] text-ink/45">
                <span>Grupo</span>
                <span>Alumno</span>
                <span>Equipo</span>
              </div>
              <div className="max-h-[46vh] overflow-y-auto">
                {filas.slice(0, 60).map((f, i) => (
                  <div
                    key={`${f.alumno}-${i}`}
                    className="grid grid-cols-[1fr_1.6fr_0.7fr] gap-2 border-b border-line/60 px-3 py-2 text-[12px] text-ink/75 last:border-0"
                  >
                    <span className="truncate">{f.grupo}</span>
                    <span className="truncate font-medium text-ink">{f.alumno}</span>
                    <span className="text-ink/50">{f.equipo ?? '—'}</span>
                  </div>
                ))}
              </div>
            </div>
            <p className="px-1 text-[11.5px] leading-relaxed text-ink/45">
              Si el listado ya existía, se actualiza sin borrar las evaluaciones guardadas.
            </p>
          </>
        )}
      </div>
    </AppShell>
  );
}