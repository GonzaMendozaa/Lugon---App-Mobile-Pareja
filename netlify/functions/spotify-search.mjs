/**
 * Busca canciones en Spotify para la app. Las claves de Spotify viven solo acá (variables de Netlify),
 * y solo responde a quien tenga una sesión iniciada en Luzalo.
 */
const SEARCH_LIMIT = 10; // máximo que permite Spotify a las apps en modo desarrollo

let cached = { token: '', until: 0 };

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

async function isSignedIn(authorization) {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || !authorization?.startsWith('Bearer ')) return false;
  const res = await fetch(`${url}/auth/v1/user`, { headers: { apikey: key, authorization } });
  return res.ok;
}

async function spotifyToken(id, secret) {
  if (cached.token && Date.now() < cached.until) return cached.token;
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`,
      'content-type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  if (!res.ok) throw new Error(`token ${res.status}`);
  const data = await res.json();
  cached = { token: data.access_token, until: Date.now() + (data.expires_in - 60) * 1000 };
  return cached.token;
}

export default async function handler(request) {
  const q = (new URL(request.url).searchParams.get('q') ?? '').trim().slice(0, 120);
  if (!(await isSignedIn(request.headers.get('authorization')))) return json({ error: 'signed_out' }, 401);
  const { SPOTIFY_CLIENT_ID: id, SPOTIFY_CLIENT_SECRET: secret } = process.env;
  if (!id || !secret) return json({ error: 'not_configured' }, 503);
  if (q.length < 2) return json({ tracks: [] });

  try {
    const token = await spotifyToken(id, secret);
    const params = new URLSearchParams({ q, type: 'track', limit: String(SEARCH_LIMIT), market: 'AR' });
    const res = await fetch(`https://api.spotify.com/v1/search?${params}`, { headers: { authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`search ${res.status}`);
    const data = await res.json();
    const tracks = (data.tracks?.items ?? []).filter(Boolean).map((t) => {
      // Las imágenes vienen de mayor a menor: la del medio (300 px) alcanza.
      const images = t.album?.images ?? [];
      return {
        id: t.id,
        title: t.name,
        artist: (t.artists ?? []).map((a) => a.name).join(', '),
        url: t.external_urls?.spotify ?? '',
        cover: (images[1] ?? images[0])?.url ?? '',
      };
    });
    return json({ tracks });
  } catch (e) {
    console.error('spotify', e.message);
    return json({ error: 'spotify' }, 502);
  }
}
