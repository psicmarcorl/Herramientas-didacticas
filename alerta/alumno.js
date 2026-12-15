// Página del alumno: botón "Necesito ayuda" (mantener 2 s) → formulario opcional → confirmación.
import { h, encabezado, lineasApoyo, ICONOS, girando, avisoSinConectar } from './comun.js';
import { llamar, conectada } from './api.js';

const CLAVE_ENVIO = 'upn112_ultima_alerta';
const ESPERA_MS = 2 * 60 * 1000;
const RADIO = 86;
const CIRCUNFERENCIA = 2 * Math.PI * RADIO;

const app = document.getElementById('app');
const principal = h('main');
app.replaceChildren(encabezado(), principal);

let estado = { servicio_disponible: true, mensaje_suspension: '' };

function leerUltimoEnvio() {
  try { return Number(window.localStorage.getItem(CLAVE_ENVIO)) || 0; } catch { return 0; }
}
function guardarUltimoEnvio() {
  try { window.localStorage.setItem(CLAVE_ENVIO, String(Date.now())); } catch { /* sin almacenamiento */ }
}
const enEspera = () => Date.now() - leerUltimoEnvio() < ESPERA_MS;

function bandaHorario() {
  return h('div', { class: 'nota' },
    h('p', {},
      h('strong', {}, 'Atención psicopedagógica:'),
      ' lunes a viernes de 7:00 a 15:00 · Edificio D, cubículo 18. Si estás en peligro inmediato, llama al ',
      h('a', { href: 'tel:911', style: 'font-weight:700' }, '911'), '.'));
}

function mostrar(...partes) {
  principal.replaceChildren(bandaHorario(), ...partes);
  window.scrollTo({ top: 0 });
}

// ───────── Vista 1: botón sostenido ─────────
function vistaInicio() {
  if (!conectada()) {
    mostrar(avisoSinConectar(), lineasApoyo());
    return;
  }
  if (enEspera()) {
    mostrar(h('div', { class: 'centro' },
      h('div', { class: 'espera' }, 'Ya enviaste una alerta hace un momento. Si necesitas algo más, llama a las líneas de apoyo.')),
      lineasApoyo());
    setTimeout(() => { if (!enEspera()) vistaInicio(); }, ESPERA_MS - (Date.now() - leerUltimoEnvio()) + 50);
    return;
  }
  mostrar(h('div', { class: 'centro' }, botonSostenido(vistaFormulario)));
}

function botonSostenido(alCompletar, duracion = 2000) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 200 200');
  svg.setAttribute('aria-hidden', 'true');
  const fondo = document.createElementNS(ns, 'circle');
  const anillo = document.createElementNS(ns, 'circle');
  for (const [c, grosor, color] of [[fondo, 6, '#d7dce5'], [anillo, 10, '#1f3864']]) {
    c.setAttribute('cx', '100'); c.setAttribute('cy', '100'); c.setAttribute('r', String(RADIO));
    c.setAttribute('fill', 'none'); c.setAttribute('stroke', color); c.setAttribute('stroke-width', String(grosor));
    svg.append(c);
  }
  anillo.setAttribute('stroke-linecap', 'round');
  anillo.setAttribute('stroke-dasharray', String(CIRCUNFERENCIA));
  anillo.setAttribute('stroke-dashoffset', String(CIRCUNFERENCIA));

  const indicacion = h('p', { class: 'indicacion', 'aria-live': 'polite' }, 'Mantén presionado el botón durante 2 segundos.');
  let raf = 0, inicio = 0, presionado = false, completado = false;

  const pintar = (avance) => {
    anillo.style.transition = avance === 0 ? 'stroke-dashoffset 180ms ease' : 'none';
    anillo.setAttribute('stroke-dashoffset', String(CIRCUNFERENCIA * (1 - avance)));
  };
  const detener = () => {
    cancelAnimationFrame(raf);
    if (presionado) indicacion.textContent = 'Mantén presionado el botón durante 2 segundos.';
    presionado = false;
    pintar(0);
  };
  const iniciar = () => {
    if (presionado || completado) return;
    presionado = true;
    inicio = performance.now();
    indicacion.textContent = 'No sueltes… se enviará en un momento.';
    const paso = (t) => {
      const avance = Math.min((t - inicio) / duracion, 1);
      pintar(avance);
      if (avance >= 1) { completado = true; presionado = false; alCompletar(); return; }
      raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
  };

  const boton = h('button', {
    type: 'button', class: 'boton',
    'aria-label': 'Necesito ayuda. Mantén presionado dos segundos para enviar una alerta.',
    onPointerdown: (e) => { e.preventDefault(); iniciar(); },
    onPointerup: detener, onPointerleave: detener, onPointercancel: detener,
    onKeydown: (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) iniciar(); } },
    onKeyup: detener, onBlur: detener,
    onContextmenu: (e) => e.preventDefault(),
  }, h('b', {}, 'Necesito'), h('b', {}, 'ayuda'), h('small', {}, 'Mantén presionado'));

  return h('div', { style: 'display:flex;flex-direction:column;align-items:center' },
    h('div', { class: 'sostenido' }, svg, boton), indicacion);
}

// ───────── Vista 2: formulario opcional ─────────
function vistaFormulario() {
  const nombre = h('input', { id: 'nombre', type: 'text', class: 'entrada entrada-grande', maxLength: 60, autocomplete: 'given-name', placeholder: 'Escribe solo tu nombre' });
  const ubicacion = h('input', { id: 'ubicacion', type: 'text', class: 'entrada entrada-grande', maxLength: 120, placeholder: 'Ej. Edificio B, salón 12' });
  const error = h('p', { class: 'error oculto', role: 'alert' });
  const textoBoton = h('span', {}, 'Enviar alerta');
  const enviar = h('button', { type: 'submit', class: 'btn btn-azul btn-ancho', style: 'padding:1rem;font-size:1.1rem' }, textoBoton);

  const formulario = h('form', {
    onSubmit: async (e) => {
      e.preventDefault();
      enviar.disabled = true;
      enviar.prepend(girando());
      textoBoton.textContent = 'Enviando…';
      error.classList.add('oculto');
      try {
        const r = await llamar('alerta', { nombre: nombre.value.trim(), ubicacion: ubicacion.value.trim() });
        guardarUltimoEnvio();
        estado = r;
        vistaConfirmacion();
      } catch {
        error.textContent = 'No se pudo enviar la alerta. Intenta de nuevo o llama a las líneas de apoyo.';
        error.classList.remove('oculto');
        enviar.disabled = false;
        enviar.querySelector('.girando')?.remove();
        textoBoton.textContent = 'Enviar alerta';
      }
    },
  },
  h('div', { class: 'caja', style: 'margin-top:2rem' },
    h('label', { class: 'campo', for: 'nombre', style: 'margin-top:0' },
      h('span', {}, 'Tu primer nombre ', h('small', {}, '(opcional)')), nombre),
    h('label', { class: 'campo', for: 'ubicacion' },
      h('span', {}, '¿Dónde estás en la escuela? (edificio, salón, área) ', h('small', {}, '(opcional)')), ubicacion),
    error,
    h('div', { style: 'margin-top:1.25rem' }, enviar),
    h('p', { class: 'privacidad-corta' },
      h('strong', {}, 'Aviso de privacidad simplificado. '),
      'La Universidad Pedagógica Nacional, Unidad 112 Celaya, por medio de su Departamento Psicopedagógico, es responsable de los datos que envíes aquí. ',
      'Los usamos para recibir y atender tu alerta, localizarte y darte una primera atención, avisar al equipo, dar seguimiento o canalizarte a otros servicios, ',
      'y hacer estadísticas sin datos que te identifiquen. Pedir apoyo emocional puede revelar información sobre tu salud, que es un dato sensible. ',
      'No compartimos tus datos, salvo cuando lo pida una autoridad competente o haya una emergencia que requiera avisar a servicios de emergencia o de salud. ',
      'Tu nombre y tu ubicación son opcionales; si no quieres que tratemos tus datos, puedes no enviar la alerta y acudir directamente al Departamento. ',
      h('a', { href: 'privacidad.html' }, 'Consulta el aviso de privacidad integral.'))),
  h('div', { style: 'margin-top:1.5rem' }, lineasApoyo()));

  mostrar(formulario);
  nombre.focus({ preventScroll: true });
}

// ───────── Vista 3: confirmación ─────────
function vistaConfirmacion() {
  let texto;
  if (estado.servicio_disponible) {
    texto = 'Tu alerta fue enviada. Alguien del departamento te buscará lo antes posible. Si prefieres, puedes venir al Edificio D, cubículo 18.';
  } else if (estado.servicio_suspendido && estado.mensaje_suspension) {
    texto = 'Tu alerta quedó registrada, pero ahora no hay personal monitoreando. ' + estado.mensaje_suspension + ' Si necesitas ayuda ahora, comunícate a las líneas de abajo.';
  } else {
    texto = 'Tu alerta quedó registrada, pero ahora no hay personal monitoreando (atendemos de lunes a viernes de 7:00 a 15:00). Si necesitas ayuda ahora, comunícate a las líneas de abajo.';
  }
  mostrar(
    h('div', { class: 'caja', style: 'margin-top:2rem', role: 'status' },
      h('div', { class: 'confirmacion', html: ICONOS.ok }, h('p', { style: 'margin:0' }, texto))),
    h('div', { style: 'margin-top:1.25rem' }, lineasApoyo()),
    h('p', { style: 'text-align:center;margin-top:1.25rem' }, h('a', { href: 'privacidad.html', style: 'font-weight:600;font-size:.9rem' }, 'Aviso de privacidad integral')));
}

vistaInicio();
// Despierta al servidor para que la alerta salga rápido (la primera llamada a Apps Script suele tardar).
if (conectada()) llamar('estado').then((r) => { estado = r; }).catch(() => {});
