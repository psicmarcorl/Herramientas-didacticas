import { useCallback, useEffect, useState } from 'react';
import { api } from '@/api/client';

export function useEvaluacionMateria(materiaId, actividadId) {
  const [datos, setDatos] = useState(null);

  const cargar = useCallback(async () => {
    const [materia, grupos, equipos, alumnos, actividades, evaluaciones, semestres] = await Promise.all([
      api.entities.Materia.get(materiaId),
      api.entities.Grupo.filter({ materia_id: materiaId }),
      api.entities.Equipo.list(),
      api.entities.Alumno.list(),
      api.entities.Actividad.filter({ materia_id: materiaId }, { sort: '-updated_date' }).then(
        (p) => p.items || []
      ),
      api.entities.Evaluacion.filter({}, { sort: '-updated_date', limit: 500 }).then((p) => p.items || []),
      api.entities.Semestre.list(),
    ]);

    const disponibles = actividades.filter((a) => a.estado !== 'borrador');
    const actividad =
      disponibles.find((a) => a.id === actividadId) ||
      disponibles.find((a) => a.estado === 'en_curso') ||
      disponibles[0] ||
      null;
    const semestre = semestres.find((s) => s.id === materia.semestre_id) || null;

    setDatos({
      materia,
      grupos,
      equipos,
      alumnos,
      actividades,
      actividad,
      evaluaciones,
      soloLectura: !!semestre?.archivado,
    });
  }, [materiaId, actividadId]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  return { datos, recargar: cargar };
}