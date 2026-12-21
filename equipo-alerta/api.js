// Única puerta al servidor: la app web de Apps Script.
// Se envía como text/plain para que el navegador no haga la consulta previa de CORS.
import { APPS_SCRIPT_URL } from './config.js';

export const conectada = () => /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(APPS_SCRIPT_URL.trim());

export class ErrorServidor extends Error {
  constructor(mensaje, status) {
    super(mensaje);
    this.status = status || 0;
  }
}

export async function llamar(accion, datos = {}) {
  if (!conectada()) {
    throw new ErrorServidor('La app todavía no está conectada con Apps Script. Revisa el archivo alerta/config.js.', 503);
  }
  let respuesta;
  try {
    respuesta = await fetch(APPS_SCRIPT_URL.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ accion, ...datos }),
      redirect: 'follow',
    });
  } catch {
    throw new ErrorServidor('No hay conexión con el servidor. Revisa tu internet e intenta de nuevo.', 0);
  }
  let json;
  try {
    json = await respuesta.json();
  } catch {
    throw new ErrorServidor('El servidor respondió algo inesperado. Intenta de nuevo en un momento.', respuesta.status);
  }
  if (!json || json.ok !== true) {
    throw new ErrorServidor((json && json.error) || 'Ocurrió un error en el servidor.', json && json.status);
  }
  return json;
}
