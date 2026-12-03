import { describe, expect, it, vi } from 'vitest';

import { expandShortPlace, extractLinks, parseLink, stripLinks } from './note-links';

vi.mock('react-native', () => ({ Linking: { openURL: vi.fn() }, Platform: { OS: 'web' } }));

describe('parseLink: ubicaciones', () => {
  it('Google Maps: prefiere el punto exacto del lugar al centro de la vista', () => {
    const link = parseLink(
      'https://www.google.com/maps/place/Caf%C3%A9+Tortoni/@-34.60,-58.37,17z/data=!3m1!4b1!3d-34.6087!4d-58.3790',
    );
    expect(link).toMatchObject({ kind: 'place', label: 'Café Tortoni', coords: { lat: -34.6087, lng: -58.379 } });
  });

  it('Google Maps: coordenadas en q, query, destination o @', () => {
    expect(parseLink('https://maps.google.com/?q=-34.6,-58.4')?.coords).toEqual({ lat: -34.6, lng: -58.4 });
    expect(parseLink('https://www.google.com/maps/search/?api=1&query=-34.6%2C-58.4')?.coords).toEqual({ lat: -34.6, lng: -58.4 });
    expect(parseLink('https://www.google.com/maps/dir/?api=1&destination=1.5,2.5')?.coords).toEqual({ lat: 1.5, lng: 2.5 });
    expect(parseLink('https://google.com.ar/maps/@-31.4,-64.18,15z')?.coords).toEqual({ lat: -31.4, lng: -64.18 });
  });

  it('lugar con nombre pero sin coordenadas queda como búsqueda', () => {
    const link = parseLink('https://www.google.com/maps/search/?api=1&query=Obelisco');
    expect(link).toMatchObject({ kind: 'place', query: 'Obelisco' });
    expect(link?.coords).toBeUndefined();
  });

  it('Waze, Apple Maps y OpenStreetMap', () => {
    expect(parseLink('https://waze.com/ul?ll=-34.6%2C-58.4&navigate=yes')?.coords).toEqual({ lat: -34.6, lng: -58.4 });
    expect(parseLink('https://maps.apple.com/?ll=-34.6,-58.4&q=Parque')).toMatchObject({ kind: 'place', label: 'Parque' });
    expect(parseLink('https://www.openstreetmap.org/#map=17/-34.60/-58.38')?.coords).toEqual({ lat: -34.6, lng: -58.38 });
  });

  it('enlaces cortos de mapas', () => {
    expect(parseLink('https://maps.app.goo.gl/AbCd123')?.kind).toBe('short-place');
    expect(parseLink('maps.app.goo.gl/AbCd123')?.kind).toBe('short-place');
    expect(parseLink('https://goo.gl/maps/xyz')?.kind).toBe('short-place');
  });

  it('no confunde dominios que imitan a Google ni coordenadas imposibles', () => {
    expect(parseLink('https://google.com.sitio-raro.net/maps?q=1,2')?.kind).toBe('web');
    expect(parseLink('https://notgoogle.com/maps?q=1,2')?.kind).toBe('web');
    expect(parseLink('https://maps.google.com/?q=999,999')?.coords).toBeUndefined();
  });
});

describe('parseLink: otros', () => {
  it('YouTube con su identificador', () => {
    expect(parseLink('https://youtu.be/dQw4w9WgXcQ')).toMatchObject({ kind: 'youtube', videoId: 'dQw4w9WgXcQ' });
    expect(parseLink('https://www.youtube.com/watch?v=dQw4w9WgXcQ')?.videoId).toBe('dQw4w9WgXcQ');
    expect(parseLink('https://youtube.com/watch?v=corto')?.kind).toBe('web');
  });

  it('cualquier otra web muestra el dominio; esquemas raros se descartan', () => {
    expect(parseLink('https://www.ejemplo.com/receta')).toMatchObject({ kind: 'web', label: 'ejemplo.com' });
    expect(parseLink('javascript:alert(1)')).toBeNull();
  });
});

describe('extractLinks / stripLinks', () => {
  it('encuentra enlaces en frases, sin la puntuación final y sin repetir', () => {
    const links = extractLinks(
      'Miren https://ejemplo.com/a, y (www.ejemplo.org/b).',
      'otra vez https://ejemplo.com/a',
    );
    expect(links.map((l) => l.url)).toEqual(['https://ejemplo.com/a', 'https://www.ejemplo.org/b']);
  });

  it('conserva paréntesis que son parte de la URL', () => {
    expect(extractLinks('https://es.wikipedia.org/wiki/Luz_(física)')[0].url).toContain('Luz_(f');
  });

  it('quita las URLs del texto de la tarjeta', () => {
    expect(stripLinks('Acá: https://ejemplo.com/a  vamos')).toBe('Acá: vamos');
    expect(stripLinks('https://ejemplo.com')).toBe('');
  });
});

describe('expandShortPlace', () => {
  it('sigue la redirección y devuelve el lugar', async () => {
    const short = parseLink('https://maps.app.goo.gl/AbCd')!;
    const fetchImpl = vi.fn(async () => ({ url: 'https://www.google.com/maps/place/Plaza/@-34.6,-58.4,17z' }));
    expect(await expandShortPlace(short, fetchImpl)).toMatchObject({ kind: 'place', label: 'Plaza' });
    expect(fetchImpl).toHaveBeenCalledWith(short.url);
  });

  it('no pide nada para enlaces que no son cortos', async () => {
    const fetchImpl = vi.fn(async () => ({ url: '' }));
    expect(await expandShortPlace(parseLink('https://ejemplo.com')!, fetchImpl)).toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
