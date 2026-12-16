import { describe, expect, it } from 'vitest';

import type { RemotePhoto, Tombstone } from '../lib/photo-sync-plan';
import type { Photo, Who } from '../store/store';
import { type PhotoBackend, type PhotoChange, type PhotoDevice, type PhotoStoreAccess, syncPhotos } from './photo-sync-core';

const COUPLE = 'couple-1';

/** La nube: una sola, compartida por los dos teléfonos. */
function makeCloud() {
  const rows = new Map<string, RemotePhoto>();
  const files = new Map<string, ArrayBuffer>();
  const calls = { upload: 0 };
  const backend: PhotoBackend = {
    async list() {
      return [...rows.values()];
    },
    async upsert(r) {
      rows.set(r.id, { id: r.id, path: r.path, caption: r.caption, dateId: r.dateId, width: r.width, height: r.height, by: r.by, createdAt: r.createdAt });
    },
    async updateCaption(id, caption, dateId) {
      const row = rows.get(id);
      if (row) rows.set(id, { ...row, caption, dateId });
    },
    async remove(items) {
      for (const { id, path } of items) {
        rows.delete(id);
        if (path) files.delete(path);
      }
    },
    async upload(path, bytes) {
      calls.upload += 1;
      files.set(path, bytes);
    },
  };
  return { rows, files, calls, backend };
}

/** Un teléfono: su almacenamiento local y su manera de leer fotos. */
function makePhone(me: Who, cloud: ReturnType<typeof makeCloud>) {
  let state: { photos: Photo[]; tombstones: Tombstone[] } = { photos: [], tombstones: [] };
  const store: PhotoStoreAccess = {
    get: () => state,
    apply(c: PhotoChange) {
      const gone = new Set(c.remove ?? []);
      const photos = state.photos.filter((p) => !gone.has(p.id)).map((p) => (c.update?.[p.id] ? { ...p, ...c.update[p.id] } : p));
      for (const p of c.add ?? []) photos.push(p);
      photos.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const drop = new Set(c.dropTombstones ?? []);
      state = { photos, tombstones: state.tombstones.filter((t) => !drop.has(t.id)) };
    },
  };
  const device: PhotoDevice = {
    read: async (uri) => new TextEncoder().encode(uri).buffer as ArrayBuffer,
    receive: async (remote) => `file:///phone-${me}/${remote.id}.jpg`,
  };
  return {
    store,
    sync: (skip = new Set<string>()) => syncPhotos({ coupleId: COUPLE, me, backend: cloud.backend, device, store, skip }),
    take(id: string, createdAt: string, caption = '') {
      state = { ...state, photos: [{ id, uri: `file:///phone-${me}/${id}.jpg`, caption, createdAt, by: me }, ...state.photos] };
    },
    remove(id: string) {
      const photo = state.photos.find((p) => p.id === id)!;
      state = {
        photos: state.photos.filter((p) => p.id !== id),
        tombstones: [...state.tombstones, { id, coupleId: photo.coupleId ?? null }],
      };
    },
    caption(id: string, caption: string) {
      state = { ...state, photos: state.photos.map((p) => (p.id === id ? { ...p, caption, captionDirty: !!p.coupleId } : p)) };
    },
    ids: () => state.photos.map((p) => p.id),
    photo: (id: string) => state.photos.find((p) => p.id === id),
    get tombstones() {
      return state.tombstones;
    },
  };
}

describe('syncPhotos con dos teléfonos', () => {
  it('lo que saca uno aparece en el otro, con su autor', async () => {
    const cloud = makeCloud();
    const ana = makePhone('a', cloud);
    const beto = makePhone('b', cloud);
    ana.take('p1', '2026-01-01T10:00:00Z', 'Playa');
    ana.take('p2', '2026-01-02T10:00:00Z');

    const up = await ana.sync();
    expect(up).toMatchObject({ uploaded: 2, downloaded: 0, failed: [] });
    expect(cloud.rows.size).toBe(2);

    const down = await beto.sync();
    expect(down.downloaded).toBe(2);
    expect(beto.ids()).toEqual(['p2', 'p1']);
    expect(beto.photo('p1')).toMatchObject({ caption: 'Playa', by: 'a', coupleId: COUPLE });
  });

  it('sincronizar dos veces no repite nada', async () => {
    const cloud = makeCloud();
    const ana = makePhone('a', cloud);
    ana.take('p1', '2026-01-01T10:00:00Z');
    await ana.sync();
    const again = await ana.sync();
    expect(again).toMatchObject({ uploaded: 0, downloaded: 0, removed: 0 });
    expect(cloud.calls.upload).toBe(1);
  });

  it('borrar en un teléfono lo borra en el otro, y no vuelve', async () => {
    const cloud = makeCloud();
    const ana = makePhone('a', cloud);
    const beto = makePhone('b', cloud);
    ana.take('p1', '2026-01-01T10:00:00Z');
    await ana.sync();
    await beto.sync();

    beto.remove('p1');
    await beto.sync();
    expect(cloud.rows.size).toBe(0);
    expect(cloud.files.size).toBe(0);
    expect(beto.tombstones).toEqual([]);

    const result = await ana.sync();
    expect(result.removed).toBe(1);
    expect(ana.ids()).toEqual([]);
    await beto.sync();
    expect(beto.ids()).toEqual([]);
  });

  it('el pie de foto viaja en los dos sentidos', async () => {
    const cloud = makeCloud();
    const ana = makePhone('a', cloud);
    const beto = makePhone('b', cloud);
    ana.take('p1', '2026-01-01T10:00:00Z');
    await ana.sync();
    await beto.sync();

    beto.caption('p1', 'Qué día');
    await beto.sync();
    await ana.sync();
    expect(ana.photo('p1')?.caption).toBe('Qué día');
    expect(ana.photo('p1')?.captionDirty).toBeFalsy();
  });

  it('una foto que falla al subir no frena a las demás ni se reintenta en bucle', async () => {
    const cloud = makeCloud();
    const ana = makePhone('a', cloud);
    ana.take('ok', '2026-01-01T10:00:00Z');
    ana.take('mala', '2026-01-02T10:00:00Z');
    const original = cloud.backend.upload;
    cloud.backend.upload = async (path, bytes, type) => {
      if (path.includes('mala')) throw new Error('muy pesada');
      return original(path, bytes, type);
    };
    const skip = new Set<string>();
    const first = await ana.sync(skip);
    expect(first).toMatchObject({ uploaded: 1, failed: ['mala'] });
    const second = await ana.sync(skip);
    expect(second.failed).toEqual([]);
    expect(ana.ids()).toContain('mala');
    expect(ana.photo('mala')?.coupleId).toBeUndefined();
  });

  it('una subida interrumpida después de guardar la fila no se duplica', async () => {
    const cloud = makeCloud();
    const ana = makePhone('a', cloud);
    ana.take('p1', '2026-01-01T10:00:00Z');
    await cloud.backend.upsert({ id: 'p1', path: `${COUPLE}/p1.jpg`, caption: '', dateId: null, width: null, height: null, by: 'a', createdAt: '2026-01-01T10:00:00Z' });
    const result = await ana.sync();
    expect(result.uploaded).toBe(0);
    expect(cloud.calls.upload).toBe(0);
    expect(ana.photo('p1')?.coupleId).toBe(COUPLE);
  });

  it('borrar una foto que todavía no terminó de subirse también limpia la nube', async () => {
    const cloud = makeCloud();
    const ana = makePhone('a', cloud);
    ana.take('p1', '2026-01-01T10:00:00Z');
    await cloud.backend.upsert({ id: 'p1', path: `${COUPLE}/p1.jpg`, caption: '', dateId: null, width: null, height: null, by: 'a', createdAt: '2026-01-01T10:00:00Z' });
    ana.remove('p1');
    await ana.sync();
    expect(cloud.rows.size).toBe(0);
  });
});
