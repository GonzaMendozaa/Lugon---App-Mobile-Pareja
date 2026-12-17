/** Búsqueda de canciones a través de la función del servidor (`netlify/functions/spotify-search`). */
import { Platform } from 'react-native';

import { supabase } from './supabase';

const SITE = 'https://lugon-apppareja.netlify.app';

export interface Track {
  id: string;
  title: string;
  artist: string;
  url: string;
  cover: string;
}

const MESSAGES: Record<string, string> = {
  signed_out: 'Iniciá sesión para buscar en Spotify.',
  not_configured: 'Falta cargar las claves de Spotify en Netlify.',
};

/** Lanza un Error con un mensaje para mostrar si no se puede buscar. */
export async function searchTracks(query: string): Promise<Track[]> {
  const session = await supabase?.auth.getSession();
  const token = session?.data.session?.access_token;
  if (!token) throw new Error(MESSAGES.signed_out);

  const base = Platform.OS === 'web' ? '' : SITE;
  const res = await fetch(`${base}/.netlify/functions/spotify-search?q=${encodeURIComponent(query)}`, {
    headers: { authorization: `Bearer ${token}` },
  }).catch(() => null);
  const body = (await res?.json().catch(() => null)) as { tracks?: Track[]; error?: string } | null;
  if (res?.ok && body?.tracks) return body.tracks;
  throw new Error(MESSAGES[body?.error ?? ''] ?? 'No pudimos buscar en Spotify ahora.');
}
