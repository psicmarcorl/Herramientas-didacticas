import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { IA_ACTIVA } from '@/lib/ia';
import { api } from '@/api/client';
import AppShell from '@/components/AppShell';
import BottomBar from '@/components/BottomBar';
import GoldButton from '@/components/GoldButton';
import ScreenHeader from '@/components/ScreenHeader';
import Field from '@/components/forms/Field';
import Segmented from '@/components/forms/Segmented';
import NumeroManual from '@/components/forms/NumeroManual';

const SUGERENCIAS = ['Exposición', 'Ensayo', 'Proyecto', 'Debate', 'Reporte'];

export default function RubricaIA() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [materia, setMateria] = useState(null);
  const [grupos, setGrupos] = useState([]);
  const [base, setBase] = useState(null);
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [indicaciones, setIndicaciones] = useState('');
  const [modalidad, setModalidad] = useState(params.get('modalidad') === 'equipo' ? 'equipo' : 'alumno');
  const [gruposSel, setGruposSel] = useState(
    (params.get('grupos') || '').split(',').filter(Boolean)
  );
  const [numCriterios, setNumCriterios] = useState(4);
  const [numNiveles, setNumNiveles] = useState(4);
  const [escala, setEscala] = useState(10);
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.entities.Materia.get(id),
      api.entities.Grupo.filter({ materia_id: id }),
      params.get('base') ? api.entities.Actividad.get(params.get('base')) : Promise.resolve(null),
    ]).then(([m, gs, actividadBase]) => {
      setMateria(m);
      setGrupos(gs);
      setBase(actividadBase);
      if (actividadBase) {
        setNombre(actividadBase.nombre);
        setDescripcion(actividadBase.descripcion || '');
      }
    });
  }, [id, params]);

  const crear = async (criterios) => {
    const actividad = await api.entities.Actividad.create({
      materia_id: id,
      nombre: nombre.trim() || descripcion.trim().slice(0, 60) || 'Nueva actividad',
      descripcion: descripcion.trim(),
      modalidad,
      grupo_ids: gruposSel,
      escala,
      num_niveles: numNiveles,
      estado: 'borrador',
      criterios,
      criterios_equipo: modalidad === 'ambos' ? criterios.map((c) => ({ ...c })) : [],
    });
    navigate(`/actividad/${actividad.id}/criterios`);
  };

  const generar = async () => {
    setError('');
    if (!descripcion.trim()) {
      setError('Describe qué vas a evaluar.');
      return;
    }
    setGenerando(true);
    try {
      if (base) {
        await crear((base.criterios || []).map((c, i) => ({ ...c, id: `b${Date.now().toString(36)}${i}` })));
        return;
      }
      if (!IA_ACTIVA) {
        // Sin IA: criterios en blanco con pesos iguales para llenarlos a mano.
        const n = Math.max(1, numCriterios);
        const pesos = Array.from({ length: n }, (_, i) => Math.floor(100 / n) + (i < 100 % n ? 1 : 0));
        await crear(
          pesos.map((peso, i) => ({
            id: `m${Date.now().toString(36)}${i}`,
            nombre: `Criterio ${i + 1}`,
            descripcion: '',
            peso,
            niveles: {},
          })),
        );
        return;
      }
      const respuesta = await api.functions.invoke('asistenteRubrica', {
        mode: 'criterios',
        actividad: descripcion.trim(),
        contexto: materia ? `${materia.nombre} · ${materia.institucion}` : '',
        modalidad,
        numCriterios,
        numNiveles,
        escala,
        indicaciones: indicaciones.trim(),
      });
      if (respuesta.data?.error) throw new Error(respuesta.data.error);
      await crear(respuesta.data.criterios || []);
    } catch (e) {
      setError(e.message || 'No pudimos generar los criterios.');
      setGenerando(false);
    }
  };

  if (!materia) {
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
          <GoldButton onClick={generar} disabled={generando} icon={base || !IA_ACTIVA ? undefined : Sparkles}>
            {generando
              ? 'Creando…'
              : base
                ? 'Usar esos criterios'
                : IA_ACTIVA
                  ? 'Generar criterios con IA'
                  : 'Crear rúbrica y escribir criterios'}
          </GoldButton>
        </BottomBar>
      }
    >
      <ScreenHeader title="Nueva rúbrica" subtitle={materia.nombre} backTo={`/nueva-rubrica?materia=${id}`} />

      <div className="space-y-5 px-4 pt-1">
        <Field label="¿Qué vas a evaluar?">
          <textarea
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            rows={3}
            placeholder="Exposición sobre los derechos humanos en México, con argumentación y uso de fuentes."
            className="w-full resize-none rounded-xl border border-line bg-white p-3.5 text-[14px] leading-relaxed outline-none placeholder:text-ink/30 focus:border-navy"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {SUGERENCIAS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setDescripcion((prev) => (prev ? `${prev} ${s}` : `${s}: `))}
                className="tap h-8 rounded-full border border-line bg-white px-3 text-[12px] font-medium text-ink/60"
              >
                {s}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Nombre de la actividad">
          <input
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Exposición: derechos humanos"
            className="h-12 w-full rounded-xl border border-line bg-white px-4 text-[15px] outline-none placeholder:text-ink/30 focus:border-navy"
          />
        </Field>

        <Field label="¿Cómo se evalúa?">
          <Segmented
            value={modalidad}
            onChange={setModalidad}
            options={[
              { value: 'alumno', label: 'Por alumno' },
              { value: 'equipo', label: 'Por equipo' },
              { value: 'ambos', label: 'Ambos' },
            ]}
          />
        </Field>

        {grupos.length > 0 && (
          <Field label="Grupos">
            <div className="flex flex-wrap gap-2">
              {grupos.map((g) => {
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
          </Field>
        )}

        <Field label="Número de criterios">
          <Segmented
            value={numCriterios}
            onChange={setNumCriterios}
            options={[1, 2, 3, 4, 5, 6].map((n) => ({ value: n, label: String(n) }))}
          />
        </Field>

        <Field label="Niveles de desempeño">
          <Segmented
            value={numNiveles}
            onChange={setNumNiveles}
            options={[3, 4, 5].map((n) => ({ value: n, label: `${n} niveles` }))}
          />
          <NumeroManual value={numNiveles} onChange={setNumNiveles} min={2} max={6} sufijo="niveles" />
        </Field>

        <Field label="Escala">
          <Segmented
            value={escala}
            onChange={setEscala}
            options={[
              { value: 10, label: '0–10' },
              { value: 100, label: '0–100' },
            ]}
          />
          <NumeroManual value={escala} onChange={setEscala} min={1} max={1000} sufijo="puntos" />
        </Field>

        {IA_ACTIVA && (
        <Field label="Indicaciones extra (opcional)">
          <textarea
            value={indicaciones}
            onChange={(e) => setIndicaciones(e.target.value)}
            rows={2}
            placeholder="Enfócate en la argumentación y el uso de fuentes."
            className="w-full resize-none rounded-xl border border-line bg-white p-3.5 text-[14px] leading-relaxed outline-none placeholder:text-ink/30 focus:border-navy"
          />
        </Field>
        )}

        {base && (
          <p className="rounded-xl bg-navy-soft/70 px-3.5 py-3 text-[12px] leading-relaxed text-navy">
            Se copiarán los criterios de «{base.nombre}». Podrás editarlos antes de evaluar.
          </p>
        )}

        {error && <p className="text-[12.5px] font-medium text-destructive">{error}</p>}
      </div>
    </AppShell>
  );
}