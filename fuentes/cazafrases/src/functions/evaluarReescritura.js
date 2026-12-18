// Califica una reescritura con la IA (Gemini) a través del servicio de Apps Script
// (apps-script/cazafrases). La clave de Gemini vive solo en ese servicio, nunca en
// el sitio. Al servicio no se le manda el nombre del alumno.
//
// Si no hay servicio configurado o la IA no responde (por ejemplo, porque se
// alcanzó el límite gratuito), lanza SinIA y el juego pasa a la autoevaluación.
import { URL_IA } from '@/config';

export class SinIA extends Error {}

export async function evaluarReescritura({ frase_original, texto_reescrito, categoria, por_que, alternativa }) {
  if (!URL_IA) throw new SinIA('No hay servicio de IA configurado.');
  let respuesta;
  try {
    respuesta = await fetch(URL_IA, {
      method: 'POST',
      // text/plain evita la consulta previa (CORS) que Apps Script no contesta.
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ accion: 'evaluar', frase_original, texto_reescrito, categoria, por_que, alternativa }),
    });
  } catch {
    throw new SinIA('No se pudo conectar con la IA.');
  }
  const datos = await respuesta.json().catch(() => null);
  if (!datos || !datos.ok) throw new SinIA(datos?.error || 'La IA no respondió.');
  return { data: { resultado: datos.resultado, retroalimentacion: datos.retroalimentacion } };
}
