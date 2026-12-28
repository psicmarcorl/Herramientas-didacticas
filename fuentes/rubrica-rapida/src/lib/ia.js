// Asistente de IA con la API de Gemini (Google), llamada desde el navegador.
//
// La clave es de la persona usuaria: la crea gratis en Google AI Studio y la pega
// en Ajustes. Se guarda en su documento rr_ajustes/{uid} de Firestore, que solo su
// cuenta puede leer (ver firestore.rules), y nunca va en el código del sitio.
//
// En el plan gratuito, Google puede usar lo que se le envía para mejorar sus
// productos. Por eso a la IA nunca se le mandan nombres de alumnos.

import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, uidActual } from '@/api/client';

const API = 'https://generativelanguage.googleapis.com/v1beta';

/**
 * Interruptor de la IA. En false la app funciona sin IA: las rúbricas se escriben a mano
 * y se ocultan los botones de IA y Ajustes. Para volver a usar Gemini, cámbialo a true.
 */
export const IA_ACTIVA = false;

/** Modelos con plan gratuito, en orden de preferencia (se prueba el siguiente si uno falla). */
export const MODELOS_PREFERIDOS = [
  'gemini-3.5-flash',
  'gemini-3.8-flash',
  'gemini-3.6-flash',
  'gemini-3-flash-preview',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
];

let cache = null;

const refAjustes = () => doc(db, 'rr_ajustes', uidActual());

export async function leerAjustesIA() {
  if (cache && cache.uid === uidActual()) return cache.datos;
  const snap = await getDoc(refAjustes());
  const datos = snap.exists() ? snap.data() : {};
  cache = { uid: uidActual(), datos };
  return datos;
}

export async function guardarAjustesIA({ gemini_clave, gemini_modelo }) {
  const datos = {
    gemini_clave: String(gemini_clave || '').trim(),
    gemini_modelo: String(gemini_modelo || '').trim(),
    created_by_id: uidActual(),
    updated_date: new Date().toISOString(),
  };
  await setDoc(refAjustes(), datos);
  cache = { uid: uidActual(), datos };
  return datos;
}

export class ErrorIA extends Error {
  constructor(mensaje, { status, sinClave, modeloNoDisponible } = {}) {
    super(mensaje);
    this.status = status;
    this.sinClave = !!sinClave;
    this.modeloNoDisponible = !!modeloNoDisponible;
  }
}

/** Mensajes claros según lo que responda Google. */
function errorDesdeRespuesta(status, cuerpo) {
  const detalle = cuerpo?.error?.message || '';
  if (status === 400 && /API key not valid|API_KEY_INVALID/i.test(detalle)) {
    return new ErrorIA('La clave de Gemini no es válida. Revísala en Ajustes.', { status, sinClave: true });
  }
  if (status === 403 && (!detalle || /API key|API_KEY|unregistered callers|referer|blocked/i.test(detalle))) {
    return new ErrorIA(
      `Google rechazó la clave de Gemini. Revisa en Ajustes que esté bien copiada.${detalle ? ` (${detalle})` : ''}`,
      { status, sinClave: true },
    );
  }
  if (status === 403) {
    // El modelo no está disponible para esta clave (p. ej., no entra en el plan gratuito).
    return new ErrorIA(`Gemini no permitió usar ese modelo: ${detalle}`, { status, modeloNoDisponible: true });
  }
  if (status === 429) {
    return new ErrorIA('Se alcanzó el límite gratuito de Gemini por ahora. Intenta en unos minutos o mañana.', {
      status,
    });
  }
  return new ErrorIA(detalle || `Gemini respondió con un error (${status}).`, { status });
}

/** Lista los modelos que la clave puede usar para generar texto. */
export async function modelosDisponibles(clave) {
  const respuesta = await fetch(`${API}/models?pageSize=200`, {
    headers: { 'x-goog-api-key': clave },
  });
  const cuerpo = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) throw errorDesdeRespuesta(respuesta.status, cuerpo);
  return (cuerpo.models || [])
    .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map((m) => String(m.name || '').replace(/^models\//, ''))
    .filter((n) => /gemini/i.test(n) && /flash/i.test(n) && !/image|tts|audio|live|embedding/i.test(n));
}

/** Saca el JSON aunque el modelo lo envuelva en ```json ... ```. */
function extraerJSON(texto) {
  const limpio = String(texto || '')
    .replace(/^\s*```(?:json)?/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  try {
    return JSON.parse(limpio);
  } catch {
    const inicio = limpio.search(/[[{]/);
    const fin = Math.max(limpio.lastIndexOf('}'), limpio.lastIndexOf(']'));
    if (inicio >= 0 && fin > inicio) return JSON.parse(limpio.slice(inicio, fin + 1));
    throw new ErrorIA('La IA no devolvió un resultado válido. Intenta de nuevo.');
  }
}

async function generar(modelo, clave, cuerpo) {
  const respuesta = await fetch(`${API}/models/${encodeURIComponent(modelo)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': clave },
    body: JSON.stringify(cuerpo),
  });
  const datos = await respuesta.json().catch(() => ({}));
  return { ok: respuesta.ok, status: respuesta.status, datos };
}

const textoDe = (datos) =>
  (datos?.candidates?.[0]?.content?.parts || [])
    .map((p) => p.text || '')
    .join('')
    .trim();

/**
 * Pide texto (o JSON, si se da un esquema) a Gemini. Prueba el modelo elegido en
 * Ajustes y, si no existe o agotó su cupo gratuito, los siguientes de la lista.
 */
export async function invocarIA({ prompt, esquema }) {
  const { gemini_clave: clave, gemini_modelo: elegido } = await leerAjustesIA();
  if (!clave) {
    throw new ErrorIA('Falta tu clave de Gemini. Pégala en Ajustes para usar la IA.', { sinClave: true });
  }

  const modelos = [...new Set([elegido, ...MODELOS_PREFERIDOS].filter(Boolean))];
  const textoPrompt = esquema
    ? `${prompt}\n\nResponde únicamente con un objeto JSON válido que siga este esquema JSON, sin texto adicional:\n${JSON.stringify(esquema)}`
    : prompt;

  let ultimoError = null;
  for (const modelo of modelos) {
    const base = { contents: [{ role: 'user', parts: [{ text: textoPrompt }] }] };
    let r = esquema
      ? await generar(modelo, clave, {
          ...base,
          generationConfig: { responseFormat: { text: { mimeType: 'application/json', schema: esquema } } },
        })
      : await generar(modelo, clave, base);

    // Si esta versión de la API no reconoce el formato de salida, se pide sin él.
    if (esquema && r.status === 400 && !/API key/i.test(r.datos?.error?.message || '')) {
      r = await generar(modelo, clave, base);
    }

    if (r.ok) {
      const texto = textoDe(r.datos);
      if (!texto) {
        ultimoError = new ErrorIA('La IA no devolvió contenido. Intenta de nuevo.');
        continue;
      }
      return esquema ? extraerJSON(texto) : texto;
    }

    ultimoError = errorDesdeRespuesta(r.status, r.datos);
    // Clave mala: no tiene caso probar otros modelos.
    if (ultimoError.sinClave) throw ultimoError;
    // Modelo inexistente (404), sin cupo (429) o no permitido para esta clave: probar el siguiente.
    if (r.status !== 404 && r.status !== 429 && !ultimoError.modeloNoDisponible) throw ultimoError;
  }
  throw ultimoError || new ErrorIA('No se pudo usar la IA.');
}
