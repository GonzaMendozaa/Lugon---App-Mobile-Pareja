import { describe, expect, it, vi } from 'vitest';

import { fetchRoute, formatDistance, formatDuration, isValidCoords, navLinks, searchPlaces } from './geo';

const respond = (body: unknown, ok = true, status = 200) =>
  vi.fn(async (_url: string, _init?: unknown) => ({ ok, status, json: async () => body }));

describe('isValidCoords', () => {
  it('acepta coordenadas reales y rechaza el resto', () => {
    expect(isValidCoords(-34.6, -58.4)).toBe(true);
    expect(isValidCoords(91, 0)).toBe(false);
    expect(isValidCoords(0, 181)).toBe(false);
    expect(isValidCoords(NaN, 0)).toBe(false);
    expect(isValidCoords('1' as unknown as number, 2)).toBe(false);
  });
});

describe('searchPlaces', () => {
  it('no consulta con menos de 3 caracteres', async () => {
    const f = respond([]);
    expect(await searchPlaces('ab', f)).toEqual([]);
    expect(f).not.toHaveBeenCalled();
  });

  it('arma la consulta codificada y convierte los resultados', async () => {
    const f = respond([
      { lat: '-34.6037', lon: '-58.3816', name: 'Obelisco', display_name: 'Obelisco, Avenida Corrientes, Buenos Aires' },
      { lat: 'x', lon: '1', display_name: 'Inválido' },
      { lat: '10', lon: '20', display_name: 'Café Central, Calle 1' },
    ]);
    const places = await searchPlaces('Café & Té', f);
    expect(f.mock.calls[0][0]).toContain('q=Caf%C3%A9%20%26%20T%C3%A9');
    expect(places).toHaveLength(2);
    expect(places[0]).toMatchObject({ name: 'Obelisco', lat: -34.6037, lng: -58.3816 });
    expect(places[1].name).toBe('Café Central');
  });

  it('falla con un mensaje legible si el servicio responde error', async () => {
    await expect(searchPlaces('Obelisco', respond({}, false, 503))).rejects.toThrow(/No pudimos buscar/);
  });
});

describe('fetchRoute', () => {
  const from = { lat: -34.6037, lng: -58.3816 };
  const to = { lat: -34.59, lng: -58.4 };
  const body = {
    code: 'Ok',
    routes: [{ distance: 3460, duration: 342, geometry: { coordinates: [[-58.3816, -34.6037], [-58.39, -34.6], [-58.4, -34.59]] } }],
  };

  it('devuelve puntos como [lat, lng] con distancia y duración', async () => {
    const r = await fetchRoute(from, to, 'driving', respond(body));
    expect(r.points[0]).toEqual([-34.6037, -58.3816]);
    expect(r.points).toHaveLength(3);
    expect(r.distance).toBe(3460);
    expect(r.duration).toBe(342);
  });

  it('usa el servicio correcto por modo y manda lng,lat', async () => {
    const f = respond(body);
    await fetchRoute(from, to, 'walking', f);
    expect(f.mock.calls[0][0]).toContain('routed-foot');
    expect(f.mock.calls[0][0]).toContain('-58.381600,-34.603700;-58.400000,-34.590000');
    const g = respond(body);
    await fetchRoute(from, to, 'cycling', g);
    expect(g.mock.calls[0][0]).toContain('routed-bike');
    const h = respond(body);
    await fetchRoute(from, to, 'driving', h);
    expect(h.mock.calls[0][0]).toContain('router.project-osrm.org');
  });

  it('falla si no hay ruta o el servicio responde error', async () => {
    await expect(fetchRoute(from, to, 'driving', respond({ code: 'NoRoute', routes: [] }))).rejects.toThrow(/No encontramos/);
    await expect(fetchRoute(from, to, 'driving', respond({}, false, 500))).rejects.toThrow(/No pudimos calcular/);
  });

  it('rechaza coordenadas inválidas sin llamar al servicio', async () => {
    const f = respond(body);
    await expect(fetchRoute({ lat: 200, lng: 0 }, to, 'driving', f)).rejects.toThrow(/coordenadas/);
    expect(f).not.toHaveBeenCalled();
  });
});

describe('formatDistance / formatDuration', () => {
  it('distancias', () => {
    expect(formatDistance(4)).toBe('10 m');
    expect(formatDistance(840)).toBe('840 m');
    expect(formatDistance(3460)).toBe('3,5 km');
    expect(formatDistance(12_400)).toBe('12 km');
  });
  it('duraciones', () => {
    expect(formatDuration(20)).toBe('1 min');
    expect(formatDuration(342)).toBe('6 min');
    expect(formatDuration(3600)).toBe('1 h');
    expect(formatDuration(5400)).toBe('1 h 30 min');
  });
});

describe('navLinks', () => {
  const dest = { lat: -34.6037, lng: -58.3816 };

  it('con coordenadas', () => {
    const l = navLinks(dest, 'driving');
    expect(l.google).toBe('https://www.google.com/maps/dir/?api=1&destination=-34.603700,-58.381600&travelmode=driving');
    expect(l.waze).toBe('https://waze.com/ul?ll=-34.603700,-58.381600&navigate=yes');
    expect(l.apple).toBe('https://maps.apple.com/?daddr=-34.603700,-58.381600&dirflg=d');
    expect(l.geo).toBe('geo:-34.603700,-58.381600?q=-34.603700,-58.381600');
  });

  it('el modo cambia el parámetro de viaje', () => {
    expect(navLinks(dest, 'walking').google).toContain('travelmode=walking');
    expect(navLinks(dest, 'cycling').google).toContain('travelmode=bicycling');
    expect(navLinks(dest, 'walking').apple).toContain('dirflg=w');
    expect(navLinks(dest, 'cycling').apple).not.toContain('dirflg');
  });

  it('con texto como destino lo codifica', () => {
    const l = navLinks({ query: 'Café Test & Co, Thames 1800' });
    expect(l.google).toContain('destination=Caf%C3%A9%20Test%20%26%20Co%2C%20Thames%201800');
    expect(l.waze).toContain('q=Caf%C3%A9%20Test%20%26%20Co%2C%20Thames%201800');
    expect(l.geo).toContain('geo:0,0?q=');
  });
});
