# Alerta Psicopedagógico · Guía para ponerla en marcha

Esta guía conecta las páginas de `alerta/` (en GitHub) con un pequeño servidor gratuito en **Google Apps Script**. Ese servidor:

- guarda las alertas en tu Firebase (`herramientas-aula`) con el permiso de tu cuenta;
- guarda en privado el token de Telegram, el correo de respaldo y las dos contraseñas (nada de eso queda en GitHub ni llega al navegador);
- manda los avisos a Telegram y al correo, y cada 5 minutos recuerda las alertas que siguen sin atender.

Tiempo aproximado: **20 minutos**. No necesitas tarjeta ni instalar nada.

---

## Antes de empezar, ten a la mano

1. **La cuenta de Google con la que entras a la consola de Firebase** del proyecto `herramientas-aula`. Usa esa misma cuenta en todos los pasos.
2. **El token del bot de Telegram** y **el id del grupo** del equipo (son los mismos que usabas en Base44; si no los tienes, mira el anexo al final).
3. **El correo (o correos) para el respaldo**, por ejemplo el tuyo.
4. **Dos contraseñas nuevas**, distintas entre sí:
   - una para el **panel del equipo** (la compartes con todo el Departamento);
   - otra para la **administración** (solo para ti).

---

## Paso 1 · Crear el proyecto de Apps Script

1. Entra a <https://script.google.com> con la cuenta del punto 1.
2. Pulsa **Proyecto nuevo**.
3. Arriba a la izquierda, donde dice *Proyecto sin título*, escribe **Alerta Psicopedagógico UPN 112**.

## Paso 2 · Mostrar el archivo de configuración

1. En la barra de la izquierda pulsa el engrane **⚙ Configuración del proyecto**.
2. Marca la casilla **Mostrar el archivo de manifiesto "appsscript.json" en el editor**.
3. Regresa al editor con el ícono **< >** de la izquierda.

## Paso 3 · Pegar el código

1. En la lista de archivos abre **Código.gs**. Borra todo lo que tenga.
2. Abre en GitHub el archivo [`apps-script/alerta/Codigo.gs`](Codigo.gs), pulsa el botón **Copy raw file** (dos cuadritos) y pégalo en **Código.gs**.
3. Abre **appsscript.json** en el editor, borra todo y pega el contenido de [`apps-script/alerta/appsscript.json`](appsscript.json) de la misma forma.
4. Guarda con **Ctrl + S** (en Mac, **⌘ + S**).

## Paso 4 · Guardar tus datos privados

1. Pulsa otra vez **⚙ Configuración del proyecto** y baja hasta **Propiedades del script**.
2. Pulsa **Agregar propiedad del script** cinco veces y llena así (el nombre tal cual, en mayúsculas):

   | Propiedad | Qué escribir |
   |---|---|
   | `TELEGRAM_BOT_TOKEN` | el token del bot (se ve como `123456789:ABC…`) |
   | `TELEGRAM_CHAT_ID` | el id del grupo (casi siempre empieza con `-100…`) |
   | `CORREO_ADMIN` | el correo de respaldo; si son varios, sepáralos con comas |
   | `PANEL_PASSWORD` | la contraseña del panel del equipo |
   | `ADMIN_PASSWORD` | la contraseña de la administración |

3. Pulsa **Guardar propiedades del script**.

> Estas propiedades solo las ve tu cuenta. Si un día cambias una contraseña aquí, las sesiones abiertas del panel se cierran solas y el equipo tendrá que escribir la nueva.

## Paso 5 · Probar y dar permisos

1. Regresa al editor (**< >**). Arriba, en la lista de funciones, elige **probarConfiguracion** y pulsa **Ejecutar**.
2. Google pedirá permisos: **Revisar permisos** → elige tu cuenta.
3. Aparecerá *"Google no verificó esta app"*. Es normal porque el script es tuyo: pulsa **Configuración avanzada** → **Ir a Alerta Psicopedagógico UPN 112 (no seguro)** → **Permitir**.
4. Abajo, en el **Registro de ejecución**, debes ver:
   - `✓ Están todas las propiedades.`
   - `✓ Firestore responde (proyecto herramientas-aula).`
   - `✓ Telegram enviado.` (y te llega un mensaje 🧪 al grupo)
   - `✓ Correo enviado.`

   Si alguna línea sale con ✗, revisa la sección **Si algo falla** al final.

## Paso 6 · Encender el recordatorio de cada 5 minutos

1. En la lista de funciones elige **instalarRecordatorio** y pulsa **Ejecutar**.
2. En el registro debe decir *Listo: el recordatorio revisará…*.
3. Si quieres comprobarlo, en la barra izquierda abre el reloj **Activadores**: verás `recordatorioSinAtender` cada 5 minutos.

Solo se hace una vez.

## Paso 7 · Publicar el servidor como app web

1. Arriba a la derecha pulsa **Implementar → Nueva implementación**.
2. Junto a *Seleccionar tipo* pulsa el engrane y elige **Aplicación web**.
3. Llena:
   - **Descripción:** `v1`
   - **Ejecutar como:** **Yo** (tu correo)
   - **Quién tiene acceso:** **Cualquier persona**
4. Pulsa **Implementar** y copia la **URL de la aplicación web**. Termina en `/exec`.

> "Cualquier persona" es necesario para que los alumnos envíen la alerta sin cuenta. Eso no les da acceso a los datos: para ver las alertas el servidor siempre pide la contraseña del equipo.

## Paso 8 · Conectar las páginas con el servidor

1. En GitHub, cambia a la rama **alerta-psicopedagogico** y abre `alerta/config.js`.
2. Pulsa el lápiz ✏️ y pega la URL entre las comillas:

   ```js
   export const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/…/exec';
   ```

3. Pulsa **Commit changes** (sobre la misma rama).

La URL no es secreta: cualquiera que abra la página la puede ver, y sin las contraseñas no sirve para leer nada.

## Paso 9 · Volver a publicar las reglas de Firebase

En `firestore.rules` se agregó un bloque que deja claro que ningún navegador puede leer ni escribir las alertas (todo pasa por Apps Script). Las reglas que ya tienes publicadas ya lo impedían, así que este paso es de orden, no urgente:

1. En Firebase: **Firestore Database → pestaña Reglas**.
2. Borra lo que haya, pega **todo** el contenido de `firestore.rules` (de la rama `alerta-psicopedagogico`) y pulsa **Publicar**.

## Paso 10 · Registrar al equipo

1. Abre `alerta/admin.html` y escribe la contraseña de **administración**.
2. Agrega el nombre completo de cada integrante. Así aparecerán en el buscador del panel cuando alguien presione **«Yo la atiendo»**.
3. Comparte con el equipo la contraseña del **panel** y la dirección `alerta/panel.html`.

## Paso 11 · Probarlo antes de publicarlo

GitHub Pages solo muestra la rama `main`, y la alerta todavía **no está publicada** hasta que decidas unir la rama. Para probarla en tu computadora:

1. En GitHub, en la rama `alerta-psicopedagogico`, pulsa **Code → Download ZIP** y descomprímelo.
2. Abre la Terminal en esa carpeta y escribe:

   ```bash
   python3 -m http.server 8000
   ```

3. Abre en el navegador:
   - alumno: <http://localhost:8000/alerta/>
   - panel: <http://localhost:8000/alerta/panel.html>
   - administración: <http://localhost:8000/alerta/admin.html>
4. Prueba en el panel **Enviar alerta de prueba**: debe llegar el aviso a Telegram y al correo, sonar la alarma del panel y poderse atender y cerrar.

Las alertas de prueba aparecen marcadas como **Prueba** y no cuentan en el reporte.

---

## Cambios más adelante

- **Si cambias el código de `Codigo.gs`:** pega el nuevo código, guarda y ve a **Implementar → Gestionar implementaciones → ✏️ → Versión: Nueva versión → Implementar**. Así la URL no cambia.
- **Cambiar una contraseña o el correo de respaldo:** solo edita la propiedad del paso 4. No hace falta volver a implementar.
- **Vacaciones o días inhábiles:** en el panel, pestaña **Configuración**, marca **Servicio suspendido**. Las alertas se siguen registrando y al alumno se le avisa que no hay personal monitoreando.

## Qué protege este diseño

- El token de Telegram y las contraseñas viven solo en las propiedades del script.
- El navegador nunca habla directo con Firebase: sin la contraseña del equipo no se pueden leer las alertas.
- Después de **5 contraseñas incorrectas en 15 minutos** (panel y administración juntos), el acceso se bloquea 15 minutos.
- Los avisos de Telegram y correo **no incluyen nombre ni ubicación**, solo que hay una alerta y su hora.
- Si llegan más de 8 alertas en 10 minutos, se guardan todas pero se manda un solo aviso, para no saturar el grupo.

## Si algo falla

- **`✗ Firestore no respondió … PERMISSION_DENIED`:** la cuenta con la que creaste el script no tiene acceso al proyecto `herramientas-aula`. Crea el script con la cuenta dueña de Firebase, o en Firebase ve a **⚙ Configuración del proyecto → Usuarios y permisos** y agrega esa cuenta como **Editor**.
- **`✗ Firestore no respondió … SERVICE_DISABLED` o *has not been used in project*:** vuelve a ejecutar **probarConfiguracion**; el script se ajusta solo la primera vez. Si sigue, avísame con el texto completo del registro.
- **No aparece "Cualquier persona" en el paso 7:** tu cuenta institucional no permite apps web públicas. Usa una cuenta personal de Gmail para el script y agrégala en Firebase como **Editor** (punto anterior).
- **`✗ Telegram NO se envió`:** revisa el token y el id del grupo, y que el bot siga dentro del grupo.
- **La página dice "todavía no está conectada":** falta el paso 8, o la URL no termina en `/exec`.
- **El panel no suena:** los navegadores solo permiten sonido después de tocar la página. Pulsa **🔈 Activar sonido** en la barra del panel, o cualquier botón.

## Anexo · Token e id de Telegram

- **Token:** en Telegram abre **@BotFather**, escribe `/mybots`, elige tu bot → **API Token**.
- **Id del grupo:** agrega el bot al grupo del equipo y escribe un mensaje en el grupo. Luego abre en el navegador `https://api.telegram.org/bot<TOKEN>/getUpdates` (cambia `<TOKEN>` por el tuyo) y busca `"chat":{"id":-100…`. Ese número, con el signo menos, es el id.


## Panel privado con cuenta de Google (Firebase Hosting)

Desde diciembre de 2026 el panel del equipo y la administración ya no están en GitHub Pages.
Viven en la carpeta `equipo-alerta/` y se publican en Firebase Hosting (proyecto herramientas-aula, plan gratuito):

- Panel: <https://herramientas-aula.web.app/>
- Administración: <https://herramientas-aula.web.app/admin.html>

Cada integrante entra con su cuenta de Google. Google solo confirma quién es; Apps Script revisa que el correo
esté registrado y activo en la administración (o en la propiedad `ADMIN_CORREOS`) antes de mostrar alertas.
Las alertas siguen guardadas solo del lado del servidor: el navegador nunca las lee directo de Firestore.

Para publicar cambios del panel: `firebase deploy --only hosting` desde la raíz del repositorio.
