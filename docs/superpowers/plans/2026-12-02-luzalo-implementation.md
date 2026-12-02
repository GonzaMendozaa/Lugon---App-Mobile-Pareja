# Luzalo: plan de implementación

Spec: `docs/superpowers/specs/2026-12-02-luzalo-design.md`. Cada fase termina con `npx tsc --noEmit`, `npx expo lint` y `npx expo export --platform web` sin errores, y un commit.

## Fase 0: repo y deploy base

**Objetivo:** un sitio vacío de Luzalo desplegado en Netlify desde GitHub antes de construir nada más.

- [ ] 0.1 Revisar `.gitignore`: agregar `dist`, `.env*` con excepción `!.env.example`, `.claude`, `.impeccable`.
- [ ] 0.2 Crear `.env.example` con `EXPO_PUBLIC_SUPABASE_URL=` y `EXPO_PUBLIC_SUPABASE_ANON_KEY=` (sin valores).
- [ ] 0.3 Crear `netlify.toml`: build `npx expo export --platform web`, publish `dist`, `NODE_VERSION`, redirect SPA `/*` a `/index.html` 200, cabeceras de caché.
- [ ] 0.4 Agregar `public/robots.txt` (`Disallow: /`) y `noindex` en el HTML raíz (`src/app/+html.tsx`).
- [ ] 0.5 Reescribir `README.md` (qué es, cómo correr, variables, deploy).
- [ ] 0.6 Dejar compilable: reemplazar temporalmente pantallas con visuales de Mimo por una pantalla mínima neutra; correr `expo export --platform web` y servir `dist/` con recarga en una ruta interna.
- [ ] 0.7 Commit; el usuario crea el repo en GitHub (privado) y se hace `git remote add origin` + `git push -u origin main`.
- [ ] 0.8 El usuario conecta el repo en Netlify (New site from Git); verificar que el deploy abre.

## Fase 1: sistema de diseño

**Objetivo:** tema y componentes propios, con paleta decidida por el usuario.

- [ ] 1.1 Mockup HTML de Inicio con 2 o 3 opciones de paleta y pareja tipográfica; el usuario elige una.
- [ ] 1.2 `src/constants/theme.ts`: colores (fondo hueso, tinta, secundario, borde, acento elegido, pasteles), escala tipográfica, radios, espaciados.
- [ ] 1.3 Fuentes: instalar el serif y el sans elegidos con `@expo-google-fonts`; cargarlas en `_layout.tsx`.
- [ ] 1.4 `src/components/ui/`: `Screen`, `Heading`, `Card`, `Button` (primario oscuro rectangular, secundario), `Field`, `Tag`, `Sheet`, `Empty`, `IconButton` con un set de iconos de trazo constante.
- [ ] 1.5 Entradas con opacidad y desplazamiento corto vía Reanimated, respetando "reducir movimiento".

## Fase 2: onboarding, contador, navegación

- [ ] 2.1 `onboarding.tsx` con diseño nuevo: nombres, fecha (y hora opcional) de inicio, validación.
- [ ] 2.2 `(tabs)/_layout.tsx`: cinco pestañas con el estilo nuevo; en web, ancho máximo y barra adaptada.
- [ ] 2.3 `(tabs)/index.tsx`: contador con días en serif, desglose y reloj en vivo; próxima cita; próximos recordatorios.
- [ ] 2.4 Prueba de `timeTogether` con casos de borde (mismo día, cambio de mes, bisiesto, fecha futura bloqueada).

## Fase 3: módulos sobre la capa local

Cada pantalla usa la interfaz de repositorio, no el store directamente.

- [ ] 3.0 Definir `src/data/repository.ts` (interfaz por entidad) y `src/data/local.ts` (implementación con el store actual).
- [ ] 3.1 Fotos: cuadrícula editorial, agregar varias, pie de foto, ver grande, borrar.
- [ ] 3.2 Música: agregar enlace, detectar plataforma, abrir enlace, nota y autor.
- [ ] 3.3 Citas: crear/editar, ubicación actual opcional, "cómo llegar" por enlace de mapa.
- [ ] 3.4 Recordatorios: pantalla propia, notificación local en móvil, aviso en web, marcar hecho.
- [ ] 3.5 Notas: lista y editor, autosave, autor.
- [ ] 3.6 Revisar en web (navegador) a 390 y 1280 px y en móvil con Expo Go.

## Fase 4: Supabase

- [ ] 4.1 El usuario crea el proyecto en Supabase y pasa URL y clave `anon` (van a `.env` y a Netlify, no al chat ni al repo).
- [ ] 4.2 `supabase/schema.sql`: tablas `couples`, `members`, `photos`, `songs`, `dates`, `reminders`, `notes`, bucket de fotos, políticas RLS por `couple_id`.
- [ ] 4.3 Auth por email; pantalla de acceso con el diseño nuevo.
- [ ] 4.4 Emparejado: generar y canjear código de invitación; pasar `start_date` al crear la pareja.
- [ ] 4.5 `src/data/supabase.ts`: implementación del repositorio con tiempo real; fotos a Storage con URLs firmadas; caché local.
- [ ] 4.6 Configurar "Site URL" y "Redirect URLs" con la URL de Netlify.
- [ ] 4.7 Prueba con dos sesiones (dos navegadores o navegador + móvil).

## Fase 5: móvil y cierre

- [ ] 5.1 Iconos y splash propios; `app.json` final (nombres, paquete, permisos).
- [ ] 5.2 EAS: `eas.json`, build de preview Android (APK) para instalar; iOS si hay cuenta de desarrollador.
- [ ] 5.3 Notificaciones locales verificadas en dispositivo real.
- [ ] 5.4 Revisión final de accesibilidad, contraste y estados vacíos.

## Riesgos conocidos

- Las URIs de fotos en web son temporales hasta que existan en Storage (fase 4); antes de eso las fotos web no son confiables.
- Notificaciones locales no existen en web; los recordatorios se muestran dentro de la app.
- Sin cuenta de Apple Developer no hay build iOS instalable; Android y web sí.
