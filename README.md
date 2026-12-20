# AR Auditor

App de campo de Air Rail para trabajar sin papel en los aeropuertos:

- **Actas de máquina**: inicio y fin de alquiler, entrada y salida de aeropuerto. Son 28 tipos de equipo en español, inglés, italiano y francés. Cada punto se marca OK / No OK / N/A y admite fotos, daños sobre el dibujo y firmas.
- **Fotos de máquina**: fotos guiadas (lados, bajos, cabina, horómetro…) o libres, con la placa y el nº de serie obligatorios.
- **Formación**: hoja de asistencia; cada asistente firma en el móvil.
- **Auditoría de taller**: puntuación automática, servicios revisados, acciones y firmas.

Funciona en el móvil y en el PC, se instala como una app más y trabaja sin cobertura. Genera el PDF en el propio móvil y lo envía por correo con el PDF adjunto.

---

## 1. Publicarla en GitHub Pages

1. Crea un repositorio en GitHub, por ejemplo `ar-auditor`.
2. Sube **todos los archivos** de esta carpeta a la rama `main`. No hay subcarpetas: desde la web, "Add file → Upload files", selecciona todo (Ctrl+A) y arrástralo.
3. En el repositorio entra en **Settings → Pages**. En "Build and deployment" elige **Deploy from a branch**, rama `main`, carpeta `/ (root)`, y pulsa **Save**.
4. En uno o dos minutos la app estará en `https://USUARIO.github.io/ar-auditor/` (cambia `USUARIO` por tu usuario u organización de GitHub).

**Repositorio público o privado.** Con la cuenta gratuita de GitHub, Pages solo publica repositorios públicos. Para publicar desde un repositorio privado hace falta un plan de pago. Aun así, la dirección de la app la puede abrir cualquiera que la conozca. Solo GitHub Enterprise permite limitarla a personas concretas. En ningún caso hay datos en el repositorio: las actas, fotos y firmas se guardan en el móvil y en el OneDrive de cada técnico. Lo que sí se ve son el código y las plantillas de las actas.

## 2. Instalarla en el móvil

**Android (Chrome):**

1. Abre la dirección de la app en Chrome.
2. Pulsa el botón **"Instalar AR Auditor en el móvil"** que aparece en la portada, o ve al menú ⋮ → **Instalar aplicación** (en algunos móviles, "Añadir a pantalla de inicio").
3. Aparece el icono de AR Auditor en la pantalla de inicio. La app se abre a pantalla completa, sin la barra de Chrome.
4. La primera vez que hagas una foto, acepta el permiso de la cámara.

**iPhone (Safari):** Compartir → **Añadir a pantalla de inicio**.

## 3. Conectar con Microsoft 365 (lo hace sistemas una sola vez)

Hace falta para entrar con la cuenta de Air Rail, guardar los borradores en OneDrive y enviar los correos. Sin este paso la app funciona igual, pero solo guarda en el móvil y no envía correos (el botón "PDF" sí funciona).

1. Entra en **https://entra.microsoft.com** → Aplicaciones → **Registros de aplicaciones** → **Nuevo registro**.
   - Nombre: `AR Auditor`.
   - Tipos de cuenta: **solo las cuentas de este directorio organizativo** (Air Rail).
   - URI de redirección: plataforma **Aplicación de página única (SPA)**, con la dirección `https://USUARIO.github.io/ar-auditor/redirect.html`.
2. En **Permisos de API** → Agregar un permiso → **Microsoft Graph** → **Permisos delegados**, añade:
   - `User.Read` (iniciar sesión)
   - `Mail.Send` (enviar los correos desde el Outlook del técnico)
   - `Files.ReadWrite` (guardar PDF, fotos y borradores en el OneDrive del técnico)

   Si queréis evitar que a cada técnico le salga el aviso de permisos, pulsad **Conceder consentimiento de administrador**.
3. Copia el **Id. de aplicación (cliente)** y el **Id. de directorio (inquilino)** de la página "Información general".
4. Pégalos en `config.js` y súbelo al repositorio:

   ```js
   window.AR_CONFIG = {
     clientId: 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx',
     tenantId: 'yyyyyyyy-yyyy-yyyy-yyyy-yyyyyyyyyyyy',
     redirectPath: 'redirect.html'
   };
   ```

No hace falta ningún secreto ni contraseña de aplicación: es una app de navegador y cada técnico entra con su propia cuenta.

## 4. Qué hace con Microsoft 365

- **Entrar:** en Ajustes → Microsoft 365 → "Entrar con Microsoft". El nombre y el email se rellenan solos.
- **Borradores:** se guardan en el OneDrive de cada técnico, en `AR Auditor/_datos`. Se suben a los pocos segundos de cada cambio y se descargan al abrir la app, así que lo empezado en el móvil se puede terminar en el PC, y al revés.
- **Enviar:**
  - Manda un correo desde el Outlook del técnico a las direcciones de Ajustes, con el **PDF adjunto**. Si el PDF pasa de unos 3 MB, se reducen las fotos del anexo.
  - Guarda también el PDF y todas las fotos en `AR Auditor/<Actas | Fotos | Formaciones | Auditorias taller>/<fecha_aeropuerto_nºserie>`.
  - El correo lleva un enlace a esa carpeta que puede abrir cualquier persona de Air Rail.
- **Direcciones de envío:** en Ajustes hay un campo por cada tipo de documento (actas, fotos, formaciones y auditorías). Admite varias, separadas por coma, y opcionalmente copia a uno mismo.

## 5. Publicar una versión nueva

1. Sube los archivos cambiados al repositorio.
2. En `sw.js` cambia `VERSION` (por ejemplo, de `ar-auditor-v2` a `ar-auditor-v3`). Si no se cambia, los móviles siguen usando la versión guardada.
3. Los móviles cogen la versión nueva la siguiente vez que se abre la app.

## 6. Archivos

| Archivo | Qué es |
|---|---|
| `index.html` | La app (pantallas y estilos) |
| `app.js` | Lógica de las cuatro funciones, ajustes y portada |
| `pdf.js` | Generación de los PDF en el móvil |
| `camera.js` | Cámara propia: logo AR Auditor, guía de encuadre, disparo seguido |
| `graph.js` | Microsoft 365: inicio de sesión, OneDrive y correo |
| `cloud.js` | Sincronización de borradores y envío |
| `config.js` | Identificadores de Microsoft 365 (rellenar) |
| `catalog.json` | Plantillas de las actas (28 tipos, 4 idiomas) |
| `audit.json` | Plantilla de la auditoría de taller |
| `sw.js`, `manifest.webmanifest`, `icon-*.png`, `apple-touch-icon.png`, `favicon-32.png` | App instalable, icono y funcionamiento sin conexión |
| `redirect.html` | Página de vuelta del inicio de sesión de Microsoft |
| `*.jpg`, `logo.png` | Dibujos de las máquinas (uno por tipo), logo y banner |
| `jspdf.umd.min.js`, `jszip.min.js`, `msal-*.min.js` | Librerías: jsPDF y JSZip (MIT) y MSAL de Microsoft (MIT) |

## 7. Pendiente para siguientes versiones

- Adjuntar el acta a la AROT en Expertis.
- Firma del cliente a distancia (enlace por email).
- Leer el nº de serie de la foto de la placa automáticamente.
- Si un documento se borra en un aparato, en el otro sigue apareciendo hasta que se borre también allí.
