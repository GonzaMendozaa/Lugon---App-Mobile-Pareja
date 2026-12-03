# Luzalo

App privada de pareja para Gonzalo y Luana: fotos, música compartida, citas con ubicación, recordatorios, notas compartidas y un contador de tiempo juntos.

Un solo código (Expo + React Native + Expo Router) para Android, iOS y web.

- Spec: [docs/superpowers/specs/2026-12-02-luzalo-design.md](docs/superpowers/specs/2026-12-02-luzalo-design.md)
- Plan: [docs/superpowers/plans/2026-12-02-luzalo-implementation.md](docs/superpowers/plans/2026-12-02-luzalo-implementation.md)

## Requisitos

- Node 22 o superior
- npm

## Correr en local

En esta máquina el disco C: está casi lleno. Antes de trabajar, en cada terminal nueva cargá el entorno que manda cachés y temporales a D: (PowerShell):

```powershell
. .\scripts\dev-env.ps1
```

Después:

```bash
npm install
npm run web        # navegador
npm start          # menú de Expo (QR para Expo Go, Android, etc.)
```

## Variables de entorno

Copiá `.env.example` a `.env` y completá los valores de Supabase. `.env` nunca se sube al repo.

| Variable | Descripción |
| --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL` | URL del proyecto de Supabase |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Clave `anon` (pública; la seguridad la dan las reglas RLS) |

La clave `service_role` no se usa en la app ni va al repo.

## Verificación

```bash
npx tsc --noEmit
npx expo lint
npx expo export --platform web
```

## Deploy web (Netlify)

Netlify está conectado al repo de GitHub y publica en cada push a `main`. La configuración vive en `netlify.toml`:

- Build: `npx expo export --platform web`, publica `dist/`
- Redirect SPA para que las rutas funcionen al recargar
- `noindex` y `robots.txt` restrictivos (sitio privado)

En el panel de Netlify (Site configuration > Environment variables) cargá las dos variables de Supabase.

## Móvil

Los builds de Android e iOS salen por EAS, aparte de Netlify, desde este mismo repo.
