// Administración del equipo: solo nombres (todos entran al panel con la contraseña compartida).
import { h, encabezado, ICONOS, girando, avisoSinConectar, guardado } from './comun.js';
import { llamar, conectada } from './api.js';

const CLAVE_TOKEN = 'alerta_admin_token';
const app = document.getElementById('app');
const s = { token: guardado.leer(CLAVE_TOKEN), integrantes: null, error: '', aviso: '', procesando: '' };

function marco(...contenido) {
  app.replaceChildren(encabezado(true), h('main', {},
    h('h1', { style: 'font-size:1.35rem;margin:0' }, 'Administración del equipo'), ...contenido));
}

function salir(mensaje = '') {
  const token = s.token;
  Object.assign(s, { token: '', integrantes: null, error: mensaje, aviso: '' });
  guardado.poner(CLAVE_TOKEN, '');
  if (token && !mensaje) llamar('salir', { token }).catch(() => {});
  pantallaClave();
}

function pantallaClave() {
  if (!conectada()) { marco(avisoSinConectar()); return; }
  const clave = h('input', { id: 'clave', type: 'password', class: 'entrada', autocomplete: 'current-password' });
  const error = h('p', { class: 'error' + (s.error ? '' : ' oculto'), role: 'alert' }, s.error);
  const texto = h('span', {}, 'Entrar');
  const boton = h('button', { type: 'submit', class: 'btn btn-azul btn-ancho', style: 'margin-top:1rem' }, texto);
  marco(h('form', {
    class: 'caja', style: 'margin-top:1.5rem;max-width:24rem',
    onSubmit: async (e) => {
      e.preventDefault();
      if (!clave.value) return;
      boton.disabled = true; boton.prepend(girando()); texto.textContent = 'Entrando…';
      error.classList.add('oculto');
      try {
        const r = await llamar('entrarAdmin', { password: clave.value });
        s.token = r.token;
        guardado.poner(CLAVE_TOKEN, r.token);
        s.integrantes = r.integrantes || [];
        s.error = '';
        pintar();
      } catch (err) {
        error.textContent = err.message;
        error.classList.remove('oculto');
        boton.disabled = false; boton.querySelector('.girando')?.remove(); texto.textContent = 'Entrar';
      }
    },
  },
  h('p', { class: 'etiqueta', html: ICONOS.candado }, h('span', {}, 'Acceso restringido')),
  h('p', { style: 'margin:.5rem 0 0;font-size:.9rem;color:var(--texto-2)' },
    'Aquí solo se registran los nombres del equipo. Todos entran al panel con la misma contraseña del departamento.'),
  h('label', { class: 'campo', for: 'clave' }, h('span', {}, 'Contraseña de administración'), clave),
  error, boton));
  clave.focus();
}

async function ejecutar(sub, datos = {}) {
  s.procesando = datos.id || sub;
  s.error = ''; s.aviso = '';
  pintar();
  try {
    const r = await llamar('equipo', { token: s.token, sub, ...datos });
    s.integrantes = r.integrantes || [];
    s.aviso = r.aviso || '';
    return true;
  } catch (e) {
    if (e.status === 401) { s.procesando = ''; salir('Tu sesión terminó o la contraseña cambió. Vuelve a escribirla.'); return false; }
    s.error = e.message;
    return false;
  } finally {
    if (s.token) { s.procesando = ''; pintar(); }
  }
}

function pintar() {
  const lista = s.integrantes || [];
  const ocupado = Boolean(s.procesando);
  const nombre = h('input', { id: 'nuevo', type: 'text', class: 'entrada', maxLength: 60, placeholder: 'Ej. Ana Martínez' });
  const agregar = h('button', { type: 'submit', class: 'btn btn-azul', style: 'margin-top:1rem', disabled: ocupado },
    s.procesando === 'agregar' && girando(), 'Agregar');

  marco(
    h('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:.75rem;margin-top:.75rem' },
      h('p', { style: 'margin:0;color:var(--texto-2);font-size:.9rem' }, `${lista.length} integrante(s) registrado(s)`),
      h('button', { type: 'button', class: 'btn btn-gris btn-chico', onClick: () => salir('') }, 'Salir')),
    h('div', { class: 'nota', style: 'margin-top:1rem' }, h('p', { style: 'font-size:.9rem' },
      'Registra únicamente los nombres. Todo el equipo entra al panel con la contraseña compartida del departamento, sin cuentas ni correos. Recuerda mantener también actualizado el grupo de Telegram.')),
    s.error && h('p', { class: 'error', role: 'alert' }, s.error),
    s.aviso && h('p', { class: 'aviso', role: 'status' }, s.aviso),
    h('div', { class: 'envoltura-tabla', style: 'margin-top:1rem' },
      h('table', { class: 'tabla' },
        h('thead', {}, h('tr', {}, h('th', {}, 'Nombre'), h('th', {}, 'Estado'), h('th', { class: 'der' }, 'Acciones'))),
        h('tbody', {},
          !lista.length && h('tr', {}, h('td', { colspan: '3', style: 'text-align:center;color:var(--texto-2);padding:1.5rem' }, 'Todavía no hay integrantes registrados.')),
          lista.map((i) => h('tr', {},
            h('td', { style: 'font-weight:600' }, i.nombre),
            h('td', {}, h('span', { class: 'estado-int ' + (i.activo ? 'si' : 'no') }, i.activo ? 'Activo' : 'Inactivo')),
            h('td', {}, h('div', { class: 'acciones-fila' },
              h('button', { type: 'button', class: 'mini', disabled: ocupado, onClick: () => ejecutar(i.activo ? 'desactivar' : 'activar', { id: i.id }) },
                s.procesando === i.id && girando(), i.activo ? 'Desactivar' : 'Reactivar'),
              h('button', {
                type: 'button', class: 'mini peligro', disabled: ocupado,
                onClick: () => {
                  if (window.confirm(`¿Eliminar a ${i.nombre}? Dejará de aparecer en el panel del equipo.`)) ejecutar('eliminar', { id: i.id });
                },
              }, 'Eliminar')))))))),
    h('form', {
      class: 'caja', style: 'margin-top:1.25rem',
      onSubmit: async (e) => {
        e.preventDefault();
        const valor = nombre.value.trim();
        if (valor.length < 2) { s.error = 'Escribe el nombre del integrante.'; pintar(); return; }
        await ejecutar('agregar', { nombre: valor });
      },
    },
    h('h2', { style: 'margin:0;font-size:1.05rem' }, 'Agregar integrante'),
    h('label', { class: 'campo', for: 'nuevo' }, h('span', {}, 'Nombre completo'), nombre,
      h('span', { class: 'ayuda', style: 'margin-top:.4rem;font-size:.78rem' }, 'Así aparecerá en el buscador del panel cuando alguien presione «Yo la atiendo».')),
    agregar),
    h('p', { style: 'margin-top:1.5rem;font-size:.85rem' }, h('a', { href: 'panel.html' }, 'Ir al panel del equipo')));
}

async function iniciar() {
  if (!conectada()) { pantallaClave(); return; }
  if (!s.token) { pantallaClave(); return; }
  s.integrantes = [];
  const ok = await ejecutar('listar');
  if (!ok && s.token) pintar();
}

iniciar();
