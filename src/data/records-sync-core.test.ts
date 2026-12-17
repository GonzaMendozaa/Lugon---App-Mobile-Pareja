import { describe, expect, it } from 'vitest';

import { type RecordsBackend, type RecordsStore, syncRecords, type SyncedRecord } from './records-sync-core';

type Item = SyncedRecord & { title: string };
type Remote = { id: string; title: string; updatedAt: string };

function cloud() {
  const rows = new Map<string, Remote>();
  let clock = 0;
  const backend: RecordsBackend<Item, Remote> = {
    list: async () => [...rows.values()].map((r) => ({ ...r })),
    upsert: async (i) => {
      const updatedAt = new Date(Date.UTC(2027, 0, 1) + ++clock * 1000).toISOString();
      rows.set(i.id, { id: i.id, title: i.title, updatedAt });
      return { updatedAt };
    },
    remove: async (ids) => ids.forEach((id) => rows.delete(id)),
    receive: async (r) => ({ id: r.id, title: r.title }),
  };
  return { rows, backend };
}

function phone(items: Item[] = []) {
  const state = { items, tombstones: [] as { id: string; coupleId: string | null }[] };
  const store: RecordsStore<Item> = {
    items: () => state.items,
    tombstones: () => state.tombstones,
    apply: ({ remove = [], update = {}, add = [], dropTombstones = [] }) => {
      state.items = [...state.items.filter((i) => !remove.includes(i.id)).map((i) => ({ ...i, ...update[i.id] })), ...add];
      state.tombstones = state.tombstones.filter((t) => !dropTombstones.includes(t.id));
    },
  };
  return { state, store };
}

describe('syncRecords', () => {
  const { backend, rows } = cloud();
  const a = phone([{ id: '1', title: 'Tema' }]);
  const b = phone();
  const sync = (p: ReturnType<typeof phone>) => syncRecords({ coupleId: 'c', backend, store: p.store, key: (i) => i.title });
  const titles = (p: ReturnType<typeof phone>) => p.state.items.map((i) => i.title);

  it('sube, baja, edita y borra entre los dos', async () => {
    await sync(a);
    expect((await sync(b)).added).toBe(1);
    expect(titles(b)).toEqual(['Tema']);

    b.state.items[0] = { ...b.state.items[0], title: 'Otro', dirty: true };
    await sync(b);
    await sync(a);
    expect(titles(a)).toEqual(['Otro']);

    a.state.items = [];
    a.state.tombstones = [{ id: '1', coupleId: 'c' }];
    await sync(a);
    expect(rows.size).toBe(0);
    await sync(b);
    expect(titles(b)).toEqual([]);
  });

  it('si la subida falla queda pendiente', async () => {
    const p = phone([{ id: '9', title: 'x' }]);
    const broken = { ...backend, upsert: async () => Promise.reject(new Error('sin red')) };
    const result = await syncRecords({ coupleId: 'c', backend: broken, store: p.store, key: (i) => i.title });
    expect(result.failed).toBe(1);
    expect(p.state.items[0].coupleId).toBeUndefined();
  });
});
