/**
 * Sincronización de una lista de cosas sueltas (canciones, recordatorios) entre los dos teléfonos.
 * Gana el cambio más reciente según el reloj del servidor. Igual que los otros motores, no conoce
 * Supabase ni el teléfono: recibe un `backend` y un `store`, y se prueba con dos teléfonos falsos.
 */
import type { Change, Tombstone } from './shared-sync-core';

export interface SyncedRecord {
  id: string;
  coupleId?: string;
  dirty?: boolean;
  /** Hora del servidor de la última versión conocida */
  syncedAt?: string;
}

export interface RecordsBackend<T extends SyncedRecord, R extends { id: string; updatedAt: string }> {
  list(): Promise<R[]>;
  /** Guarda en la nube; devuelve la hora del servidor y, si hace falta, datos a recordar en el teléfono */
  upsert(item: T): Promise<{ updatedAt: string; patch?: Partial<T> }>;
  remove(ids: string[]): Promise<void>;
  /** Convierte lo que llega de la nube en lo que guarda el teléfono (puede descargar archivos) */
  receive(remote: R): Promise<Omit<T, 'coupleId' | 'dirty' | 'syncedAt'>>;
}

export interface RecordsStore<T> {
  items(): T[];
  tombstones(): Tombstone[];
  apply(change: Change<T>): void;
}

export async function syncRecords<T extends SyncedRecord, R extends { id: string; updatedAt: string }>(input: {
  coupleId: string;
  backend: RecordsBackend<T, R>;
  store: RecordsStore<T>;
  /** Lo que se compara para saber si algo cambió mientras se subía */
  key: (item: T) => string;
}): Promise<{ added: number; failed: number }> {
  const { coupleId, backend, store, key } = input;
  const remote = await backend.list();
  const remoteById = new Map(remote.map((r) => [r.id, r]));
  const start = store.items();
  const tombstones = store.tombstones().filter((t) => t.coupleId === coupleId || t.coupleId === null);
  const dead = new Set(tombstones.map((t) => t.id));
  const localIds = new Set(start.map((i) => i.id));
  const result = { added: 0, failed: 0 };

  const update: Record<string, Partial<T>> = {};
  const remove: string[] = [];
  const toSend: T[] = [];
  const add: T[] = [];

  for (const item of start) {
    if (item.coupleId && item.coupleId !== coupleId) continue;
    const cloud = remoteById.get(item.id);
    if (!item.coupleId) {
      if (cloud) update[item.id] = { coupleId, syncedAt: cloud.updatedAt } as Partial<T>; // subida a medias que sí llegó
      else toSend.push(item);
    } else if (!cloud) {
      remove.push(item.id); // lo borró la pareja
    } else if (item.dirty) {
      toSend.push(item);
    } else if (cloud.updatedAt > (item.syncedAt ?? '')) {
      try {
        update[item.id] = { ...(await backend.receive(cloud)), syncedAt: cloud.updatedAt } as unknown as Partial<T>;
      } catch {
        result.failed += 1;
      }
    }
  }

  for (const cloud of remote) {
    if (localIds.has(cloud.id) || dead.has(cloud.id)) continue;
    try {
      add.push({ ...(await backend.receive(cloud)), coupleId, syncedAt: cloud.updatedAt } as unknown as T);
    } catch {
      result.failed += 1;
    }
  }
  result.added = add.length;
  store.apply({ remove, update, add });

  if (tombstones.length > 0) {
    await backend.remove(tombstones.map((t) => t.id));
    store.apply({ dropTombstones: tombstones.map((t) => t.id) });
  }

  for (const item of toSend) {
    try {
      const sent = key(item);
      const { updatedAt, patch } = await backend.upsert(item);
      const now = store.items().find((i) => i.id === item.id);
      // Si se tocó mientras se subía, sigue pendiente.
      if (now) store.apply({ update: { [item.id]: { ...patch, coupleId, syncedAt: updatedAt, dirty: key(now) !== sent } as Partial<T> } });
    } catch {
      result.failed += 1;
    }
  }
  return result;
}
