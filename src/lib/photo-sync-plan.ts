/**
 * Decide qué hay que subir, bajar o borrar para que las fotos de los dos queden iguales.
 * Es una función pura: no toca la red ni el dispositivo, por eso se prueba a fondo.
 *
 * Reglas:
 * - Una foto local con `coupleId` ya viajó a ese espacio. Si ya no está en la nube, la borró la pareja.
 * - Una foto local sin `coupleId` nunca se subió (o se interrumpió): se sube.
 * - Al borrar acá una foto se deja una "lápida": así el borrado llega a la nube y la foto no vuelve a bajarse.
 */

export interface LocalPhoto {
  id: string;
  /** Espacio al que ya se subió; ausente si todavía no */
  coupleId?: string;
  caption: string;
  /** Cita vinculada */
  dateId?: string;
  /** El pie o el vínculo se cambió acá y falta subirlo */
  captionDirty?: boolean;
}

export interface RemotePhoto {
  id: string;
  path: string;
  caption: string;
  dateId: string | null;
  width: number | null;
  height: number | null;
  by: 'a' | 'b';
  createdAt: string;
}

export interface Tombstone {
  id: string;
  /** Espacio de la foto borrada; null si todavía no se sabía (se borró antes de terminar de subirse) */
  coupleId: string | null;
}

export interface PhotoSyncPlan {
  upload: string[];
  download: string[];
  /** Se borraron en la nube desde otro teléfono */
  removeLocal: string[];
  /** Quedaron a medio subir pero la nube ya las tiene */
  markSynced: string[];
  deleteRemote: string[];
  pushCaption: string[];
  pullCaption: { id: string; caption: string; dateId: string | null }[];
}

export function planPhotoSync(input: {
  coupleId: string;
  local: LocalPhoto[];
  tombstones: Tombstone[];
  remote: RemotePhoto[];
}): PhotoSyncPlan {
  const { coupleId, local, remote } = input;
  const tombstones = input.tombstones.filter((t) => t.coupleId === coupleId || t.coupleId === null);
  const dead = new Set(tombstones.map((t) => t.id));
  const remoteById = new Map(remote.map((r) => [r.id, r]));
  const localIds = new Set(local.map((p) => p.id));

  const plan: PhotoSyncPlan = {
    upload: [],
    download: [],
    removeLocal: [],
    markSynced: [],
    deleteRemote: tombstones.map((t) => t.id),
    pushCaption: [],
    pullCaption: [],
  };

  for (const photo of local) {
    // De otro espacio: no es de esta pareja, no se toca.
    if (photo.coupleId && photo.coupleId !== coupleId) continue;
    const cloud = remoteById.get(photo.id);

    if (!photo.coupleId) {
      if (cloud) plan.markSynced.push(photo.id);
      else plan.upload.push(photo.id);
      continue;
    }
    if (!cloud) {
      plan.removeLocal.push(photo.id);
      continue;
    }
    const same = photo.caption === cloud.caption && (photo.dateId ?? null) === (cloud.dateId ?? null);
    if (photo.captionDirty) {
      if (!same) plan.pushCaption.push(photo.id);
    } else if (!same) {
      plan.pullCaption.push({ id: photo.id, caption: cloud.caption, dateId: cloud.dateId ?? null });
    }
  }

  for (const cloud of remote) {
    if (!localIds.has(cloud.id) && !dead.has(cloud.id)) plan.download.push(cloud.id);
  }
  return plan;
}

/** Extensión y tipo de archivo de una foto, a partir de su dirección. */
export function imageKind(uri: string): { ext: string; contentType: string } {
  const ext = uri.startsWith('data:')
    ? uri.slice(11, uri.indexOf(';')).toLowerCase().replace('jpeg', 'jpg')
    : uri.split('?')[0].split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'png':
      return { ext: 'png', contentType: 'image/png' };
    case 'webp':
      return { ext: 'webp', contentType: 'image/webp' };
    case 'heic':
      return { ext: 'heic', contentType: 'image/heic' };
    default:
      return { ext: 'jpg', contentType: 'image/jpeg' };
  }
}
