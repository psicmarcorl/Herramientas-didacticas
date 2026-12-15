// Piezas compartidas por las páginas de la alerta (sin librerías).

export function h(etiqueta, props = {}, ...hijos) {
  const el = document.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(props || {})) {
    if (valor === null || valor === undefined || valor === false) continue;
    if (clave === 'class') el.className = valor;
    else if (clave === 'html') el.innerHTML = valor; // solo para íconos fijos de este archivo
    else if (clave.startsWith('on') && typeof valor === 'function') el.addEventListener(clave.slice(2).toLowerCase(), valor);
    else if (clave in el && typeof valor !== 'string') el[clave] = valor;
    else el.setAttribute(clave, valor === true ? '' : valor);
  }
  for (const hijo of hijos.flat(Infinity)) {
    if (hijo === null || hijo === undefined || hijo === false) continue;
    el.append(hijo instanceof Node ? hijo : document.createTextNode(String(hijo)));
  }
  return el;
}

const trazo = (d, extra = '') =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;

export const ICONOS = {
  escudo: trazo('<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M12 8v4"/><path d="M12 16h.01"/>', 'stroke-width="1.75"'),
  telefono: trazo('<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>'),
  ok: trazo('<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>'),
  reloj: trazo('<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>'),
  lugar: trazo('<path d="M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>'),
  persona: trazo('<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>'),
  candado: trazo('<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'),
  campana: trazo('<path d="M10.27 21a2 2 0 0 0 3.46 0"/><path d="M3.26 15.33A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.67C19.41 13.96 18 12.5 18 8A6 6 0 0 0 6 8c0 4.5-1.41 5.96-2.74 7.33"/>'),
  flecha: trazo('<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>'),
  nota: trazo('<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 13H8"/><path d="M16 17H8"/>'),
};

export const icono = (nombre) => h('span', { html: ICONOS[nombre], style: 'display:contents' });

export function encabezado(compacto = false) {
  return h('header', { class: 'encabezado' + (compacto ? ' compacto' : '') },
    h('div', { class: 'dentro' },
      h('div', { class: 'escudo', 'aria-hidden': 'true', html: ICONOS.escudo }),
      h('div', {},
        h('p', { class: 'u' }, 'Universidad Pedagógica Nacional'),
        h('p', { class: 'unidad' }, 'Unidad 112 Celaya'),
        h('p', { class: 'depto' }, 'Departamento Psicopedagógico'))));
}

export const LINEAS = [
  { nombre: 'Línea de la Vida', numero: '800 911 2000', tel: '8009112000', detalle: 'Gratuita, 24 horas' },
  { nombre: 'SAPTEL', numero: '55 5259 8121', tel: '5552598121', detalle: 'Intervención en crisis por teléfono, 24 horas' },
  { nombre: 'Emergencias', numero: '911', tel: '911', detalle: 'Si estás en peligro inmediato' },
];

export function lineasApoyo(titulo = 'Líneas de apoyo') {
  return h('section', { class: 'lineas', 'aria-label': titulo },
    h('h2', {}, titulo),
    h('ul', {}, LINEAS.map((l) =>
      h('li', {}, h('a', { href: 'tel:' + l.tel },
        h('span', { class: 'tel', html: ICONOS.telefono }),
        h('span', {},
          h('strong', {}, l.nombre + ': ', h('span', { style: 'white-space:nowrap' }, l.numero)),
          h('span', { class: 'det' }, l.detalle)))))));
}

export const girando = () => h('span', { class: 'girando', 'aria-hidden': 'true' });

export function pantallaCargando(contenedor) {
  contenedor.replaceChildren(h('div', { class: 'cargando-pagina', role: 'status' }, girando(), h('span', { class: 'sr' }, 'Cargando…')));
}

export function avisoSinConectar() {
  return h('p', { class: 'error' },
    'Esta página todavía no está conectada con su servidor (Apps Script). ',
    'Si eres del equipo del Departamento, sigue la guía de configuración.');
}

// ── Fechas (siempre en hora del centro de México) ──
const ZONA = 'America/Mexico_City';
export const fechaHora = (iso) => (iso ? new Date(iso).toLocaleString('es-MX', { timeZone: ZONA, dateStyle: 'medium', timeStyle: 'short' }) : '');
export const soloFecha = (iso) => (iso ? new Date(iso).toLocaleDateString('es-MX', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' }) : '');
export const soloHora = (iso) => (iso ? new Date(iso).toLocaleTimeString('es-MX', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hour12: false }) : '');
export const claveMes = (iso) => {
  const partes = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit' }).formatToParts(new Date(iso));
  return partes.find((p) => p.type === 'year').value + '-' + partes.find((p) => p.type === 'month').value;
};
export function hace(iso) {
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (min < 1) return 'hace un momento';
  if (min < 60) return `hace ${min} min`;
  const horas = Math.floor(min / 60);
  if (horas < 24) return `hace ${horas} h ${min % 60} min`;
  const dias = Math.floor(horas / 24);
  return dias === 1 ? 'hace 1 día' : `hace ${dias} días`;
}

export const sinAcentos = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

// sessionStorage puede estar bloqueado (modo privado): se ignora el error.
export const guardado = {
  leer(clave) { try { return window.sessionStorage.getItem(clave) || ''; } catch { return ''; } },
  poner(clave, valor) { try { if (valor) window.sessionStorage.setItem(clave, valor); else window.sessionStorage.removeItem(clave); } catch { /* sin almacenamiento */ } },
};
