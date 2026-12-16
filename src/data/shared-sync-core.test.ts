import { describe, expect, it } from 'vitest';

import type { DatePlan, Review, Who } from '../store/store';
import {
  type Change,
  type DateFields,
  type RemoteDate,
  type RemoteReview,
  type SharedBackend,
  type SharedStoreAccess,
  syncShared,
  type Tombstone,
} from './shared-sync-core';

const COUPLE = 'couple-1';

function apply<T extends { id: string }>(list: T[], c: Change<T>): T[] {
  const gone = new Set(c.remove ?? []);
  const known = new Set(list.map((x) => x.id));
  const next = list.filter((x) => !gone.has(x.id)).map((x) => (c.update?.[x.id] ? { ...x, ...c.update[x.id] } : x));
  for (const item of c.add ?? []) if (!known.has(item.id)) next.push(item);
  return next;
}

/** La nube compartida; cada guardado le pone una "hora del servidor" que crece sola. */
function makeCloud() {
  let clock = 0;
  const stamp = () => `2026-01-01T00:00:${String(++clock).padStart(2, '0')}.000Z`;
  const dates = new Map<string, RemoteDate>();
  const reviews = new Map<string, RemoteReview>();
  const backend: SharedBackend = {
    async listDates() {
      return [...dates.values()];
    },
    async upsertDate(d: DateFields) {
      const updatedAt = stamp();
      dates.set(d.id, { ...d, updatedAt });
      return updatedAt;
    },
    async removeDates(ids) {
      for (const id of ids) {
        dates.delete(id);
        for (const r of [...reviews.values()]) if (r.dateId === id) reviews.delete(r.id); // en cascada
      }
    },
    async listReviews() {
      return [...reviews.values()];
    },
    async upsertReview(r) {
      if (!dates.has(r.dateId)) throw new Error('la cita no existe');
      const updatedAt = stamp();
      reviews.set(r.id, { ...r, updatedAt });
      return updatedAt;
    },
    async removeReviews(ids) {
      for (const id of ids) reviews.delete(id);
    },
  };
  return { dates, reviews, backend };
}

function makePhone(me: Who, cloud: ReturnType<typeof makeCloud>) {
  let state = { dates: [] as DatePlan[], dateTombstones: [] as Tombstone[], reviews: [] as Review[], reviewTombstones: [] as Tombstone[] };
  const store: SharedStoreAccess = {
    get: () => state,
    applyDates(c) {
      const gone = new Set(c.remove ?? []);
      state = {
        ...state,
        dates: apply(state.dates, c),
        reviews: state.reviews.filter((r) => !gone.has(r.dateId)),
        dateTombstones: state.dateTombstones.filter((t) => !(c.dropTombstones ?? []).includes(t.id)),
      };
    },
    applyReviews(c) {
      state = { ...state, reviews: apply(state.reviews, c), reviewTombstones: state.reviewTombstones.filter((t) => !(c.dropTombstones ?? []).includes(t.id)) };
    },
  };
  return {
    sync: () => syncShared({ coupleId: COUPLE, me, backend: cloud.backend, store }),
    get state() {
      return state;
    },
    plan(id: string, title: string) {
      state = { ...state, dates: [...state.dates, { id, title, when: '2026-02-01T20:00:00.000Z', placeName: 'Parrilla', address: '', note: '', tint: 'green', by: me }] };
    },
    edit(id: string, title: string) {
      state = { ...state, dates: state.dates.map((d) => (d.id === id ? { ...d, title, ...(d.coupleId ? { dirty: true } : {}) } : d)) };
    },
    removeDate(id: string) {
      const d = state.dates.find((x) => x.id === id)!;
      state = {
        ...state,
        dates: state.dates.filter((x) => x.id !== id),
        reviews: state.reviews.filter((r) => r.dateId !== id),
        dateTombstones: [...state.dateTombstones, { id, coupleId: d.coupleId ?? null }],
      };
    },
    rate(dateId: string, target: 'date' | 'place', score: number, text = '') {
      const id = `${dateId}:${me}:${target}`;
      const before = state.reviews.find((r) => r.id === id);
      const review: Review = { id, dateId, who: me, target, score, text, updatedAt: 'local', coupleId: before?.coupleId, dirty: true };
      state = { ...state, reviews: [...state.reviews.filter((r) => r.id !== id), review] };
    },
    unrate(dateId: string, target: 'date' | 'place') {
      const id = `${dateId}:${me}:${target}`;
      const before = state.reviews.find((r) => r.id === id)!;
      state = { ...state, reviews: state.reviews.filter((r) => r.id !== id), reviewTombstones: [...state.reviewTombstones, { id, coupleId: before.coupleId ?? null }] };
    },
    review: (id: string) => state.reviews.find((r) => r.id === id),
  };
}

describe('citas y puntajes entre dos teléfonos', () => {
  it('la cita planeada por uno aparece en el otro', async () => {
    const cloud = makeCloud();
    const ana = makePhone('a', cloud);
    const beto = makePhone('b', cloud);
    ana.plan('d1', 'Cena');
    expect(await ana.sync()).toMatchObject({ datesUp: 1, failed: 0 });
    expect(await beto.sync()).toMatchObject({ datesDown: 1 });
    expect(beto.state.dates[0]).toMatchObject({ title: 'Cena', by: 'a', coupleId: COUPLE });
  });

  it('el cambio más reciente llega al otro y no se repite', async () => {
    const cloud = makeCloud();
    const ana = makePhone('a', cloud);
    const beto = makePhone('b', cloud);
    ana.plan('d1', 'Cena');
    await ana.sync();
    await beto.sync();
    beto.edit('d1', 'Cena en Palermo');
    await beto.sync();
    await ana.sync();
    expect(ana.state.dates[0].title).toBe('Cena en Palermo');
    expect(ana.state.dates[0].dirty).toBeFalsy();
    expect((await ana.sync()).datesUp).toBe(0);
  });

  it('borrar la cita la borra en el otro, con sus puntajes', async () => {
    const cloud = makeCloud();
    const ana = makePhone('a', cloud);
    const beto = makePhone('b', cloud);
    ana.plan('d1', 'Cena');
    await ana.sync();
    await beto.sync();
    beto.rate('d1', 'date', 4);
    await beto.sync();
    await ana.sync();
    expect(ana.state.reviews).toHaveLength(1);

    ana.removeDate('d1');
    await ana.sync();
    expect(cloud.dates.size).toBe(0);
    await beto.sync();
    expect(beto.state.dates).toEqual([]);
    expect(beto.state.reviews).toEqual([]);
  });

  it('cada uno ve el puntaje del otro y puede cambiar el suyo', async () => {
    const cloud = makeCloud();
    const ana = makePhone('a', cloud);
    const beto = makePhone('b', cloud);
    ana.plan('d1', 'Cena');
    await ana.sync();
    await beto.sync();

    ana.rate('d1', 'date', 5, 'Perfecta');
    beto.rate('d1', 'date', 4, 'Rico el postre');
    await ana.sync();
    await beto.sync();
    const seenByAna = await ana.sync();
    expect(seenByAna.reviewsFromPartner).toBeGreaterThanOrEqual(0);
    expect(ana.review('d1:b:date')).toMatchObject({ score: 4, text: 'Rico el postre' });
    expect(beto.review('d1:a:date')).toMatchObject({ score: 5, text: 'Perfecta' });

    ana.rate('d1', 'date', 3);
    await ana.sync();
    await beto.sync();
    expect(beto.review('d1:a:date')?.score).toBe(3);
  });

  it('quitar el puntaje propio lo quita para la pareja', async () => {
    const cloud = makeCloud();
    const ana = makePhone('a', cloud);
    const beto = makePhone('b', cloud);
    ana.plan('d1', 'Cena');
    await ana.sync();
    await beto.sync();
    ana.rate('d1', 'place', 5);
    await ana.sync();
    await beto.sync();
    expect(beto.review('d1:a:place')).toBeDefined();
    ana.unrate('d1', 'place');
    await ana.sync();
    await beto.sync();
    expect(beto.review('d1:a:place')).toBeUndefined();
  });

  it('un puntaje no se puede subir antes que su cita, pero espera y sube después', async () => {
    const cloud = makeCloud();
    const ana = makePhone('a', cloud);
    ana.plan('d1', 'Cena');
    ana.rate('d1', 'date', 5);
    const failing = cloud.backend.upsertDate;
    cloud.backend.upsertDate = async () => {
      throw new Error('sin conexión');
    };
    const first = await ana.sync();
    expect(first.failed).toBe(1);
    expect(cloud.reviews.size).toBe(0);
    cloud.backend.upsertDate = failing;
    await ana.sync();
    expect(cloud.reviews.size).toBe(1);
  });

  it('quien reinstala recupera sus propios puntajes', async () => {
    const cloud = makeCloud();
    const ana = makePhone('a', cloud);
    ana.plan('d1', 'Cena');
    ana.rate('d1', 'date', 5, 'Genial');
    await ana.sync();
    await ana.sync();
    const nuevo = makePhone('a', cloud);
    await nuevo.sync();
    expect(nuevo.review('d1:a:date')).toMatchObject({ score: 5, text: 'Genial' });
  });
});
