# Luzalo: plan de implementación

Spec: `docs/superpowers/specs/2026-12-02-luzalo-design.md`. Cada fase termina con `npx tsc --noEmit`, `npx expo lint` y `npx expo export --platform web` sin errores, y un commit.

## Fase 0: repo y deploy base (hecha en código)

- [x] `.gitignore`, `.env.example`, `netlify.toml`, `robots.txt`, `noindex`, README, pantalla neutra.
- [x] Push a GitHub.
- [ ] Conectar el repo en Netlify (lo hace el usuario) y verificar que abre y que recargar en una ruta interna funciona.

## Fase 1: sistema de diseño (modo claro, con tokens)

- [x] 1.1 Definir pareja tipográfica probándola en pantalla (serif para títulos/cifras, sans para interfaz) y cargarla con `@expo-google-fonts`.
- [x] 1.2 `src/theme/tokens.ts`: tokens semánticos (`background`, `surface`, `ink`, `ink-muted`, `border`, `accent`, `tint-*`) con juego "light" y estructura lista para "dark". `useTheme()`; ningún hex fuera de este archivo.
- [x] 1.3 Componentes base: `Screen`, `Heading`, `Card`, `Button`, `IconButton`, `Field`, `Chip`, `Tag`, `Sheet`, `Empty`, `Avatar`.
- [x] 1.4 Barra flotante tipo píldora con botón "+" central y menú de captura (foto, nota, recordatorio, cita).
- [x] 1.5 Base de movimiento: entradas escalonadas, resortes, feedback de presión, `useReducedMotion`.
- [x] 1.6 Revisión visual contra los mockups aprobados.

## Fase 2: onboarding, contador e Inicio

- [x] 2.1 Onboarding: nombres, fecha (y hora) de inicio, validación.
- [x] 2.2 Inicio: marco de foto protagonista con contador encima, desglose, reloj en vivo, próxima cita y recordatorios de hoy.
- [x] 2.3 Pruebas de `timeTogether` (mismo día, cambio de mes, bisiesto, futura bloqueada).

## Fase 3: módulos sobre la capa local

Cada pantalla usa la interfaz de repositorio, no el store directamente.

- [x] 3.0 `src/data/repository.ts` (interfaz por entidad) y `src/data/local.ts`.
- [x] 3.1 Fotos: captura/galería, mosaico, vista grande, pie y autor. Pendiente: transición compartida desde el mosaico (hoy es un fundido).
- [x] 3.2 Música: guardar canción (enlace o manual por ahora), portada, nota, autor; fondo teñido por el color asignado a la canción. Pendiente: tomar el color de la portada real.
- [x] 3.3 Citas: calendario semanal, lista, detalle con cuenta regresiva y nota, búsqueda y marcado de lugar en el mapa (Leaflet), trayecto de vista previa (OSRM) y "Comenzar" con selector de Google Maps, Waze o Apple Maps. Falta probar en un celular real el toque sobre el mapa (WebView) y la ubicación actual.
- [x] 3.4 Notas: masonry, búsqueda sin acentos, etiquetas, fijadas, checklists, colores, editor con guardado automático.
- [x] 3.4b Notas: secciones opcionales para agrupar y vista previa de enlaces (mapa y "Comenzar" en ubicaciones, miniatura en YouTube). Pendiente: resolver enlaces cortos de mapas en web (necesita la función de servidor de la Fase 5) y probar en celular real.
- [x] 3.5 Recordatorios: grupos por día, casillas, notificación local en móvil, aviso en web. Avisos anticipados configurables (N horas, días o semanas antes, varios por recordatorio). Las notificaciones del celular falta probarlas en un dispositivo real (5.5).
- [x] 3.5b Animaciones y microinteracciones: tilde y listas, barra y botón "+", hojas arrastrables, deslizar filas con Deshacer, visor de fotos (deslizar, zoom, agrandado), contador, fotos en movimiento y aniversarios. Vibración y gestos falta probarlos en un celular real.
- [ ] 3.6 Revisión en web (390 y 1280 px) y en móvil.

## Fase 4: Supabase

- [ ] 4.1 El usuario crea el proyecto y pasa URL y clave `anon` (a `.env` y a Netlify, nunca al chat ni al repo).
- [ ] 4.2 `supabase/schema.sql`: tablas, bucket de fotos y políticas RLS por `couple_id`. Escrito y probado en Postgres local (`supabase/schema.test.ts`); falta ejecutarlo en el proyecto real.
- [ ] 4.3 Auth por email y pantalla de acceso. Pantalla "Cuenta" escrita; falta probarla contra el proyecto real.
- [ ] 4.4 Emparejado con código de invitación; `start_date` en `couples`. Código escrito; falta probarlo con dos cuentas.
- [~] 4.5 `src/data/supabase.ts`: repositorio con tiempo real y fotos en Storage; caché local. Hecho solo para fotos (sube, baja, borra, pies y tiempo real, con pruebas de dos teléfonos); falta probarlo con dos cuentas reales. Pendiente: canciones, citas, recordatorios y notas.
- [ ] 4.6 Presencia y edición compartida de notas ("está escribiendo").
- [ ] 4.7 Configurar "Site URL" y "Redirect URLs" con la URL de Netlify.
- [ ] 4.8 Prueba con dos sesiones.

## Fase 5: Spotify, mapa, notificaciones y móvil

- [ ] 5.1 El usuario crea una app en el dashboard de Spotify; el Client ID y el Secret van solo como variables de la función servidor.
- [ ] 5.2 Función servidor (Netlify Function o Supabase Edge Function) que obtiene el token y busca canciones.
- [ ] 5.3 Búsqueda en Música con portada y artista; abrir en Spotify; reproductor embebido en web. Verificar si hay vistas previas disponibles antes de prometerlas.
- [x] 5.4 Mapa con ruta dentro de la app: adelantado y hecho en 3.3. Pendiente aquí: vista de todos los lugares guardados en un solo mapa.
- [ ] 5.5 Notificaciones locales verificadas en dispositivo real.
- [ ] 5.6 Iconos y splash propios; `app.json` final; EAS con build de preview Android; iOS si hay cuenta de desarrollador.
- [ ] 5.7 Revisión final de accesibilidad, contraste y estados vacíos.

## Fase 6: metas posteriores

- [ ] 6.1 Modo oscuro: segundo juego de valores para los tokens, selector (sistema/claro/oscuro) y revisión de todas las pantallas.
- [ ] 6.2 Widget de pantalla de inicio con la última foto (build nativo propio; Android primero, iOS con cuenta de desarrollador).

## Riesgos conocidos

- Las URIs de fotos en web son temporales hasta que existan en Storage (Fase 4).
- Notificaciones locales no existen en web; los recordatorios se muestran dentro de la app.
- Spotify restringió las vistas previas de 30 s en apps nuevas; la reproducción completa se abre en Spotify.
- Mapas y rutas usan servicios abiertos (OpenStreetMap, Nominatim, OSRM) de uso razonable; si dejan de alcanzar se pasa a un proveedor con clave detrás de la función de servidor.
- Los mosaicos y Leaflet se cargan desde internet: sin conexión el mapa no se dibuja.
- Sin cuenta de Apple Developer no hay build iOS instalable; Android y web sí.
