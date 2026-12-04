# Luzalo: diseño

App privada para dos personas (Gonzalo y Luana) que reúne las funciones de pareja en un solo lugar. Móvil primero (Android e iOS), con adaptación web desde el mismo código, desplegada en Netlify.

## Alcance

Seis módulos:

1. **Inicio:** contador de tiempo juntos sobre la última foto, próxima cita y recordatorios de hoy. Las tres tarjetas usan de fondo las tres fotos más nuevas (contador, cita, recordatorios), cada una con su ícono; sin foto, su color.
2. **Fotos:** momentos con foto, pie, autor y fecha; vista de recuerdos en mosaico.
3. **Música:** canciones compartidas con búsqueda en Spotify, portada, nota y quién la eligió.
4. **Citas:** calendario semanal, mapa con lugares guardados, detalle con ruta y cuenta regresiva.
5. **Notas:** blocs compartidos con búsqueda, etiquetas, nota fijada, checklists y edición en vivo.
6. **Recordatorios:** grupos por día, casillas, notificación en móvil.

El contador usa una fecha de inicio que se define al crear el espacio y que ambos ven igual.

### Metas posteriores (fuera de la primera entrega)

- **Modo oscuro** completo. Se diseña para que sea agregable sin rehacer pantallas (ver Tokens).
- **Widget de pantalla de inicio** estilo Locket con la última foto. Requiere build nativo propio (no funciona en Expo Go) y trabajo específico en iOS.
- Chat, videollamadas y más de dos personas.

## Plataforma y stack

- Expo (SDK 58) + React Native + Expo Router, TypeScript. Un solo código para Android, iOS y web.
- Estado cliente: Zustand. Persistencia local: AsyncStorage (caché).
- Animación: Reanimated y gestos nativos.
- Web: `output: single`, ancho máximo de contenido, misma navegación.

## Dirección visual: modo claro, inmersivo y colorido

Referencias, usadas solo como inspiración de lógica y sensación: Locket (la foto es protagonista), Spotify (el color de la pantalla sale del contenido, reproductor mini) y Evernote (superficies de papel, color pastel, etiquetas tipo marcador). mimogift.store se usó solo para entender qué funciones buscan; no se reutiliza su estilo.

La app es **un solo modo a la vez**: toda clara o toda oscura. La primera entrega es solo clara.

- **Base:** fondo hueso `#FAF8F3`, tarjetas blancas con borde fino `#E6E2D8`, tinta `#1C1C1A`, texto secundario `#77746C`.
- **Acento:** salvia profundo `#3F5B4B` en controles y el botón central.
- **Pasteles de color:** amarillo `#FFE27A`, verde `#BDEBC0`, lila `#D7C8FF`, durazno `#FFC9A8`. Se usan para citas, notas, etiquetas, casillas y estados; el fondo de Música toma un tono pastel de la portada.
- **Foto protagonista:** marcos muy redondeados, a gran tamaño en Inicio y Fotos.
- **Recuadros sin foto:** nunca quedan en color plano. Llevan ilustraciones SVG hechas con los colores del tema (`components/art/tile-art.tsx`): globos corazón en el contador, camino y pin en las citas, campana en recordatorios, vinilo en canciones sin portada. Dejan libre la zona del texto y una foto las reemplaza. El mismo lenguaje aparece en las miniaturas (fecha de cita, portada de canción), en la tarjeta "Lo que viene", las notas de color, el cartel de aniversario, la bienvenida y las secciones vacías.
- **Búsqueda de lugares:** se prueba lugar + dirección, solo dirección, calle sin número y solo nombre (`lib/place-search.ts`); un resultado aproximado se avisa y nunca se guarda solo. También acepta coordenadas o un enlace de mapas pegado.
- **Navegación:** barra flotante blanca tipo píldora con cinco destinos (Inicio, Música, Fotos, Citas, Notas) y un botón "+" central que abre el flujo de captura (foto, nota, recordatorio, cita). La píldora se desliza hacia la izquierda para llegar a Recordatorios, que también se abre desde Inicio y desde el "+". Toda espera tiene animación (`components/ui/loading.tsx`) y cada guardado avisa. El teclado nunca tapa el campo activo (`components/ui/keyboard.tsx`, con react-native-keyboard-controller en el celular).
- **Tipografía:** serif para títulos y cifras grandes, sans moderna para interfaz. La pareja exacta se decide en la Fase 1 probándola en pantalla (pendiente).
- **Interacciones:** transición compartida de la foto al abrirla, gestos y resortes, entradas escalonadas, feedback en cada control. Todo respeta "reducir movimiento".
- **Mockups aprobados** (en conversación): Inicio, Música, Fotos, Citas (lista y detalle), Notas (lista y editor) y Recordatorios.

### Tokens

Todo color y tipografía se consume desde tokens semánticos (`background`, `surface`, `ink`, `ink-muted`, `border`, `accent`, `tint-yellow|green|lilac|peach`). Ninguna pantalla usa hex directo. El modo oscuro posterior es un segundo juego de valores para los mismos tokens.

## Detalle por módulo

- **Citas:** tira de calendario semanal con puntos en días con cita; lista con próxima cita destacada y cuenta regresiva; detalle con mapa del destino, trayecto de vista previa (auto, a pie o bici) y botón "Comenzar", que deja elegir Google Maps, Waze o Apple Maps. El lugar se ubica buscándolo por nombre o dirección, marcándolo en el mapa o con "Estoy acá". Nota del otro y quiénes van.
- **Mapa y rutas:** Leaflet con mosaicos de OpenStreetMap, dentro de una WebView en móvil y un iframe en web (mismo código, sin claves). Búsqueda de lugares con Nominatim y trayectos con OSRM (servicios abiertos de uso razonable; se llaman solo cuando el usuario lo pide). La navegación real la hace la app elegida con enlaces universales, y su camino puede diferir de la vista previa. Leaflet se carga con hash de integridad (SRI).
- **Notas, secciones y enlaces:** cada nota puede estar en una sección (opcional y única; las etiquetas siguen siendo múltiples). Borrar una sección conserva sus notas. Los enlaces del texto se previsualizan: las ubicaciones (Google Maps, Apple Maps, Waze, OpenStreetMap) se leen de la URL y muestran mapa y "Comenzar"; YouTube muestra miniatura; el resto, el dominio y "Abrir". Los enlaces cortos (maps.app.goo.gl) solo se resuelven en el celular y a pedido.
- **Notas:** búsqueda, filtros por etiqueta, masonry de colores pastel, nota fijada, checklists dentro de las notas, marca de quién editó, editor con barra (negrita, checklist, resaltador, foto, recordatorio) y presencia en vivo ("Luana está escribiendo").
- **Música:** búsqueda de canciones por la API de Spotify con portada y artista; reproducir se abre en Spotify (y en web puede usarse el reproductor embebido). El fondo de la pantalla toma el color de la portada. Nota: Spotify restringió las vistas previas de 30 s para apps nuevas; se verifica al implementar y, si no están, no se promete reproducción dentro de Luzalo.
- **Fotos:** captura o galería, pie de foto, autor, mosaico, vista grande con transición compartida.
- **Recordatorios:** grupos Hoy / Mañana / después, casillas con color, notificación local en móvil a la hora y, si se elige, N horas, días o semanas antes (se pueden sumar varios avisos); en web los avisos solo suenan con la app abierta.

## Repositorio y despliegue (GitHub + Netlify)

Flujo: repo local, luego GitHub (`GonzaMendozaa/Lugon---App-Mobile-Pareja`, remoto ya configurado), luego Netlify conectado a ese repo con deploy automático en cada push a `main`. Hecho en la Fase 0: `netlify.toml`, `.env.example`, `robots.txt`, `noindex`, README.

- **Build web:** `npx expo export --platform web` genera un sitio estático SPA en `dist/`.
- **Variables:** `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_ANON_KEY` en Netlify y en `.env` local ignorado. La clave `anon` es pública por diseño; la seguridad la dan las reglas RLS. La `service_role` y el secreto de Spotify nunca entran al repo ni al cliente.
- **Spotify:** la búsqueda necesita el Client Secret, que no puede ir en la app. Se usa una función del lado servidor (Netlify Function o Supabase Edge Function) que pide el token y consulta la API, y la app solo llama a esa función.
- **Auth en web:** la URL de Netlify se agrega en "Site URL" y "Redirect URLs" de Supabase.
- **Privacidad:** sitio público pero sin contenido sin sesión; `noindex`.
- **Móvil:** builds de Android/iOS por EAS, aparte de Netlify, desde el mismo repo.

## Datos y sincronización (Supabase)

- **Auth:** email. Quien crea el espacio genera un código de invitación; la otra persona lo ingresa y queda emparejada. Cualquiera de los dos puede crear el espacio desde "Cuenta", y quien lo creó por separado (sin pareja ni contenido en la nube) puede unirse al del otro con su código.
- **Tablas:** `couples` (incluye `start_date`), `members`, `photos`, `songs`, `dates` (con coordenadas), `reminders`, `notes` (con etiquetas, fijada y checklist). Cada fila lleva `couple_id`.
- **Seguridad:** RLS para que solo los miembros lean y escriban su espacio.
- **Fotos:** bucket privado en Storage con URLs firmadas.
- **Tiempo real:** suscripción a cambios y presencia para notas ("está escribiendo") y para ver novedades al instante.
- **Capa de datos:** la UI consume una interfaz de repositorio; primero implementación local, luego la de Supabase sin tocar pantallas.

## Estado actual del código

Hecho (Fase 0, ya en GitHub): proyecto Expo, store local con modelos, utilidades de fechas, enlaces, notificaciones y copia de fotos, configuración de Netlify y pantalla neutra.

A construir: tema por tokens, componentes, navegación y los seis módulos.

## Orden de construcción

0. Hecho: higiene del repo y deploy base.
1. Sistema de diseño (tokens, fuentes, componentes, barra flotante y "+", animaciones base).
2. Onboarding, contador e Inicio.
3. Fotos, Música (sin Spotify aún), Citas, Notas y Recordatorios sobre la capa local.
4. Supabase: esquema, auth, emparejado, sync, presencia, fotos en la nube.
5. Spotify (función servidor + búsqueda), mapa, notificaciones y builds de móvil (EAS).
6. Metas posteriores: modo oscuro y widget.

## Verificación

- `npx tsc --noEmit` y `npx expo lint` sin errores en cada paso.
- Revisión visual en web a 390 y 1280 px y en móvil (Expo Go o emulador).
- Prueba de sincronización con dos sesiones una vez conectado Supabase.
- `npx expo export --platform web` sin errores antes de cada push a `main`.

## Decisiones abiertas

- Pareja tipográfica final (Fase 1).
- Viabilidad de vistas previas de Spotify (Fase 5).
- Si el uso de Nominatim/OSRM públicos deja de alcanzar, pasar a un proveedor con clave detrás de la función de servidor.
- Nombre definitivo: se queda "Luzalo".

## Animaciones y microinteracciones

Tilde con rebote y vibración; las listas se reacomodan solas. Barra con indicador que se desliza y botón "+" que gira y despliega opciones. Hojas que se cierran arrastrando. Filas deslizables con "Deshacer". Fotos: se abren completas a pantalla completa, con deslizar, zoom, apertura desde la miniatura y un panel desplegable (autor, fecha y pie). Contador que sube al abrir, segundos que ruedan, fondos de Inicio con movimiento lento y festejos distintos: cada mes, un anillo de 12 que se va completando (se cierra solo); cada año, pantalla completa con las últimas fotos en abanico, confeti y los nombres. Todo respeta "reducir movimiento".
