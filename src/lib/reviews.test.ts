import { describe, expect, it } from 'vitest';

import { averageScore, formatScore, pastVisits, reviewsFor, samePlace } from './reviews';

const date = (id: string, when: string, placeName = '', lat?: number, lng?: number) => ({ id, when, placeName, lat, lng });
const review = (dateId: string, who: 'a' | 'b', score: number, target: 'date' | 'place' = 'place') => ({ dateId, who, target, score, text: '' });

describe('averageScore', () => {
  it('promedia lo que haya, con un decimal', () => {
    expect(averageScore([5, 4])).toBe(4.5);
    expect(averageScore([3, undefined])).toBe(3);
    expect(averageScore([5, 4, 4])).toBe(4.3);
  });
  it('sin puntajes no hay promedio', () => {
    expect(averageScore([])).toBeNull();
    expect(averageScore([undefined, 0])).toBeNull();
  });
  it('muestra la coma', () => expect(formatScore(4.5)).toBe('4,5'));
});

describe('reviewsFor', () => {
  it('separa por persona y por tipo', () => {
    const all = [review('d1', 'a', 5), review('d1', 'b', 3), review('d1', 'a', 2, 'date'), review('d2', 'a', 1)];
    const place = reviewsFor(all, 'd1', 'place');
    expect(place.a?.score).toBe(5);
    expect(place.b?.score).toBe(3);
    expect(reviewsFor(all, 'd1', 'date').b).toBeUndefined();
  });
});

describe('samePlace', () => {
  it('reconoce el mismo lugar por nombre sin importar tildes ni mayúsculas', () => {
    expect(samePlace(date('1', 'x', 'Café Martínez'), date('2', 'y', ' cafe  martinez '))).toBe(true);
    expect(samePlace(date('1', 'x', 'Café Martínez'), date('2', 'y', 'Heladería'))).toBe(false);
  });
  it('reconoce el mismo lugar por cercanía', () => {
    expect(samePlace(date('1', 'x', 'A', -34.6037, -58.3816), date('2', 'y', 'B', -34.60375, -58.38165))).toBe(true);
    expect(samePlace(date('1', 'x', 'A', -34.6037, -58.3816), date('2', 'y', 'B', -34.62, -58.4))).toBe(false);
  });
  it('sin lugar nunca coincide', () => {
    expect(samePlace(date('1', 'x'), date('2', 'y'))).toBe(false);
  });
});

describe('pastVisits', () => {
  it('lista las otras visitas, la más reciente primero, con su promedio', () => {
    const now = date('now', '2026-03-01', 'Parrilla Don Julio');
    const dates = [now, date('v1', '2025-01-01', 'parrilla don julio'), date('v2', '2025-06-01', 'Parrilla Don Julio'), date('o', '2025-07-01', 'Otro')];
    const visits = pastVisits(now, dates, [review('v2', 'a', 5), review('v2', 'b', 4)]);
    expect(visits.map((v) => v.date.id)).toEqual(['v2', 'v1']);
    expect(visits[0].average).toBe(4.5);
    expect(visits[1].average).toBeNull();
  });
});
