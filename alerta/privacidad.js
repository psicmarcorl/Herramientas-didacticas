// Aviso de privacidad integral (Ley General de Protección de Datos Personales en Posesión de Sujetos Obligados, art. 21).
// Los datos marcados con pendiente() aún no los confirma el Departamento: al tenerlos, sustituye la llamada por el texto.
import { h, encabezado, ICONOS } from './comun.js';

const pendiente = (texto) => h('span', { class: 'pendiente' }, texto + ' (dato en actualización; puedes solicitarlo en el Departamento Psicopedagógico)');
const seccion = (numero, titulo, ...contenido) => h('section', {}, h('h2', {}, `${numero}. ${titulo}`), ...contenido);
const punto = (titulo, texto) => h('li', {}, h('strong', {}, titulo), ' ', texto);

document.getElementById('app').replaceChildren(encabezado(true), h('main', { class: 'privacidad' },
  h('a', { class: 'volver', href: './' }, h('span', { html: ICONOS.flecha, style: 'display:inline-flex;width:1rem;height:1rem' }), 'Volver al inicio'),
  h('h1', {}, 'Aviso de privacidad integral'),
  h('p', { class: 'sub' }, 'Alerta Psicopedagógico · Departamento Psicopedagógico · Universidad Pedagógica Nacional, Unidad 112 Celaya'),

  seccion(1, 'Responsable del tratamiento',
    h('p', {}, 'La Universidad Pedagógica Nacional, Unidad 112 Celaya, por medio de su Departamento Psicopedagógico, es responsable del tratamiento de los datos personales que se recaban con la herramienta Alerta Psicopedagógico. Domicilio: ',
      pendiente('domicilio de la Unidad 112'), '.'),
    h('p', {}, 'Atención en el Departamento Psicopedagógico: Edificio D, cubículo 18, de lunes a viernes de 7:00 a 15:00 horas.')),

  seccion(2, 'Datos personales que se tratan',
    h('ul', {},
      punto('Datos que tú das, ambos opcionales:', 'tu primer nombre y el lugar de la escuela donde te encuentras.'),
      punto('Datos que se generan al atenderte:', 'fecha y hora de la alerta, su estado, la persona del equipo que la atiende y, al cerrarla, el resultado y las notas de la atención.'),
      punto('Datos técnicos:', 'tu navegador guarda por unos minutos la hora de tu último envío, solo para evitar alertas repetidas. No se te pide correo, teléfono ni cuenta.')),
    h('p', {}, h('strong', {}, 'Datos sensibles. '),
      'El hecho de pedir apoyo por una situación emocional, y las notas de la atención, pueden revelar información sobre tu salud, que la ley considera un dato personal sensible. Por eso el formulario no pregunta nada sobre tu salud, y en las notas solo se registra lo indispensable para atenderte.')),

  seccion(3, 'Fundamento legal',
    h('p', {}, 'El tratamiento se realiza con base en la Ley General de Protección de Datos Personales en Posesión de Sujetos Obligados (publicada en el Diario Oficial de la Federación el 20 de marzo de 2025), en particular sus artículos 16, 21 y 22; en la demás normatividad de protección de datos personales que resulte aplicable a la Unidad 112; y en ',
      pendiente('la normatividad o el manual institucional que sustenta el servicio del Departamento Psicopedagógico'), '.')),

  seccion(4, 'Finalidades',
    h('p', {}, 'Tus datos se usan únicamente para:'),
    h('ul', {},
      h('li', {}, 'Recibir y registrar tu alerta.'),
      h('li', {}, 'Avisar al equipo del Departamento y asignar a la persona que te atenderá.'),
      h('li', {}, 'Localizarte y brindarte una primera atención o contención.'),
      h('li', {}, 'Dar seguimiento a tu caso o canalizarte a otros servicios cuando sea necesario.'),
      h('li', {}, 'Llevar el registro del servicio y elaborar estadísticas e informes sin datos que te identifiquen.')),
    h('p', {}, 'Todas estas finalidades son necesarias para el servicio. No se usan tus datos para ningún otro fin.')),

  seccion(5, 'Transferencias',
    h('p', {}, 'Tus datos no se comparten con otras personas o instituciones, salvo en los casos que la ley permite sin tu consentimiento: cuando lo requiera una autoridad competente de forma fundada y motivada, o cuando exista una emergencia o un riesgo para tu salud o integridad y sea necesario avisar a servicios de emergencia o de salud.'),
    h('p', {}, 'Para funcionar, la herramienta usa servicios de terceros que solo guardan o transmiten la información por encargo del Departamento: la página se publica en GitHub Pages, los registros se guardan en Google Firebase y se consultan por medio de Google Apps Script. Estos proveedores pueden tener servidores fuera de México. Los avisos al equipo por Telegram y por correo solo informan que hay una alerta y su hora; no incluyen tu nombre ni tu ubicación.')),

  seccion(6, 'Consentimiento y cómo negarte',
    h('p', {}, 'Enviar una alerta es voluntario, y puedes dejar en blanco tu nombre y tu ubicación. Como este servicio atiende situaciones de emergencia o de riesgo emocional, el tratamiento puede realizarse sin consentimiento expreso, conforme al artículo 16, fracciones VI y VII, de la ley. Si después recibes atención psicológica, se te pedirá tu consentimiento informado por escrito.'),
    h('p', {}, 'Si no quieres que se traten tus datos, puedes no enviar la alerta, acudir directamente al Departamento, o pedir la cancelación de tus datos u oponerte a su uso como se explica en el apartado 7.')),

  seccion(7, 'Derechos ARCO',
    h('p', {}, 'Tienes derecho a acceder a tus datos, rectificarlos, cancelarlos u oponerte a su tratamiento (derechos ARCO), así como a solicitar su portabilidad. Puedes ejercerlos ante la Unidad de Transparencia de la institución:'),
    h('ul', {},
      punto('Domicilio:', pendiente('domicilio de la Unidad de Transparencia')),
      punto('Correo:', pendiente('correo de la Unidad de Transparencia')),
      punto('Teléfono y horario:', pendiente('teléfono y horario de atención'))),
    h('p', {}, 'Puedes presentar tu solicitud por escrito libre, en el formato de la Unidad de Transparencia o por medios electrónicos. Como no se registra tu identidad completa, conviene indicar la fecha y hora aproximadas de tu alerta y, si los diste, tu nombre y tu ubicación. Deberás acreditar tu identidad o la de tu representante; si eres menor de edad, la solicitud la presenta tu madre, padre o representante legal.'),
    h('p', {}, 'La respuesta se da en un máximo de veinte días a partir del día siguiente a la recepción, plazo que puede ampliarse una sola vez hasta por diez días (artículo 45). El trámite es gratuito; solo podrían cobrarse costos de reproducción, certificación o envío.'),
    h('p', {}, 'Si no estás de acuerdo con la respuesta, o no la recibes, puedes interponer un recurso de revisión dentro de los quince días siguientes, ante la Unidad de Transparencia o ante ',
      pendiente('la autoridad garante que corresponda a la Unidad 112'), '.')),

  seccion(8, 'Conservación y seguridad',
    h('p', {}, 'Los registros se conservarán durante ', pendiente('el plazo que señale el catálogo de disposición documental de la institución'),
      '. Después se eliminarán o se conservarán sin datos que identifiquen a la persona.'),
    h('p', {}, 'Solo el personal autorizado del Departamento puede ver las alertas: entra al panel con una contraseña de equipo y registra su nombre en cada atención. La administración del equipo se protege con una contraseña distinta. El personal está obligado a guardar confidencialidad.')),

  seccion(9, 'Cambios a este aviso',
    h('p', {}, 'Cualquier cambio a este aviso se publicará en esta misma página y se informará en el Departamento Psicopedagógico.'),
    h('p', {}, 'Fecha de elaboración: 21 de octubre de 2026. Última actualización: 15 de diciembre de 2026.'))));
