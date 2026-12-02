# Luzalo: diseño

App privada para dos personas (Gonzalo y Luana) que reúne las funciones de pareja en un solo lugar. Móvil primero (Android e iOS), con adaptación web desde el mismo código.

## Alcance

Seis módulos:

1. **Inicio:** contador de tiempo juntos, próxima cita y próximos recordatorios.
2. **Fotos:** guardar fotos con pie de foto y autor.
3. **Música:** guardar canciones compartidas por enlace (Spotify, YouTube, Apple Music, etc.) con una nota.
4. **Citas:** citas con fecha, hora, nombre del lugar, dirección y ubicación; botón para abrir el mapa.
5. **Recordatorios:** con fecha y hora, notificación local en móvil, marcar como hechos.
6. **Notas:** blocs de notas compartidos y editables por ambos.

El contador usa una fecha de inicio que se define al crear el espacio y que ambos ven igual.

Fuera de alcance por ahora: chat, videollamadas, más de dos personas y modo oscuro.

## Plataforma y stack

- Expo (SDK 58) + React Native + Expo Router, TypeScript.
- Un solo código para Android, iOS y web. La web usa `output: single` con ancho máximo de contenido.
- Estado cliente: Zustand. Persistencia local: AsyncStorage (hasta conectar la nube y como caché).
- Fuentes por `@expo-google-fonts`.

## Repositorio y despliegue (GitHub + Netlify)

Flujo: repo local, luego GitHub (respaldo y fuente de verdad), luego Netlify conectado al repo de GitHub, con deploy automático en cada push a `main`.

- **Build web:** `npx expo export --platform web` genera un sitio estático SPA en `dist/`. Por eso `app.json` usa `web.output: "single"`.
- **`netlify.toml`** en la raíz:
  - `build.command = "npx expo export --platform web"`, `publish = "dist"`.
  - Versión de Node fijada (`NODE_VERSION`).
  - Redirect SPA `/*` a `/index.html` con status 200, para que las rutas de Expo Router funcionen al recargar.
  - Cabeceras de caché largas para `/_expo/static/*` y sin caché para `index.html`.
- **Variables de entorno:** `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_ANON_KEY` se cargan en el panel de Netlify y en un `.env` local ignorado por git. Se commitea un `.env.example` sin valores. La clave `anon` es pública por diseño; la seguridad la dan las reglas RLS, y la `service_role` nunca entra al repo ni al cliente.
- **Auth en web:** la URL de Netlify se agrega a las "Redirect URLs" y "Site URL" de Supabase.
- **Compatibilidad web de cada módulo:** todo lo que se use debe funcionar en navegador o degradar sin romper. Notificaciones locales solo en móvil (en web se avisa que no están disponibles); selector de fotos y ubicación usan sus versiones web; mapas por enlace.
- **Privacidad:** el sitio es público en internet pero no muestra nada sin sesión. Se agrega `noindex` y `robots.txt` restrictivo.
- **Pre-GitHub:** `.gitignore` cubre `node_modules`, `dist`, `.expo`, `.env*` (salvo `.env.example`) y `.claude`/`.impeccable` locales. El repo puede ser privado; Netlify lo lee igual.
- **Móvil:** los builds de Android/iOS salen por EAS, aparte de Netlify, desde el mismo repo.

## Diseño visual (propio, editorial cálido)

La referencia de mimogift.store se usó solo para entender la lógica funcional. Su paleta y composición no se reutilizan.

- **Base:** fondo hueso, texto casi negro cálido, texto secundario gris cálido. Sin gradientes, sin sombras en reposo, sin emojis.
- **Acento único:** un solo color propio (candidatos: verde salvia profundo o terracota apagado). Se decide con mockups antes de implementar la UI.
- **Tipografía:** serif editorial grande para títulos y cifras (por ejemplo Newsreader) y sans limpia para texto (por ejemplo Geist o DM Sans). Sin Inter.
- **Superficies:** tarjetas planas con borde fino y radio de 8 a 12 px. Botón primario oscuro y rectangular. Tags en pastel suave.
- **Contador:** protagonista de Inicio. Días en serif grande; debajo años, meses y días; sin cajas ni brillos.
- **Movimiento:** entradas con opacidad y desplazamiento corto; se respeta "reducir movimiento".
- **Navegación:** cinco pestañas (Inicio, Fotos, Música, Citas, Notas). Recordatorios se abre desde Inicio.

## Datos y sincronización (Supabase)

- **Auth:** cada persona entra con email. Quien crea el espacio genera un código de invitación; la otra lo ingresa y queda emparejada.
- **Tablas:** `couples` (incluye `start_date`), `members`, `photos`, `songs`, `dates`, `reminders`, `notes`. Cada fila lleva `couple_id`.
- **Seguridad:** RLS para que solo los miembros de la pareja lean y escriban sus filas.
- **Fotos:** bucket privado de Supabase Storage con URLs firmadas.
- **Tiempo real:** suscripción a cambios para que el otro vea ediciones al instante.
- **Capa de datos:** la UI consume una interfaz de repositorio. Primero hay una implementación local; luego se agrega la de Supabase sin tocar las pantallas.
- **Credenciales:** las crea el usuario en su cuenta de Supabase; van en variables de entorno, nunca en el repositorio.

## Estado actual del código

Hecho y que se conserva (no depende del diseño): proyecto Expo, store local con los modelos de datos, utilidades de fechas, enlaces, notificaciones locales y copia de fotos.

A rehacer con el diseño nuevo: `src/constants/theme.ts`, `src/components/ui.tsx`, `src/app/_layout.tsx`, `src/app/onboarding.tsx`, `src/app/(tabs)/*`.

## Orden de construcción

0. Higiene del repo y deploy base: `.gitignore`, `.env.example`, `netlify.toml`, README, primer `expo export` web exitoso, push a GitHub y conexión con Netlify (sitio vacío funcionando antes de seguir).
1. Sistema de diseño (tema, fuentes, componentes) y mockups de Inicio para elegir la paleta.
2. Onboarding, contador y navegación.
3. Fotos, Música, Citas, Recordatorios y Notas sobre la capa local.
4. Supabase: esquema SQL, auth, emparejado, sync, fotos en la nube.
5. Notificaciones y build para celulares (EAS). El despliegue web ya corre desde el paso 0.

## Verificación

- `npx tsc --noEmit` y `npx expo lint` sin errores en cada paso.
- Revisión visual en web (navegador) y en móvil (Expo Go o emulador).
- Prueba de sincronización con dos sesiones una vez conectado Supabase.
- `npx expo export --platform web` termina sin errores y el `dist/` resultante se sirve bien con recarga en rutas internas, antes de cada push a `main`.

## Decisiones abiertas

- Color de acento final y pareja tipográfica (se resuelven con mockups en el paso 1).
- Nombre definitivo: se usa "Luzalo"; cambiarlo implica `app.json`, el esquema de enlaces y la carpeta.
