import { Linking, Platform } from 'react-native';

/** Abre una URL externa solo si es http(s). */
export async function openUrl(raw: string) {
  const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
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
  return 'Enlace';
}
