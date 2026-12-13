// Las tres funciones de servidor que tenía la app en Base44, ahora en el navegador
// (GitHub Pages no tiene servidor):
//   asistenteRubrica → Gemini (src/lib/ia.js)
//   exportarExcel    → SheetJS
//   extraerListado   → SheetJS (antes usaba la IA de Base44 para leer el Excel)

import * as XLSX from 'xlsx';
import { invocarIA } from '@/lib/ia';
import { filasDeListado } from '@/lib/csv';

// Se importa al usarse para evitar una dependencia circular con client.js.
const entidades = async () => (await import('@/api/client')).api.entities;

// ───────────────────────── asistenteRubrica ─────────────────────────

const ETIQUETAS = {
  6: 'Sobresaliente',
  5: 'Destacado',
  4: 'Excelente',
  3: 'Bueno',
  2: 'Regular',
  1: 'Insuficiente',
};

const VALORES_POR_CANTIDAD = {
  2: [4, 1],
  3: [4, 3, 2],
  4: [4, 3, 2, 1],
  5: [5, 4, 3, 2, 1],
  6: [6, 5, 4, 3, 2, 1],
};

function nivelesPedidos(numNiveles) {
  const n = Math.min(6, Math.max(2, Math.round(Number(numNiveles) || 4)));
  return VALORES_POR_CANTIDAD[n].map((v) => ({ valor: String(v), etiqueta: ETIQUETAS[v] }));
}

function escalaPedida(escala) {
  return Math.min(1000, Math.max(1, Math.round(Number(escala) || 10)));
}

function esquemaNiveles(valores) {
  const properties = {};
  valores.forEach((v) => {
    properties[v] = { type: 'string' };
  });
  return { type: 'object', properties, required: valores };
}

function limpiarTexto(texto, max) {
  return String(texto || '').slice(0, max).trim();
}

/** Los niveles pueden venir como objeto { "4": "..." } o como lista; se normalizan. */
function nivelesComoObjeto(niveles, valores) {
  const salida = {};
  if (Array.isArray(niveles)) {
    niveles.forEach((n, i) => {
      const clave = String(n?.valor ?? n?.nivel ?? valores[i] ?? '');
      if (clave) salida[clave] = limpiarTexto(n?.descriptor ?? n?.texto ?? n, 600);
    });
  } else if (niveles && typeof niveles === 'object') {
    Object.entries(niveles).forEach(([k, v]) => {
      salida[String(k)] = limpiarTexto(v, 600);
    });
  }
  valores.forEach((v) => {
    if (!(v in salida)) salida[v] = '';
  });
  return salida;
}

async function asistenteRubrica(body) {
  const mode = body.mode;

  if (mode === 'observacion') {
    // No se manda el nombre del alumno a la IA: el comentario va en segunda persona.
    const actividad = limpiarTexto(body.actividad, 160) || 'la actividad';
    const escala = escalaPedida(body.escala);
    const calificacion = Number(body.calificacion) || 0;
    const criterios = Array.isArray(body.criterios) ? body.criterios.slice(0, 8) : [];
    const detalle = criterios
      .map((c) => `- ${limpiarTexto(c.nombre, 120)} (peso ${Number(c.peso) || 0}%): ${limpiarTexto(c.etiqueta, 40)}`)
      .join('\n');

    const prompt = `Eres un docente universitario en México que escribe retroalimentación breve y amable para sus estudiantes.

Actividad: ${actividad}
Escala de calificación: 0 a ${escala}. Calificación obtenida: ${calificacion}.
Niveles alcanzados por criterio:
${detalle || '(sin criterios registrados)'}

Escribe un comentario de retroalimentación de 55 a 90 palabras, en español de México, en segunda persona ("tu trabajo", "lograste"), tono respetuoso y motivador, sin emojis, sin viñetas y sin nombres propios.
Menciona un logro concreto, una oportunidad de mejora concreta y una recomendación práctica para la siguiente entrega. Devuelve solo el texto del comentario.`;

    const texto = await invocarIA({ prompt });
    return { texto: typeof texto === 'string' ? texto.trim() : '' };
  }

  if (mode === 'reescribir') {
    const actividad = limpiarTexto(body.actividad, 160) || 'la actividad';
    const criterio = body.criterio || {};
    const niveles = nivelesPedidos(body.numNiveles);
    const valores = niveles.map((n) => n.valor);

    const prompt = `Reescribe un criterio de rúbrica para evaluación universitaria en México.

Actividad evaluada: ${actividad}
Criterio actual: ${limpiarTexto(criterio.nombre, 160)}
Descripción actual: ${limpiarTexto(criterio.descripcion, 500)}
Peso sugerido: ${Number(criterio.peso) || 0}%

Devuelve el criterio con nombre breve (máximo 6 palabras), una descripción de 20 a 40 palabras redactada con claridad para estudiantes universitarios (sin tecnicismos innecesarios), y un descriptor observable y concreto para cada nivel: ${niveles
      .map((n) => `${n.valor} (${n.etiqueta})`)
      .join(', ')}.
En "niveles" usa como claves exactamente estos valores: ${valores.join(', ')}.
El descriptor de cada nivel debe describir qué hace el estudiante en ese nivel, no la calidad en abstracto. No cambies el peso. Español de México, sin emojis.`;

    const resultado = await invocarIA({
      prompt,
      esquema: {
        type: 'object',
        properties: {
          nombre: { type: 'string' },
          descripcion: { type: 'string' },
          niveles: esquemaNiveles(valores),
        },
        required: ['nombre', 'descripcion', 'niveles'],
      },
    });

    return {
      criterio: {
        nombre: limpiarTexto(resultado?.nombre, 160),
        descripcion: limpiarTexto(resultado?.descripcion, 800),
        niveles: nivelesComoObjeto(resultado?.niveles, valores),
      },
    };
  }

  const actividadTexto = limpiarTexto(body.actividad, 600);
  if (!actividadTexto) return { error: 'Falta describir qué se va a evaluar' };

  const numCriterios = Math.min(6, Math.max(1, Math.round(Number(body.numCriterios) || 4)));
  const niveles = nivelesPedidos(body.numNiveles);
  const valores = niveles.map((n) => n.valor);
  const escala = escalaPedida(body.escala);
  const modalidad = body.modalidad === 'equipo' ? 'por equipo' : 'por alumno';
  const indicaciones = limpiarTexto(body.indicaciones, 600);
  const contexto = limpiarTexto(body.contexto, 200);

  const prompt = `Diseña una rúbrica de evaluación para educación superior en México.

Qué se evalúa: ${actividadTexto}
${contexto ? `Contexto del curso: ${contexto}\n` : ''}Se evalúa ${modalidad}.
Escala de calificación: 0 a ${escala}.
Número de criterios: exactamente ${numCriterios}.
Niveles de desempeño (usar estos valores como claves en "niveles"): ${niveles
    .map((n) => `${n.valor} = ${n.etiqueta}`)
    .join(', ')}.
${indicaciones ? `Indicaciones adicionales del docente: ${indicaciones}\n` : ''}
Requisitos:
- Los pesos deben ser números enteros y sumar exactamente 100.
- Cada criterio: nombre breve (máximo 6 palabras), descripción de 20 a 40 palabras explicando qué se observa.
- Un descriptor por nivel, de 12 a 30 palabras, observables y concretos ("identifica...", "argumenta...", "presenta..."), con redacción clara para estudiantes universitarios.
- Cubre dimensiones distintas y no repitas criterios.
- Español de México, sin emojis, sin adjetivos vacíos.`;

  const resultado = await invocarIA({
    prompt,
    esquema: {
      type: 'object',
      properties: {
        criterios: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              nombre: { type: 'string' },
              descripcion: { type: 'string' },
              peso: { type: 'number' },
              niveles: esquemaNiveles(valores),
            },
            required: ['nombre', 'descripcion', 'peso', 'niveles'],
          },
        },
      },
      required: ['criterios'],
    },
  });

  const lista = Array.isArray(resultado) ? resultado : resultado?.criterios || [];
  const criterios = lista.slice(0, 6).map((c, i) => ({
    id: `c${Date.now().toString(36)}${i}`,
    nombre: limpiarTexto(c.nombre, 160),
    descripcion: limpiarTexto(c.descripcion, 800),
    peso: Math.max(0, Math.round(Number(c.peso) || 0)),
    niveles: nivelesComoObjeto(c.niveles, valores),
  }));

  if (criterios.length === 0) return { error: 'No se pudieron generar criterios' };

  const suma = criterios.reduce((t, c) => t + c.peso, 0);
  if (suma !== 100) {
    const factor = 100 / (suma || 1);
    let acumulado = 0;
    criterios.forEach((c, i) => {
      if (i === criterios.length - 1) {
        c.peso = Math.max(0, 100 - acumulado);
      } else {
        c.peso = suma ? Math.round(c.peso * factor) : Math.floor(100 / criterios.length);
        acumulado += c.peso;
      }
    });
  }

  return { criterios };
}

// ───────────────────────── exportarExcel ─────────────────────────

function nombreArchivo(texto) {
  return String(texto || 'Listado')
    .replace(/[\\/:*?"<>|]/g, '-')
    .slice(0, 90)
    .trim();
}

async function exportarExcel(body) {
  const api = await entidades();
  const materiaId = String(body.materia_id || '').trim();
  if (!materiaId) return { error: 'Falta la materia' };

  const materia = await api.Materia.get(materiaId);
  const gruposTodos = await api.Grupo.filter({ materia_id: materiaId });
  const grupoId = body.grupo_id ? String(body.grupo_id) : null;
  const grupos = grupoId ? gruposTodos.filter((g) => g.id === grupoId) : gruposTodos;
  if (grupoId && grupos.length === 0) return { error: 'Grupo no encontrado' };

  const grupoIds = grupos.map((g) => g.id);
  const actividades = await api.Actividad.filter({ materia_id: materiaId }, { sort: 'created_date' });
  const [alumnos, evaluaciones] = await Promise.all([
    grupoIds.length ? api.Alumno.filter({ grupo_id: { $in: grupoIds } }) : [],
    actividades.length ? api.Evaluacion.filter({ actividad_id: { $in: actividades.map((a) => a.id) } }) : [],
  ]);

  const notas = {};
  const porActividad = (id) => notas[id] || (notas[id] = {});
  evaluaciones
    .filter((e) => e.tipo === 'equipo')
    .forEach((e) => {
      const destino = porActividad(e.actividad_id);
      (e.integrantes || []).forEach((alumnoId) => {
        destino[alumnoId] = e.calificacion;
      });
      (e.calificaciones || []).forEach((c) => {
        if (c.alumno_id) destino[c.alumno_id] = c.calificacion;
      });
    });
  evaluaciones
    .filter((e) => e.tipo === 'alumno')
    .forEach((e) => {
      if (e.alumno_id) porActividad(e.actividad_id)[e.alumno_id] = e.calificacion;
    });

  const conGrupo = grupos.length > 1;
  const encabezado = [...(conGrupo ? ['Grupo'] : []), 'Alumno', 'Equipo', ...actividades.map((a) => a.nombre), 'Promedio'];
  const filas = [encabezado];

  grupos.forEach((grupo) => {
    alumnos
      .filter((a) => a.grupo_id === grupo.id)
      .sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es'))
      .forEach((alumno) => {
        const valores = actividades.map((actividad) => {
          const aplica = !actividad.grupo_ids?.length || actividad.grupo_ids.includes(grupo.id);
          if (!aplica) return null;
          const nota = notas[actividad.id]?.[alumno.id];
          return nota == null || Number.isNaN(Number(nota)) ? null : Number(nota);
        });
        const validos = valores.filter((v) => v != null);
        const promedio = validos.length
          ? Math.round((validos.reduce((t, v) => t + v, 0) / validos.length) * 10) / 10
          : null;
        filas.push([
          ...(conGrupo ? [grupo.nombre] : []),
          alumno.nombre,
          alumno.equipo_numero ? `Equipo ${alumno.equipo_numero}` : '',
          ...valores,
          promedio,
        ]);
      });
  });

  if (filas.length === 1) filas.push(['Sin alumnos registrados']);

  const hoja = XLSX.utils.aoa_to_sheet(filas);
  hoja['!cols'] = filas[0].map((_, i) => ({ wch: i < 2 ? 24 : 16 }));
  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, hoja, 'Listado');

  const archivo = XLSX.write(libro, { type: 'base64', bookType: 'xlsx' });
  const grupo = grupoId ? grupos[0] : null;
  const nombre = nombreArchivo(`Listado ${materia.nombre}${grupo ? ` - ${grupo.nombre}` : ''}`);
  return { archivo, nombre: `${nombre}.xlsx` };
}

// ───────────────────────── extraerListado ─────────────────────────

const normalizar = (t) =>
  String(t ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim();

/** Lee un .xlsx/.xls/.ods: busca la fila de encabezados (Grupo, Alumno/Nombre, Equipo). */
async function extraerListado({ file }) {
  if (!file) return { error: 'Falta el archivo' };
  const libro = XLSX.read(await file.arrayBuffer(), { type: 'array' });

  let filas = [];
  for (const nombreHoja of libro.SheetNames) {
    const crudas = XLSX.utils
      .sheet_to_json(libro.Sheets[nombreHoja], { header: 1, defval: '', raw: false })
      .map((f) => f.map((v) => String(v ?? '').trim()))
      .filter((f) => f.some((v) => v.length > 0));
    if (crudas.length === 0) continue;
    // Puede haber títulos arriba: se toma la primera fila que parezca encabezado.
    const idx = crudas
      .slice(0, 15)
      .findIndex((f) => f.some((v) => /^(alumno|nombre|estudiante)/.test(normalizar(v))));
    let desde = idx >= 0 ? crudas.slice(idx) : crudas;
    if (idx >= 0) {
      desde = [desde[0].map((v) => (/^estudiante/.test(normalizar(v)) ? 'Alumno' : v)), ...desde.slice(1)];
    }
    filas = filasDeListado(desde);
    if (filas.length) break;
  }

  filas = filas.slice(0, 800);
  if (filas.length === 0) {
    return { error: 'El archivo no contiene alumnos. Revisa que tenga las columnas Grupo, Alumno y Equipo.' };
  }
  return { filas };
}

export const funciones = { asistenteRubrica, exportarExcel, extraerListado };
