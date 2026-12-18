# Cazafrases (código fuente)

Juego de *Comunicación, cultura y educación* (UPN 112 Celaya): las frases caen y el alumno atrapa las que
cargan pensamiento colonizador; las que se le escapan las reescribe, y la IA califica la reescritura.

La versión que se ve en el sitio está en la carpeta [`/cazafrases`](../../cazafrases/) y se genera desde aquí.
Esta versión vino de Base44 (diciembre de 2026).

- **Alumnos:** entran sin cuenta, con su nombre y el código del grupo.
- **Panel docente:** `…/cazafrases/#/docente`, con tu cuenta docente de Firebase (la misma de las demás
  herramientas). Ahí creas grupos, administras el banco de frases (y apruebas las que proponen los alumnos),
  y ves partidas, reescrituras y reflexiones por alumno. La primera vez, en **Banco de frases**, el botón
  *Cargar las 70 frases y los 3 grupos de la versión anterior* llena el banco.
- **Datos:** Firebase del proyecto `herramientas-aula`, colecciones que empiezan con `cf_`. Sus reglas están en
  `../../firestore.rules`, sección *Cazafrases*. Las partidas (nombre y puntaje) son públicas para el podio,
  como en la versión anterior; reescrituras y reflexiones solo las lee tu cuenta docente.
- **IA:** Gemini a través del servicio de Apps Script de [`apps-script/cazafrases`](../../apps-script/cazafrases/GUIA.md).
  Su dirección va en `src/config.js` (`URL_IA`). Sin dirección, o si la IA no responde, el alumno se autoevalúa
  comparando con la alternativa sugerida.

## Cambiar algo y volver a publicar

```bash
cd fuentes/cazafrases
npm install
npm run publicar   # compila y reemplaza la carpeta /cazafrases del sitio
```

Después sube los cambios (commit y push). GitHub Pages actualiza el sitio en un par de minutos.

Para probar en tu computadora sin tocar tus datos reales: `npx firebase emulators:start` en una terminal y
`npm run emulador` en otra.
