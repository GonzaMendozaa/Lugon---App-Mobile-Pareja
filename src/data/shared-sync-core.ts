/**
 * Sincronización de citas y puntajes. Igual que con las fotos, el motor no conoce
 * Supabase ni el teléfono: recibe un `backend` y un `store`, y se prueba con dos teléfonos falsos.
 *
 * Citas: las puede editar cualquiera de los dos; gana el cambio más reciente según el reloj del servidor.
 * Puntajes: cada persona escribe solo los suyos; los de la pareja se copian tal cual están en la nube.
 */
import type { DatePlan, Review, Who } from '../store/store';

export interface Tombstone {
  id: string;
  coupleId: string | null;
}

export interface Change<T> {
  remove?: string[];
  update?: Record<string, Partial<T>>;
  add?: T[];
  dropTombstones?: string[];
}

/** Los campos de una cita que viajan a la nube. */
export type DateFields = Pick<DatePlan, 'id' | 'title' | 'when' | 'placeName' | 'address' | 'lat' | 'lng' | 'note' | 'tint' | 'by' | 'cover'>;
export type RemoteDate = DateFields & { updatedAt: string };
export type RemoteReview = Pick<Review, 'id' | 'dateId' | 'who' | 'target' | 'score' | 'text' | 'updatedAt'>;

export interface SharedBackend {
  listDates(): Promise<RemoteDate[]>;
  /** Devuelve la hora del servidor con la que quedó guardada */
  upsertDate(date: DateFields): Promise<string>;
  removeDates(ids: string[]): Promise<void>;
  listReviews(): Promise<RemoteReview[]>;
  upsertReview(review: Pick<Review, 'id' | 'dateId' | 'who' | 'target' | 'score' | 'text'>): Promise<string>;
  removeReviews(ids: string[]): Promise<void>;
}

export interface SharedStoreAccess {
  get(): { dates: DatePlan[]; dateTombstones: Tombstone[]; reviews: Review[]; reviewTombstones: Tombstone[] };
  applyDates(change: Change<DatePlan>): void;
  applyReviews(change: Change<Review>): void;
}

const mine = (t: Tombstone, coupleId: string) => t.coupleId === coupleId || t.coupleId === null;

/** Lo que se compara para saber si una cita cambió mientras se subía. */
const dateKey = (d: DateFields) =>
  JSON.stringify([d.title, d.when, d.placeName, d.address, d.lat ?? null, d.lng ?? null, d.note, d.tint, d.cover ?? '']);

const dateFields = (d: DatePlan): DateFields => ({
  id: d.id,
  title: d.title,
  when: d.when,
  placeName: d.placeName,
  address: d.address,
  lat: d.lat,
  lng: d.lng,
  note: d.note,
  tint: d.tint,
  by: d.by,
  cover: d.cover,
});

export interface SharedResult {
  datesUp: number;
  datesDown: number;
  reviewsFromPartner: number;
  failed: number;
}

export async function syncDates(input: { coupleId: string; backend: SharedBackend; store: SharedStoreAccess }): Promise<{ up: number; down: number; failed: number }> {
  const { coupleId, backend, store } = input;
  const remote = await backend.listDates();
  const remoteById = new Map(remote.map((r) => [r.id, r]));
  const start = store.get();
  const tombstones = start.dateTombstones.filter((t) => mine(t, coupleId));
  const dead = new Set(tombstones.map((t) => t.id));
  const result = { up: 0, down: 0, failed: 0 };

  const update: Record<string, Partial<DatePlan>> = {};
  const remove: string[] = [];
  const toSend: DatePlan[] = [];
  const localIds = new Set(start.dates.map((d) => d.id));

  for (const date of start.dates) {
    if (date.coupleId && date.coupleId !== coupleId) continue;
    const cloud = remoteById.get(date.id);
    if (!date.coupleId) {
      if (cloud) update[date.id] = { coupleId, syncedAt: cloud.updatedAt }; // subida a medias que sí llegó
      else toSend.push(date);
    } else if (!cloud) {
      remove.push(date.id); // la borró la pareja
    } else if (date.dirty) {
      toSend.push(date);
    } else if (cloud.updatedAt > (date.syncedAt ?? '')) {
      const { id: _id, updatedAt, ...fields } = cloud;
      update[date.id] = { ...fields, syncedAt: updatedAt };
    }
  }

  const add: DatePlan[] = remote
    .filter((r) => !localIds.has(r.id) && !dead.has(r.id))
    .map(({ updatedAt, ...fields }) => ({ ...fields, coupleId, syncedAt: updatedAt }));
  result.down = add.length;

  store.applyDates({ remove, update, add });

  if (tombstones.length > 0) {
    await backend.removeDates(tombstones.map((t) => t.id));
    store.applyDates({ dropTombstones: tombstones.map((t) => t.id) });
  }

  for (const date of toSend) {
    try {
      const sent = dateFields(date);
      const syncedAt = await backend.upsertDate(sent);
      const now = store.get().dates.find((d) => d.id === date.id);
      // Si se tocó mientras se subía, sigue pendiente.
      const unchanged = !!now && dateKey(dateFields(now)) === dateKey(sent);
      if (now) store.applyDates({ update: { [date.id]: { coupleId, syncedAt, dirty: unchanged ? false : true } } });
      result.up += 1;
    } catch {
      result.failed += 1;
    }
  }
  return result;
}

export async function syncReviews(input: { coupleId: string; me: Who; backend: SharedBackend; store: SharedStoreAccess }): Promise<{ fromPartner: number; failed: number }> {
  const { coupleId, me, backend, store } = input;
  const remote = await backend.listReviews();
  const remoteById = new Map(remote.map((r) => [r.id, r]));
  const start = store.get();
  const tombstones = start.reviewTombstones.filter((t) => mine(t, coupleId));
  const dead = new Set(tombstones.map((t) => t.id));
  const syncedDates = new Set(start.dates.filter((d) => d.coupleId === coupleId).map((d) => d.id));
  const result = { fromPartner: 0, failed: 0 };

  if (tombstones.length > 0) {
    await backend.removeReviews(tombstones.map((t) => t.id));
    store.applyReviews({ dropTombstones: tombstones.map((t) => t.id) });
  }

  const update: Record<string, Partial<Review>> = {};
  const remove: string[] = [];
  const add: Review[] = [];
  const toSend: Review[] = [];
  const localById = new Map(start.reviews.map((r) => [r.id, r]));

  for (const review of start.reviews) {
    if (review.who === me) {
      if (!review.coupleId || review.dirty) {
        if (syncedDates.has(review.dateId)) toSend.push(review);
      } else if (!remoteById.has(review.id)) {
        remove.push(review.id); // quedó sin efecto en la nube (por ejemplo, se borró la cita)
      }
    } else if (!remoteById.has(review.id)) {
      remove.push(review.id); // la pareja quitó su puntaje
    }
  }

  for (const cloud of remote) {
    if (dead.has(cloud.id) || !syncedDates.has(cloud.dateId)) continue;
    const local = localById.get(cloud.id);
    if (cloud.who === me) {
      if (!local) add.push({ ...cloud, coupleId }); // reinstalaron la app: recupera sus propios puntajes
    } else if (!local) {
      add.push({ ...cloud, coupleId });
      result.fromPartner += 1;
    } else if (local.updatedAt !== cloud.updatedAt) {
      update[cloud.id] = { score: cloud.score, text: cloud.text, updatedAt: cloud.updatedAt };
      result.fromPartner += 1;
    }
  }
  store.applyReviews({ remove, update, add });

  for (const review of toSend) {
    try {
      const updatedAt = await backend.upsertReview({ id: review.id, dateId: review.dateId, who: review.who, target: review.target, score: review.score, text: review.text });
      const now = store.get().reviews.find((r) => r.id === review.id);
      const unchanged = !!now && now.score === review.score && now.text === review.text;
      if (now) store.applyReviews({ update: { [review.id]: { coupleId, dirty: unchanged ? false : true, updatedAt: unchanged ? updatedAt : now.updatedAt } } });
    } catch {
      result.failed += 1;
    }
  }
  return result;
}

/** Citas primero (los puntajes dependen de ellas) y después los puntajes. */
export async function syncShared(input: { coupleId: string; me: Who; backend: SharedBackend; store: SharedStoreAccess }): Promise<SharedResult> {
  const dates = await syncDates(input);
  const reviews = await syncReviews(input);
  return { datesUp: dates.up, datesDown: dates.down, reviewsFromPartner: reviews.fromPartner, failed: dates.failed + reviews.failed };
}
