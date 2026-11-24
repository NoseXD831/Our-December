# Calendario de regalos (24 días)

Un calendario digital de regalos de 24 días con dos experiencias separadas:

- **Página pública (`/`)**: una experiencia visual, romántica y delicada donde cada día
  puede abrirse para revelar el regalo configurado, si ya le toca.
- **Panel privado** (ruta configurable, no indexada, protegida con autenticación real):
  donde se crea y administra cada regalo — título, descripción, fecha de desbloqueo,
  bloques de contenido (texto, imágenes, GIFs, video, audio, enlaces) y configuración
  general del sitio.

**La aplicación no inventa contenido.** Empieza con los 24 días sin configurar. Todo el
contenido (textos, imágenes, historia) lo añade la persona administradora desde el panel.

---

## 1. Stack

- React + TypeScript + Vite
- Tailwind CSS
- React Router
- Framer Motion (animaciones)
- Supabase: PostgreSQL, Auth, Storage, Row Level Security

## 2. Cómo funciona la protección de regalos futuros

Esto es lo más importante de la arquitectura, así que se explica aparte:

- El navegador **nunca** recibe el contenido de un regalo que todavía no debe
  revelarse. No hay "traer todo y ocultar con CSS/JavaScript".
- La tabla `gifts` y `gift_items` **no tienen ningún permiso de lectura directa**
  para el rol `anon` (ver `supabase/migrations/0002_rls.sql`). El frontend público
  nunca hace `select * from gifts`.
- En su lugar, la página pública usa dos funciones de Postgres (`SECURITY DEFINER`,
  evaluadas en el servidor, en UTC, sin depender del reloj del visitante):
  - `get_gift_statuses()`: devuelve **solo metadatos** de los 24 días (si existe,
    si está activado, su `unlock_at`, si tiene contenido configurado, si ya fue
    abierto). Esto es lo único que arma la grilla del calendario. Nunca incluye
    título, descripción ni contenido.
  - `get_gift(day_number)`: calcula y devuelve el contenido completo de un
    regalo **solo si** `enabled = true` y `unlock_at <= now()` en ese mismo
    instante. Si el regalo está bloqueado o sin configurar, devuelve `null` —
    no hay fila, no hay texto, no hay URL de imagen.
  - `mark_gift_opened(day_number)`: la función que la página pública llama al
    abrir el modal. Internamente reutiliza la misma comprobación y, de paso,
    marca `opened_at` la primera vez.
- Los archivos (imágenes, video, audio) tampoco son públicos por URL directa: el
  bucket de Storage es privado y su política de lectura para `anon` revisa, en
  cada request, que el archivo pertenezca a un regalo ya desbloqueado
  (`supabase/migrations/0003_storage.sql`). Una persona curiosa que adivine o
  copie una ruta de Storage de un regalo futuro sigue recibiendo un 403.
- Toda la lógica de fecha/hora usa la zona horaria **America/Guayaquil**
  (`unlock_at` se guarda como `timestamptz`, así que la comparación real la
  hace Postgres en UTC; `src/lib/timezone.ts` solo traduce esa hora a/desde el
  formulario del panel).
- El panel administrativo, en cambio, accede a las tablas directamente — pero
  solo puede hacerlo un usuario autenticado (ver sección 8).

## 3. Requisitos

- Node.js 20+
- Una cuenta y proyecto de [Supabase](https://supabase.com)

## 4. Configurar Supabase

### 4.1 Crear el proyecto

Crea un proyecto nuevo en [supabase.com](https://supabase.com/dashboard). Anota:

- **Project URL** (`VITE_SUPABASE_URL`)
- **anon public key** (`VITE_SUPABASE_ANON_KEY`)

Nunca copies la `service_role key` al frontend ni a ningún archivo del repositorio.

### 4.2 Ejecutar las migraciones (crear las tablas y RLS)

Con la [Supabase CLI](https://supabase.com/docs/guides/cli):

```bash
supabase login
supabase link --project-ref <tu-project-ref>
supabase db push
```

Esto ejecuta, en orden, los archivos de `supabase/migrations/`:

1. `0001_schema.sql` — tablas `gifts`, `gift_items`, `site_settings`.
2. `0002_rls.sql` — Row Level Security y las funciones `get_gift_statuses`,
   `get_gift`, `mark_gift_opened`.
3. `0003_storage.sql` — bucket `gift-media` y sus políticas.

Alternativamente, puedes pegar el contenido de los tres archivos, en ese
orden, en el **SQL Editor** del dashboard de Supabase y ejecutarlos.

### 4.3 Datos de prueba (opcional)

Si quieres probar la app en desarrollo sin crear contenido real, puedes
ejecutar `supabase/seed.sql`, que solo inserta registros neutros marcados
como "Regalo de prueba" / "Contenido de prueba" (nunca contenido romántico
inventado). Es fácil de borrar: el propio archivo incluye el `DELETE` para
limpiarlo.

### 4.4 Storage

La migración `0003_storage.sql` ya crea el bucket `gift-media` (privado,
25MB máx. por archivo, tipos MIME permitidos: jpg/png/webp/gif, mp4/webm,
mp3/wav/m4a/ogg) junto con sus políticas. No se necesita ningún paso manual
adicional en el dashboard, salvo verificar que el bucket aparece en
**Storage** tras correr las migraciones.

### 4.5 Crear el usuario administrador

No hay registro público. Crea tu único usuario admin manualmente:

**Dashboard** → Authentication → Users → "Add user" → introduce tu correo y
una contraseña segura → confirma el correo manualmente (o desactiva la
confirmación de correo en Authentication → Providers → Email mientras
configuras todo).

**O por CLI / API**, usando `supabase.auth.admin.createUser` con la
`service_role key` desde un entorno seguro (nunca en el navegador), por
ejemplo con un script local de un solo uso o desde el SQL/REST de Supabase.

Con ese correo y contraseña inicias sesión en el panel.

## 5. Configurar las variables de entorno

```bash
cp .env.example .env
```

Edita `.env`:

```bash
VITE_SUPABASE_URL=https://xxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=ey...
VITE_ADMIN_ROUTE=mi-ruta-privada-9f3k2x
```

`VITE_ADMIN_ROUTE` es la ruta (sin barras) donde vivirá el panel, por ejemplo
con el valor de arriba el panel queda en `/mi-ruta-privada-9f3k2x`. Elige algo
no adivinable, no la compartas, y recuerda: **la ruta oculta no es una medida
de seguridad por sí sola** — la autenticación real (Supabase Auth + RLS) es
la que protege el panel incluso si alguien descubre la ruta.

`.env` nunca se sube al repositorio (está en `.gitignore`).

## 6. Desarrollo local

```bash
npm install
npm run dev
```

- Página pública: `http://localhost:5173/`
- Panel: `http://localhost:5173/<VITE_ADMIN_ROUTE>`

## 7. Build

```bash
npm run build   # tsc -b && vite build -> genera dist/
npm run preview # sirve dist/ localmente para verificar el build
```

Comandos de verificación:

```bash
npm run lint
npm run typecheck
npm run build
```

## 8. Autenticación y seguridad del panel

- El panel usa **Supabase Auth** (email + contraseña). No hay registro
  público — solo existe la cuenta que creaste manualmente en el paso 4.5.
- Las rutas del panel (`/<VITE_ADMIN_ROUTE>/*`) comprueban la sesión en el
  cliente (`useAuth`) y redirigen al login si no hay sesión, pero la
  protección real está en la base de datos: las políticas de RLS en
  `gifts`, `gift_items` y `site_settings` solo permiten escribir al rol
  `authenticated`.
- No hay contraseñas ni claves dentro del código: todo viene de variables
  `VITE_*` en tiempo de build, que son públicas por diseño en cualquier app
  Vite — por eso solo contienen la URL del proyecto y la **anon key** (segura
  de exponer porque todo el acceso que otorga está gobernado por RLS). La
  `service_role key` nunca se usa en este proyecto.
- El panel incluye una metaetiqueta `robots: noindex, nofollow, noarchive`
  mientras está montado, para desalentar su indexación — esto es una
  cortesía para buscadores, no una medida de seguridad.

## 9. Cómo crear y administrar regalos

1. Entra a `/<VITE_ADMIN_ROUTE>` e inicia sesión.
2. En el **Dashboard** verás los 24 días con su estado (Sin configurar /
   Bloqueado / Disponible / Abierto). Toca un día para editarlo.
3. En el editor puedes definir título, descripción, fecha y hora de
   desbloqueo (en hora de Guayaquil), activar/desactivar el regalo, y
   agregar bloques de contenido: texto, imagen, GIF, video, audio o enlace.
4. Los bloques se pueden reordenar (↑ / ↓) y eliminar; el orden que dejes
   aquí es exactamente el orden en que se mostrarán en la página pública.
5. "Previsualizar" muestra cómo se vería el regalo en el modal público, sin
   necesidad de guardarlo primero ni de que esté desbloqueado.
6. "Guardar" aplica los cambios. "Eliminar regalo" borra por completo el
   regalo de ese día (con confirmación).
7. En **Media** puedes ver todos los archivos subidos, agrupados por día, y
   eliminar los que ya no uses.
8. En **Configuración** puedes cambiar el nombre y subtítulo del sitio, un
   texto introductorio opcional y la fecha inicial del calendario.

## 10. Cómo funciona el desbloqueo por fecha

Cada regalo tiene su propio `unlock_at` (fecha + hora), interpretado en la
zona horaria America/Guayaquil y almacenado como instante UTC
(`timestamptz`). La condición de disponibilidad es:

```
currentDateTime (UTC, evaluado en el servidor) >= unlock_at
```

Esta comparación la hace Postgres dentro de `get_gift()` /
`mark_gift_opened()`, no el navegador — así que no importa el reloj,
zona horaria o configuración regional del dispositivo de quien visita la
página.

## 11. Despliegue en Netlify

1. Sube este repositorio a GitHub/GitLab/Bitbucket (sin el `.env`).
2. En Netlify: "Add new site" → "Import an existing project" → selecciona el
   repositorio.
3. Build command: `npm run build` · Publish directory: `dist` (ya están en
   `netlify.toml`, Netlify los detecta automáticamente).
4. En **Site settings → Environment variables**, agrega:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_ADMIN_ROUTE`
5. Despliega. El archivo `netlify.toml` / `public/_redirects` ya configura el
   redirect de SPA (`/* → /index.html`) para que las rutas de React Router
   funcionen al recargar.

### Compatibilidad con Vercel

El proyecto también incluye `vercel.json` con el rewrite equivalente para
SPA, por si prefieres desplegar en Vercel en vez de Netlify. Configura las
mismas tres variables de entorno en el dashboard de Vercel.

## 12. Estructura del proyecto

```
src/
  components/
    public/      # UI de la página pública (calendario, modal, contenido)
    admin/       # UI del panel (editor de bloques, preview, helmet)
  pages/
    PublicCalendarPage.tsx
    admin/       # Login, Dashboard, Editor de regalo, Media, Configuración
  layouts/
    AdminLayout.tsx
  hooks/
    useAuth.tsx
  lib/
    supabase.ts  # cliente de Supabase
    timezone.ts  # conversión America/Guayaquil <-> UTC
  services/
    gifts.ts     # RPC públicas + CRUD admin de gifts/gift_items
    media.ts     # subida/listado/borrado en Storage
    settings.ts  # site_settings
  types/
    gift.ts
  utils/
    giftStatus.ts # UNCONFIGURED / LOCKED / AVAILABLE / OPENED
supabase/
  migrations/    # 0001 schema, 0002 RLS + funciones, 0003 storage
  seed.sql       # datos de prueba opcionales, neutros
```

## 13. Notas de diseño

- Mobile-first, pensado primero para Android; la grilla y los botones usan
  áreas táctiles amplias.
- Animaciones discretas (Framer Motion) que respetan
  `prefers-reduced-motion`.
- Accesibilidad: foco visible, `aria-label` en los días y el modal, cierre
  con `Escape`, trampa de foco dentro del modal, contraste cuidado en la
  paleta oscura/dorada.
- El panel administrativo es deliberadamente más simple y funcional —no
  intenta tener la misma pulida visual que la página pública, que es la
  experiencia que debe sentirse especial.
