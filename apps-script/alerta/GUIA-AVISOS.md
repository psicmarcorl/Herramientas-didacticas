# Avisos del Departamento · guía de cambio (Base44 → Apps Script + Firebase)

Avisos deja Base44 y se suma al **mismo proyecto de Apps Script de la Alerta**.
Usa el mismo bot y el mismo grupo de Telegram, y el mismo permiso a Firestore.
Todo sigue siendo gratis (plan Spark, sin tarjeta).

| Antes (Base44) | Ahora |
|---|---|
| Función `recibirNotificacion` | Acción `aviso` en `Avisos.gs` |
| Entidad `Notificacion` | Colección `avisos_notificaciones` en Firestore |
| Entidad `Configuracion` | Documento `avisos_config/general` |
| Panel en Base44 | https://herramientas-aula.web.app/avisos/ (cuenta de Google del Departamento) |
| Clave `TOKEN_APPS_SCRIPT` en el encabezado `x-token` | Clave `AVISOS_TOKEN` dentro del cuerpo (`clave`) |

> Nada de esto cambia la Alerta. Las acciones de la Alerta siguen igual, y la sesión del
> panel de avisos no abre el panel de alertas (ni al revés).

---

## Paso 1. Agregar el código al proyecto de Apps Script de la Alerta

1. Abre el proyecto de Apps Script de la Alerta.
2. Reemplaza `Codigo.gs` con la versión nueva de este repositorio (solo suma 6 acciones y el
   tipo de entrada `avisos`).
3. Crea un archivo nuevo llamado **Avisos** (Archivo → +) y pega el contenido de `Avisos.gs`.
4. Guarda.

## Paso 2. Crear la clave de las hojas

En **Configuración del proyecto → Propiedades del script**, agrega:

| Propiedad | Valor |
|---|---|
| `AVISOS_TOKEN` | Una clave larga inventada (por ejemplo, 40 letras y números al azar). |

Opcional: `AVISOS_CORREOS` con otros correos que puedan abrir el panel de avisos.
Sin ella, solo entran los correos de `ADMIN_CORREOS` (hoy, psicoped@upncelaya.edu.mx).

Después, en el editor elige la función **probarAvisos** y presiona **Ejecutar**.
El registro debe terminar en «Todo listo.».

## Paso 3. Publicar la versión nueva del servidor (misma dirección)

**Implementar → Administrar implementaciones → ✏️ (editar) → Versión: Nueva versión → Implementar.**
Así la dirección `…/exec` no cambia y la Alerta sigue funcionando sin tocar nada más.

## Paso 4. Publicar el panel de avisos (desde la Terminal de tu Mac)

En la carpeta del repositorio, con la rama ya unida:

```
firebase deploy --only hosting
```

Queda en https://herramientas-aula.web.app/avisos/ y se entra con la cuenta psicoped.

Las reglas de Firestore no necesitan cambio: las colecciones nuevas quedan cerradas al
navegador (en `firestore.rules` se dejaron escritas para que quede claro).

## Paso 5. Cambiar el script de cada una de las 3 hojas

Cada hoja de respuestas (talleres, atención vía tutoría y atención vía alumno) tiene un
script que hoy manda la respuesta a Base44. En cada uno solo cambian **dos cosas**:

1. La dirección: la de Base44 se cambia por la del servidor de la Alerta
   (la misma `…/exec` que está en `equipo-alerta/config.js`).
2. La clave: ya no va en el encabezado `x-token`, va dentro del cuerpo como `clave`,
   junto con `accion: 'aviso'`.

Guarda la clave en las **Propiedades del script de cada hoja** como `AVISOS_TOKEN`
(el mismo valor del Paso 2), para que no quede escrita en el código.

Ejemplo de la parte que envía (ajusta los nombres a lo que ya tiene cada hoja):

```javascript
var URL_AVISOS = 'https://script.google.com/macros/s/AKfycbwziH-_EufnsfQb3kNqvO8L3XlwN_Jvzl-sht5hW22cr57tTvL0DvrJwwSZzprfQKZ6cw/exec';

function enviarAviso_(datos) {
  datos.accion = 'aviso';
  datos.clave = PropertiesService.getScriptProperties().getProperty('AVISOS_TOKEN');
  var r = UrlFetchApp.fetch(URL_AVISOS, {
    method: 'post',
    contentType: 'text/plain;charset=utf-8',
    payload: JSON.stringify(datos),
    muteHttpExceptions: true
  });
  console.log('Aviso: ' + r.getResponseCode() + ' ' + r.getContentText().slice(0, 200));
}
```

Lo que manda cada hoja es lo mismo que mandaba a Base44:

- **Talleres:** `tipo: 'taller'`, `marca_temporal`, `enlace_hoja`, `correo_envio`, `docente`,
  `correo_institucional`, `carrera`, `grado`, `grupo`, `cantidad_alumnos`, `tema`,
  `fecha_tentativa`, `hora_propuesta`, `comentarios`, `edificio`, `salon`.
- **Atención vía tutoría:** `tipo: 'atencion_tutoria'`, `marca_temporal`, `enlace_hoja`.
- **Atención vía alumno:** `tipo: 'atencion_alumno'`, `marca_temporal`, `enlace_hoja`.

Por privacidad, las hojas de atención **no** mandan datos del alumno; el servidor tampoco
guardaría campos que no estén en esta lista.

Prueba: envía una respuesta de prueba en cada formulario y revisa que llegue a Telegram y
aparezca en el panel. Si hay horario de silencio activo, llega al panel pero no a Telegram.

## Paso 6. Configurar el panel

En **Configuración** del panel:

- Telegram encendido y **Enviar mensaje de prueba**.
- Horario de silencio: en Base44 estaba **encendido de 15:00 a 07:00**. Ponlo igual si lo quieres conservar.

## Después

- Las 2 solicitudes de atención que seguían sin atender en Base44 (30 nov y 7 dic) se pasan
  al panel nuevo al final, para no perderlas.
- La app de Base44 se queda como está hasta que decidas apagarla.
