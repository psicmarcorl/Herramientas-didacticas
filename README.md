# Herramientas de aula

Sitio web estático con tus actividades interactivas, listo para publicarse en **GitHub Pages**:

| Herramienta | Qué hace |
|---|---|
| **Nube de Ideas** | Nube de palabras o frases en vivo, con enlace/QR único por nube, panel docente, programación de apertura y cierre, cinco paletas, proyector y exportes (CSV, JPEG y PDF). |
| **Boleto de salida** | Los alumnos escanean un QR y "pegan" un aporte (algo que aprendí, cuestión clave o duda) en un tablero de corcho con post-its en vivo. Exporta a Excel. |
| **Buzón de preguntas** | Los alumnos envían preguntas en silencio desde su celular con su nombre (escrito o elegido de tu lista) para registrar participación. Tú fijas de 1 a 5 participaciones por clase con un deslizador; cada alumno decide si su pregunta se proyecta como anónima, pero en tu panel y en el Excel siempre aparece su nombre, con fecha, hora, materia, grupo y tema. |
| **Ruleta de participación** | Ruleta animada con los nombres de tu grupo para elegir quién participa. Sin repetir hasta que pasen todos (o al azar), pase de lista, registro de quién participó o no respondió y exporte a Excel. Solo la usas tú: los alumnos no necesitan conectarse. |
| **Código MEDIR: escape del consultorio** | Escape room de repaso para *Teoría de la Medida*: por parejas, en un solo dispositivo, abren 5 salas (técnicas proyectivas vs. psicométricas, construcción de tests, constructo, redacción de ítems y escala Likert), reúnen las letras de la palabra final y obtienen una constancia imprimible. No usa Firebase ni cuentas: el avance se guarda en el navegador. |
| **Rúbrica Rápida** | Rúbricas por materia y grupo, evaluación individual o por equipos, importación de listas desde Excel y exporte de calificaciones. La IA de Google Gemini (con tu propia clave gratuita, opcional) propone criterios, reescribe descriptores y redacta observaciones sin recibir nombres de alumnos. Solo la usas tú. Código fuente en `fuentes/rubrica-rapida`. |
| **Cazafrases** | Juego para descolonizar el lenguaje (*Comunicación, cultura y educación*): los alumnos atrapan frases con pensamiento colonizador, reescriben las que se escapan y Gemini califica la reescritura a través de un servicio de Apps Script (sin nombres de alumnos). Podio en vivo, insignias y panel docente con banco de frases. Código fuente en `fuentes/cazafrases`; guía de la IA en `apps-script/cazafrases/GUIA.md`. |
| **Mazmorra de la Igualdad** | Juego de rol por turnos sobre no discriminación: el alumno reparte puntos de atributos (empatía, sabiduría, resistencia, conciencia) y enfrenta a siete jefes (racismo, sexismo, edadismo, capacitismo, xenofobia, homofobia e intolerancia). Los ataques especiales, pociones y objetos se ganan respondiendo preguntas con explicación. No usa Firebase ni cuentas: no guarda datos. Código fuente en `fuentes/mazmorra`; para cambiar preguntas edita `fuentes/mazmorra/src/lib/questions.js` y corre `npm run publicar`. |

Todo corre en el navegador. Los datos se guardan en **Firebase** (gratuito): es la única pieza externa, porque GitHub Pages solo muestra páginas y no puede guardar lo que escriben los alumnos.

> **Modo demostración:** mientras `shared/firebase-config.js` esté vacío, el sitio funciona guardando todo en tu navegador. Sirve para probarlo en tu computadora, pero **no conecta los celulares de tus alumnos**. Para clase real completa los pasos 1 a 5.

---

## Paso 1 · Crear el proyecto en Firebase (≈ 3 min)

1. Entra a <https://console.firebase.google.com> con tu cuenta de Google.
2. **Agregar proyecto** → ponle un nombre (por ejemplo `herramientas-aula`) → desactiva Google Analytics → **Crear proyecto**.

## Paso 2 · Registrar la app web y copiar tus datos (≈ 2 min)

1. En la página principal del proyecto, pulsa el ícono **`</>`** (Web).
2. Ponle un apodo (por ejemplo `aula`). **No** marques Firebase Hosting. Pulsa **Registrar app**.
3. Aparecerá un bloque `const firebaseConfig = { ... }`. Copia solo los valores de `apiKey`, `authDomain`, `projectId` y `appId`.
4. Abre `shared/firebase-config.js` y pégalos entre las comillas:

```js
export const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "herramientas-aula.firebaseapp.com",
  projectId: "herramientas-aula",
  appId: "1:123456789:web:abc123"
};
```

> La `apiKey` de Firebase **no es una contraseña**: va a estar visible en el sitio. Lo que protege tus datos son las reglas del paso 5.

## Paso 3 · Crear la base de datos (≈ 2 min)

1. Menú **Compilación → Firestore Database → Crear base de datos**.
2. Elige la ubicación más cercana (por ejemplo `nam5 (us-central)`) y **modo de producción**. Pulsa **Habilitar**.

## Paso 4 · Crear tu usuario docente (≈ 2 min)

1. Menú **Compilación → Authentication → Comenzar**.
2. En **Sign-in method** habilita **Correo electrónico/contraseña** y guarda.
3. En la pestaña **Users** pulsa **Agregar usuario**: escribe **tu correo** y **la contraseña** que usarás en los paneles docentes.
4. En **Settings → User actions** desactiva **Enable create (sign-up)** para que nadie más pueda crear cuentas.

Más adelante puedes cambiar tu contraseña desde cualquier panel docente (botón *Cambiar contraseña*).

## Paso 5 · Publicar las reglas de seguridad (≈ 2 min)

1. Abre `firestore.rules` y cambia `<<<ESCRIBE-AQUI-TU-CORREO>>>` por **el mismo correo** del paso 4.
2. En Firebase: **Firestore Database → pestaña Reglas**. Borra lo que haya, pega **todo** el contenido de `firestore.rules` y pulsa **Publicar**.

Qué garantizan estas reglas:

- Solo tu cuenta puede crear, editar, vaciar o borrar nubes y sesiones, y leer los **nombres** de los alumnos.
- En el **Buzón de preguntas**, el tope de participaciones (1 a 5) lo aplica el servidor: un alumno no puede rebasarlo aunque recargue la página o cambie de celular. Solo tu cuenta lee los nombres.
- Los grupos de la **Ruleta** (listas de alumnos e historial de participación) solo los puede leer y modificar tu cuenta.
- Los alumnos solo pueden **agregar** respuestas, y solo mientras la nube o la sesión esté abierta.
- La nube pública **no contiene nombres**: los nombres van en una colección aparte que solo tú puedes leer.
- Los alumnos no pueden listar nubes ni sesiones: solo entran si conocen el código o el enlace (códigos largos y aleatorios).

## Paso 6 · Subir el sitio a GitHub Pages (≈ 5 min)

1. En <https://github.com> crea un repositorio nuevo (por ejemplo `aula`), **público**.
2. Pulsa **Add file → Upload files** y arrastra **el contenido** de esta carpeta (incluyendo `shared`, `nube`, `boleto`, `buzon`, `ruleta`, `index.html`; `README.md` y `firestore.rules` también pueden ir). Pulsa **Commit changes**.
3. **Settings → Pages → Build and deployment**: *Source* = **Deploy from a branch**, *Branch* = **main** y carpeta **/(root)** → **Save**.
4. En uno o dos minutos tu sitio estará en `https://TU-USUARIO.github.io/aula/`.

Si al entrar a un panel docente aparece un error de dominio no autorizado, en Firebase ve a **Authentication → Settings → Authorized domains → Add domain** y agrega `TU-USUARIO.github.io`.

*(Opcional)* Para mayor protección: en Google Cloud Console → **APIs y servicios → Credenciales → tu API key de navegador → Restricciones de sitios web** agrega `https://TU-USUARIO.github.io/*`.

---

## Cómo se usa

### Nube de Ideas
1. Menú principal → **Nube de Ideas → Abrir panel docente** → entra con tu correo y contraseña.
2. **＋ Nueva nube**: tema, pregunta, cantidad de palabras/frases por alumno (1 a 10), palabra o frase, nombre requerido o anónimo, paleta, apertura y cierre (hora de México; en blanco = abre de inmediato).
3. En **Administrar** copia el **enlace único** o proyecta el **QR**; usa **Abrir modo proyector** para mostrar solo la pregunta y la nube.
4. Alumnos: abren el enlace, escriben (contador visible, máx. 25 caracteres por palabra y 60 por frase) y pulsan **Continuar**; ven la nube con sus términos resaltados.
5. Desde el panel: abrir/cerrar a mano (o volver al horario), editar, duplicar, **vaciar** (ofrece respaldo CSV y JPEG antes), tabla de participaciones, **CSV** para Excel, **JPEG** y **PDF**, y eliminar.
6. Palabras casi iguales se unifican (mayúsculas, acentos, espacios y signos); la nube muestra la grafía más escrita.
7. Cuando una nube ya tiene participaciones, quedan bloqueados la cantidad, el formato y la opción de nombre.

### Boleto de salida
1. Menú principal → **Boleto de salida → Abrir panel docente**. Al entrar por primera vez se crea tu primera sesión con un **código de 6 caracteres** y su QR.
2. Edita la **pregunta** (con ideas rápidas y vista previa), el **límite de caracteres** (de 20 en 20) y los **tipos de aporte** activos.
3. Muestra el QR o dicta el código: los alumnos entran con el QR o escribiendo el código en `…/boleto/`.
4. **Presentar tablero de corcho** abre el tablero en otra pestaña (arrástrala al proyector): los post-its aparecen en vivo. Puedes filtrar por tipo en la leyenda.
5. **Exportar aportes (Excel)** descarga un `.xlsx` con nombre, tipo, aporte y hora, más una hoja de resumen.
6. **＋ Nueva sesión** crea otro tablero con código y QR nuevos (cierra el anterior). En **Tableros** puedes presentar, exportar o eliminar los anteriores.
7. El interruptor **Recibiendo aportes** abre o cierra la sesión.

### Buzón de preguntas
1. Menú principal → **Buzón de preguntas → Abrir panel docente**. Cada **sesión** es una clase y tiene su propio código de 6 caracteres y su QR.
2. En **Datos de la clase** escribe la materia, el grupo y el tema, y pulsa **Guardar datos de la clase**. Estos datos acompañan cada participación en el Excel.
3. En **Ajustes**:
   - Mueve el **deslizador** para fijar cuántas participaciones tiene cada alumno en esa clase (de 1 a 5).
   - Elige cómo registra su nombre el alumno: **Lo escribe**, o **Lo elige de la lista**. Para la lista, abre **Lista de alumnos del grupo**, pega los nombres (uno por renglón, o la columna copiada de Excel) o pulsa **Traer de la Ruleta**, y luego **Guardar lista**. Los nombres repetidos se eliminan solos.
4. Proyecta el QR o dicta el código. Los alumnos entran en `…/buzon/`, escriben o eligen su nombre, escriben su pregunta y deciden si marcan **Mostrar mi pregunta como anónima**. Ven cuántas participaciones les quedan; al llegar al tope ya no pueden enviar más.
5. En **En vivo** ves cada pregunta **siempre con el nombre** (con la etiqueta *Anónima para el grupo* cuando corresponda), la hora y el número de participación. Puedes marcarla como **Respondida**, **Proyectarla** o **Eliminarla** (al eliminarla, el alumno recupera ese lugar). La tabla **Participación** muestra cuántas lleva cada alumno y quién de la lista no ha participado.
6. **📽 Abrir proyector** abre la vista para el cañón. Elige si muestra **solo la pregunta que tú elijas** o **todas las pendientes**. Las preguntas anónimas aparecen como «Anónimo».
7. **⬇ Excel de esta sesión** descarga tres hojas: preguntas (nombre, pregunta, número de participación, si fue anónima, fecha, hora, materia, grupo, tema y estado), participación por alumno y datos de la sesión.
8. **＋ Nueva sesión** abre la siguiente clase (copia materia, grupo, límite y lista; cierra la anterior). En **Historial de sesiones** filtra por materia y grupo y pulsa **⬇ Excel acumulado** para tener el total de participaciones de cada alumno en el semestre, con una columna por clase.

> **Importante:** el Buzón necesita las reglas nuevas. Vuelve a hacer el **paso 5** (pegar todo `firestore.rules` y **Publicar**). Sin eso, el panel mostrará “No se pudieron leer tus sesiones” y los alumnos no podrán enviar preguntas.

### Ruleta de participación
1. Menú principal → **Ruleta de participación → Abrir panel docente** → **＋ Nuevo grupo**. Escribe el nombre del grupo y pega la lista de alumnos (un nombre por renglón; puedes copiar la columna de nombres desde Excel).
2. Elige el **modo**:
   - **Sin repetir** (recomendado): cada alumno sale una vez por ronda; cuando pasan todos, empieza una ronda nueva. Opcionalmente, quien *no responde* puede volver a la ruleta en esa misma ronda.
   - **Al azar**: cualquiera puede volver a salir, pero nunca la misma persona dos veces seguidas.
3. Al iniciar la clase usa **📋 Pase de lista de hoy** y desmarca a quien faltó: no aparecerá en la ruleta ese día. Al día siguiente todos vuelven a contar como presentes.
4. **🎡 Abrir ruleta para proyectar** abre la ruleta en otra pestaña (arrástrala al proyector). Pulsa **Girar** o la **barra espaciadora**.
5. Cuando la ruleta se detiene, registra el resultado: **Participó** (tecla 1), **No respondió** (tecla 2) o **Está ausente** (tecla 3, lo marca como ausente hoy). **Esc** cierra sin registrar.
6. En el panel ves cuántos faltan en la ronda, la **participación por alumno** y el **historial** (puedes quitar un turno registrado por error). **⬇ Exportar a Excel** descarga un `.xlsx` con tres hojas: resumen por alumno, historial completo y asistencia de hoy.
7. Si corriges la lista, los alumnos que ya estaban conservan su historial. Puedes **duplicar** un grupo (copia la lista, no el historial) o **eliminarlo**.

> **Importante:** si ya habías publicado las reglas antes de que existiera la Ruleta, vuelve a hacer el **paso 5** (pegar todo `firestore.rules` y **Publicar**). Sin eso, el panel de la Ruleta mostrará “No se pudieron leer tus grupos”.

### Código MEDIR: escape del consultorio
1. Menú principal → **Código MEDIR → Abrir actividad** (o comparte directamente el enlace `…/escape-consultorio/`). No requiere cuenta ni Firebase.
2. Cada pareja abre el enlace en un celular o laptop, escribe sus nombres (y grupo, opcional) y pulsa **Entrar al consultorio**. El cronómetro es solo informativo.
3. Puntaje: 20 puntos por sala; −1 por cada «Comprobar» incorrecto y −3 por cada pista (3 pistas por partida); mínimo 5 por sala.
4. Al terminar aparece la **Constancia de escape** con nombres, tiempo, puntaje, pistas y el ítem Likert que redactaron. Pueden imprimirla/guardarla en PDF o tomar captura y subirla a la plataforma.
5. **Para editar textos, respuestas o pistas** modifica solo `escape-consultorio/js/contenido.js` (está comentado). El avance se guarda en el navegador de cada dispositivo; el botón **Reiniciar** lo borra para otra pareja.

---

## Agregar más herramientas al menú

1. Crea una carpeta nueva (por ejemplo `mi-app/`) con sus páginas. Reutiliza `shared/db.js` (datos), `shared/shell.js` (acceso docente) y `shared/ui.js`.
2. Agrega un bloque a `shared/apps.js`. Aparecerá solo en `index.html`. (Usa `boton` para cambiar el texto del botón principal, por ejemplo «Abrir actividad».)
3. Si guarda datos, agrega su bloque `match` en `firestore.rules` y vuelve a publicar las reglas.

## Probar en tu computadora

```bash
cd aula-herramientas
python3 -m http.server 8000
# abre http://localhost:8000
```

(No abras los archivos con doble clic: los módulos de JavaScript necesitan un servidor.)

## Costos y límites (plan gratuito Spark, sin tarjeta)

- Firestore gratuito: 50 000 lecturas, 20 000 escrituras y 20 000 borrados al día. Una clase de 40 alumnos con 3 palabras cada uno consume del orden de 8 000 lecturas, así que caben unas **5 clases grandes por día**. Un Boleto de salida o un Buzón de preguntas consumen mucho menos, y la Ruleta todavía menos (solo la usas tú).
- Si algún día te quedas corto, Firebase avisa y puedes pasar al plan de pago por uso (los montos para este tipo de uso suelen ser de centavos).

## Notas honestas de seguridad

- Las reglas validan en el servidor el estado de la nube/sesión, el tamaño de los textos y quién puede leer qué. La **cantidad de palabras por alumno** y el **reenvío** se controlan en el navegador del alumno (igual que antes: no se anuncia ni se promueve el reenvío), por lo que una persona técnica con el enlace podría enviar más respuestas mientras la nube esté abierta. Cierra la nube o usa **Vaciar** si eso ocurriera.
- En el Buzón de preguntas no hay cuentas de alumno: el nombre lo escribe o elige el propio alumno, así que en teoría alguien podría usar el nombre de un compañero. Si eligen de la lista, el servidor solo acepta nombres que estén en ella.
- Los nombres de los alumnos solo se guardan cuando la nube los pide, y solo tu cuenta puede leerlos.
- Los códigos de nube son largos y aleatorios; los códigos de sesión del Boleto son de 6 caracteres (miles de millones de combinaciones) y las sesiones no se pueden listar.

## Estructura

```
index.html            Menú principal
firestore.rules       Reglas de seguridad para pegar en Firebase
shared/               Datos (Firebase y modo demostración), acceso docente, QR, Excel, PDF, estilos
nube/                 Nube de Ideas (alumno, proyector, panel docente)
boleto/               Boleto de salida (alumno, panel docente, tablero de corcho)
buzon/                Buzón de preguntas (alumno, panel docente, proyector)
ruleta/               Ruleta de participación (panel docente y ruleta para proyectar)
```

Librerías incluidas: `qrcode-generator` de Kazuhiko Arase (licencia MIT) en `shared/qrcode.mjs`. El SDK de Firebase se carga desde el CDN oficial de Google. Las tipografías Nunito y Caveat se cargan de Google Fonts; si no hay internet se usan tipografías del sistema.

---

## Rúbrica Rápida · clave de Gemini (opcional, ≈ 3 min)

Rúbrica Rápida usa tu misma cuenta docente y tu mismo Firebase. Sus datos viven en colecciones que empiezan con `rr_`, protegidas en la sección *Rúbrica Rápida* de `firestore.rules` (vuelve a publicar ese archivo completo si lo cambiaste).

Para usar los botones de IA:

1. Entra a <https://aistudio.google.com/apikey> con tu cuenta de Google y crea una clave (gratis, sin tarjeta).
2. En Rúbrica Rápida abre **Ajustes** (ícono de engrane), pega la clave, pulsa **Probar clave** y **Guardar**.

En el plan gratuito Google puede usar lo que envías para mejorar sus productos; por eso la app nunca manda nombres de alumnos a la IA. Si se acaba el cupo del día, la app prueba otro modelo o te avisa.
