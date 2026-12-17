// Administración del equipo: nombre y cuenta de Google de cada integrante.
// Solo pueden entrar los correos de ADMIN_CORREOS (Propiedades del script de Apps Script).
import { h, encabezado, ICONOS, girando, avisoSinConectar, pantallaCargando, guardado } from './comun.js';
import { llamar, conectada } from './api.js';
import { entrarConGoogle, comprobanteGuardado, salirDeGoogle } from './google.js';

const CLAVE_TOKEN = 'alerta_admin_token';
const app = document.getElementById('app');
const s = { token: guardado.leer(CLAVE_TOKEN), correo: '', integrantes: null, error: '', aviso: '', procesando: '' };

function marco(...contenido) {
  app.replaceChildren(encabezado(true), h('main', {},
    h('h1', { style: 'font-size:1.35rem;margin:0' }, 'Administración del equipo'), ...contenido));
}

function salir(mensaje = '') {
  const token = s.token;
  Object.assign(s, { token: '', integrantes: null, error: mensaje, aviso: '' });
  guardado.poner(CLAVE_TOKEN, '');
  if (token) llamar('salir', { token }).catch(() => {});
  salirDeGoogle();
  pantallaClave();
}

async function abrirSesion(idToken) {
  const r = await llamar('entrarGoogle', { idToken, tipo: 'admin' });
  s.token = r.token;
  s.correo = r.correo || '';
  guardado.poner(CLAVE_TOKEN, r.token);
  s.integrantes = r.integrantes || [];
  s.error = '';
}

async function renovar() {
  try {
    const idToken = await comprobanteGuardado();
    if (!idToken) throw new Error();
    await abrirSesion(idToken);
    pintar();
  } catch (e) {
    salir((e && e.message) || 'Tu sesión terminó. Vuelve a entrar con tu cuenta de Google.');
  }
}

function pantallaClave() {
  if (!conectada()) { marco(avisoSinConectar()); return; }
  const error = h('p', { class: 'error' + (s.error ? '' : ' oculto'), role: 'alert' }, s.error);
  const texto = h('span', {}, 'Entrar con Google');
  const boton = h('button', {
    type: 'button', class: 'btn btn-azul btn-ancho', style: 'margin-top:1rem',
    onClick: async () => {
      boton.disabled = true; boton.prepend(girando()); texto.textContent = 'Entrando…';
      error.classList.add('oculto');
      try {
        await abrirSesion(await entrarConGoogle());
        pintar();
      } catch (err) {
        salirDeGoogle();
        error.textContent = err.message;
        error.classList.remove('oculto');
        boton.disabled = false; boton.querySelector('.girando')?.remove(); texto.textContent = 'Entrar con Google';
      }
    },
  }, texto);
  marco(h('div', { class: 'caja', style: 'margin-top:1.5rem;max-width:24rem' },
    h('p', { class: 'etiqueta', html: ICONOS.candado }, h('span', {}, 'Acceso restringido')),
    h('p', { style: 'margin:.5rem 0 0;font-size:.9rem;color:var(--texto-2)' },
      'Solo la cuenta de Google del administrador del departamento puede registrar al equipo.'),
    error, boton));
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
    if (e.status === 401) { s.procesando = ''; await renovar(); return false; }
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
  const correo = h('input', { id: 'nuevo-correo', type: 'email', class: 'entrada', maxLength: 120, placeholder: 'Ej. ana.martinez@gmail.com', autocomplete: 'off' });
  const agregar = h('button', { type: 'submit', class: 'btn btn-azul', style: 'margin-top:1rem', disabled: ocupado },
    s.procesando === 'agregar' && girando(), 'Agregar');

  marco(
    h('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:.75rem;margin-top:.75rem' },
      h('p', { style: 'margin:0;color:var(--texto-2);font-size:.9rem' }, `${lista.length} integrante(s) registrado(s)`),
      h('button', { type: 'button', class: 'btn btn-gris btn-chico', onClick: () => salir('') }, 'Salir')),
    h('div', { class: 'nota', style: 'margin-top:1rem' }, h('p', { style: 'font-size:.9rem' },
      'Cada integrante entra al panel con la cuenta de Google que registres aquí. Si desactivas o eliminas a alguien, pierde el acceso en menos de un minuto. Recuerda mantener también actualizado el grupo de Telegram.')),
    s.error && h('p', { class: 'error', role: 'alert' }, s.error),
    s.aviso && h('p', { class: 'aviso', role: 'status' }, s.aviso),
    h('div', { class: 'envoltura-tabla', style: 'margin-top:1rem' },
      h('table', { class: 'tabla' },
        h('thead', {}, h('tr', {}, h('th', {}, 'Nombre'), h('th', {}, 'Cuenta de Google'), h('th', {}, 'Estado'), h('th', { class: 'der' }, 'Acciones'))),
        h('tbody', {},
          !lista.length && h('tr', {}, h('td', { colspan: '4', style: 'text-align:center;color:var(--texto-2);padding:1.5rem' }, 'Todavía no hay integrantes registrados.')),
          lista.map((i) => h('tr', {},
            h('td', { style: 'font-weight:600' }, i.nombre),
            h('td', { style: 'font-size:.85rem;word-break:break-all' }, i.correo || h('span', { style: 'color:var(--texto-2)' }, 'Sin cuenta: no puede entrar')),
            h('td', {}, h('span', { class: 'estado-int ' + (i.activo ? 'si' : 'no') }, i.activo ? 'Activo' : 'Inactivo')),
            h('td', {}, h('div', { class: 'acciones-fila' },
              h('button', {
                type: 'button', class: 'mini', disabled: ocupado,
                onClick: () => {
                  const valor = window.prompt(`Cuenta de Google de ${i.nombre} (déjalo vacío para quitarle el acceso):`, i.correo || '');
                  if (valor !== null) ejecutar('correo', { id: i.id, correo: valor.trim() });
                },
              }, 'Cambiar cuenta'),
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
        const cuenta = correo.value.trim();
        if (valor.length < 2) { s.error = 'Escribe el nombre del integrante.'; pintar(); return; }
        if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(cuenta)) { s.error = 'Escribe la cuenta de Google del integrante.'; pintar(); return; }
        await ejecutar('agregar', { nombre: valor, correo: cuenta });
      },
    },
    h('h2', { style: 'margin:0;font-size:1.05rem' }, 'Agregar integrante'),
    h('label', { class: 'campo', for: 'nuevo' }, h('span', {}, 'Nombre completo'), nombre,
      h('span', { class: 'ayuda', style: 'margin-top:.4rem;font-size:.78rem' }, 'Así aparecerá en el buscador del panel cuando alguien presione «Yo la atiendo».')),
    h('label', { class: 'campo', for: 'nuevo-correo' }, h('span', {}, 'Cuenta de Google (Gmail o institucional)'), correo,
      h('span', { class: 'ayuda', style: 'margin-top:.4rem;font-size:.78rem' }, 'Con esta cuenta entrará al panel.')),
    agregar),
    h('p', { style: 'margin-top:1.5rem;font-size:.85rem' }, h('a', { href: './' }, 'Ir al panel del equipo')));
}

async function iniciar() {
  if (!conectada()) { pantallaClave(); return; }
  if (!s.token) {
    pantallaCargando(app);
    try {
      const idToken = await comprobanteGuardado();
      if (idToken) { await abrirSesion(idToken); pintar(); return; }
    } catch (e) { s.error = e.message || ''; salirDeGoogle(); }
    pantallaClave();
    return;
  }
  s.integrantes = [];
  const ok = await ejecutar('listar');
  if (!ok && s.token) pintar();
}

iniciar();
