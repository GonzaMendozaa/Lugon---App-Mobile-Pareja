import { describe, expect, it, vi } from 'vitest';

import { mixHex } from '../theme/color';
import { mapsUrl, musicSource, normalizeUrl } from './links';

vi.mock('react-native', () => ({ Linking: { openURL: vi.fn() }, Platform: { OS: 'web' } }));

describe('normalizeUrl', () => {
  it('acepta enlaces https completos', () => {
    expect(normalizeUrl('https://open.spotify.com/track/abc')).toBe('https://open.spotify.com/track/abc');
  });

  it('agrega https cuando falta el protocolo', () => {
    expect(normalizeUrl('open.spotify.com/track/abc')).toBe('https://open.spotify.com/track/abc');
    expect(normalizeUrl('  youtu.be/xyz  ')).toBe('https://youtu.be/xyz');
  });

  it('rechaza esquemas peligrosos', () => {
    expect(normalizeUrl('javascript:alert(1)')).toBeNull();
    expect(normalizeUrl('data:text/html,<b>x</b>')).toBeNull();
    expect(normalizeUrl('file:///etc/passwd')).toBeNull();
    expect(normalizeUrl('ftp://servidor.com/a')).toBeNull();
  });

  it('rechaza texto que no es un enlace', () => {
    expect(normalizeUrl('')).toBeNull();
    expect(normalizeUrl('   ')).toBeNull();
    expect(normalizeUrl('hola')).toBeNull();
    expect(normalizeUrl('una canción linda')).toBeNull();
  });
});

describe('musicSource', () => {
  it('detecta la plataforma', () => {
    expect(musicSource('https://open.spotify.com/track/1')).toBe('Spotify');
    expect(musicSource('https://www.youtube.com/watch?v=1')).toBe('YouTube');
    expect(musicSource('https://youtu.be/1')).toBe('YouTube');
    expect(musicSource('https://music.apple.com/ar/album/1')).toBe('Apple Music');
    expect(musicSource('https://ejemplo.com/cancion')).toBe('el enlace');
  });
});

describe('mapsUrl', () => {
  it('usa coordenadas si existen', () => {
    expect(mapsUrl({ lat: -34.6, lng: -58.4 })).toContain('query=-34.6%2C-58.4');
  });
  it('usa nombre y dirección si no hay coordenadas', () => {
    expect(mapsUrl({ placeName: 'Café Test', address: 'Thames 1800' })).toContain('query=Caf%C3%A9%20Test%20Thames%201800');
  });
});

describe('mixHex', () => {
  it('t=0 devuelve el segundo color y t=1 el primero', () => {
    expect(mixHex('#FF0000', '#0000FF', 0)).toBe('#0000FF');
    expect(mixHex('#FF0000', '#0000FF', 1)).toBe('#FF0000');
  });
  it('mezcla a la mitad', () => {
    expect(mixHex('#000000', '#FFFFFF', 0.5)).toBe('#808080');
  });
  it('limita t al rango 0-1', () => {
    expect(mixHex('#FF0000', '#0000FF', 5)).toBe('#FF0000');
  });
});
