import { describe, expect, it, vi } from 'vitest';

import { cleanAddress, findPlaces, streetOnly } from './place-search';

vi.mock('react-native', () => ({ Linking: { openURL: vi.fn() }, Platform: { OS: 'web' } }));

const hit = { lat: -34.58, lng: -58.42, name: 'Thames', label: 'Thames 1800' };
const wait = async () => {};
const only = (match: string) => vi.fn(async (q: string) => (q === match ? [hit] : []));

describe('cleanAddress / streetOnly', () => {
  it('quita piso, departamento y "al"', () => {
    expect(cleanAddress('Thames al 1800, piso 2 depto B, Palermo')).toBe('Thames 1800, Palermo');
    expect(cleanAddress('Localidad 123')).toBe('Localidad 123');
  });

  it('deja la calle sin altura ni esquina', () => {
    expect(streetOnly('Thames 1800, Palermo')).toBe('Thames, Palermo');
    expect(streetOnly('honduras 5000 palermo')).toBe('honduras palermo');
    expect(streetOnly('25 de Mayo 300')).toBe('25 de Mayo');
    expect(streetOnly('Thames y Honduras, Palermo')).toBe('Thames, Palermo');
  });
});

describe('findPlaces', () => {
  it('usa lugar y dirección juntos si alcanza', async () => {
    const search = only('Don Julio, Guatemala 4699');
    const r = await findPlaces({ name: 'Don Julio', address: 'Guatemala 4699' }, { search, wait });
    expect(r).toEqual({ places: [hit], approximate: false });
    expect(search).toHaveBeenCalledTimes(1);
  });

  it('si el nombre no está en el mapa, busca solo la dirección', async () => {
    const search = only('Thames 1800');
    const r = await findPlaces({ name: 'Un lugar inventado', address: 'Thames 1800' }, { search, wait });
    expect(r).toEqual({ places: [hit], approximate: false });
  });

  it('marca como aproximado cuando solo aparece la calle', async () => {
    const r = await findPlaces({ name: '', address: 'Thames 99999' }, { search: only('Thames'), wait });
    expect(r.approximate).toBe(true);
  });

  it('prueba el nombre al final y no repite consultas', async () => {
    const search = vi.fn(async () => []);
    const r = await findPlaces({ name: 'Plaza Armenia', address: '' }, { search, wait });
    expect(r.places).toEqual([]);
    expect(search).toHaveBeenCalledTimes(1);
  });

  it('toma coordenadas y enlaces de mapas sin buscar', async () => {
    const search = vi.fn(async () => []);
    const a = await findPlaces({ name: '', address: '-34.6037, -58.3816' }, { search, wait });
    const b = await findPlaces({ name: 'Cena', address: 'https://www.google.com/maps?q=-34.59,-58.4' }, { search, wait });
    expect(a.places[0]).toMatchObject({ lat: -34.6037, lng: -58.3816 });
    expect(b.places[0]).toMatchObject({ lat: -34.59, lng: -58.4 });
    expect(search).not.toHaveBeenCalled();
  });
});
