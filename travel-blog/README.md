# Explorando el mundo — Blog de viajes fotográfico

Proyecto: aplicación web dinámica con base de datos PostgreSQL, interfaz
responsiva, y enlaces a plataformas en la nube (Cloudinary para fotos,
redes sociales en el footer).

## Estructura del proyecto

```
server.js              punto de entrada
db/pool.js              conexión a PostgreSQL
db/schema.js             crea las tablas si no existen
db/seed.js              carga los 7 paises y 13 ciudades iniciales
routes/pages.js          rutas publicas (inicio, destinos, pais, comentarios)
routes/admin.js          rutas del panel de administracion
routes/auth.js           registro / login / logout de usuarios
middleware/auth.js        protege /admin
middleware/requireUser.js protege la accion de comentar
views/                  plantillas EJS
public/css, public/js    estilos y el script del carrusel
```

## 1. Correr el proyecto en tu computadora

1. Instala [Node.js](https://nodejs.org) (version 18 o superior) si no lo tienes.
2. Instala PostgreSQL en tu maquina, o crea una base de datos gratuita en
   [Neon](https://neon.tech) o [Render](https://render.com) para no instalar nada local.
3. En la carpeta del proyecto:
   ```
   npm install
   cp .env.example .env
   ```
4. Abre `.env` y llena los valores (ver sección de Cloudinary abajo).
5. Crea las tablas y carga los destinos iniciales:
   ```
   node db/seed.js
   ```
6. Inicia el servidor:
   ```
   npm start
   ```
7. Abre `http://localhost:3000` — el sitio deberia verse con los 7 paises
   ya cargados (sin fotos todavia).
8. Entra a `http://localhost:3000/admin` con la contraseña que pusiste en
   `ADMIN_PASSWORD` y sube las fotos de cada ciudad.

## 2. Configurar Cloudinary (fotos en la nube)

1. Crea una cuenta gratuita en [cloudinary.com](https://cloudinary.com).
2. En el Dashboard copia tu **Cloud Name**.
3. Ve a **Settings > Upload > Upload presets > Add upload preset**.
   - Signing Mode: **Unsigned**
   - Guarda y copia el nombre del preset.
4. Pon esos dos valores en `.env`:
   ```
   CLOUDINARY_CLOUD_NAME=tu_cloud_name
   CLOUDINARY_UPLOAD_PRESET=el_preset_que_creaste
   ```
5. Con esto, el boton "Subir foto" del panel admin ya sube directo a
   Cloudinary y guarda la URL en la base de datos.

## 3. Desplegar en Render

### Paso 1 — Sube el proyecto a GitHub
```
git init
git add .
git commit -m "Primer commit del blog de viajes"
```
Crea un repositorio en GitHub y sigue las instrucciones para subir el
código (`git remote add origin ...` y `git push`).

### Paso 2 — Crea la base de datos en Render
1. Entra a [render.com](https://render.com) y crea una cuenta.
2. Dashboard > **New > PostgreSQL**.
3. Dale un nombre (ej. `travel-blog-db`) y elige el plan gratuito.
4. Una vez creada, copia el valor de **Internal Database URL**.

### Paso 3 — Crea el servicio web
1. Dashboard > **New > Web Service**.
2. Conecta tu repositorio de GitHub.
3. Configura:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Plan:** Free
4. En la sección **Environment**, agrega estas variables:
   ```
   DATABASE_URL          = (pega el Internal Database URL del paso 2)
   CLOUDINARY_CLOUD_NAME = tu_cloud_name
   CLOUDINARY_UPLOAD_PRESET = tu_preset
   ADMIN_PASSWORD        = elige una clave segura
   SESSION_SECRET        = cualquier texto largo y aleatorio
   NODE_ENV              = production
   ```
5. Haz clic en **Create Web Service**. Render instalara todo y arrancara
   el servidor automaticamente (esto puede tardar unos minutos).

### Paso 4 — Carga los datos iniciales en producción
Una vez desplegado, entra a la pestaña **Shell** de tu servicio en Render
y corre:
```
node db/seed.js
```
Esto crea las tablas y carga los 7 paises / 13 ciudades en la base de
datos de producción.

### Paso 5 — Sube las fotos
Entra a `https://tu-app.onrender.com/admin`, inicia sesion con tu
`ADMIN_PASSWORD`, y sube las 5 fotos de cada ciudad usando el boton
"Subir foto" (se conecta directo con Cloudinary).

## Cuentas de usuario y comentarios

Cualquier visitante puede crear una cuenta (`/registro`) o iniciar sesión
(`/login`) para dejar comentarios en la página de cada ciudad
(`/destinos/:pais#ciudad`). Los comentarios se publican al instante; tú
puedes borrarlos desde el panel `/admin` si son spam (moderación
posterior, no previa).

Las contraseñas se guardan encriptadas con `bcryptjs`, nunca en texto
plano.

## Gestión de fotos desde el admin

Desde `/admin` ahora puedes:
- Cambiar la **foto panorámica del inicio** (la foto grande antes del footer)
- Cambiar la **foto de portada** de cualquier país
- **Reemplazar** cualquier foto ya subida de una ciudad (sin borrarla y
  volver a subirla) — el botón "Reemplazar" guarda el cambio
  automáticamente al terminar de subir la nueva imagen
- Agregar o eliminar fotos de cada ciudad, igual que antes

## Recuperar contraseña y notificaciones por correo (Resend)

1. Crea una cuenta gratis en [resend.com](https://resend.com)
2. En el dashboard, genera una **API Key** y copiala
3. Ponla en tu `.env`:
   ```
   RESEND_API_KEY=re_tu_api_key
   BASE_URL=http://localhost:3000
   ```
4. **Importante sobre el remitente:** mientras no verifiques tu propio
   dominio en Resend, solo puedes usar la direccion de pruebas
   `onboarding@resend.dev`, y esta **solo envia correos a la cuenta con
   la que te registraste en Resend** (limite de su modo sandbox). Para
   enviar a cualquier correo real (por ejemplo a tus usuarios reales),
   necesitas verificar un dominio propio en Resend y cambiar
   `RESEND_FROM_EMAIL` por una direccion de ese dominio.
5. Si no configuras `RESEND_API_KEY`, el sitio sigue funcionando
   normal — simplemente no se enviaran los correos (se muestra un aviso
   en la consola del servidor en vez de fallar).

**Recuperar contraseña:** `/recuperar` → el usuario recibe un correo con
un enlace a `/restablecer/:token` (valido 1 hora) donde escribe su nueva
contraseña.

**Notificaciones de nuevos destinos:** las casillas de "Notificarme..."
(en el registro de cuenta y en la suscripción del inicio) ya guardan la
preferencia del usuario en la base de datos, pero **el envío automático
del correo cuando se agrega un destino nuevo queda pendiente para una
entrega futura** — no forma parte del alcance evaluado en esta actividad.
La función `enviarNotificacionNuevoDestino` ya existe en `lib/mailer.js`
lista para conectarse cuando se retome esa parte.

## Criterios que cubre este proyecto

- **Base de datos funcional:** PostgreSQL con tablas relacionadas
  `paises` → `ciudades` → `fotos`, usadas en todas las paginas.
- **Interfaz responsiva:** el carrusel, las filas de paises/ciudades y
  el panel admin se adaptan de escritorio a movil (ver `public/css/style.css`).
- **Enlaces a otras plataformas en la nube:** fotos servidas desde
  Cloudinary, redes sociales (Instagram/YouTube/TikTok) y GitHub en el
  footer de cada pagina.

## Pendiente para siguientes entregas (fuera del alcance actual)

- Mapa interactivo real (Leaflet + geocodificacion automatica)
- Video / clips
- Monetizacion activa (afiliados, guias PDF, membresias)
