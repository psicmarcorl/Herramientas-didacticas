// Panel de avisos del Departamento: solicitudes de talleres y de atención que llegan de las 3 hojas.
// Solo entra la cuenta de Google autorizada; los datos pasan siempre por el servidor de Apps Script.
import { h, encabezado, ICONOS, girando, avisoSinConectar, pantallaCargando, fechaHora, hace, guardado } from '../comun.js';
import { llamar, conectada } from '../api.js';
import { entrarConGoogle, comprobanteGuardado, salirDeGoogle } from '../google.js';

const CLAVE_TOKEN = 'avisos_panel_token';
const CADA_MS = 20000;
const ZONA = 'America/Mexico_City';

const ESTADOS = { nueva: 'Nueva', vista: 'Vista', atendida: 'Atendida' };
const FILTROS = [['nueva', 'Nuevas'], ['vista', 'Vistas'], ['atendida', 'Atendidas'], ['todas', 'Todas']];
const VIAS = { atencion_tutoria: 'Vía tutoría', atencion_alumno: 'Vía alumno' };
const pendiente = (a) => a.estado === 'nueva' || a.estado === 'vista';
const esTaller = (a) => a.tipo === 'taller';
const esAtencion = (a) => a.tipo === 'atencion_tutoria' || a.tipo === 'atencion_alumno';

const app = document.getElementById('app');
const s = {
  token: guardado.leer(CLAVE_TOKEN),
  correo: '',
  datos: null, version: '',
  vista: 'panel', grupo: 'taller', filtro: 'nueva',
  error: '', aviso: '', procesando: '',
};
let temporizador = 0;
const tituloOriginal = document.title;

// ═════════ Comunicación ═════════
function salir(mensaje = '') {
  const token = s.token;
  clearInterval(temporizador);
  temporizador = 0;
  Object.assign(s, { token: '', datos: null, version: '', error: mensaje, aviso: '' });
  guardado.poner(CLAVE_TOKEN, '');
  document.title = tituloOriginal;
  if (token) llamar('salir', { token }).catch(() => {});
  salirDeGoogle();
  pantallaEntrada();
}

async function abrirSesion(idToken) {
  const r = await llamar('entrarGoogle', { idToken, tipo: 'avisos' });
  s.token = r.token;
  s.correo = r.correo || '';
  guardado.poner(CLAVE_TOKEN, r.token);
  s.error = '';
}

async function cargar(silencioso = false) {
  try {
    const r = await llamar('avisosListar', { token: s.token, version: s.version });
    if (r.sinCambios) return;
    s.datos = r;
    s.version = r.version;
    if (!silencioso) s.error = '';
    const nuevas = (r.avisos || []).filter((a) => a.estado === 'nueva').length;
    document.title = nuevas ? `(${nuevas}) ${tituloOriginal}` : tituloOriginal;
    pintar(silencioso);
  } catch (e) {
    if (e.status === 401) { await renovar(); return; }
    if (!silencioso || !s.datos) { s.error = e.message; pintar(); }
  }
}

// La sesión del servidor dura 6 horas. Si Google sigue abierto en este navegador, se renueva sola.
let renovando = false;
async function renovar() {
  if (renovando) return;
  renovando = true;
  try {
    const idToken = await comprobanteGuardado();
    if (!idToken) throw new Error();
    await abrirSesion(idToken);
    s.version = '';
    await cargar(true);
  } catch (e) {
    salir((e && e.message) || 'Tu sesión terminó. Vuelve a entrar con tu cuenta de Google.');
  } finally {
    renovando = false;
  }
}

function vigilar() {
  clearInterval(temporizador);
  temporizador = setInterval(() => cargar(true), CADA_MS);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && s.token && s.datos) cargar(true); });

async function ejecutar(accion, datos = {}, clave = accion) {
  s.procesando = clave;
  s.error = ''; s.aviso = '';
  pintar();
  try {
    const r = await llamar(accion, { token: s.token, ...datos });
    s.procesando = '';
    s.version = '';
    await cargar(true);
    if (r.aviso) s.aviso = r.aviso;
    pintar();
    return r;
  } catch (e) {
    s.procesando = '';
    if (e.status === 401) { await renovar(); return null; }
    s.error = e.message;
    s.version = '';
    await cargar(true);
    pintar();
    return null;
  }
}

// ═════════ Entrada ═════════
function pantallaEntrada() {
  const error = h('p', { class: 'error' + (s.error ? '' : ' oculto'), role: 'alert' }, s.error);
  const texto = h('span', {}, 'Entrar con Google');
  const boton = h('button', {
    type: 'button', class: 'btn btn-azul btn-ancho', style: 'margin-top:1.25rem',
    onClick: async () => {
      boton.disabled = true; boton.prepend(girando()); texto.textContent = 'Entrando…';
      error.classList.add('oculto');
      try {
        await abrirSesion(await entrarConGoogle());
        await iniciarPanel();
      } catch (err) {
        salirDeGoogle();
        error.textContent = err.message;
        error.classList.remove('oculto');
        boton.disabled = false; boton.querySelector('.girando')?.remove(); texto.textContent = 'Entrar con Google';
      }
    },
  }, texto);

  const caja = h('div', { class: 'caja' },
    h('p', { class: 'etiqueta', html: ICONOS.candado }, h('span', {}, 'Acceso del departamento')),
    h('h1', { style: 'font-size:1.3rem;margin:.5rem 0 .25rem' }, 'Solicitudes y avisos'),
    h('p', { style: 'margin:0;color:var(--texto-2);font-size:.9rem' },
      'Entra con la cuenta de Google del Departamento Psicopedagógico para ver las solicitudes de talleres y de atención.'),
    error, boton);

  app.replaceChildren(encabezado(true), h('main', { class: 'angosto' }, conectada() ? caja : avisoSinConectar()));
}

async function iniciarPanel() {
  pantallaCargando(app);
  s.version = '';
  await cargar();
  if (s.token && s.datos) vigilar();
  else if (s.token) pantallaError();
}

function pantallaError() {
  app.replaceChildren(encabezado(true), h('main', { class: 'angosto', style: 'text-align:center' },
    h('p', { class: 'error' }, s.error || 'No se pudo cargar el panel.'),
    h('button', { type: 'button', class: 'btn btn-azul', style: 'margin-top:1rem', onClick: () => iniciarPanel() }, 'Intentar de nuevo'),
    h('p', {}, h('button', { type: 'button', class: 'btn btn-gris btn-chico', style: 'margin-top:1rem', onClick: () => salir('') }, 'Salir'))));
}

// ═════════ Horario de silencio ═════════
const aMinutos = (t) => { const m = /^(\d{2}):(\d{2})$/.exec(t || ''); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
function enSilencio(c) {
  if (!c || !c.silencio_activo) return false;
  const desde = aMinutos(c.silencio_desde), hasta = aMinutos(c.silencio_hasta);
  if (desde === null || hasta === null || desde === hasta) return false;
  const [hh, mm] = new Intl.DateTimeFormat('en-GB', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .format(new Date()).split(':').map(Number);
  const ahora = hh * 60 + mm;
  return desde < hasta ? ahora >= desde && ahora < hasta : ahora >= desde || ahora < hasta;
}

// ═════════ Panel ═════════
function pintar(conservar = false) {
  if (!s.datos) return;
  if (conservar && s.vista === 'configuracion' && document.getElementById('cfg-desde')) return;
  const avisos = s.datos.avisos || [];
  const c = s.datos.configuracion || {};
  const nuevas = avisos.filter((a) => a.estado === 'nueva').length;

  const contenido = h('main', { class: 'ancho', style: 'padding-top:1.25rem' },
    h('div', { class: 'titulo-seccion', style: 'margin-top:0' },
      h('h1', { style: 'margin:0 auto 0 0;font-size:1.3rem' }, 'Solicitudes y avisos'),
      h('span', { class: 'contador' + (nuevas ? ' hay' : '') }, nuevas === 1 ? '1 nueva' : `${nuevas} nuevas`)),
    h('nav', { class: 'pestanas', style: 'margin-top:1rem', 'aria-label': 'Secciones' },
      [['panel', 'Panel'], ['historial', 'Historial'], ['configuracion', 'Configuración']].map(([clave, texto]) =>
        h('button', { type: 'button', class: s.vista === clave ? 'activa' : '', onClick: () => { s.vista = clave; s.aviso = ''; s.error = ''; pintar(); } }, texto))),
    s.error && h('p', { class: 'error', role: 'alert' }, s.error),
    s.aviso && h('p', { class: 'aviso', role: 'status' }, s.aviso),
    s.vista === 'panel' && vistaPanel(avisos),
    s.vista === 'historial' && vistaHistorial(avisos),
    s.vista === 'configuracion' && vistaConfiguracion(c));

  app.replaceChildren(...[
    encabezado(true),
    h('div', { class: 'barra' }, h('div', { class: 'dentro' },
      h('p', { class: 'quien' }, 'Avisos del Depto. Psicopedagógico', s.correo ? [' · ', h('b', {}, s.correo)] : ''),
      h('button', { type: 'button', class: 'btn btn-gris btn-chico', onClick: () => { s.version = ''; cargar(); } }, 'Actualizar'),
      h('button', { type: 'button', class: 'btn btn-gris btn-chico', onClick: () => salir('') }, 'Salir'))),
    enSilencio(c) && h('div', { class: 'franja-silencio', role: 'status' }, h('div', { class: 'dentro' },
      `🔕 Horario de silencio activo (${c.silencio_desde} a ${c.silencio_hasta}): los avisos se guardan, pero no se mandan a Telegram.`)),
    c.telegram_activo === false && !enSilencio(c) && h('div', { class: 'franja-silencio', role: 'status' }, h('div', { class: 'dentro' },
      '🔕 Telegram está apagado: los avisos se guardan, pero no se mandan al grupo.')),
    contenido,
  ].filter(Boolean));
}

function vistaPanel(avisos) {
  const delGrupo = avisos.filter(s.grupo === 'taller' ? esTaller : esAtencion);
  const visibles = s.filtro === 'todas' ? delGrupo : delGrupo.filter((a) => a.estado === s.filtro);
  const cuenta = (filtro) => (filtro === 'todas' ? delGrupo.length : delGrupo.filter((a) => a.estado === filtro).length);
  const pendientesDe = (f) => avisos.filter(f).filter(pendiente).length;
  return h('div', {},
    h('div', { class: 'subpestanas', role: 'tablist' },
      [['taller', 'Talleres', esTaller], ['atencion', 'Atención', esAtencion]].map(([clave, texto, f]) => {
        const n = pendientesDe(f);
        return h('button', {
          type: 'button', role: 'tab', 'aria-selected': String(s.grupo === clave), class: s.grupo === clave ? 'activa' : '',
          onClick: () => { s.grupo = clave; pintar(); },
        }, texto, h('span', { class: 'contador' + (n ? ' hay' : ''), title: 'Pendientes' }, n));
      })),
    h('div', { class: 'filtros' },
      FILTROS.map(([clave, texto]) => h('button', {
        type: 'button', class: 'chip' + (s.filtro === clave ? ' activo' : ''),
        onClick: () => { s.filtro = clave; pintar(); },
      }, `${texto} (${cuenta(clave)})`))),
    h('div', { class: 'lista-alertas' },
      !visibles.length && h('p', { class: 'vacio' }, 'No hay solicitudes en este filtro.'),
      visibles.map((a) => (esTaller(a) ? tarjetaTaller(a) : tarjetaAtencion(a)))));
}

function botonesEstado(a) {
  if (a.estado === 'atendida') return null;
  const ocupado = Boolean(s.procesando);
  return h('div', { class: 'acciones' },
    a.estado === 'nueva' && h('button', {
      type: 'button', class: 'btn btn-borde', disabled: ocupado,
      onClick: () => ejecutar('avisosMarcar', { id: a.id, estado: 'vista' }, a.id + 'vista'),
    }, s.procesando === a.id + 'vista' && girando(), 'Marcar vista'),
    h('button', {
      type: 'button', class: 'btn btn-azul', disabled: ocupado,
      onClick: () => ejecutar('avisosMarcar', { id: a.id, estado: 'atendida' }, a.id + 'atendida'),
    }, s.procesando === a.id + 'atendida' && girando(), 'Marcar atendida'));
}

const enlaceHoja = (url) => (/^https:\/\/(docs|drive)\.google\.com\//i.test(url || '')
  ? h('a', { href: url, target: '_blank', rel: 'noopener noreferrer', class: 'btn btn-gris btn-chico' }, 'Abrir hoja')
  : null);

function lineaAtendida(a) {
  return a.estado === 'atendida' && h('p', { style: 'margin:.6rem 0 0;font-size:.85rem;color:var(--texto-2)' },
    'Atendida', a.fecha_atencion ? ` el ${fechaHora(a.fecha_atencion)}` : '', a.atendida_por ? ` por ${a.atendida_por}` : '');
}

function tarjetaTaller(a) {
  const grupo = [a.carrera, a.grado ? `${a.grado}°` : '', a.grupo].filter(Boolean).join(' ');
  const cuando = [a.fecha_tentativa, a.hora_propuesta].filter(Boolean).join(' · ');
  const lugar = [a.edificio && `Edificio ${a.edificio}`, a.salon && `Salón ${a.salon}`].filter(Boolean).join(' · ');
  const filas = [
    ['Grupo', grupo],
    ['Alumnos', a.cantidad_alumnos ? String(a.cantidad_alumnos) : ''],
    ['Tema', a.tema],
    ['Fecha y hora', cuando],
    ['Lugar', lugar],
    ['Correo institucional', a.correo_institucional],
    ['Correo de envío', a.correo_envio],
    ['Comentarios', a.comentarios, true],
  ].filter(([, v]) => v);
  return h('article', { class: 'tarjeta' + (a.estado === 'nueva' ? ' nueva' : '') },
    h('div', { class: 'cabeza' },
      h('h3', {}, a.docente || 'Sin nombre'),
      h('span', { class: 'sello ' + a.estado }, ESTADOS[a.estado] || a.estado)),
    h('p', { style: 'margin:.3rem 0 0;font-size:.85rem;color:var(--texto-2)' },
      'Recibida ', fechaHora(a.created_date), ' · ', hace(a.created_date)),
    h('dl', { class: 'datos-taller' }, filas.map(([k, v, largo]) => [h('dt', {}, k), h('dd', { class: largo ? 'largo' : '' }, v)])),
    lineaAtendida(a),
    h('div', { style: 'display:flex;flex-wrap:wrap;gap:.5rem;align-items:center' }, botonesEstado(a), enlaceHoja(a.enlace_hoja) && h('div', { style: 'margin-top:1rem' }, enlaceHoja(a.enlace_hoja))));
}

function tarjetaAtencion(a) {
  return h('article', { class: 'tarjeta' + (a.estado === 'nueva' ? ' nueva' : '') },
    h('div', { class: 'cabeza' },
      h('h3', {}, 'Solicitud de atención'),
      h('span', { class: 'sello via' }, VIAS[a.tipo] || ''),
      h('span', { class: 'sello ' + a.estado }, ESTADOS[a.estado] || a.estado)),
    h('p', { style: 'margin:.3rem 0 0;font-size:.85rem;color:var(--texto-2)' },
      'Recibida ', fechaHora(a.created_date), ' · ', hace(a.created_date)),
    h('p', { style: 'margin:.5rem 0 0;font-size:.85rem;color:var(--texto-2)' }, 'Los datos del alumno están en la hoja de respuestas.'),
    lineaAtendida(a),
    h('div', { style: 'display:flex;flex-wrap:wrap;gap:.5rem;align-items:center' }, botonesEstado(a), enlaceHoja(a.enlace_hoja) && h('div', { style: 'margin-top:1rem' }, enlaceHoja(a.enlace_hoja))));
}

// ═════════ Historial ═════════
function vistaHistorial(avisos) {
  const atendidas = avisos.filter((a) => a.estado === 'atendida')
    .sort((x, y) => String(y.fecha_atencion || '').localeCompare(String(x.fecha_atencion || '')));
  const ocupado = Boolean(s.procesando);
  return h('div', {},
    h('div', { class: 'titulo-seccion' },
      h('h2', {}, `Atendidas (${atendidas.length})`),
      atendidas.length > 0 && h('button', {
        type: 'button', class: 'btn btn-gris btn-chico', disabled: ocupado,
        onClick: () => confirmar('Borrar atendidas', `Se borrarán las ${atendidas.length} solicitudes atendidas. No se puede deshacer.`, 'Borrar todas',
          () => ejecutar('avisosBorrar', { todas: true }, 'borrarTodas')),
      }, s.procesando === 'borrarTodas' && girando(), 'Borrar atendidas')),
    h('div', { class: 'lista-alertas' },
      !atendidas.length && h('p', { class: 'vacio' }, 'Todavía no hay solicitudes atendidas.'),
      atendidas.map((a) => h('article', { class: 'tarjeta' },
        h('div', { class: 'cabeza' },
          h('h3', {}, esTaller(a) ? `Taller · ${a.docente || 'Sin nombre'}` : `Atención · ${VIAS[a.tipo] || ''}`),
          h('button', {
            type: 'button', class: 'btn btn-gris btn-chico', disabled: ocupado,
            onClick: () => confirmar('Borrar solicitud', 'Esta solicitud atendida se borrará. No se puede deshacer.', 'Borrar',
              () => ejecutar('avisosBorrar', { id: a.id }, a.id + 'borrar')),
          }, s.procesando === a.id + 'borrar' && girando(), 'Borrar')),
        esTaller(a) && a.tema && h('p', { style: 'margin:.3rem 0 0;font-size:.875rem' }, 'Tema: ', a.tema),
        h('p', { style: 'margin:.3rem 0 0;font-size:.85rem;color:var(--texto-2)' }, 'Recibida ', fechaHora(a.created_date)),
        lineaAtendida(a),
        enlaceHoja(a.enlace_hoja) && h('div', { style: 'margin-top:.75rem' }, enlaceHoja(a.enlace_hoja))))));
}

function confirmar(titulo, texto, etiqueta, alAceptar) {
  const cerrar = () => { document.removeEventListener('keydown', tecla); velo.remove(); };
  const tecla = (e) => { if (e.key === 'Escape') cerrar(); };
  const velo = h('div', { class: 'velo', onClick: (e) => { if (e.target === velo) cerrar(); } },
    h('div', { class: 'ventana', role: 'dialog', 'aria-modal': 'true', 'aria-label': titulo },
      h('h2', {}, titulo), h('p', { class: 'desc' }, texto),
      h('div', { class: 'pie' },
        h('button', { type: 'button', class: 'btn btn-gris', onClick: cerrar }, 'Cancelar'),
        h('button', { type: 'button', class: 'btn btn-rojo', onClick: () => { cerrar(); alAceptar(); } }, etiqueta))));
  document.addEventListener('keydown', tecla);
  document.body.append(velo);
  velo.querySelector('.btn-gris').focus();
}

// ═════════ Configuración ═════════
function vistaConfiguracion(c) {
  const telegram = h('input', { id: 'cfg-telegram', type: 'checkbox', checked: c.telegram_activo !== false });
  const silencio = h('input', { id: 'cfg-silencio', type: 'checkbox', checked: Boolean(c.silencio_activo) });
  const desde = h('input', { id: 'cfg-desde', type: 'time', class: 'entrada', value: c.silencio_desde || '14:00' });
  const hasta = h('input', { id: 'cfg-hasta', type: 'time', class: 'entrada', value: c.silencio_hasta || '16:00' });
  const guardar = h('button', { type: 'submit', class: 'btn btn-azul', style: 'margin-top:1.25rem' }, 'Guardar configuración');

  return h('form', {
    style: 'margin-top:1.25rem;display:grid;gap:1rem',
    onSubmit: async (e) => {
      e.preventDefault();
      guardar.disabled = true; guardar.prepend(girando());
      await ejecutar('avisosConfig', { configuracion: {
        telegram_activo: telegram.checked, silencio_activo: silencio.checked,
        silencio_desde: desde.value, silencio_hasta: hasta.value,
      } }, 'config');
    },
  },
  h('div', { class: 'caja' },
    h('label', { class: 'interruptor', for: 'cfg-telegram' }, telegram,
      h('span', {}, h('b', {}, 'Avisos por Telegram'),
        h('span', { class: 'ayuda' }, 'Cada solicitud nueva se manda al grupo de Telegram del equipo.'))),
    h('button', {
      type: 'button', class: 'btn btn-borde btn-chico', style: 'margin-top:1rem', disabled: Boolean(s.procesando),
      onClick: () => ejecutar('avisosPrueba', {}, 'prueba'),
    }, s.procesando === 'prueba' && girando(), 'Enviar mensaje de prueba')),
  h('div', { class: 'caja' },
    h('label', { class: 'interruptor', for: 'cfg-silencio' }, silencio,
      h('span', {}, h('b', {}, 'Horario de silencio'),
        h('span', { class: 'ayuda' }, 'En este horario los avisos se guardan en el panel, pero no se mandan a Telegram. Puede cruzar la medianoche (por ejemplo, de 15:00 a 07:00).'))),
    h('div', { class: 'horas' },
      h('label', { class: 'campo', for: 'cfg-desde' }, h('span', {}, 'Desde'), desde),
      h('label', { class: 'campo', for: 'cfg-hasta' }, h('span', {}, 'Hasta'), hasta))),
  h('div', { class: 'nota' }, h('p', { style: 'font-size:.9rem' },
    'Los avisos de atención psicológica nunca incluyen datos del alumno: solo dicen que llegó una solicitud y por qué vía.')),
  h('div', {}, guardar));
}

// ═════════ Inicio ═════════
async function inicio() {
  if (!conectada()) { pantallaEntrada(); return; }
  if (s.token) { iniciarPanel(); return; }
  pantallaCargando(app);
  try {
    const idToken = await comprobanteGuardado();
    if (idToken) { await abrirSesion(idToken); await iniciarPanel(); return; }
  } catch (e) {
    s.error = e.message || '';
    salirDeGoogle();
  }
  pantallaEntrada();
}
inicio();
