// Panel del equipo: cuenta de Google autorizada → alertas, configuración y reporte.
import { h, encabezado, ICONOS, girando, avisoSinConectar, pantallaCargando, fechaHora, soloFecha, soloHora, claveMes, hace, sinAcentos, guardado } from './comun.js';
import { llamar, conectada } from './api.js';
import { entrarConGoogle, comprobanteGuardado, salirDeGoogle } from './google.js';

const CLAVE_TOKEN = 'alerta_panel_token';
const CLAVE_NOMBRE = 'alerta_panel_nombre';
const CADA_MS = 15000;

const ESTADOS = { nueva: 'Nueva', en_atencion: 'En atención', cerrada: 'Cerrada' };
const RESULTADOS = {
  orientacion: 'Orientación', cita_programada: 'Cita programada', canalizada: 'Canalizada',
  falsa_alarma: 'Falsa alarma', sin_localizar: 'Sin localizar', prueba: 'Prueba',
};
const FILTROS = [['nueva', 'Nuevas'], ['en_atencion', 'En atención'], ['cerrada', 'Cerradas']];

const app = document.getElementById('app');
const s = {
  token: guardado.leer(CLAVE_TOKEN),
  nombre: guardado.leer(CLAVE_NOMBRE),
  correo: '', admin: false,
  datos: null, version: '', tab: 'alertas', filtro: 'nueva',
  error: '', aviso: '', alarma: false, procesando: '', conocidas: null,
};
let temporizador = 0;

// ═════════ Alarma (sonido + título parpadeante) ═════════
const alarma = (() => {
  let ctx = null, sonido = 0, titulo = 0;
  const original = document.title;
  const preparar = () => {
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
    } catch { /* sin audio */ }
  };
  const pitido = () => {
    if (!ctx || ctx.state !== 'running') return;
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = 880;
    vol.gain.setValueAtTime(0.0001, ctx.currentTime);
    vol.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.02);
    vol.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
    osc.connect(vol).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.55);
  };
  return {
    preparar,
    sonidoListo: () => Boolean(ctx && ctx.state === 'running'),
    encender() {
      if (sonido) return;
      pitido();
      sonido = setInterval(pitido, 1600);
      let alterna = false;
      titulo = setInterval(() => { alterna = !alterna; document.title = alterna ? '🚨 ALERTA NUEVA' : original; }, 1000);
    },
    apagar() {
      clearInterval(sonido); clearInterval(titulo);
      sonido = 0; titulo = 0;
      document.title = original;
    },
  };
})();
// Los navegadores solo permiten sonido después de que la persona toca la página.
document.addEventListener('pointerdown', () => { alarma.preparar(); }, { capture: true });
document.addEventListener('keydown', () => { alarma.preparar(); }, { capture: true });

// ═════════ Comunicación ═════════
function salir(mensaje = '') {
  const token = s.token;
  clearInterval(temporizador);
  temporizador = 0;
  alarma.apagar();
  Object.assign(s, { token: '', datos: null, version: '', conocidas: null, alarma: false, error: mensaje, aviso: '' });
  guardado.poner(CLAVE_TOKEN, '');
  if (token) llamar('salir', { token }).catch(() => {});
  salirDeGoogle();
  pantallaClave();
}

// Con el comprobante de Google, el servidor revisa que el correo sea del equipo y abre la sesión.
async function abrirSesion(idToken) {
  const r = await llamar('entrarGoogle', { idToken, tipo: 'panel' });
  s.token = r.token;
  s.correo = r.correo || '';
  s.admin = Boolean(r.admin);
  guardado.poner(CLAVE_TOKEN, r.token);
  if (r.nombre) { s.nombre = r.nombre; guardado.poner(CLAVE_NOMBRE, r.nombre); }
  s.error = '';
}

async function cargar(silencioso = false) {
  try {
    const r = await llamar('listar', { token: s.token, version: s.version });
    if (r.sinCambios) return;
    s.datos = r;
    s.version = r.version;
    const nuevas = (r.alertas || []).filter((a) => a.estado === 'nueva').map((a) => a.id);
    if (s.conocidas && nuevas.some((id) => !s.conocidas.includes(id))) {
      s.alarma = true;
      alarma.encender();
      silencioso = false; // la alarma se muestra aunque estés en Configuración
    }
    if (!nuevas.length && s.alarma) { s.alarma = false; alarma.apagar(); }
    s.conocidas = nuevas;
    if (!silencioso) s.error = '';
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
// Al volver a la pestaña se revisa enseguida (los navegadores frenan los relojes en segundo plano).
document.addEventListener('visibilitychange', () => { if (!document.hidden && s.token && s.datos) cargar(true); });

async function ejecutar(accion, datos = {}) {
  s.procesando = datos.id || accion;
  s.error = ''; s.aviso = '';
  pintar();
  try {
    const r = await llamar(accion, { token: s.token, nombre: s.nombre, ...datos });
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

// ═════════ Pantalla de entrada ═════════
function pantallaClave() {
  const error = h('p', { class: 'error' + (s.error ? '' : ' oculto'), role: 'alert' }, s.error);
  const texto = h('span', {}, 'Entrar con Google');
  const boton = h('button', {
    type: 'button', class: 'btn btn-azul btn-ancho', style: 'margin-top:1.25rem',
    onClick: async () => {
      alarma.preparar();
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
    h('p', { class: 'etiqueta', html: ICONOS.candado }, h('span', {}, 'Acceso del equipo')),
    h('h1', { style: 'font-size:1.3rem;margin:.5rem 0 .25rem' }, 'Panel del departamento'),
    h('p', { style: 'margin:0;color:var(--texto-2);font-size:.9rem' },
      'Entra con la cuenta de Google que el administrador registró para ti. Solo las cuentas del equipo pueden ver las alertas.'),
    error, boton,
    h('p', { style: 'margin:.9rem 0 0;font-size:.78rem;color:var(--texto-2)' }, 'Si tu cuenta no está autorizada, pídele al administrador del departamento que la agregue. (versión 3)'));

  const cuerpo = conectada() ? caja : avisoSinConectar();
  app.replaceChildren(encabezado(true), h('main', { class: 'angosto' }, cuerpo));
}

async function iniciarPanel() {
  pantallaCargando(app);
  s.version = ''; s.conocidas = null;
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

// ═════════ Panel ═════════
// conservar = true en las actualizaciones automáticas: no borra lo que se esté escribiendo en Configuración.
function pintar(conservar = false) {
  if (!s.datos) return;
  if (conservar && s.tab === 'configuracion' && document.getElementById('cfg-horario')) return;
  const alertas = s.datos.alertas || [];
  const contenido = h('main', { class: 'ancho', style: 'padding-top:1.25rem' },
    h('nav', { class: 'pestanas', 'aria-label': 'Secciones del panel' },
      [['alertas', 'Alertas'], ['configuracion', 'Configuración'], ['reporte', 'Reporte']].map(([clave, texto]) =>
        h('button', { type: 'button', class: s.tab === clave ? 'activa' : '', onClick: () => { s.tab = clave; s.aviso = ''; pintar(); } }, texto))),
    s.error && h('p', { class: 'error', role: 'alert' }, s.error),
    s.aviso && h('p', { class: 'aviso', role: 'status' }, s.aviso),
    s.tab === 'alertas' && vistaAlertas(alertas),
    s.tab === 'configuracion' && vistaConfiguracion(),
    s.tab === 'reporte' && vistaReporte());

  const avisoSonido = !alarma.sonidoListo()
    ? h('button', { type: 'button', class: 'btn btn-gris btn-chico', onClick: () => { alarma.preparar(); setTimeout(pintar, 100); } }, '🔈 Activar sonido')
    : null;

  const enfocado = document.activeElement && document.activeElement.id;
  app.replaceChildren(...[
    encabezado(true),
    h('div', { class: 'barra' }, h('div', { class: 'dentro' },
      h('p', { class: 'quien' }, 'Panel del departamento · ', s.nombre ? h('b', {}, s.nombre) : h('b', { class: 'falta' }, 'sin nombre elegido')),
      s.admin && h('a', { class: 'btn btn-gris btn-chico', href: 'admin.html' }, 'Administrar equipo'),
      avisoSonido,
      h('button', { type: 'button', class: 'btn btn-gris btn-chico', onClick: () => selectorNombre('nombre') }, s.nombre ? 'Cambiar nombre' : 'Elegir nombre'),
      h('button', { type: 'button', class: 'btn btn-gris btn-chico', onClick: () => { s.version = ''; cargar(); } }, 'Actualizar'),
      h('button', { type: 'button', class: 'btn btn-gris btn-chico', onClick: () => salir('') }, 'Salir'))),
    s.alarma && h('div', { class: 'franja-alarma', role: 'alert' }, h('div', { class: 'dentro' },
      h('p', {}, '⚠ Alerta nueva sin atender'),
      h('button', { type: 'button', onClick: () => { s.alarma = false; alarma.apagar(); s.tab = 'alertas'; s.filtro = 'nueva'; pintar(); } }, 'Ver alertas'))),
    contenido,
  ].filter(Boolean));
  if (enfocado) document.getElementById(enfocado)?.focus();
}

function vistaAlertas(alertas) {
  const nombres = s.datos.nombres || [];
  const visibles = alertas.filter((a) => a.estado === s.filtro);
  return h('div', { style: 'margin-top:1.25rem' },
    !nombres.length && h('div', { class: 'nota', style: 'margin-bottom:1rem' }, h('p', { style: 'font-size:.9rem' },
      'Todavía no hay nombres registrados en el equipo. El administrador debe agregarlos en la ', h('a', { href: 'admin.html' }, 'administración'), ' para poder tomar alertas.')),
    h('div', { class: 'filtros', style: 'margin-top:0' },
      FILTROS.map(([clave, texto]) => h('button', {
        type: 'button', class: 'chip' + (s.filtro === clave ? ' activo' : ''),
        onClick: () => { s.filtro = clave; pintar(); },
      }, `${texto} (${alertas.filter((a) => a.estado === clave).length})`)),
      h('button', { type: 'button', class: 'prueba', disabled: s.procesando === 'prueba', onClick: () => ejecutar('prueba') },
        s.procesando === 'prueba' && girando(), 'Enviar alerta de prueba')),
    h('div', { class: 'lista-alertas' },
      !visibles.length && h('p', { class: 'vacio' }, 'No hay alertas en este filtro.'),
      visibles.map(tarjeta)));
}

function tarjeta(a) {
  const ocupado = Boolean(s.procesando);
  const fila = (icono, ...contenido) => h('div', {}, h('span', { html: ICONOS[icono], style: 'display:contents' }), h('span', {}, ...contenido));
  return h('article', { class: 'tarjeta' + (a.estado === 'nueva' ? ' nueva' : '') },
    h('div', { class: 'cabeza' },
      h('h3', {}, (a.alumno_nombre || '').trim() || 'Sin nombre'),
      h('span', { class: 'sello ' + a.estado }, ESTADOS[a.estado] || a.estado),
      a.fuera_de_horario && h('span', { class: 'sello fuera' }, 'Fuera de horario'),
      a.es_prueba && h('span', { class: 'sello prueba' }, 'Prueba')),
    h('dl', {},
      fila('reloj', h('b', {}, fechaHora(a.created_date)), ' · ', hace(a.created_date)),
      fila('lugar', (a.ubicacion || '').trim() || 'No indicó'),
      fila('persona', 'Responsable: ', h('b', {}, a.atendida_por_nombre || 'sin asignar'),
        a.hora_atencion ? ` · desde las ${soloHora(a.hora_atencion)}` : ''),
      a.estado === 'cerrada' && fila('ok', 'Resultado: ', RESULTADOS[a.resultado_cierre] || 'sin registrar',
        a.hora_cierre ? ` · ${soloHora(a.hora_cierre)}` : ''),
      a.estado === 'cerrada' && a.nota_cierre && fila('nota', h('span', { style: 'white-space:pre-wrap' }, a.nota_cierre))),
    a.estado !== 'cerrada' && h('div', { class: 'acciones' },
      a.estado === 'nueva' && h('button', {
        type: 'button', class: 'btn btn-rojo', disabled: ocupado,
        onClick: () => selectorNombre('atender', a),
      }, s.procesando === a.id && girando(), 'Yo la atiendo'),
      h('button', { type: 'button', class: 'btn btn-borde', disabled: ocupado, onClick: () => prepararCierre(a, 'cerrar') }, 'Cerrar'),
      h('button', { type: 'button', class: 'btn btn-gris', disabled: ocupado, onClick: () => prepararCierre(a, 'canalizar') }, 'Canalizar →')));
}

// ═════════ Ventanas ═════════
function ventana(titulo, descripcion, ...contenido) {
  const velo = h('div', { class: 'velo', onClick: (e) => { if (e.target === velo) cerrarVentana(); } });
  const caja = h('div', { class: 'ventana', role: 'dialog', 'aria-modal': 'true', 'aria-label': titulo },
    h('h2', {}, titulo), descripcion && h('p', { class: 'desc' }, descripcion), ...contenido);
  velo.append(caja);
  document.body.append(velo);
  const tecla = (e) => { if (e.key === 'Escape') cerrarVentana(); };
  document.addEventListener('keydown', tecla);
  velo._quitar = () => document.removeEventListener('keydown', tecla);
  return velo;
}
function cerrarVentana() {
  document.querySelectorAll('.velo').forEach((v) => { v._quitar?.(); v.remove(); });
}

const TEXTOS_SELECTOR = {
  nombre: ['¿Quién atiende?', 'Elige tu nombre. Se recordará durante esta sesión.'],
  atender: ['Yo la atiendo', 'Busca y elige tu nombre para tomar la alerta.'],
  cerrar: ['¿Quién cierra la alerta?', 'Elige tu nombre para registrarlo en el cierre.'],
  canalizar: ['¿Quién canaliza la alerta?', 'Elige tu nombre para registrarlo en el cierre.'],
};

function selectorNombre(modo, alerta = null) {
  const nombres = (s.datos && s.datos.nombres) || [];
  const lista = h('div', { class: 'nombres' });
  const buscar = h('input', { type: 'search', class: 'entrada', placeholder: 'Buscar mi nombre', 'aria-label': 'Buscar mi nombre', onInput: () => llenar() });

  const elegir = async (nombre) => {
    s.nombre = nombre;
    guardado.poner(CLAVE_NOMBRE, nombre);
    cerrarVentana();
    pintar();
    if (modo === 'atender' && alerta) {
      s.alarma = false; alarma.apagar();
      await ejecutar('atender', { id: alerta.id, nombre });
    } else if ((modo === 'cerrar' || modo === 'canalizar') && alerta) {
      dialogoCierre(alerta, modo);
    }
  };
  function llenar() {
    const q = sinAcentos(buscar.value);
    const filtrados = q ? nombres.filter((n) => sinAcentos(n).includes(q)) : nombres;
    lista.replaceChildren(...[
      nombres.length === 0 && h('p', { class: 'info' }, 'Todavía no hay nombres registrados. Pídele al administrador que agregue al equipo.'),
      nombres.length > 0 && filtrados.length === 0 && h('p', { class: 'info' }, 'Ningún nombre coincide con la búsqueda.'),
      ...filtrados.map((n) => h('button', { type: 'button', class: n === s.nombre ? 'actual' : '', onClick: () => elegir(n) },
        h('span', {}, n), n === s.nombre && h('em', {}, 'Tú'))),
    ].filter(Boolean));
  }
  const [titulo, desc] = TEXTOS_SELECTOR[modo] || TEXTOS_SELECTOR.nombre;
  ventana(titulo, desc, h('div', { style: 'margin-top:.25rem' }, buscar), lista,
    h('div', { class: 'pie' }, h('button', { type: 'button', class: 'btn btn-gris', onClick: cerrarVentana }, 'Cancelar')));
  llenar();
  buscar.focus();
}

function prepararCierre(alerta, modo) {
  if (!s.nombre || !(s.datos.nombres || []).includes(s.nombre)) selectorNombre(modo, alerta);
  else dialogoCierre(alerta, modo);
}

function dialogoCierre(alerta, modo) {
  const canalizar = modo === 'canalizar';
  const resultado = h('select', { id: 'resultado', class: 'entrada' },
    Object.entries(RESULTADOS).map(([valor, texto]) => h('option', { value: valor }, texto)));
  resultado.value = alerta.es_prueba ? 'prueba' : 'orientacion';
  const nota = h('textarea', { id: 'nota', class: 'entrada', rows: 4, maxLength: 4000, placeholder: 'Solo lo estrictamente necesario para la atención' });
  const guardar = h('button', {
    type: 'button', class: 'btn btn-azul',
    onClick: async () => {
      guardar.disabled = true; guardar.prepend(girando());
      cerrarVentana();
      await ejecutar(canalizar ? 'canalizar' : 'cerrar', { id: alerta.id, resultado: canalizar ? 'canalizada' : resultado.value, nota: nota.value });
    },
  }, canalizar ? 'Canalizar y cerrar' : 'Guardar cierre');

  ventana(canalizar ? 'Canalizar alerta' : 'Cerrar alerta',
    canalizar ? 'La alerta se cerrará con el resultado «Canalizada».' : 'Registra cómo terminó la atención de esta alerta.',
    h('div', {},
      !canalizar && h('label', { class: 'campo', for: 'resultado' }, h('span', {}, 'Resultado'), resultado),
      h('label', { class: 'campo', for: 'nota' }, h('span', {}, 'Nota de cierre ', h('small', {}, '(opcional)')), nota)),
    h('div', { class: 'pie' }, h('button', { type: 'button', class: 'btn btn-gris', onClick: cerrarVentana }, 'Cancelar'), guardar));
}

// ═════════ Configuración ═════════
function vistaConfiguracion() {
  const c = s.datos.configuracion || {};
  const horario = h('input', { id: 'cfg-horario', type: 'text', class: 'entrada', maxLength: 160, value: c.horario_texto || '' });
  const minutos = h('input', { id: 'cfg-minutos', type: 'number', class: 'entrada', min: '1', max: '1440', style: 'width:8rem', value: String(c.minutos_recordatorio ?? 5) });
  const suspendido = h('input', { id: 'cfg-suspendido', type: 'checkbox', checked: Boolean(c.servicio_suspendido), style: 'width:1.25rem;height:1.25rem;accent-color:var(--azul);margin-top:.2rem' });
  const mensaje = h('textarea', { id: 'cfg-mensaje', class: 'entrada', rows: 3, maxLength: 300 });
  mensaje.value = c.mensaje_suspension || '';
  const boton = h('button', { type: 'submit', class: 'btn btn-azul', style: 'margin-top:1.25rem' }, 'Guardar configuración');

  return h('form', {
    class: 'caja', style: 'margin-top:1.25rem',
    onSubmit: async (e) => {
      e.preventDefault();
      boton.disabled = true; boton.prepend(girando());
      await ejecutar('configuracion', { configuracion: {
        horario_texto: horario.value, minutos_recordatorio: Number(minutos.value) || 5,
        servicio_suspendido: suspendido.checked, mensaje_suspension: mensaje.value,
      } });
    },
  },
  h('label', { class: 'campo', for: 'cfg-horario', style: 'margin-top:0' }, h('span', {}, 'Texto del horario',
    h('span', { class: 'ayuda' }, 'Se guarda como referencia del horario del departamento.')), horario),
  h('label', { class: 'campo', for: 'cfg-minutos' }, h('span', {}, 'Minutos para recordatorio',
    h('span', { class: 'ayuda' }, 'Si una alerta sigue sin atenderse después de este tiempo, se avisa de nuevo al equipo. El aviso se revisa cada 5 minutos.')), minutos),
  h('div', { class: 'nota', style: 'margin-top:1.25rem;border-left-width:0' },
    h('label', { for: 'cfg-suspendido', style: 'display:flex;gap:.75rem;align-items:flex-start' }, suspendido,
      h('span', {}, h('b', { style: 'display:block' }, 'Servicio suspendido'),
        h('span', { class: 'ayuda', style: 'font-size:.875rem;color:var(--texto-2)' },
          'Para vacaciones o días inhábiles: la alerta se registra y se avisa que no hay personal monitoreando.'))),
    h('label', { class: 'campo', for: 'cfg-mensaje' }, h('span', {}, 'Mensaje de suspensión'), mensaje)),
  boton);
}

// ═════════ Reporte ═════════
function vistaReporte() {
  // Se reutiliza mientras no cambien los datos, para no pedir el reporte en cada actualización.
  if (s.reporte && s.reporte.version === s.version) return s.reporte.caja;
  const caja = h('div', { style: 'margin-top:1.25rem' }, h('p', { style: 'display:flex;gap:.5rem;align-items:center;color:var(--texto-2)' }, girando(), 'Cargando reporte…'));
  llamar('reporte', { token: s.token })
    .then((r) => caja.replaceChildren(...contenidoReporte(r.alertas || [])))
    .catch((e) => {
      s.reporte = null;
      if (e.status === 401) { renovar(); return; }
      caja.replaceChildren(h('p', { class: 'error' }, e.message));
    });
  s.reporte = { version: s.version, caja };
  return caja;
}

const minutosHastaAtencion = (a) => (a.hora_atencion
  ? Math.max(0, Math.round((new Date(a.hora_atencion) - new Date(a.created_date)) / 60000)) : null);

function contenidoReporte(alertas) {
  const reales = alertas.filter((a) => !a.es_prueba);
  const porMes = {};
  reales.forEach((a) => { if (a.created_date) { const m = claveMes(a.created_date); porMes[m] = (porMes[m] || 0) + 1; } });
  const meses = Object.keys(porMes).sort().reverse();
  const maximo = Math.max(1, ...Object.values(porMes));
  const tiempos = reales.map(minutosHastaAtencion).filter((v) => v !== null);
  const promedio = tiempos.length ? Math.round(tiempos.reduce((x, y) => x + y, 0) / tiempos.length) : null;
  const nombreMes = (m) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString('es-MX', { month: 'long', year: 'numeric', timeZone: 'UTC' });

  return [
    h('div', { class: 'cifras' },
      h('div', { class: 'caja' }, h('p', { class: 'titulo' }, 'Alertas registradas'), h('p', { class: 'num' }, reales.length), h('p', { class: 'sub' }, 'Sin contar las alertas de prueba')),
      h('div', { class: 'caja' }, h('p', { class: 'titulo' }, 'Tiempo promedio hasta «Yo la atiendo»'),
        h('p', { class: 'num' }, promedio === null ? '—' : `${promedio} min`), h('p', { class: 'sub' }, `${tiempos.length} alerta(s) con atención registrada`))),
    h('div', { class: 'caja', style: 'margin-top:1rem' },
      h('h2', { style: 'margin:0;font-size:1rem' }, 'Alertas por mes'),
      meses.length
        ? h('ul', { class: 'meses' }, meses.map((m) => h('li', {},
          h('span', { class: 'mes' }, nombreMes(m)),
          h('span', { class: 'barra-mes' }, h('i', { style: `width:${Math.max(6, (porMes[m] / maximo) * 100)}%` })),
          h('span', { class: 'total' }, porMes[m]))))
        : h('p', { style: 'margin:.5rem 0 0;color:var(--texto-2);font-size:.9rem' }, 'Todavía no hay alertas registradas.')),
    h('button', { type: 'button', class: 'btn btn-borde', style: 'margin-top:1rem', disabled: !alertas.length, onClick: () => exportarCsv(alertas) }, 'Exportar a CSV'),
  ];
}

function exportarCsv(alertas) {
  const encabezados = ['Fecha', 'Hora', 'Nombre', 'Ubicación', 'Estado', 'Fuera de horario', 'Prueba', 'Responsable', 'Minutos hasta atención', 'Resultado'];
  const filas = alertas.map((a) => [
    soloFecha(a.created_date), soloHora(a.created_date), a.alumno_nombre || 'Sin nombre', a.ubicacion || 'No indicó',
    ESTADOS[a.estado] || a.estado, a.fuera_de_horario ? 'Sí' : 'No', a.es_prueba ? 'Sí' : 'No', a.atendida_por_nombre || '',
    minutosHastaAtencion(a) ?? '', RESULTADOS[a.resultado_cierre] || '',
  ]);
  // Se antepone un apóstrofo a lo que empiece con = + - @ para que Excel no lo tome como fórmula.
  const celda = (v) => { let t = String(v ?? ''); if (/^[=+\-@]/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"`; };
  const csv = [encabezados, ...filas].map((f) => f.map(celda).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
  const enlace = h('a', { href: url, download: `alertas-psicopedagogico-${new Date().toISOString().slice(0, 10)}.csv` });
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ═════════ Inicio ═════════
async function inicio() {
  if (!conectada()) { pantallaClave(); return; }
  if (s.token) { iniciarPanel(); return; }
  // Si Google ya estaba abierto en este navegador, entra sin volver a pedir la cuenta.
  pantallaCargando(app);
  try {
    const idToken = await comprobanteGuardado();
    if (idToken) { await abrirSesion(idToken); await iniciarPanel(); return; }
  } catch (e) {
    s.error = e.message || '';
    salirDeGoogle();
  }
  pantallaClave();
}
inicio();
