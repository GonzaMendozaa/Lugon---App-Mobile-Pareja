import { describe, expect, it } from 'vitest';

import { groupByMonth, groupOf, memoriesFor, monthLabel, photosOfDate, placeGroups } from './gallery';

const photo = (id: string, createdAt: string, dateId?: string) => ({ id, createdAt, dateId });
const date = (id: string, when: string, placeName: string, title = id) => ({ id, when, placeName, title });
const place = (dateId: string, who: 'a' | 'b', score: number) => ({ dateId, who, target: 'place' as const, score, text: '' });

describe('groupByMonth', () => {
  it('agrupa por mes con el más reciente primero', () => {
    const groups = groupByMonth([photo('1', '2026-03-10T12:00:00'), photo('2', '2026-05-02T12:00:00'), photo('3', '2026-03-20T12:00:00')]);
    expect(groups.map((g) => g.key)).toEqual(['2026-05', '2026-03']);
    expect(groups[1].photos.map((p) => p.id)).toEqual(['1', '3']);
    expect(groups[0].label).toBe('Mayo 2026');
  });
  it('nombra los meses en español', () => expect(monthLabel('2026-12')).toBe('Diciembre 2026'));
});

describe('photosOfDate', () => {
  it('trae solo las fotos vinculadas a esa cita', () => {
    expect(photosOfDate([photo('1', 'x', 'c1'), photo('2', 'x'), photo('3', 'x', 'c2')], 'c1').map((p) => p.id)).toEqual(['1']);
  });
});

describe('placeGroups', () => {
  const dates = [
    date('v1', '2025-01-01T20:00:00', 'Parrilla Don Julio'),
    date('v2', '2026-02-01T20:00:00', 'parrilla don julio'),
    date('o', '2026-03-01T20:00:00', 'Cine'),
    date('sin', '2026-04-01T20:00:00', ''),
  ];
  const photos = [photo('p1', 'x', 'v1'), photo('p2', 'x', 'v2'), photo('p3', 'x', 'sin')];

  it('une las visitas al mismo lugar y junta sus fotos y puntajes', () => {
    const groups = placeGroups(dates, photos, [place('v1', 'a', 5), place('v2', 'b', 4)]);
    expect(groups).toHaveLength(1);
    expect(groups[0].dates.map((d) => d.id)).toEqual(['v2', 'v1']);
    expect(groups[0].photos.map((p) => p.id)).toEqual(['p1', 'p2']);
    expect(groups[0].average).toBe(4.5);
    expect(groups[0].name).toBe('parrilla don julio');
  });
  it('no lista lugares sin fotos ni citas sin lugar', () => {
    expect(placeGroups(dates, [photo('p3', 'x', 'sin')], [])).toEqual([]);
  });
  it('encuentra el grupo de cualquiera de sus citas', () => {
    expect(groupOf('v1', dates, photos, [])?.dates).toHaveLength(2);
    expect(groupOf('o', dates, photos, [])).toBeUndefined();
  });
});

describe('memoriesFor', () => {
  const now = new Date(2026, 11, 16, 10);
  it('recuerda el mismo día de meses y años anteriores', () => {
    const list = memoriesFor(
      [photo('a', new Date(2026, 10, 16, 9).toISOString()), photo('b', new Date(2025, 11, 16, 9).toISOString()), photo('c', new Date(2026, 10, 15, 9).toISOString()), photo('d', new Date(2026, 11, 16, 8).toISOString())],
      now,
    );
    expect(list.map((m) => [m.photo.id, m.label])).toEqual([['a', 'Hace 1 mes'], ['b', 'Hace 1 año']]);
  });
});
