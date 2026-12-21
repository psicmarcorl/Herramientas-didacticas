// Catálogo de herramientas del menú principal.
// Para sumar una app nueva: crea su carpeta (por ejemplo "mi-app/") y agrega un bloque aquí.
//   panel    → página del panel docente (o la página principal si no tiene)
//   alumnos  → (opcional) página de entrada de alumnos
//   icono    → SVG pequeño o emoji
//   boton    → (opcional) texto del botón principal; por omisión «Abrir panel docente»
export const APPS = [
  {
    id: 'nube',
    nombre: 'Nube de Ideas',
    descripcion: 'Nube de palabras en vivo: tus alumnos escriben desde su celular y la nube crece con cada participación.',
    etiquetas: ['Palabras o frases', 'Proyector', 'QR'],
    panel: 'nube/docente.html',
    color: '#2f5de0',
    icono: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M18 46a12 12 0 0 1-1-24 16 16 0 0 1 31 3 10 10 0 0 1-2 21z" fill="currentColor"/><circle cx="26" cy="35" r="3" fill="#fff"/><circle cx="34" cy="35" r="3" fill="#fff"/><circle cx="42" cy="35" r="3" fill="#fff"/></svg>'
  },
  {
    id: 'boleto',
    nombre: 'Boleto de salida',
    descripcion: 'Al cierre de clase, cada alumno pega en un tablero de corcho lo que aprendió, una cuestión clave o una duda.',
    etiquetas: ['Tablero de corcho', 'Excel', 'QR'],
    panel: 'boleto/docente.html',
    alumnos: 'boleto/',
    color: '#6B4423',
    icono: '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="3" y="7" width="58" height="50" rx="6" fill="#6B4423"/><rect x="8" y="12" width="48" height="40" rx="3" fill="#C9A26B"/><g transform="rotate(-6 24 28)"><rect x="13" y="17" width="19" height="19" fill="#FFE680"/></g><g transform="rotate(5 42 36)"><rect x="33" y="28" width="17" height="17" fill="#FFB3C7"/></g><circle cx="22" cy="17" r="3" fill="#D64545"/><circle cx="41.5" cy="28" r="3" fill="#D64545"/></svg>'
  },
  {
    id: 'buzon',
    nombre: 'Buzón de preguntas',
    descripcion: 'Tus alumnos envían preguntas en silencio desde su celular, con su nombre para registrar la participación (de 1 a 5 por clase) y la opción de mostrarse anónimos ante el grupo.',
    etiquetas: ['Participación', 'Anónimo', 'Excel', 'QR'],
    panel: 'buzon/docente.html',
    alumnos: 'buzon/',
    color: '#0e6e8c',
    icono: '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="2" y="2" width="60" height="60" rx="16" fill="#0e6e8c"/><path d="M14 16h36a5 5 0 0 1 5 5v19a5 5 0 0 1-5 5H30l-10 8v-8h-6a5 5 0 0 1-5-5V21a5 5 0 0 1 5-5z" fill="#fff"/><path d="M27 26.5a5 5 0 1 1 7 4.6c-1.3.6-2 1.5-2 2.9v.8" fill="none" stroke="#0e6e8c" stroke-width="3.6" stroke-linecap="round"/><circle cx="32" cy="39.5" r="2.3" fill="#0e6e8c"/></svg>'
  },
  {
    id: 'ruleta',
    nombre: 'Ruleta de participación',
    descripcion: 'Proyecta una ruleta con los nombres de tu grupo para elegir quién participa, sin repetir hasta que pasen todos, y lleva el registro en Excel.',
    etiquetas: ['Proyector', 'Pase de lista', 'Excel'],
    panel: 'ruleta/docente.html',
    color: '#6a3fb5',
    icono: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="34" r="27" fill="#2a1a4a"/><path d="M32 34L32 9A25 25 0 0 1 53.7 21.5Z" fill="#6a3fb5"/><path d="M32 34L53.7 21.5A25 25 0 0 1 53.7 46.5Z" fill="#f2b705"/><path d="M32 34L53.7 46.5A25 25 0 0 1 32 59Z" fill="#e4572e"/><path d="M32 34L32 59A25 25 0 0 1 10.3 46.5Z" fill="#17a398"/><path d="M32 34L10.3 46.5A25 25 0 0 1 10.3 21.5Z" fill="#ff8fab"/><path d="M32 34L10.3 21.5A25 25 0 0 1 32 9Z" fill="#2f5de0"/><circle cx="32" cy="34" r="6" fill="#fff"/><path d="M25 2h14l-7 11z" fill="#fff" stroke="#2a1a4a" stroke-width="2" stroke-linejoin="round"/></svg>'
  },
  {
    id: 'escape-consultorio',
    nombre: 'Código MEDIR: escape del consultorio',
    descripcion: 'Escape room de repaso para Teoría de la Medida: por parejas, abren 5 salas del consultorio de la Dra. Escala y obtienen una constancia con su puntaje.',
    etiquetas: ['Escape room', 'Por parejas', 'Teoría de la Medida'],
    panel: 'escape-consultorio/',
    boton: 'Abrir actividad',
    color: '#8A6100',
    icono: '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="3" y="3" width="58" height="58" rx="12" fill="#1E1B16"/><path d="M22 30v-8a10 10 0 0 1 20 0v8" fill="none" stroke="#E0A800" stroke-width="5" stroke-linecap="round"/><rect x="15" y="29" width="34" height="25" rx="5" fill="#FFC20E"/><circle cx="32" cy="39" r="3.5" fill="#1E1B16"/><path d="M32 41v6" stroke="#1E1B16" stroke-width="3" stroke-linecap="round"/></svg>'
  },
  {
    id: 'rubrica',
    nombre: 'Rúbrica Rápida',
    descripcion: 'Arma rúbricas por materia, evalúa a cada alumno o equipo con unos clics y exporta las calificaciones a Excel. La IA (Gemini, con tu clave gratuita) propone criterios y observaciones.',
    etiquetas: ['Rúbricas', 'Equipos', 'Excel', 'IA opcional'],
    panel: 'rubrica/',
    boton: 'Abrir Rúbrica Rápida',
    color: '#23407D',
    icono: '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="2" y="2" width="60" height="60" rx="14" fill="#23407D"/><rect x="13" y="12" width="36" height="40" rx="5" fill="#fff"/><rect x="17" y="20" width="8" height="3" rx="1.5" fill="#23407D"/><circle cx="32" cy="21.5" r="1.8" fill="#DCE4F5"/><circle cx="37" cy="21.5" r="1.8" fill="#DCE4F5"/><circle cx="42" cy="21.5" r="1.8" fill="#23407D"/><rect x="17" y="30" width="8" height="3" rx="1.5" fill="#23407D"/><circle cx="32" cy="31.5" r="1.8" fill="#DCE4F5"/><circle cx="37" cy="31.5" r="1.8" fill="#23407D"/><circle cx="42" cy="31.5" r="1.8" fill="#DCE4F5"/><rect x="17" y="40" width="8" height="3" rx="1.5" fill="#23407D"/><circle cx="32" cy="41.5" r="1.8" fill="#23407D"/><circle cx="37" cy="41.5" r="1.8" fill="#DCE4F5"/><circle cx="42" cy="41.5" r="1.8" fill="#DCE4F5"/><path d="M50 4c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10 6-1 9-4 10-10z" fill="#FFC20E"/></svg>'
  },
  {
    id: 'cazafrases',
    nombre: 'Cazafrases',
    descripcion: 'Juego para descolonizar el lenguaje: tus alumnos atrapan las frases con pensamiento colonizador que caen en pantalla, reescriben las que se les escapan y comparan su reescritura con una alternativa sugerida. Podio en vivo e insignias.',
    etiquetas: ['Juego', 'Podio', 'Comunicación, cultura y educación'],
    panel: 'cazafrases/#/docente',
    alumnos: 'cazafrases/',
    color: '#1F3864',
    icono: '<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#1F3864"/><rect x="10" y="14" width="30" height="11" rx="3" fill="#FFF7E6"/><rect x="24" y="31" width="30" height="11" rx="3" fill="#FFF7E6"/><circle cx="21" cy="47" r="9" fill="none" stroke="#F5B82E" stroke-width="4"/><path d="M27.5 53.5l6 6" stroke="#F5B82E" stroke-width="4.5" stroke-linecap="round"/></svg>'
  },
  {
    id: 'mazmorra',
    nombre: 'Mazmorra de la Igualdad',
    descripcion: 'Juego de rol por turnos: tus alumnos reparten atributos y derrotan a siete monstruos de la discriminación (racismo, sexismo, edadismo y más) respondiendo preguntas. Sin cuentas ni datos: todo corre en el celular.',
    etiquetas: ['Juego', 'Sin cuenta', 'No discriminación'],
    panel: 'mazmorra/',
    boton: 'Abrir juego',
    color: '#3b2368',
    icono: '<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#0f0a1c"/><path d="M12 54V30a20 20 0 0 1 40 0v24z" fill="#1a102f" stroke="#3b2368" stroke-width="3"/><path d="M22 54V36a10 10 0 0 1 20 0v18z" fill="#07040f"/><g fill="#ff2a6d"><rect x="27" y="38" width="4" height="4"/><rect x="33" y="38" width="4" height="4"/></g><rect x="15" y="22" width="3" height="7" fill="#5c3a1a"/><rect x="14" y="17" width="5" height="5" fill="#ffb800"/><rect x="46" y="22" width="3" height="7" fill="#5c3a1a"/><rect x="45" y="17" width="5" height="5" fill="#ffb800"/></svg>'
  },
  {
    id: 'alerta',
    nombre: 'Alerta Psicopedagógico',
    descripcion: 'Botón de ayuda del Departamento Psicopedagógico: el alumno pide apoyo desde su celular, sin cuenta, y el equipo recibe el aviso por Telegram y correo para atenderlo.',
    etiquetas: ['Departamento Psicopedagógico', 'Telegram', 'Sin cuenta', 'QR'],
    // El panel del equipo vive aparte, en Firebase Hosting y con cuenta de Google (equipo-alerta/).
    alumnos: 'alerta/',
    color: '#1F3864',
    icono: '<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#1F3864"/><path d="M48 35c0 10-7 15-15.3 17.9a2 2 0 0 1-1.4 0C23 50 16 45 16 35V21a2 2 0 0 1 2-2c4 0 9-2.4 12.5-5.4a2.3 2.3 0 0 1 3 0C37 16.6 42 19 46 19a2 2 0 0 1 2 2z" fill="none" stroke="#fff" stroke-width="3.2" stroke-linejoin="round"/><path d="M32 25v9" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/><circle cx="32" cy="41" r="2.2" fill="#fff"/></svg>'
  }
];
