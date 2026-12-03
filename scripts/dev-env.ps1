# Envía cachés y temporales de desarrollo al disco D: (el C: está casi lleno).
# Uso (en cada terminal nueva, desde la carpeta del proyecto):
#   . .\scripts\dev-env.ps1
# Después corré normalmente: npm run web, npx expo export, etc.

$cache = if ($env:LUZALO_CACHE) { $env:LUZALO_CACHE } else { 'D:\VSProjects\.dev-cache' }

foreach ($d in 'tmp', 'npm', 'metro', 'dotslash', 'expo') {
  New-Item -ItemType Directory -Force -Path (Join-Path $cache $d) | Out-Null
}

$env:LUZALO_CACHE = $cache
$env:TEMP = Join-Path $cache 'tmp'
$env:TMP = $env:TEMP
$env:npm_config_cache = Join-Path $cache 'npm'
$env:DOTSLASH_CACHE = Join-Path $cache 'dotslash'
$env:EXPO_HOME = Join-Path $cache 'expo'

Write-Host "Cachés de desarrollo en $cache"
