/**
 * Sincronización de citas y puntajes con Supabase: une el motor (shared-sync-core)
 * con las tablas `dates` y `date_reviews` y con el estado del teléfono.
 */
import { showToast } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { useStore } from '@/store/store';

import { loadAccount } from './account';
import { type SharedBackend, type SharedStoreAccess, syncShared } from './shared-sync-core';

const PAGE = 1000;
const RETRY_MS = 45_000;

type Client = NonNullable<typeof supabase>;

const iso = (value: string) => new Date(value).toISOString();

async function listAll<T>(fetchPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await fetchPage(from, from + PAGE - 1);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) return rows;
  }
}

function backendFor(client: Client): SharedBackend {
  return {
    async listDates() {
      const rows = await listAll((from, to) =>
        client
          .from('dates')
          .select('id, title, starts_at, place_name, address, lat, lng, note, tint, by, cover, updated_at')
          .order('starts_at')
          .order('id')
          .range(from, to),
      );
      return rows.map((r) => ({
        id: r.id,
        title: r.title,
        when: iso(r.starts_at),
        placeName: r.place_name,
        address: r.address,
        lat: r.lat ?? undefined,
        lng: r.lng ?? undefined,
        note: r.note,
        tint: r.tint as never,
        by: r.by as never,
        cover: r.cover || undefined,
        updatedAt: iso(r.updated_at),
      }));
    },
    async upsertDate(d) {
      const { data, error } = await client
        .from('dates')
        .upsert(
          {
            id: d.id,
            title: d.title,
            starts_at: d.when,
            place_name: d.placeName,
            address: d.address,
            lat: d.lat ?? null,
            lng: d.lng ?? null,
            note: d.note,
            tint: d.tint,
            by: d.by,
            cover: d.cover ?? '',
          },
          { onConflict: 'id' },
        )
        .select('updated_at')
        .single();
      if (error) throw error;
      return iso(data.updated_at);
    },
    async removeDates(ids) {
      const { error } = await client.from('dates').delete().in('id', ids);
      if (error) throw error;
    },
    async listReviews() {
      const rows = await listAll((from, to) =>
        client.from('date_reviews').select('id, date_id, who, target, score, text, updated_at').order('id').range(from, to),
      );
      return rows.map((r) => ({
        id: r.id,
        dateId: r.date_id,
        who: r.who as never,
        target: r.target as never,
        score: r.score,
        text: r.text,
        updatedAt: iso(r.updated_at),
      }));
    },
    async upsertReview(r) {
      const { data, error } = await client
        .from('date_reviews')
        .upsert(
          { id: r.id, date_id: r.dateId, who: r.who, target: r.target, score: r.score, text: r.text, updated_at: new Date().toISOString() },
          { onConflict: 'id' },
        )
        .select('updated_at')
        .single();
      if (error) throw error;
      return iso(data.updated_at);
    },
    async removeReviews(ids) {
      const { error } = await client.from('date_reviews').delete().in('id', ids);
      if (error) throw error;
    },
  };
}

const storeAccess: SharedStoreAccess = {
  get: () => {
    const { dates, dateTombstones, reviews, reviewTombstones } = useStore.getState();
    return { dates, dateTombstones, reviews, reviewTombstones };
  },
  applyDates: (change) => useStore.getState().applyDateSync(change),
  applyReviews: (change) => useStore.getState().applyReviewSync(change),
};

let running = false;
let again = false;
let retryTimer: ReturnType<typeof setTimeout> | undefined;

async function once() {
  if (!supabase) return;
  const account = await loadAccount();
  if (account.status !== 'paired') return;
  const { couple, me, coupleId } = account.space;
  const partnerName = me === 'a' ? couple.nameB : couple.nameA;

  const result = await syncShared({ coupleId, me, backend: backendFor(supabase), store: storeAccess });

  if (result.datesDown > 0) {
    showToast(result.datesDown === 1 ? `${partnerName} planeó una cita` : `${partnerName} planeó ${result.datesDown} citas`);
  } else if (result.reviewsFromPartner > 0) {
    showToast(`${partnerName} puntuó una cita`);
  }
  if (result.failed > 0) throw new Error('algunas citas o puntajes no se subieron');
}

/** Pide una sincronización de citas y puntajes. Si ya hay una en curso, se repite apenas termine. */
export function requestSharedSync() {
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
      retryTimer = setTimeout(requestSharedSync, RETRY_MS);
    } finally {
      running = false;
    }
  })();
}

/** Lo que cambia cuando hay algo pendiente de subir o borrar; vacío = todo al día. */
export function sharedPendingSignature(): string {
  const { dates, dateTombstones, reviews, reviewTombstones } = useStore.getState();
  return [
    ...dates.filter((d) => !d.coupleId || d.dirty).map((d) => `d${d.id}`),
    ...dateTombstones.map((t) => `xd${t.id}`),
    ...reviews.filter((r) => !r.coupleId || r.dirty).map((r) => `r${r.id}${r.updatedAt}`),
    ...reviewTombstones.map((t) => `xr${t.id}`),
  ].join(',');
}
