# Rúbrica Rápida (código fuente)

Esta carpeta tiene el código de **Rúbrica Rápida**. La versión que se ve en el sitio está en la carpeta
[`/rubrica`](../../rubrica/) y se genera desde aquí.

- **Datos:** Firebase del proyecto `herramientas-aula` (las mismas cuenta docente y base de datos que el resto
  de las herramientas). Las colecciones empiezan con `rr_` y sus reglas están en `../../firestore.rules`,
  sección *Rúbrica Rápida*.
- **IA:** Google Gemini con tu propia clave gratuita (se pega en *Ajustes* dentro de la app y se guarda en
  tu documento `rr_ajustes`, que solo tu cuenta puede leer). Sin clave, todo funciona salvo los botones de IA.
  A la IA nunca se le envían nombres de alumnos.
- **Excel:** la importación de listas y la exportación de calificaciones se hacen en el navegador.

## Cambiar algo y volver a publicar

```bash
cd fuentes/rubrica-rapida
npm install
npm run publicar   # compila y reemplaza la carpeta /rubrica del sitio
```

Después sube los cambios (commit y push). GitHub Pages actualiza el sitio en un par de minutos.

Para probar en tu computadora sin tocar tus datos reales: `npx firebase emulators:start` en una terminal y
`npm run emulador` en otra.
