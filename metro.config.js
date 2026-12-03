const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { FileStore } = require('metro-cache');

const config = getDefaultConfig(__dirname);

// La caché de Metro va a un disco con espacio (por defecto: la carpeta temporal del sistema).
// Con `. .\scripts\dev-env.ps1` queda en D:\VSProjects\.dev-cache\metro.
if (process.env.LUZALO_CACHE) {
  config.cacheStores = [new FileStore({ root: path.join(process.env.LUZALO_CACHE, 'metro') })];
}

module.exports = config;
