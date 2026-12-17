import { afterEach, describe, expect, it, vi } from 'vitest';

import handler from '../netlify/functions/spotify-search.mjs';

const call = (q, auth = 'Bearer x') => handler(new Request(`https://x/?q=${q}`, { headers: auth ? { authorization: auth } : {} }));
const reply = (body, ok = true) => ({ ok, status: ok ? 200 : 401, json: async () => body });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('spotify-search', () => {
  it('rechaza a quien no tiene sesión y avisa si faltan las claves', async () => {
    vi.stubEnv('EXPO_PUBLIC_SUPABASE_URL', 'https://s');
    vi.stubEnv('EXPO_PUBLIC_SUPABASE_ANON_KEY', 'k');
    vi.stubGlobal('fetch', async () => reply({}));
    expect((await call('abc', '')).status).toBe(401);
    expect((await call('abc')).status).toBe(503);
  });

  it('devuelve solo lo que usa la app', async () => {
    vi.stubEnv('EXPO_PUBLIC_SUPABASE_URL', 'https://s');
    vi.stubEnv('EXPO_PUBLIC_SUPABASE_ANON_KEY', 'k');
    vi.stubEnv('SPOTIFY_CLIENT_ID', 'id');
    vi.stubEnv('SPOTIFY_CLIENT_SECRET', 'secret');
    vi.stubGlobal('fetch', async (url) => {
      if (String(url).includes('/auth/v1/user')) return reply({});
      if (String(url).includes('api/token')) return reply({ access_token: 't', expires_in: 3600 });
      return reply({
        tracks: { items: [{ id: '1', name: 'Tema', artists: [{ name: 'A' }, { name: 'B' }], external_urls: { spotify: 'https://s/1' }, album: { images: [{ url: 'g' }, { url: 'm' }] } }] },
      });
    });
    expect(await (await call('tema')).json()).toEqual({ tracks: [{ id: '1', title: 'Tema', artist: 'A, B', url: 'https://s/1', cover: 'm' }] });
  });
});

describe('spotify-search con un enlace', () => {
  it('trae la canción y rechaza lo que no sea una canción de Spotify', async () => {
    vi.stubEnv('EXPO_PUBLIC_SUPABASE_URL', 'https://s');
    vi.stubEnv('EXPO_PUBLIC_SUPABASE_ANON_KEY', 'k');
    vi.stubEnv('SPOTIFY_CLIENT_ID', 'id');
    vi.stubEnv('SPOTIFY_CLIENT_SECRET', 'secret');
    const asked = [];
    vi.stubGlobal('fetch', async (url) => {
      asked.push(String(url));
      if (String(url).includes('api/token')) return reply({ access_token: 't', expires_in: 3600 });
      return reply({ id: '1', name: 'Tema', artists: [{ name: 'A' }], external_urls: { spotify: 'u' }, album: { images: [] } });
    });
    const byLink = (link) =>
      handler(new Request(`https://x/?link=${encodeURIComponent(link)}`, { headers: { authorization: 'Bearer x' } }));

    const ok = await byLink('https://open.spotify.com/intl-es/track/4uLU6hMCjMI75M1A2tKUQC?si=9');
    expect((await ok.json()).tracks[0].title).toBe('Tema');
    expect(asked.some((u) => u.includes('/v1/tracks/4uLU6hMCjMI75M1A2tKUQC'))).toBe(true);
    expect((await byLink('https://evil.com/track/4uLU6hMCjMI75M1A2tKUQC')).status).toBe(400);
    expect(asked.some((u) => u.includes('evil.com'))).toBe(false);
  });
});
