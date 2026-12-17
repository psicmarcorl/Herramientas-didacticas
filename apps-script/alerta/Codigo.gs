/**
 * ═══════════════════════════════════════════════════════════════════════
 *  ALERTA PSICOPEDAGÓGICO UPN 112 · Servidor en Google Apps Script
 * ═══════════════════════════════════════════════════════════════════════
 *  Este archivo es la ÚNICA puerta entre las páginas de GitHub y los datos:
 *   - Guarda las alertas, el equipo y la configuración en Firestore
 *     (proyecto herramientas-aula) usando el permiso de TU cuenta de Google.
 *     El navegador nunca lee Firestore directamente.
 *   - Guarda en privado (Propiedades del script) el token de Telegram,
 *     los correos y las contraseñas. Nada de eso llega al navegador ni a GitHub.
 *   - Envía los avisos por Telegram y el correo de respaldo.
 *   - Cada 5 minutos revisa si hay alertas sin atender (activador de tiempo).
 *
 *  Cómo instalarlo: sigue apps-script/alerta/GUIA.md paso a paso.
 *  Este mismo proyecto atiende también los Avisos del Departamento (Avisos.gs,
 *  guía en apps-script/alerta/GUIA-AVISOS.md).
 *
 *  Propiedades del script que debes crear (Configuración del proyecto →
 *  Propiedades del script):
 *    TELEGRAM_BOT_TOKEN   token del bot de Telegram
 *    TELEGRAM_CHAT_ID     id del grupo de Telegram del equipo
 *    CORREO_ADMIN         correo(s) para el respaldo, separados por comas
 *    PANEL_PASSWORD       contraseña compartida del panel del equipo
 *    ADMIN_PASSWORD       contraseña de la administración del equipo
 *    ADMIN_CORREOS        correo(s) de Google de quien administra el equipo,
 *                         separados por comas (entran al panel y a la administración)
 *  Opcionales:
 *    PANEL_URL            dirección del panel (si no la pones, usa la de Firebase Hosting)
 *    FIREBASE_PROYECTO    id del proyecto de Firebase (por omisión: herramientas-aula)
 *    SOLO_GOOGLE          escribe "si" para apagar la entrada con contraseña y dejar
 *                         solo la entrada con cuenta de Google del equipo
 * ═══════════════════════════════════════════════════════════════════════
 */

var ZONA = 'America/Mexico_City';
var PANEL_URL_DEFECTO = 'https://herramientas-aula.web.app/';
// Clave web pública de Firebase (la misma que usan las páginas). Sirve para comprobar
// con Google quién inició sesión; no da acceso a ningún dato.
var FIREBASE_CLAVE_WEB = 'AIzaSyCVRD7txu3JaA3wvm1NThHkShfP9SL9QPg';
var ORIGEN_PANEL = 'https://herramientas-aula.web.app';
var PROYECTO_DEFECTO = 'herramientas-aula';

var COL_ALERTAS = 'alerta_alertas';
var COL_MIEMBROS = 'alerta_miembros';
var COL_CONFIG = 'alerta_config';
var DOC_CONFIG = 'general';

var MAX_INTENTOS = 5;               // contraseñas incorrectas permitidas…
var VENTANA_MS = 15 * 60 * 1000;    // …en 15 minutos (panel y administración juntos)
var SESION_SEG = 6 * 60 * 60;       // la sesión del panel dura 6 horas
var RAFAGA_MAX = 8;                 // más de 8 alertas en 10 minutos = posible abuso:
var RAFAGA_MS = 10 * 60 * 1000;     // se guardan todas, pero se manda un solo aviso

var CONFIG_DEFECTO = {
  horario_texto: 'Lunes a viernes de 7:00 a 15:00',
  minutos_recordatorio: 5,
  servicio_suspendido: false,
  mensaje_suspension: 'El departamento no está atendiendo por periodo vacacional o día inhábil.'
};

var RESULTADOS = ['orientacion', 'cita_programada', 'canalizada', 'falsa_alarma', 'sin_localizar', 'prueba'];

/* ═════════════════════ ENTRADA DE LA APP WEB ═════════════════════ */

function doGet() {
  // Sirve para comprobar que la app web responde. No muestra ningún dato.
  return responder({ ok: true, servicio: 'Alerta Psicopedagógico UPN 112' });
}

function doPost(e) {
  var datos = {};
  try {
    datos = JSON.parse((e && e.postData && e.postData.contents) || '{}') || {};
  } catch (err) {
    return responder(fallo(400, 'Solicitud no válida.'));
  }
  try {
    return responder(atender_(datos));
  } catch (err) {
    console.error('[doPost] ' + (datos.accion || '') + ': ' + (err && err.stack || err));
    return responder(fallo(500, 'No se pudo completar la operación. Intenta de nuevo.'));
  }
}

function atender_(datos) {
  var accion = String(datos.accion || '');
  switch (accion) {
    // Públicas (página del alumno)
    case 'estado': return estadoPublico_();
    case 'alerta': return crearAlerta_(datos);
    // Panel del equipo
    case 'entrarPanel': return entrar_(datos.password, 'PANEL_PASSWORD', 'panel', 'el panel del equipo');
    case 'entrarGoogle': return entrarGoogle_(datos);
    case 'listar': return conSesion_(datos, 'panel', function () { return listar_(datos); });
    case 'reporte': return conSesion_(datos, 'panel', reporte_);
    case 'atender': return conSesion_(datos, 'panel', function () { return tomarAlerta_(datos); });
    case 'cerrar':
    case 'canalizar': return conSesion_(datos, 'panel', function () { return cerrarAlerta_(datos, accion); });
    case 'prueba': return conSesion_(datos, 'panel', alertaPrueba_);
    case 'configuracion': return conSesion_(datos, 'panel', function () { return guardarConfiguracion_(datos); });
    // Administración del equipo
    case 'entrarAdmin': return entrar_(datos.password, 'ADMIN_PASSWORD', 'admin', 'la administración');
    case 'equipo': return conSesion_(datos, 'admin', function () { return equipo_(datos); });
    case 'salir': cerrarSesion_(datos.token); return { ok: true };
    // Avisos del Departamento (ver Avisos.gs)
    case 'aviso': return recibirAviso_(datos);
    case 'avisosListar': return conSesionAvisos_(datos, function () { return listarAvisos_(datos); });
    case 'avisosMarcar': return conSesionAvisos_(datos, function (sesion) { return marcarAviso_(datos, sesion); });
    case 'avisosBorrar': return conSesionAvisos_(datos, function () { return borrarAvisos_(datos); });
    case 'avisosConfig': return conSesionAvisos_(datos, function () { return guardarConfigAvisos_(datos); });
    case 'avisosPrueba': return conSesionAvisos_(datos, pruebaAvisos_);
    default: return fallo(400, 'Acción no válida.');
  }
}

function responder(objeto) {
  return ContentService.createTextOutput(JSON.stringify(objeto)).setMimeType(ContentService.MimeType.JSON);
}

function fallo(status, error) {
  return { ok: false, status: status, error: error };
}

/* ═════════════════════ PÁGINA DEL ALUMNO ═════════════════════ */

function estadoPublico_() {
  var config = leerConfiguracion_();
  return {
    ok: true,
    horario_texto: config.horario_texto,
    servicio_disponible: !estaFueraDeHorario_(new Date(), config),
    servicio_suspendido: Boolean(config.servicio_suspendido),
    mensaje_suspension: config.servicio_suspendido ? config.mensaje_suspension : ''
  };
}

function crearAlerta_(datos) {
  var ahora = new Date();
  var config = leerConfiguracion_();
  var fuera = estaFueraDeHorario_(ahora, config);
  var alerta = {
    alumno_nombre: limpiarTexto_(datos.nombre, 60),
    ubicacion: limpiarTexto_(datos.ubicacion, 140),
    estado: 'nueva',
    created_date: ahora,
    fuera_de_horario: fuera,
    recordatorio_enviado: false,
    es_prueba: false
  };
  var id = nuevoId_();
  fsCrear_(COL_ALERTAS, id, alerta);
  cambiarVersion_();

  if (registrarRafaga_(ahora)) {
    var mensaje = mensajeAlertaNueva_(alerta, fuera);
    enviarTelegram_(mensaje);
    enviarCorreo_('Nueva alerta en el Departamento Psicopedagógico', mensaje);
  }

  return {
    ok: true,
    servicio_disponible: !fuera,
    servicio_suspendido: Boolean(config.servicio_suspendido),
    mensaje_suspension: config.servicio_suspendido ? config.mensaje_suspension : ''
  };
}

/**
 * Lleva la cuenta de alertas recientes. Devuelve true si se debe avisar de esta
 * alerta. Si llegan demasiadas seguidas, se guardan todas pero se manda un solo
 * aviso para no inundar el grupo de Telegram.
 */
function registrarRafaga_(ahora) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var props = PropertiesService.getScriptProperties();
    var t = ahora.getTime();
    var lista = leerLista_(props, 'RAFAGA').filter(function (x) { return t - x < RAFAGA_MS; });
    lista.push(t);
    props.setProperty('RAFAGA', JSON.stringify(lista));
    if (lista.length <= RAFAGA_MAX) return true;

    var ultimoAviso = Number(props.getProperty('RAFAGA_AVISO') || 0);
    if (t - ultimoAviso > RAFAGA_MS) {
      props.setProperty('RAFAGA_AVISO', String(t));
      var texto = '⚠️ Llegaron más de ' + RAFAGA_MAX + ' alertas en 10 minutos. Todas quedaron guardadas; '
        + 'por ahora no se avisará una por una. Revisa el panel: ' + urlPanel_();
      enviarTelegram_(texto);
      enviarCorreo_('Muchas alertas seguidas', texto);
    }
    return false;
  } finally {
    lock.releaseLock();
  }
}

/* ═════════════════════ CONTRASEÑAS Y SESIONES ═════════════════════ */

function entrar_(password, secreto, tipo, servicio) {
  if (soloGoogle_()) {
    return fallo(403, 'La entrada con contraseña ya no está disponible. Entra con tu cuenta de Google del equipo en ' + urlPanel_());
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var props = PropertiesService.getScriptProperties();
    var ahora = Date.now();
    var fallos = leerLista_(props, 'FALLOS').filter(function (x) { return ahora - x < VENTANA_MS; });
    if (fallos.length >= MAX_INTENTOS) {
      return fallo(429, 'Demasiados intentos fallidos. Por seguridad, espera 15 minutos antes de volver a intentar.');
    }
    var esperada = leerSecreto_(secreto);
    if (!esperada) {
      return fallo(500, 'El acceso a ' + servicio + ' no está configurado: falta la propiedad ' + secreto + '.');
    }
    if (!iguales_(sha256_(String(password || '')), sha256_(esperada))) {
      fallos.push(ahora);
      props.setProperty('FALLOS', JSON.stringify(fallos));
      return fallo(401, 'Contraseña incorrecta.');
    }
  } finally {
    lock.releaseLock();
  }

  var token = Utilities.getUuid() + Utilities.getUuid().replace(/-/g, '');
  CacheService.getScriptCache().put('S_' + token, JSON.stringify({ tipo: tipo, h: huella_(secreto) }), SESION_SEG);
  var respuesta = { ok: true, token: token };
  if (tipo === 'admin') respuesta.integrantes = listarIntegrantes_();
  return respuesta;
}

function conSesion_(datos, tipo, accion) {
  var token = String(datos.token || '');
  var crudo = token ? CacheService.getScriptCache().get('S_' + token) : null;
  var sesion = crudo ? JSON.parse(crudo) : null;
  if (sesion && sesion.correo) {
    // Sesión con cuenta de Google: se vuelve a revisar que el correo siga autorizado.
    var permisos = permisosCorreo_(sesion.correo);
    if (sesion.tipo !== tipo || !(tipo === 'admin' ? permisos.admin : permisos.panel)) {
      return fallo(401, 'Tu sesión terminó o tu cuenta ya no está autorizada. Vuelve a entrar.');
    }
    return accion();
  }
  var secreto = tipo === 'admin' ? 'ADMIN_PASSWORD' : 'PANEL_PASSWORD';
  if (soloGoogle_() || !sesion || sesion.tipo !== tipo || sesion.h !== huella_(secreto)) {
    return fallo(401, 'Tu sesión terminó o la contraseña cambió. Vuelve a escribirla.');
  }
  return accion();
}

/* ═════════════════════ ENTRADA CON CUENTA DE GOOGLE ═════════════════════ */

function soloGoogle_() {
  return /^s[ií]$/i.test(String(leerSecreto_('SOLO_GOOGLE') || '').trim());
}

function normalizarCorreo_(c) {
  return String(c || '').trim().toLowerCase();
}

function correoValido_(c) {
  return /^[^\s@,;]+@[^\s@,;]+\.[a-z]{2,}$/i.test(c);
}

function correosAdmin_() {
  return String(leerSecreto_('ADMIN_CORREOS') || '').split(/[,;\s]+/)
    .map(normalizarCorreo_).filter(correoValido_);
}

/** Qué puede abrir un correo: el panel (integrante activo o administrador) y la administración. */
function permisosCorreo_(correo) {
  correo = normalizarCorreo_(correo);
  if (!correo) return { panel: false, admin: false, nombre: '' };
  var admin = correosAdmin_().indexOf(correo) >= 0;
  var cache = CacheService.getScriptCache();
  var crudo = cache.get('MIEMBROS_CORREO');
  var miembros = crudo ? JSON.parse(crudo) : null;
  if (!miembros) {
    miembros = fsListar_(COL_MIEMBROS)
      .filter(function (m) { return m.activo !== false && m.correo; })
      .map(function (m) { return { correo: normalizarCorreo_(m.correo), nombre: limpiarTexto_(m.nombre, 80) }; });
    cache.put('MIEMBROS_CORREO', JSON.stringify(miembros), 60);
  }
  var miembro = miembros.filter(function (m) { return m.correo === correo; })[0];
  return { panel: admin || Boolean(miembro), admin: admin, nombre: miembro ? miembro.nombre : '' };
}

/** Comprueba con Google el inicio de sesión hecho en el panel y abre una sesión. */
function entrarGoogle_(datos) {
  var tipo = datos.tipo === 'admin' ? 'admin' : datos.tipo === 'avisos' ? 'avisos' : 'panel';
  var idToken = String(datos.idToken || '');
  if (!idToken || idToken.length > 5000) return fallo(400, 'Falta el inicio de sesión de Google.');
  var r = UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + FIREBASE_CLAVE_WEB, {
    method: 'post',
    contentType: 'application/json',
    headers: { Referer: ORIGEN_PANEL + '/' },
    payload: JSON.stringify({ idToken: idToken }),
    muteHttpExceptions: true
  });
  if (r.getResponseCode() !== 200) {
    console.warn('[entrarGoogle] ' + r.getResponseCode() + ' ' + r.getContentText().slice(0, 300));
    return fallo(401, 'Google no confirmó tu inicio de sesión. Sal y vuelve a entrar.');
  }
  var usuario = (JSON.parse(r.getContentText()).users || [])[0] || {};
  var correo = normalizarCorreo_(usuario.email);
  if (!correo || usuario.emailVerified !== true) {
    return fallo(403, 'Tu cuenta de Google no tiene un correo verificado.');
  }
  var permisos = permisosCorreo_(correo);
  var autorizado = tipo === 'avisos' ? permisoAvisos_(correo) : (tipo === 'admin' ? permisos.admin : permisos.panel);
  if (!autorizado) {
    console.warn('[entrarGoogle] cuenta no autorizada para ' + tipo);
    return fallo(403, 'La cuenta ' + correo + ' no está autorizada. Pide al administrador que la agregue al equipo.');
  }
  var token = Utilities.getUuid() + Utilities.getUuid().replace(/-/g, '');
  CacheService.getScriptCache().put('S_' + token, JSON.stringify({ tipo: tipo, correo: correo }), SESION_SEG);
  var respuesta = { ok: true, token: token, correo: correo, nombre: permisos.nombre, admin: permisos.admin };
  if (tipo === 'admin') respuesta.integrantes = listarIntegrantes_();
  return respuesta;
}

function cerrarSesion_(token) {
  if (token) CacheService.getScriptCache().remove('S_' + String(token));
}

// Huella corta de la contraseña actual: si la contraseña cambia, las sesiones abiertas se cierran.
function huella_(secreto) {
  return Utilities.base64Encode(sha256_('sesion:' + (leerSecreto_(secreto) || ''))).slice(0, 16);
}

function sha256_(texto) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, texto, Utilities.Charset.UTF_8);
}

function iguales_(a, b) {
  var dif = a.length ^ b.length;
  for (var i = 0; i < Math.max(a.length, b.length); i++) dif |= (a[i] || 0) ^ (b[i] || 0);
  return dif === 0;
}

/* ═════════════════════ PANEL DEL EQUIPO ═════════════════════ */

/**
 * Para no gastar la cuota de Google, el panel manda la "versión" que ya tiene.
 * Si nada cambió desde entonces, no se consulta Firestore.
 */
function listar_(datos) {
  var version = versionActual_();
  if (datos.version && datos.version === version) {
    return { ok: true, sinCambios: true, version: version };
  }
  var resultados = fsVarios_([
    consultaAlertas_(200),
    { ruta: COL_CONFIG + '/' + DOC_CONFIG, metodo: 'get' },
    { ruta: COL_MIEMBROS, metodo: 'get', lista: true }
  ]);
  var nombres = resultados[2]
    .filter(function (m) { return m.activo !== false && limpiarTexto_(m.nombre, 80); })
    .map(function (m) { return limpiarTexto_(m.nombre, 80); })
    .sort(function (a, b) { return a.localeCompare(b, 'es'); });
  return {
    ok: true,
    version: version,
    alertas: resultados[0],
    configuracion: mezclarConfig_(resultados[1]),
    nombres: nombres
  };
}

function reporte_() {
  var alertas = fsConsulta_(consultaAlertas_(1000).cuerpo);
  return {
    ok: true,
    alertas: alertas.map(function (a) {
      return {
        id: a.id,
        alumno_nombre: a.alumno_nombre || '',
        ubicacion: a.ubicacion || '',
        created_date: a.created_date,
        hora_atencion: a.hora_atencion || null,
        hora_cierre: a.hora_cierre || null,
        estado: a.estado,
        atendida_por_nombre: a.atendida_por_nombre || '',
        resultado_cierre: a.resultado_cierre || '',
        es_prueba: Boolean(a.es_prueba),
        fuera_de_horario: Boolean(a.fuera_de_horario)
      };
    })
  };
}

function tomarAlerta_(datos) {
  var id = limpiarId_(datos.id);
  if (!id) return fallo(400, 'Falta la alerta.');
  var nombre = resolverNombre_(datos.nombre);
  if (!nombre) return fallo(400, 'Ese nombre no está registrado en el equipo. Pídele al administrador que lo agregue.');

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  var actualizada;
  try {
    var alerta = fsLeer_(COL_ALERTAS, id);
    if (!alerta) return fallo(404, 'La alerta no existe.');
    if (alerta.estado === 'en_atencion') {
      return fallo(409, 'Esta alerta ya la tomó ' + (alerta.atendida_por_nombre || 'otra persona') + '.');
    }
    if (alerta.estado !== 'nueva') return fallo(409, 'Esta alerta ya está cerrada.');
    var cambios = { estado: 'en_atencion', atendida_por_nombre: nombre, hora_atencion: new Date() };
    fsActualizar_(COL_ALERTAS, id, cambios);
    actualizada = Object.assign(alerta, cambios);
    cambiarVersion_();
  } finally {
    lock.releaseLock();
  }
  enviarTelegram_('✅ Alerta en atención por ' + nombre + '.');
  return { ok: true, alerta: serializar_(actualizada) };
}

function cerrarAlerta_(datos, accion) {
  var id = limpiarId_(datos.id);
  if (!id) return fallo(400, 'Falta la alerta.');
  var nombre = resolverNombre_(datos.nombre);
  if (!nombre) return fallo(400, 'Elige tu nombre antes de cerrar la alerta.');
  var resultado = accion === 'canalizar' ? 'canalizada' : String(datos.resultado || '');
  if (RESULTADOS.indexOf(resultado) < 0) return fallo(400, 'Elige un resultado de cierre.');
  var nota = limpiarNota_(datos.nota, 4000);

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  var actualizada;
  try {
    var alerta = fsLeer_(COL_ALERTAS, id);
    if (!alerta) return fallo(404, 'La alerta no existe.');
    if (alerta.estado === 'cerrada') return fallo(409, 'Esta alerta ya está cerrada.');
    var ahora = new Date();
    var cambios = { estado: 'cerrada', resultado_cierre: resultado, nota_cierre: nota, hora_cierre: ahora };
    if (!alerta.atendida_por_nombre) {
      cambios.atendida_por_nombre = nombre;
      cambios.hora_atencion = alerta.hora_atencion || ahora;
    }
    fsActualizar_(COL_ALERTAS, id, cambios);
    actualizada = Object.assign(alerta, cambios);
    cambiarVersion_();
  } finally {
    lock.releaseLock();
  }
  if (!actualizada.es_prueba) {
    enviarTelegram_('🔒 Alerta cerrada por ' + (actualizada.atendida_por_nombre || nombre) + '.');
  }
  return { ok: true, alerta: serializar_(actualizada) };
}

function alertaPrueba_() {
  var ahora = new Date();
  var config = leerConfiguracion_();
  var alerta = {
    alumno_nombre: '',
    ubicacion: '',
    estado: 'nueva',
    created_date: ahora,
    fuera_de_horario: estaFueraDeHorario_(ahora, config),
    recordatorio_enviado: false,
    es_prueba: true
  };
  fsCrear_(COL_ALERTAS, nuevoId_(), alerta);
  cambiarVersion_();
  var mensaje = mensajeAlertaNueva_(alerta, alerta.fuera_de_horario);
  var telegram = enviarTelegram_(mensaje);
  var correo = enviarCorreo_('Alerta de prueba', mensaje);
  return {
    ok: true,
    aviso: 'Alerta de prueba creada. Telegram: ' + (telegram ? 'enviado' : 'NO se envió') +
      ' · Correo: ' + (correo ? 'enviado' : 'NO se envió') + '.'
  };
}

function guardarConfiguracion_(datos) {
  var c = datos.configuracion || {};
  var minutos = Number(c.minutos_recordatorio);
  if (!isFinite(minutos) || minutos < 1 || minutos > 1440) {
    return fallo(400, 'Los minutos de recordatorio deben estar entre 1 y 1440.');
  }
  var valores = {
    horario_texto: limpiarTexto_(c.horario_texto, 160) || CONFIG_DEFECTO.horario_texto,
    minutos_recordatorio: Math.round(minutos),
    servicio_suspendido: Boolean(c.servicio_suspendido),
    mensaje_suspension: limpiarTexto_(c.mensaje_suspension, 300) || CONFIG_DEFECTO.mensaje_suspension
  };
  fsEscribir_(COL_CONFIG, DOC_CONFIG, valores);
  CacheService.getScriptCache().remove('CONFIG');
  cambiarVersion_();
  return { ok: true, configuracion: valores, aviso: 'Configuración guardada.' };
}

function resolverNombre_(valor) {
  var buscado = limpiarTexto_(valor, 80).toLowerCase();
  if (!buscado) return null;
  var activos = fsListar_(COL_MIEMBROS).filter(function (m) { return m.activo !== false; });
  for (var i = 0; i < activos.length; i++) {
    var nombre = limpiarTexto_(activos[i].nombre, 80);
    if (nombre.toLowerCase() === buscado) return nombre;
  }
  return null;
}

/* ═════════════════════ ADMINISTRACIÓN DEL EQUIPO ═════════════════════ */

function equipo_(datos) {
  var sub = String(datos.sub || 'listar');
  var aviso = '';
  if (sub === 'agregar') {
    var nombre = limpiarTexto_(datos.nombre, 60);
    if (nombre.length < 2) return fallo(400, 'Escribe el nombre del integrante.');
    var correo = normalizarCorreo_(datos.correo);
    if (correo && !correoValido_(correo)) return fallo(400, 'Revisa el correo de Google del integrante.');
    var existentes = fsListar_(COL_MIEMBROS);
    var repetido = existentes.filter(function (m) {
      return limpiarTexto_(m.nombre, 60).toLowerCase() === nombre.toLowerCase()
        || (correo && normalizarCorreo_(m.correo) === correo);
    })[0];
    var cambios = { activo: true, nombre: nombre };
    if (correo) cambios.correo = correo;
    if (repetido) {
      fsActualizar_(COL_MIEMBROS, repetido.id, cambios);
      aviso = 'Esa persona ya estaba registrada: se actualizaron sus datos y se reactivó su acceso.';
    } else {
      fsCrear_(COL_MIEMBROS, nuevoId_(), cambios);
      aviso = 'Integrante agregado.';
    }
  } else if (sub === 'correo') {
    var idCorreo = limpiarId_(datos.id);
    var nuevoCorreo = normalizarCorreo_(datos.correo);
    if (!idCorreo) return fallo(400, 'Falta el integrante.');
    if (nuevoCorreo && !correoValido_(nuevoCorreo)) return fallo(400, 'Revisa el correo de Google del integrante.');
    fsActualizar_(COL_MIEMBROS, idCorreo, { correo: nuevoCorreo });
    aviso = nuevoCorreo ? 'Correo guardado.' : 'Correo quitado: esa persona ya no puede entrar al panel.';
  } else if (sub === 'activar' || sub === 'desactivar') {
    var id = limpiarId_(datos.id);
    if (!id) return fallo(400, 'Falta el integrante.');
    fsActualizar_(COL_MIEMBROS, id, { activo: sub === 'activar' });
    aviso = sub === 'activar' ? 'Integrante reactivado.' : 'Integrante desactivado.';
  } else if (sub === 'eliminar') {
    var idEliminar = limpiarId_(datos.id);
    if (!idEliminar) return fallo(400, 'Falta el integrante.');
    fsBorrar_(COL_MIEMBROS, idEliminar);
    aviso = 'Integrante eliminado.';
  } else if (sub !== 'listar') {
    return fallo(400, 'Acción no válida.');
  }
  if (sub !== 'listar') {
    cambiarVersion_();
    CacheService.getScriptCache().remove('MIEMBROS_CORREO');
  }
  return { ok: true, aviso: aviso, integrantes: listarIntegrantes_() };
}

function listarIntegrantes_() {
  return fsListar_(COL_MIEMBROS)
    .map(function (m) { return { id: m.id, nombre: limpiarTexto_(m.nombre, 60), correo: normalizarCorreo_(m.correo), activo: m.activo !== false }; })
    .filter(function (m) { return m.nombre; })
    .sort(function (a, b) { return a.nombre.localeCompare(b.nombre, 'es'); });
}

/* ═════════════════════ RECORDATORIO (ACTIVADOR CADA 5 MINUTOS) ═════════════════════ */

/** La ejecuta el activador de tiempo. Avisa de las alertas que siguen sin atender. */
function recordatorioSinAtender() {
  var config = leerConfiguracion_();
  var minutos = Number(config.minutos_recordatorio) > 0 ? Number(config.minutos_recordatorio) : 5;
  var limite = Date.now() - minutos * 60 * 1000;
  var nuevas = fsConsulta_({
    structuredQuery: {
      from: [{ collectionId: COL_ALERTAS }],
      where: { fieldFilter: { field: { fieldPath: 'estado' }, op: 'EQUAL', value: { stringValue: 'nueva' } } },
      limit: 100
    }
  });
  var pendientes = nuevas.filter(function (a) {
    return !a.es_prueba && !a.recordatorio_enviado && new Date(a.created_date).getTime() < limite;
  }).slice(0, 20);

  pendientes.forEach(function (a) {
    var transcurridos = Math.max(minutos, Math.round((Date.now() - new Date(a.created_date).getTime()) / 60000));
    var mensaje = '⏰ Alerta SIN ATENDER desde hace ' + transcurridos + ' minutos. Abre el panel: ' + urlPanel_();
    enviarTelegram_(mensaje);
    enviarCorreo_('Alerta sin atender', mensaje);
    fsActualizar_(COL_ALERTAS, a.id, { recordatorio_enviado: true });
  });
  if (pendientes.length) cambiarVersion_();
}

/** Ejecútala UNA vez desde el editor para crear el activador de cada 5 minutos. */
function instalarRecordatorio() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'recordatorioSinAtender') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('recordatorioSinAtender').timeBased().everyMinutes(5).create();
  console.log('Listo: el recordatorio revisará las alertas sin atender cada 5 minutos.');
}

/**
 * Ejecútala desde el editor para revisar tu configuración: comprueba las
 * propiedades, la conexión con Firestore y manda un mensaje de prueba a
 * Telegram y al correo de respaldo. No crea ninguna alerta.
 */
function probarConfiguracion() {
  var faltan = ['TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHAT_ID', 'CORREO_ADMIN', 'PANEL_PASSWORD', 'ADMIN_PASSWORD']
    .filter(function (n) { return !leerSecreto_(n); });
  console.log(faltan.length ? '⚠️ Faltan estas propiedades: ' + faltan.join(', ') : '✓ Están todas las propiedades.');
  try {
    fsListar_(COL_MIEMBROS);
    console.log('✓ Firestore responde (proyecto ' + proyecto_() + ').');
  } catch (err) {
    console.log('✗ Firestore no respondió: ' + err.message);
  }
  var texto = '🧪 Prueba de configuración de Alerta Psicopedagógico. Si ves este mensaje, los avisos funcionan.';
  console.log(enviarTelegram_(texto) ? '✓ Telegram enviado.' : '✗ Telegram NO se envió (revisa el token y el chat).');
  console.log(enviarCorreo_('Prueba de configuración', texto) ? '✓ Correo enviado.' : '✗ Correo NO se envió (revisa CORREO_ADMIN).');
  console.log('Panel: ' + urlPanel_());
}

/* ═════════════════════ AVISOS ═════════════════════ */

function mensajeAlertaNueva_(alerta, fuera) {
  var prueba = alerta.es_prueba ? '🧪 PRUEBA – ' : '';
  var horario = fuera ? '(FUERA DE HORARIO) ' : '';
  var hora = Utilities.formatDate(new Date(alerta.created_date), ZONA, 'dd/MM/yyyy HH:mm');
  // Por privacidad, el aviso no incluye nombre ni ubicación: solo que existe una alerta y su hora.
  return '🚨 ' + prueba + horario + 'Nueva alerta en el Departamento Psicopedagógico.\nHora: ' + hora +
    '\nAbre el panel para ver el detalle y presionar «Yo la atiendo»: ' + urlPanel_();
}

function enviarTelegram_(texto) {
  var token = leerSecreto_('TELEGRAM_BOT_TOKEN');
  var chat = leerSecreto_('TELEGRAM_CHAT_ID');
  if (!token || !chat) {
    console.error('[telegram] Falta TELEGRAM_BOT_TOKEN o TELEGRAM_CHAT_ID.');
    return false;
  }
  try {
    var r = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({ chat_id: chat, text: texto, disable_web_page_preview: true }),
      muteHttpExceptions: true
    });
    if (r.getResponseCode() !== 200) {
      console.error('[telegram] Respuesta ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 300));
      return false;
    }
    return true;
  } catch (err) {
    console.error('[telegram] ' + err.message);
    return false;
  }
}

function enviarCorreo_(asunto, texto) {
  var correos = String(leerSecreto_('CORREO_ADMIN') || '')
    .split(/[,;]+/)
    .map(function (c) { return c.trim().toLowerCase(); })
    .filter(function (c) { return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(c); });
  if (!correos.length) {
    console.error('[correo] CORREO_ADMIN no tiene correos válidos.');
    return false;
  }
  try {
    MailApp.sendEmail({ to: correos.join(','), subject: asunto, body: texto, name: 'Alerta Psicopedagógico UPN 112' });
    return true;
  } catch (err) {
    console.error('[correo] ' + err.message);
    return false;
  }
}

function urlPanel_() {
  return leerSecreto_('PANEL_URL') || PANEL_URL_DEFECTO;
}

/* ═════════════════════ HORARIO Y CONFIGURACIÓN ═════════════════════ */

function estaFueraDeHorario_(fecha, config) {
  if (config && config.servicio_suspendido) return true;
  var dia = Number(Utilities.formatDate(fecha, ZONA, 'u'));   // 1 = lunes … 7 = domingo
  var hora = Number(Utilities.formatDate(fecha, ZONA, 'H'));
  return !(dia >= 1 && dia <= 5 && hora >= 7 && hora < 15);
}

function leerConfiguracion_() {
  var cache = CacheService.getScriptCache();
  var guardada = cache.get('CONFIG');
  if (guardada) return JSON.parse(guardada);
  var config = mezclarConfig_(fsLeer_(COL_CONFIG, DOC_CONFIG));
  cache.put('CONFIG', JSON.stringify(config), 300);
  return config;
}

function mezclarConfig_(doc) {
  var c = Object.assign({}, CONFIG_DEFECTO);
  if (doc) {
    ['horario_texto', 'minutos_recordatorio', 'servicio_suspendido', 'mensaje_suspension'].forEach(function (k) {
      if (doc[k] !== undefined && doc[k] !== null) c[k] = doc[k];
    });
  }
  return c;
}

/* ═════════════════════ VERSIÓN DE LOS DATOS ═════════════════════ */

function versionActual_() {
  var cache = CacheService.getScriptCache();
  var v = cache.get('VERSION');
  if (!v) {
    v = String(Date.now());
    cache.put('VERSION', v, 21600);
  }
  return v;
}

function cambiarVersion_() {
  CacheService.getScriptCache().put('VERSION', String(Date.now()) + '-' + Math.floor(Math.random() * 1e6), 21600);
}

/* ═════════════════════ FIRESTORE (API REST CON TU CUENTA) ═════════════════════ */
// Las peticiones usan el permiso de la cuenta que implementa el script, por eso
// las reglas de Firestore pueden bloquear por completo estas colecciones al navegador.

function proyecto_() {
  return leerSecreto_('FIREBASE_PROYECTO') || PROYECTO_DEFECTO;
}

function baseFs_() {
  return 'https://firestore.googleapis.com/v1/projects/' + proyecto_() + '/databases/(default)/documents';
}

function opcionesFs_(metodo, cuerpo) {
  var headers = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() };
  if (PropertiesService.getScriptProperties().getProperty('FS_USER_PROJECT') === 'si') {
    headers['X-Goog-User-Project'] = proyecto_();
  }
  var o = { method: metodo, headers: headers, muteHttpExceptions: true };
  if (cuerpo !== undefined) {
    o.contentType = 'application/json';
    o.payload = JSON.stringify(cuerpo);
  }
  return o;
}

function fsPeticion_(url, metodo, cuerpo) {
  var r = UrlFetchApp.fetch(url, opcionesFs_(metodo, cuerpo));
  var codigo = r.getResponseCode();
  var texto = r.getContentText();
  // Si Google atribuye la petición al proyecto oculto de Apps Script, se repite
  // indicando el proyecto de Firebase y se recuerda para las siguientes.
  if (codigo === 403 && /SERVICE_DISABLED|has not been used in project/i.test(texto)) {
    PropertiesService.getScriptProperties().setProperty('FS_USER_PROJECT', 'si');
    r = UrlFetchApp.fetch(url, opcionesFs_(metodo, cuerpo));
    codigo = r.getResponseCode();
    texto = r.getContentText();
  }
  if (codigo === 404 && metodo === 'get') return null;
  if (codigo < 200 || codigo >= 300) {
    throw new Error('Firestore ' + codigo + ': ' + texto.slice(0, 400));
  }
  return texto ? JSON.parse(texto) : {};
}

function fsLeer_(coleccion, id) {
  var doc = fsPeticion_(baseFs_() + '/' + coleccion + '/' + encodeURIComponent(id), 'get');
  return doc ? deDocumento_(doc) : null;
}

function fsListar_(coleccion) {
  var salida = [];
  var pagina = '';
  do {
    var url = baseFs_() + '/' + coleccion + '?pageSize=300' + (pagina ? '&pageToken=' + encodeURIComponent(pagina) : '');
    var r = fsPeticion_(url, 'get') || {};
    (r.documents || []).forEach(function (d) { salida.push(deDocumento_(d)); });
    pagina = r.nextPageToken || '';
  } while (pagina);
  return salida;
}

function fsCrear_(coleccion, id, datos) {
  fsPeticion_(baseFs_() + '/' + coleccion + '?documentId=' + encodeURIComponent(id), 'post', { fields: aCampos_(datos) });
}

function fsEscribir_(coleccion, id, datos) {
  fsPeticion_(baseFs_() + '/' + coleccion + '/' + encodeURIComponent(id), 'patch', { fields: aCampos_(datos) });
}

function fsActualizar_(coleccion, id, cambios) {
  var mascara = Object.keys(cambios).map(function (k) { return 'updateMask.fieldPaths=' + encodeURIComponent(k); }).join('&');
  fsPeticion_(baseFs_() + '/' + coleccion + '/' + encodeURIComponent(id) + '?' + mascara +
    '&currentDocument.exists=true', 'patch', { fields: aCampos_(cambios) });
}

function fsBorrar_(coleccion, id) {
  fsPeticion_(baseFs_() + '/' + coleccion + '/' + encodeURIComponent(id), 'delete');
}

function consultaAlertas_(limite) {
  return {
    ruta: ':runQuery',
    metodo: 'post',
    consulta: true,
    cuerpo: {
      structuredQuery: {
        from: [{ collectionId: COL_ALERTAS }],
        orderBy: [{ field: { fieldPath: 'created_date' }, direction: 'DESCENDING' }],
        limit: limite
      }
    }
  };
}

function fsConsulta_(cuerpo) {
  var r = fsPeticion_(baseFs_() + ':runQuery', 'post', cuerpo) || [];
  return r.filter(function (x) { return x.document; }).map(function (x) { return serializar_(deDocumento_(x.document)); });
}

/** Hace varias lecturas a la vez (para que el panel cargue más rápido). */
function fsVarios_(peticiones) {
  var lista = peticiones.map(function (p) {
    var url = p.ruta.charAt(0) === ':' ? baseFs_() + p.ruta : baseFs_() + '/' + p.ruta + (p.lista ? '?pageSize=300' : '');
    var o = opcionesFs_(p.metodo, p.cuerpo);
    o.url = url;
    return o;
  });
  var respuestas = UrlFetchApp.fetchAll(lista);
  return respuestas.map(function (r, i) {
    var p = peticiones[i];
    var codigo = r.getResponseCode();
    if (codigo === 404 && !p.lista && !p.consulta) return null;
    if (codigo === 403 && /SERVICE_DISABLED|has not been used in project/i.test(r.getContentText())) {
      // Repite esa lectura por la vía normal (que ajusta el proyecto).
      if (p.consulta) return fsConsulta_(p.cuerpo);
      if (p.lista) return fsListar_(p.ruta);
      var partes = p.ruta.split('/');
      return fsLeer_(partes[0], partes[1]);
    }
    if (codigo < 200 || codigo >= 300) throw new Error('Firestore ' + codigo + ': ' + r.getContentText().slice(0, 400));
    var json = JSON.parse(r.getContentText() || '{}');
    if (p.consulta) {
      return json.filter(function (x) { return x.document; }).map(function (x) { return serializar_(deDocumento_(x.document)); });
    }
    if (p.lista) return (json.documents || []).map(deDocumento_);
    return deDocumento_(json);
  });
}

/* ─── Conversión entre objetos y el formato de Firestore ─── */

function aCampos_(obj) {
  var campos = {};
  Object.keys(obj).forEach(function (k) { campos[k] = aValor_(obj[k]); });
  return campos;
}

function aValor_(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  return { stringValue: String(v) };
}

function deDocumento_(doc) {
  var obj = { id: String(doc.name || '').split('/').pop() };
  var campos = doc.fields || {};
  Object.keys(campos).forEach(function (k) { obj[k] = deValor_(campos[k]); });
  return obj;
}

function deValor_(v) {
  if ('stringValue' in v) return v.stringValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('nullValue' in v) return null;
  return null;
}

function serializar_(a) {
  var copia = Object.assign({}, a);
  ['created_date', 'hora_atencion', 'hora_cierre'].forEach(function (k) {
    if (copia[k] instanceof Date) copia[k] = copia[k].toISOString();
  });
  return copia;
}

/* ═════════════════════ UTILIDADES ═════════════════════ */

function leerSecreto_(nombre) {
  var v = PropertiesService.getScriptProperties().getProperty(nombre);
  return v === null || v === undefined ? '' : String(v).trim();
}

function leerLista_(props, clave) {
  try {
    var l = JSON.parse(props.getProperty(clave) || '[]');
    return Array.isArray(l) ? l : [];
  } catch (err) {
    return [];
  }
}

function limpiarTexto_(valor, max) {
  return String(valor === null || valor === undefined ? '' : valor)
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

function limpiarNota_(valor, max) {
  return String(valor === null || valor === undefined ? '' : valor)
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, ' ')
    .trim()
    .slice(0, max);
}

function limpiarId_(valor) {
  var id = String(valor || '');
  return /^[A-Za-z0-9_-]{6,64}$/.test(id) ? id : '';
}

function nuevoId_() {
  return Utilities.getUuid().replace(/-/g, '');
}
