// Aviso de privacidad integral (texto de la versión de Base44, actualizado al nuevo alojamiento).
import { h, encabezado, ICONOS } from './comun.js';

const completar = (texto) => h('mark', {}, '[COMPLETAR: ' + texto + ']');
const seccion = (numero, titulo, ...contenido) => h('section', {}, h('h2', {}, `${numero}. ${titulo}`), ...contenido);
const punto = (titulo, texto) => h('li', {}, h('strong', {}, titulo), ' ', texto);

document.getElementById('app').replaceChildren(encabezado(true), h('main', { class: 'privacidad' },
  h('a', { class: 'volver', href: './' }, h('span', { html: ICONOS.flecha, style: 'display:inline-flex;width:1rem;height:1rem' }), 'Volver al inicio'),
  h('h1', {}, 'Aviso de privacidad integral'),
  h('p', { class: 'sub' }, 'Departamento Psicopedagógico · Universidad Pedagógica Nacional, Unidad 112 Celaya'),

  seccion(1, 'Denominación y domicilio del responsable',
    h('p', {}, 'Universidad Pedagógica Nacional, Unidad 112 Celaya, a través de su Departamento Psicopedagógico. Domicilio: ',
      completar('calle, número, colonia, código postal, Celaya, Guanajuato'),
      '. Atención: Edificio D, cubículo 18, lunes a viernes de 7:00 a 15:00 horas.')),

  seccion(2, 'Datos personales que se recaban',
    h('ul', {},
      punto('Los que proporciona la persona:', 'primer nombre (opcional) y ubicación dentro de la institución (opcional).'),
      punto('Los que se generan:', 'fecha y hora de la alerta, estado de atención, persona del equipo que la atiende y, al cerrarla, el resultado y las notas de la atención.'),
      punto('Datos técnicos:', 'el navegador guarda localmente la hora del último envío durante unos minutos para evitar alertas repetidas; no se solicita correo ni cuenta a quien envía la alerta.'),
      punto('Datos sensibles:', 'el hecho de pedir apoyo por una situación emocional y las notas de atención pueden revelar información sobre la salud presente, que es dato personal sensible; el formulario no pide datos de salud y en las notas solo se registran los estrictamente necesarios para la atención.'))),

  seccion(3, 'Fundamento legal',
    h('p', {}, 'Ley General de Protección de Datos Personales en Posesión de Sujetos Obligados (DOF del 20 de marzo de 2025), en particular sus artículos 7, 14, 15, 16 y 21; la normativa de protección de datos personales del Estado de Guanajuato que resulte aplicable; y ',
      completar('normatividad o manual institucional que sustenta el servicio del Departamento Psicopedagógico'), '.')),

  seccion(4, 'Finalidades, todas necesarias',
    h('ul', {},
      h('li', {}, 'Recibir y registrar la alerta.'),
      h('li', {}, 'Avisar al equipo y asignar a la persona que atenderá.'),
      h('li', {}, 'Localizar a la persona y brindar una primera atención o contención.'),
      h('li', {}, 'Dar seguimiento o canalizar a otros servicios.'),
      h('li', {}, 'Llevar un registro del servicio y elaborar estadísticas e informes sin datos que identifiquen.')),
    h('p', {}, 'No hay finalidades distintas ni que dependan de consentimiento adicional.')),

  seccion(5, 'Transferencias y remisiones',
    h('p', {}, 'No se transfieren datos a terceros, salvo casos que la ley permite (requerimiento fundado de autoridad competente) o riesgo grave para la vida o integridad que requiera contactar servicios de emergencia o de salud. ',
      'La página se publica en GitHub Pages y los registros se guardan en Google Firebase, a los que solo se accede por medio de un servicio de Google Apps Script administrado por el Departamento; estos proveedores pueden tener servidores fuera de México. ',
      'Las notificaciones al equipo por Telegram y correo solo avisan que existe una alerta y su hora, sin nombre ni ubicación.')),

  seccion(6, 'Consentimiento y medios para negarlo',
    h('p', {}, 'Enviar una alerta es voluntario y se puede dejar nombre y ubicación en blanco. Como el servicio atiende emergencias o riesgo emocional, el tratamiento se realiza con fundamento en el supuesto de emergencia del artículo 16, fracción VI, de la ley. Para atención posterior se solicitará consentimiento informado por escrito. Quien no desee el tratamiento puede no enviar la alerta o solicitar cancelación u oposición por los medios del apartado 7.')),

  seccion(7, 'Derechos ARCO',
    h('p', {}, 'Ante la Unidad de Transparencia de la institución. Domicilio: ', completar('domicilio de la Unidad de Transparencia'),
      '. Correo: ', completar('correo de contacto de la Unidad de Transparencia'),
      '. Teléfono y horario: ', completar('teléfono y horario de atención'), '.'),
    h('p', {}, 'Se puede presentar escrito libre, formato de la Unidad de Transparencia o solicitud por medios electrónicos; conviene indicar fecha y hora aproximadas de la alerta y, si se proporcionaron, nombre y ubicación. Respuesta en un máximo de veinte días desde el día siguiente a la recepción, ampliable diez días más por una sola vez; ejercicio gratuito (solo costos de reproducción, certificación o envío; hasta veinte hojas simples sin costo). Menores de edad: por medio de madre, padre o representante legal. Recurso de revisión en quince días ante ',
      completar('autoridad garante competente, según indique la Unidad de Transparencia'), '.')),

  seccion(8, 'Conservación y seguridad',
    h('p', {}, 'Los registros se conservarán durante ', completar('plazo, conforme al catálogo de disposición documental de la institución'),
      ' y después se eliminarán o conservarán de forma que no identifiquen. El panel solo lo usa el personal autorizado del Departamento, que entra con una contraseña de equipo y registra su nombre en cada atención; ',
      'el navegador no puede leer los registros sin esa contraseña; el personal debe guardar confidencialidad; las notificaciones externas no incluyen datos personales; la administración del equipo se protege con una contraseña distinta.')),

  seccion(9, 'Cambios al aviso',
    h('p', {}, 'Se publicarán en esta página y en el Departamento Psicopedagógico. Fecha de elaboración: 21 de octubre de 2026. Última actualización: diciembre de 2026 (cambio de plataforma).'))));
