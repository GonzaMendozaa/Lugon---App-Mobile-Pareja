import { Linking, Platform } from 'react-native';

/**
 * Normaliza un enlace escrito por el usuario. Devuelve una URL http(s) válida
 * o null. Acepta "open.spotify.com/..." sin protocolo; rechaza cualquier otro
 * esquema (javascript:, data:, file:...).
 */
export function normalizeUrl(raw: string): string | null {
  const text = raw.trim();
  if (!text) return null;
  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(text) && !/^[^/]+:\d+(\/|$)/.test(text);
  if (hasScheme && !/^https?:\/\//i.test(text)) return null;
  const candidate = hasScheme ? text : `https://${text}`;
  try {
    const url = new URL(candidate);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    if (!url.hostname.includes('.')) return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** Abre una URL externa solo si es http(s) válida. */
export async function openUrl(raw: string) {
  const url = normalizeUrl(raw);
  if (!url) return;
  try {
    if (Platform.OS === 'web') {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      await Linking.openURL(url);
    }
  } catch {
    // sin app que abra el enlace: no hacemos nada
  }
}

/** Abre un enlace del sistema (p. ej. geo: en Android) solo si su esquema está permitido. */
export async function openSystemUrl(url: string, allowedSchemes: string[]) {
  const scheme = url.split(':')[0].toLowerCase();
  if (!allowedSchemes.includes(scheme)) return;
  try {
    await Linking.openURL(url);
  } catch {
    // sin app que lo abra
  }
}

export function mapsUrl(opts: { lat?: number; lng?: number; placeName?: string; address?: string }) {
  const query =
    opts.lat != null && opts.lng != null
      ? `${opts.lat},${opts.lng}`
      : [opts.placeName, opts.address].filter(Boolean).join(' ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/** Detecta la plataforma de música para mostrar una etiqueta. */
export function musicSource(url: string): string {
  const u = url.toLowerCase();
  if (u.includes('spotify')) return 'Spotify';
  if (u.includes('youtu')) return 'YouTube';
  if (u.includes('music.apple')) return 'Apple Music';
  if (u.includes('deezer')) return 'Deezer';
  if (u.includes('soundcloud')) return 'SoundCloud';
  return 'el enlace';
}
