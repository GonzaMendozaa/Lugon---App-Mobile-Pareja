/**
 * Sincronización de fotos con Supabase: une el motor (photo-sync-core) con la nube real,
 * el almacenamiento del teléfono y el estado que se muestra en pantalla.
 */
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { create } from 'zustand';

import { showToast } from '@/components/ui';
import { imageKind, type RemotePhoto } from '@/lib/photo-sync-plan';
import { supabase } from '@/lib/supabase';
import { useStore } from '@/store/store';

import { loadAccount } from './account';
import { type PhotoBackend, type PhotoDevice, type PhotoStoreAccess, syncPhotos } from './photo-sync-core';

const BUCKET = 'photos';
const PAGE = 1000;
/** En la web las fotos se muestran con un enlace firmado: dura un mes y se renueva en cada vuelta. */
const WEB_URL_SECONDS = 30 * 24 * 3600;
const RETRY_MS = 45_000;

export interface PhotoSyncStatus {
  /** unknown = todavía no se sabe si hay cuenta */
  phase: 'unknown' | 'off' | 'idle' | 'syncing' | 'error';
  paired: boolean;
  partnerJoined: boolean;
  partnerName: string;
  label: string;
  error: string;
  lastSyncAt: number | null;
}

export const usePhotoSyncStatus = create<PhotoSyncStatus>(() => ({
  phase: 'unknown',
  paired: false,
  partnerJoined: false,
  partnerName: '',
  label: '',
  error: '',
  lastSyncAt: null,
}));

const setStatus = (patch: Partial<PhotoSyncStatus>) => usePhotoSyncStatus.setState(patch);

function backendFor(client: NonNullable<typeof supabase>): PhotoBackend {
  const photos = client.from.bind(client);
  return {
    async list() {
      const rows: RemotePhoto[] = [];
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await photos('photos')
          .select('id, path, caption, date_id, width, height, by, created_at')
          .order('created_at')
          .order('id')
          .range(from, from + PAGE - 1);
        if (error) throw error;
        for (const r of data) {
          rows.push({ id: r.id, path: r.path, caption: r.caption, dateId: r.date_id, width: r.width, height: r.height, by: r.by, createdAt: r.created_at });
        }
        if (data.length < PAGE) return rows;
      }
    },
    async upsert(row) {
      const { error } = await photos('photos').upsert(
        { id: row.id, path: row.path, caption: row.caption, date_id: row.dateId, width: row.width, height: row.height, by: row.by, created_at: row.createdAt },
        { onConflict: 'id' },
      );
      if (error) throw error;
    },
    async updateCaption(id, caption, dateId) {
      const { error } = await photos('photos').update({ caption, date_id: dateId }).eq('id', id);
      if (error) throw error;
    },
    async remove(items) {
      const { error } = await photos('photos').delete().in('id', items.map((i) => i.id));
      if (error) throw error;
      const paths = items.flatMap((i) => (i.path ? [i.path] : []));
      if (paths.length > 0) {
        const removed = await client.storage.from(BUCKET).remove(paths);
        if (removed.error) throw removed.error;
      }
    },
    async upload(path, bytes, contentType) {
      const { error } = await client.storage.from(BUCKET).upload(path, bytes, { contentType, upsert: true });
      if (error) throw error;
    },
  };
}

function deviceFor(client: NonNullable<typeof supabase>): PhotoDevice {
  return {
    async read(uri) {
      if (Platform.OS === 'web') return (await fetch(uri)).arrayBuffer();
      return new File(uri).arrayBuffer();
    },
    async receive(remote) {
      const web = Platform.OS === 'web';
      const { data, error } = await client.storage.from(BUCKET).createSignedUrl(remote.path, web ? WEB_URL_SECONDS : 120);
      if (error) throw error;
      if (web) return data.signedUrl;
      const dir = new Directory(Paths.document, 'photos');
      if (!dir.exists) dir.create({ intermediates: true });
      const { ext } = imageKind(remote.path);
      const file = await File.downloadFileAsync(data.signedUrl, new File(dir, `${remote.id}.${ext}`), { idempotent: true });
      return file.uri;
    },
  };
}

const storeAccess: PhotoStoreAccess = {
  get: () => {
    const { photos, photoTombstones } = useStore.getState();
    return { photos, tombstones: photoTombstones };
  },
  apply: (change) => useStore.getState().applyPhotoSync(change),
};

/** Fotos que fallaron en esta sesión: no se reintentan hasta reiniciar la app. */
const failedThisSession = new Set<string>();
let running = false;
let again = false;
let retryTimer: ReturnType<typeof setTimeout> | undefined;

async function once() {
  if (!supabase) return setStatus({ phase: 'off', paired: false });
  const account = await loadAccount();
  if (account.status !== 'paired') return setStatus({ phase: 'off', paired: false, partnerJoined: false });

  const { couple, me, coupleId, partnerJoined } = account.space;
  const partnerName = me === 'a' ? couple.nameB : couple.nameA;
  setStatus({ phase: 'syncing', paired: true, partnerJoined, partnerName, label: 'Sincronizando…', error: '' });

  const result = await syncPhotos({
    coupleId,
    me,
    backend: backendFor(supabase),
    device: deviceFor(supabase),
    store: storeAccess,
    skip: failedThisSession,
    onProgress: ({ phase, done, total }) => {
      if (total === 0) return;
      const n = Math.min(done + 1, total);
      setStatus({ label: phase === 'upload' ? `Subiendo ${n} de ${total}…` : `Descargando ${n} de ${total}…` });
    },
  });

  if (result.fromPartner > 0) {
    showToast(result.fromPartner === 1 ? `${partnerName} sumó una foto` : `${partnerName} sumó ${result.fromPartner} fotos`);
  }
  if (result.failed.length > 0) {
    setStatus({
      phase: 'error',
      error: `${result.failed.length === 1 ? 'Una foto no se pudo' : `${result.failed.length} fotos no se pudieron`} sincronizar. Revisá que no pesen más de 10 MB.`,
      lastSyncAt: Date.now(),
    });
  } else {
    setStatus({ phase: 'idle', label: '', lastSyncAt: Date.now() });
  }
}

/** Pide una sincronización. Si ya hay una en curso, se repite apenas termine. */
export function requestPhotoSync() {
  if (running) {
    again = true;
    return;
  }
  running = true;
  void (async () => {
    clearTimeout(retryTimer);
    try {
      do {
        again = false;
        await once();
      } while (again);
    } catch {
      setStatus({ phase: 'error', error: 'No pudimos sincronizar las fotos. Se reintenta solo.' });
      retryTimer = setTimeout(requestPhotoSync, RETRY_MS);
    } finally {
      running = false;
    }
  })();
}

/** Lo que cambia cuando hay algo pendiente de subir o borrar; vacío = todo al día. */
export function pendingSignature(): string {
  const { photos, photoTombstones } = useStore.getState();
  const unsynced = photos.filter((p) => !p.coupleId || p.captionDirty).map((p) => `${p.id}${p.captionDirty ? '*' : ''}`);
  return [...unsynced, ...photoTombstones.map((t) => `x${t.id}`)].join(',');
}
