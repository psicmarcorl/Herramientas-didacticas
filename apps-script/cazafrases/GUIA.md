# Cazafrases · Guía para encender la IA (Gemini)

Cazafrases califica las reescrituras de los alumnos con **Google Gemini** a través de un pequeño servicio
gratuito en **Google Apps Script**. Así tu clave de Gemini queda guardada en privado en ese servicio y nunca
aparece en GitHub ni en el celular de los alumnos. Al servicio no llega el nombre del alumno: solo la frase
original, su reescritura y el contexto de la frase.

Si el servicio no está configurado, o si Gemini no responde (por ejemplo, porque se acabó el cupo gratuito
del día), el juego no se detiene: el alumno compara su reescritura con la alternativa sugerida y elige él
mismo el resultado. En tu panel esas reescrituras aparecen marcadas como *autoevaluación del alumno*.

Tiempo aproximado: **10 minutos**. No necesitas tarjeta ni instalar nada.

---

## Paso 1 · Crear una clave gratuita de Gemini

1. Entra a <https://aistudio.google.com/apikey> con tu cuenta de Google.
2. Pulsa **Crear clave de API** (*Create API key*). Si te pide elegir un proyecto, elige **crear uno nuevo**.
3. Revisa la columna **Plan** (o **Nivel**): debe decir **Gratis** (*Free*). Si dice *Pago* o pide activar
   la facturación, esa clave no sirve para este uso gratuito: crea otra en un proyecto nuevo, sin facturación.
4. Copia la clave. Solo la vas a pegar en el paso 4.

## Paso 2 · Crear el proyecto de Apps Script

1. Entra a <https://script.google.com> y pulsa **Proyecto nuevo**.
2. Arriba a la izquierda, donde dice *Proyecto sin título*, escribe **Cazafrases IA**.
3. Pulsa el engrane **⚙ Configuración del proyecto** y marca
   **Mostrar el archivo de manifiesto "appsscript.json" en el editor**. Regresa al editor con **< >**.

## Paso 3 · Pegar el código

1. Abre **Código.gs**, borra todo y pega el contenido de [`Codigo.gs`](Codigo.gs) (en GitHub, botón **Copy raw file**).
2. Abre **appsscript.json**, borra todo y pega el contenido de [`appsscript.json`](appsscript.json).
3. Pulsa **Guardar** (ícono de disquete).

## Paso 4 · Guardar la clave en privado

1. Ve a **⚙ Configuración del proyecto** → **Propiedades del script** → **Agregar propiedad del script**.
2. Propiedad: `GEMINI_CLAVE` · Valor: la clave del paso 1.
3. Pulsa **Guardar propiedades del script**.

(Opcional: una propiedad `GEMINI_MODELO` con el nombre de un modelo, por ejemplo `gemini-2.5-flash`, para
probarlo primero. Si no la pones, el servicio prueba los modelos gratuitos uno tras otro.)

## Paso 5 · Probar la clave

1. En el editor, arriba, elige la función **probarGemini** y pulsa **Ejecutar**.
2. La primera vez Google te pide permiso: **Revisar permisos** → tu cuenta → *Configuración avanzada* →
   **Ir a Cazafrases IA** → **Permitir**. El único permiso es conectarse a internet (para hablar con Gemini).
3. Abajo, en el registro, debe aparecer **Todo listo. Resultado de prueba: …**. Si aparece un error con
   *429* o *quota*, la clave no tiene cupo gratuito: vuelve al paso 1.

## Paso 6 · Publicarlo como aplicación web

1. Pulsa **Implementar** → **Nueva implementación** → engrane → **Aplicación web**.
2. Descripción: `Versión 1`. **Ejecutar como:** *Yo*. **Quién tiene acceso:** *Cualquier usuario*.
3. Pulsa **Implementar** y copia la **URL de la aplicación web** (termina en `/exec`).
4. Mándamela, o pégala tú en `fuentes/cazafrases/src/config.js` (`URL_IA = '…/exec'`) y vuelve a publicar
   el juego (`npm run publicar` en `fuentes/cazafrases`).

Listo: desde ese momento la IA califica las reescrituras.

---

## Si cambias el código más adelante

Después de pegar una versión nueva de `Codigo.gs`: **Implementar** → **Administrar implementaciones** →
lápiz → *Versión:* **Nueva versión** → **Implementar**. La URL no cambia.

## Cupo y privacidad

- El servicio acepta hasta 40 evaluaciones por minuto entre todos los alumnos; si se pasa, esas
  reescrituras pasan a autoevaluación.
- En el plan gratuito, Google puede usar lo que se le envía para mejorar sus productos. Por eso al servicio
  nunca se le manda el nombre del alumno.
