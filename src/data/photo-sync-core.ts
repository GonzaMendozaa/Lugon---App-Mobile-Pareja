/**
 * Motor de sincronización de fotos. No sabe de Supabase ni del teléfono: recibe
 * un `backend`, un `device` y un `store`, así se prueba con dos teléfonos falsos.
 */
import { imageKind, planPhotoSync, type RemotePhoto, type Tombstone } from '../lib/photo-sync-plan';
import type { Photo, Who } from '@/store/store';

export interface PhotoBackend {
  list(): Promise<RemotePhoto[]>;
  upsert(row: {
    id: string;
    path: string;
    caption: string;
    dateId: string | null;
    width: number | null;
    height: number | null;
    by: Who;
    createdAt: string;
  }): Promise<void>;
  updateCaption(id: string, caption: string, dateId: string | null): Promise<void>;
  /** Borra la fila y el archivo */
  remove(items: { id: string; path: string | null }[]): Promise<void>;
  upload(path: string, bytes: ArrayBuffer, contentType: string): Promise<void>;
}

export interface PhotoDevice {
  read(uri: string): Promise<ArrayBuffer>;
  /** Deja la foto de la nube disponible acá y devuelve la dirección con la que se muestra */
  receive(remote: RemotePhoto): Promise<string>;
}

export interface PhotoChange {
  remove?: string[];
  update?: Record<string, Partial<Photo>>;
  add?: Photo[];
  dropTombstones?: string[];
}

export interface PhotoStoreAccess {
  get(): { photos: Photo[]; tombstones: Tombstone[] };
  apply(change: PhotoChange): void;
}

export type SyncProgress = { phase: 'upload' | 'download'; done: number; total: number };

export interface SyncResult {
  uploaded: number;
  downloaded: number;
  /** De las bajadas, cuántas las subió la pareja */
  fromPartner: number;
  removed: number;
  /** Fotos que no se pudieron subir o bajar esta vez */
  failed: string[];
}

export async function syncPhotos(input: {
  coupleId: string;
  me: Who;
  backend: PhotoBackend;
  device: PhotoDevice;
  store: PhotoStoreAccess;
  onProgress?: (p: SyncProgress) => void;
  /** Fotos que ya fallaron en esta sesión: no se reintentan hasta reiniciar la app */
  skip?: Set<string>;
}): Promise<SyncResult> {
  const { coupleId, me, backend, device, store, onProgress } = input;
  const skip = input.skip ?? new Set<string>();
  const result: SyncResult = { uploaded: 0, downloaded: 0, fromPartner: 0, removed: 0, failed: [] };

  const remote = await backend.list();
  const remoteById = new Map(remote.map((r) => [r.id, r]));
  const start = store.get();
  const plan = planPhotoSync({ coupleId, local: start.photos, tombstones: start.tombstones, remote });

  // 1. Cambios que solo afectan a este teléfono.
  const update: Record<string, Partial<Photo>> = {};
  for (const id of plan.markSynced) update[id] = { coupleId };
  for (const { id, caption, dateId } of plan.pullCaption) update[id] = { caption, dateId: dateId ?? undefined };
  store.apply({ remove: plan.removeLocal, update });
  result.removed = plan.removeLocal.length;

  // 2. Borrados hechos acá.
  if (plan.deleteRemote.length > 0) {
    await backend.remove(plan.deleteRemote.map((id) => ({ id, path: remoteById.get(id)?.path ?? null })));
    store.apply({ dropTombstones: plan.deleteRemote });
  }

  // 3. Pies de foto cambiados acá.
  for (const id of plan.pushCaption) {
    const photo = store.get().photos.find((p) => p.id === id);
    if (!photo) continue;
    await backend.updateCaption(id, photo.caption, photo.dateId ?? null);
    store.apply({ update: { [id]: { captionDirty: false } } });
  }

  // 4. Subidas, una por una para poder mostrar el avance.
  const toUpload = plan.upload.filter((id) => !skip.has(id));
  let done = 0;
  for (const id of toUpload) {
    onProgress?.({ phase: 'upload', done, total: toUpload.length });
    const photo = store.get().photos.find((p) => p.id === id);
    if (!photo) {
      done += 1;
      continue; // se borró mientras tanto: su lápida se procesa en la próxima vuelta
    }
    try {
      const { ext, contentType } = imageKind(photo.uri);
      const path = `${coupleId}/${id}.${ext}`;
      await backend.upload(path, await device.read(photo.uri), contentType);
      await backend.upsert({
        id,
        path,
        caption: photo.caption,
        dateId: photo.dateId ?? null,
        width: photo.width ?? null,
        height: photo.height ?? null,
        by: me,
        createdAt: photo.createdAt,
      });
      store.apply({ update: { [id]: { coupleId, by: me } } });
      result.uploaded += 1;
    } catch {
      skip.add(id);
      result.failed.push(id);
    }
    done += 1;
  }

  // 5. Bajadas de lo que subió la pareja.
  const toDownload = plan.download.map((id) => remoteById.get(id)!).filter((r) => !skip.has(r.id));
  done = 0;
  for (const cloud of toDownload) {
    onProgress?.({ phase: 'download', done, total: toDownload.length });
    try {
      const uri = await device.receive(cloud);
      // Si mientras tanto la borraron acá, no se vuelve a agregar.
      const current = store.get();
      if (!current.tombstones.some((t) => t.id === cloud.id) && !current.photos.some((p) => p.id === cloud.id)) {
        store.apply({
          add: [
            {
              id: cloud.id,
              uri,
              caption: cloud.caption,
              dateId: cloud.dateId ?? undefined,
              createdAt: cloud.createdAt,
              by: cloud.by,
              width: cloud.width ?? undefined,
              height: cloud.height ?? undefined,
              coupleId,
            },
          ],
        });
        result.downloaded += 1;
        if (cloud.by !== me) result.fromPartner += 1;
      }
    } catch {
      skip.add(cloud.id);
      result.failed.push(cloud.id);
    }
    done += 1;
  }
  onProgress?.({ phase: 'download', done, total: toDownload.length });
  return result;
}
