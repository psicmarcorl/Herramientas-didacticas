/**
 * ═══════════════════════════════════════════════════════════════════════
 *  AVISOS DEL DEPARTAMENTO PSICOPEDAGÓGICO UPN 112 · parte del mismo servidor
 * ═══════════════════════════════════════════════════════════════════════
 *  Reemplaza a la app de Base44 "Avisos del Departamento Psicopedagógico".
 *  Va en el MISMO proyecto de Apps Script que la Alerta, así que reutiliza:
 *   - el token y el grupo de Telegram (TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID),
 *   - el permiso de tu cuenta para Firestore (proyecto herramientas-aula),
 *   - la entrada con cuenta de Google del panel privado.
 *
 *  Qué hace:
 *   - Recibe cada respuesta de las 3 hojas (talleres, atención vía tutoría y
 *     atención vía alumno), la guarda en Firestore y avisa por Telegram,
 *     salvo que Telegram esté apagado o sea horario de silencio.
 *   - Atiende el panel https://herramientas-aula.web.app/avisos/
 *
 *  Propiedades del script nuevas (Configuración del proyecto → Propiedades del script):
 *    AVISOS_TOKEN     clave larga que las 3 hojas mandan con cada respuesta
 *  Opcionales:
 *    AVISOS_CORREOS   otros correos de Google que pueden abrir el panel de avisos,
 *                     separados por comas (siempre pueden los de ADMIN_CORREOS)
 *    AVISOS_URL       dirección del panel de avisos (por omisión la de Firebase Hosting)
 * ═══════════════════════════════════════════════════════════════════════
 */

var COL_AVISOS = 'avisos_notificaciones';
var COL_AVISOS_CONFIG = 'avisos_config';
var DOC_AVISOS_CONFIG = 'general';
var AVISOS_URL_DEFECTO = 'https://herramientas-aula.web.app/avisos/';
var AVISOS_TIPOS = ['taller', 'atencion_tutoria', 'atencion_alumno'];
var AVISOS_ESTADOS = ['nueva', 'vista', 'atendida'];
var AVISOS_LIMITE = 500;

var AVISOS_CONFIG_DEFECTO = {
  telegram_activo: true,
  silencio_activo: false,
  silencio_desde: '14:00',
  silencio_hasta: '16:00'
};

// Campos de la solicitud de taller y su largo máximo (los mismos que tenía Base44).
var AVISOS_CAMPOS_TALLER = {
  correo_envio: 200, docente: 200, correo_institucional: 200, carrera: 200,
  grado: 200, grupo: 200, tema: 300, fecha_tentativa: 200, hora_propuesta: 200,
  comentarios: 2000, edificio: 200, salon: 200
};

/* ═════════════════════ ENTRADA DESDE LAS HOJAS ═════════════════════ */

/**
 * Lo llama el script de cada hoja de respuestas.
 * Cuerpo: { accion: 'aviso', clave: AVISOS_TOKEN, tipo, marca_temporal, enlace_hoja, ...campos del taller }
 * (Apps Script no deja leer encabezados, por eso la clave va en el cuerpo).
 */
function recibirAviso_(datos) {
  var esperada = leerSecreto_('AVISOS_TOKEN');
  if (!esperada) {
    console.error('[aviso] Falta la propiedad AVISOS_TOKEN.');
    return fallo(503, 'El servidor de avisos no está configurado.');
  }
  if (!iguales_(sha256_(String(datos.clave || '')), sha256_(esperada))) {
    return fallo(401, 'Clave no válida.');
  }
  var tipo = limpiarTexto_(datos.tipo, 40);
  if (AVISOS_TIPOS.indexOf(tipo) < 0) return fallo(400, 'Tipo de aviso no válido.');

  var ahora = new Date();
  var aviso = {
    tipo: tipo,
    estado: 'nueva',
    marca_temporal: limpiarTexto_(datos.marca_temporal, 120),
    enlace_hoja: enlaceSeguro_(datos.enlace_hoja),
    created_date: ahora
  };
  if (tipo === 'taller') {
    Object.keys(AVISOS_CAMPOS_TALLER).forEach(function (k) {
      aviso[k] = k === 'comentarios'
        ? limpiarNota_(datos[k], AVISOS_CAMPOS_TALLER[k])
        : limpiarTexto_(datos[k], AVISOS_CAMPOS_TALLER[k]);
    });
    var cantidad = Math.round(Number(datos.cantidad_alumnos));
    aviso.cantidad_alumnos = isFinite(cantidad) && cantidad > 0 && cantidad < 10000 ? cantidad : null;
  }

  var id = nuevoId_();
  fsCrear_(COL_AVISOS, id, aviso);
  cambiarVersionAvisos_();

  var config = leerConfigAvisos_();
  var silenciado = !config.telegram_activo || enSilencio_(ahora, config);
  if (!silenciado) enviarTelegram_(mensajeAviso_(aviso));
  return { ok: true, id: id, silenciado: silenciado };
}

function mensajeAviso_(a) {
  if (a.tipo === 'taller') {
    var grupo = [a.carrera, a.grado ? a.grado + '°' : '', a.grupo].filter(Boolean).join(' ');
    return '📚 Nueva solicitud de TALLER — ' + (a.docente || 'Sin nombre') +
      (grupo ? ', ' + grupo : '') +
      (a.tema ? ' — Tema: ' + a.tema : '') +
      '\nRevisa el panel: ' + urlAvisos_();
  }
  // Por privacidad, los avisos de atención nunca incluyen datos del alumno.
  var via = a.tipo === 'atencion_tutoria' ? 'vía tutoría' : 'vía alumno';
  return '🩺 Nueva solicitud de ATENCIÓN (' + via + '). Revisa el panel: ' + urlAvisos_();
}

function urlAvisos_() {
  return leerSecreto_('AVISOS_URL') || AVISOS_URL_DEFECTO;
}

/** Solo acepta enlaces https de Google (la hoja de respuestas). */
function enlaceSeguro_(valor) {
  var t = String(valor || '').trim().slice(0, 2000);
  return /^https:\/\/(docs|drive)\.google\.com\//i.test(t) ? t : '';
}

/* ═════════════════════ HORARIO DE SILENCIO ═════════════════════ */

function minutosDelDia_(hhmm) {
  var m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(hhmm || ''));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** true si la hora (en Ciudad de México) cae en el silencio; el rango puede cruzar la medianoche. */
function enSilencio_(fecha, config) {
  if (!config || !config.silencio_activo) return false;
  var desde = minutosDelDia_(config.silencio_desde);
  var hasta = minutosDelDia_(config.silencio_hasta);
  if (desde === null || hasta === null || desde === hasta) return false;
  var ahora = Number(Utilities.formatDate(fecha, ZONA, 'H')) * 60 + Number(Utilities.formatDate(fecha, ZONA, 'm'));
  return desde < hasta ? (ahora >= desde && ahora < hasta) : (ahora >= desde || ahora < hasta);
}

function leerConfigAvisos_() {
  var cache = CacheService.getScriptCache();
  var guardada = cache.get('AVISOS_CONFIG');
  if (guardada) return JSON.parse(guardada);
  var config = mezclarConfigAvisos_(fsLeer_(COL_AVISOS_CONFIG, DOC_AVISOS_CONFIG));
  cache.put('AVISOS_CONFIG', JSON.stringify(config), 300);
  return config;
}

function mezclarConfigAvisos_(doc) {
  var c = Object.assign({}, AVISOS_CONFIG_DEFECTO);
  if (doc) {
    Object.keys(AVISOS_CONFIG_DEFECTO).forEach(function (k) {
      if (doc[k] !== undefined && doc[k] !== null) c[k] = doc[k];
    });
  }
  return c;
}

/* ═════════════════════ PANEL DE AVISOS ═════════════════════ */

/** Quién puede abrir el panel de avisos: ADMIN_CORREOS y AVISOS_CORREOS. */
function permisoAvisos_(correo) {
  correo = normalizarCorreo_(correo);
  if (!correo) return false;
  var extra = String(leerSecreto_('AVISOS_CORREOS') || '').split(/[,;\s]+/)
    .map(normalizarCorreo_).filter(correoValido_);
  return correosAdmin_().concat(extra).indexOf(correo) >= 0;
}

/** El panel de avisos solo funciona con sesión de Google (no con la contraseña del equipo). */
function conSesionAvisos_(datos, accion) {
  var token = String(datos.token || '');
  var crudo = token ? CacheService.getScriptCache().get('S_' + token) : null;
  var sesion = crudo ? JSON.parse(crudo) : null;
  if (!sesion || sesion.tipo !== 'avisos' || !sesion.correo || !permisoAvisos_(sesion.correo)) {
    return fallo(401, 'Tu sesión terminó o tu cuenta ya no está autorizada. Vuelve a entrar.');
  }
  return accion(sesion);
}

function listarAvisos_(datos) {
  var version = versionAvisos_();
  if (datos.version && datos.version === version) {
    return { ok: true, sinCambios: true, version: version };
  }
  var r = fsVarios_([
    {
      ruta: ':runQuery', metodo: 'post', consulta: true,
      cuerpo: { structuredQuery: {
        from: [{ collectionId: COL_AVISOS }],
        orderBy: [{ field: { fieldPath: 'created_date' }, direction: 'DESCENDING' }],
        limit: AVISOS_LIMITE
      } }
    },
    { ruta: COL_AVISOS_CONFIG + '/' + DOC_AVISOS_CONFIG, metodo: 'get' }
  ]);
  return { ok: true, version: version, avisos: r[0], configuracion: mezclarConfigAvisos_(r[1]) };
}

function marcarAviso_(datos, sesion) {
  var id = limpiarId_(datos.id);
  var estado = String(datos.estado || '');
  if (!id || (estado !== 'vista' && estado !== 'atendida')) return fallo(400, 'Datos no válidos.');
  var cambios = { estado: estado };
  if (estado === 'atendida') {
    cambios.atendida_por = sesion.correo;
    cambios.fecha_atencion = new Date();
  }
  try {
    fsActualizar_(COL_AVISOS, id, cambios);
  } catch (err) {
    if (/Firestore 404/.test(err.message)) return fallo(404, 'Ese aviso ya no existe.');
    throw err;
  }
  cambiarVersionAvisos_();
  return { ok: true };
}

/** Borra un aviso atendido, o todos los atendidos si llega { todas: true }. */
function borrarAvisos_(datos) {
  var ids = [];
  if (datos.todas === true) {
    ids = fsConsulta_({ structuredQuery: {
      from: [{ collectionId: COL_AVISOS }],
      where: { fieldFilter: { field: { fieldPath: 'estado' }, op: 'EQUAL', value: { stringValue: 'atendida' } } },
      limit: 1000
    } }).map(function (a) { return a.id; });
  } else {
    var id = limpiarId_(datos.id);
    if (!id) return fallo(400, 'Datos no válidos.');
    var aviso = fsLeer_(COL_AVISOS, id);
    if (!aviso) return { ok: true, borrados: 0 };
    if (aviso.estado !== 'atendida') return fallo(409, 'Solo se pueden borrar avisos ya atendidos.');
    ids = [id];
  }
  for (var i = 0; i < ids.length; i += 400) {
    var nombreBase = 'projects/' + proyecto_() + '/databases/(default)/documents/' + COL_AVISOS + '/';
    fsPeticion_(baseFs_() + ':commit', 'post', {
      writes: ids.slice(i, i + 400).map(function (x) { return { 'delete': nombreBase + x }; })
    });
  }
  if (ids.length) cambiarVersionAvisos_();
  return { ok: true, borrados: ids.length };
}

function guardarConfigAvisos_(datos) {
  var c = datos.configuracion || {};
  var desde = String(c.silencio_desde || '');
  var hasta = String(c.silencio_hasta || '');
  if (minutosDelDia_(desde) === null || minutosDelDia_(hasta) === null) {
    return fallo(400, 'Escribe las horas del silencio como HH:MM (por ejemplo 15:00).');
  }
  var config = {
    telegram_activo: c.telegram_activo === true,
    silencio_activo: c.silencio_activo === true,
    silencio_desde: desde,
    silencio_hasta: hasta
  };
  fsEscribir_(COL_AVISOS_CONFIG, DOC_AVISOS_CONFIG, config);
  CacheService.getScriptCache().put('AVISOS_CONFIG', JSON.stringify(config), 300);
  cambiarVersionAvisos_();
  return { ok: true, aviso: 'Configuración guardada.' };
}

function pruebaAvisos_() {
  var ok = enviarTelegram_('✅ Mensaje de prueba — Avisos del Depto. Psicopedagógico (UPN 112). La conexión con Telegram funciona.');
  return ok
    ? { ok: true, aviso: 'Mensaje de prueba enviado. Revisa el grupo de Telegram.' }
    : fallo(502, 'Telegram no aceptó el mensaje de prueba. Revisa el token y el grupo.');
}

/* ═════════════════════ VERSIÓN DE LOS DATOS ═════════════════════ */

function versionAvisos_() {
  var cache = CacheService.getScriptCache();
  var v = cache.get('VERSION_AVISOS');
  if (!v) {
    v = String(Date.now());
    cache.put('VERSION_AVISOS', v, 21600);
  }
  return v;
}

function cambiarVersionAvisos_() {
  CacheService.getScriptCache().put('VERSION_AVISOS', String(Date.now()) + '-' + Math.floor(Math.random() * 1e6), 21600);
}

/* ═════════════════════ PRUEBA DESDE EL EDITOR ═════════════════════ */

/** Ejecútala una vez desde el editor para revisar que Avisos está listo. */
function probarAvisos() {
  var faltan = ['AVISOS_TOKEN', 'TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHAT_ID', 'ADMIN_CORREOS'].filter(function (n) { return !leerSecreto_(n); });
  if (faltan.length) console.warn('Faltan estas propiedades: ' + faltan.join(', '));
  console.log('Configuración de avisos: ' + JSON.stringify(leerConfigAvisos_()));
  console.log('Avisos guardados: ' + fsListar_(COL_AVISOS).length);
  console.log(faltan.length ? 'Completa las propiedades que faltan.' : 'Todo listo.');
}
