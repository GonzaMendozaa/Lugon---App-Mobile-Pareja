/**
 * Sincronización de citas y puntajes con Supabase: une el motor (shared-sync-core)
 * con las tablas `dates` y `date_reviews` y con el estado del teléfono.
 */
import { showToast } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { useStore } from '@/store/store';

import { loadAccount } from './account';
import { syncSongsAndReminders } from './records-sync';
import { type NotesBackend, type NotesStoreAccess, syncNotesAll } from './notes-sync-core';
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

function notesBackendFor(client: Client): NotesBackend {
  return {
    async listSections() {
      const rows = await listAll((from, to) => client.from('note_sections').select('id, name').order('id').range(from, to));
      return rows.map((r) => ({ id: r.id, name: r.name }));
    },
    async upsertSection(s) {
      const { error } = await client.from('note_sections').upsert({ id: s.id, name: s.name }, { onConflict: 'id' });
      if (error) throw error;
    },
    async removeSections(ids) {
      const { error } = await client.from('note_sections').delete().in('id', ids);
      if (error) throw error;
    },
    async listNotes() {
      const rows = await listAll((from, to) =>
        client
          .from('notes')
          .select('id, title, body, items, tags, tint, pinned, section_id, by, edited_by, updated_at')
          .order('id')
          .range(from, to),
      );
      return rows.map((r) => ({
        id: r.id,
        title: r.title,
        body: r.body,
        items: (r.items ?? []) as never,
        tags: r.tags ?? [],
        tint: (r.tint ?? null) as never,
        pinned: r.pinned,
        sectionId: r.section_id,
        by: r.by as never,
        editedBy: (r.edited_by ?? r.by) as never,
        updatedAt: iso(r.updated_at),
      }));
    },
    async upsertNote(n) {
      const { data, error } = await client
        .from('notes')
        .upsert(
          {
            id: n.id,
            title: n.title,
            body: n.body,
            items: n.items,
            tags: n.tags,
            tint: n.tint,
            pinned: n.pinned,
            section_id: n.sectionId ?? null,
            by: n.by,
            edited_by: n.editedBy ?? n.by,
          },
          { onConflict: 'id' },
        )
        .select('updated_at')
        .single();
      if (error) throw error;
      return iso(data.updated_at);
    },
    async removeNotes(ids) {
      const { error } = await client.from('notes').delete().in('id', ids);
      if (error) throw error;
    },
  };
}

const notesStoreAccess: NotesStoreAccess = {
  get: () => {
    const { notes, noteTombstones, noteSections, sectionTombstones } = useStore.getState();
    return { notes, noteTombstones, noteSections, sectionTombstones };
  },
  applyNotes: (change) => useStore.getState().applyNoteSync(change),
  applySections: (change) => useStore.getState().applySectionSync(change),
};

const storeAccess: SharedStoreAccess = {
  get: () => {
    const { dates, dateTombstones, reviews, reviewTombstones } = useStore.getState();
    return { dates, dateTombstones, reviews, reviewTombstones };
  },
  applyDates: (change) => useStore.getState().applyDateSync(change),
  applyReviews: (change) => useStore.getState().applyReviewSync(change),
};

let current: Promise<void> | null = null;
let again = false;
let retryTimer: ReturnType<typeof setTimeout> | undefined;

async function once() {
  if (!supabase) return;
  const account = await loadAccount();
  if (account.status !== 'paired') return;
  const { couple, me, coupleId } = account.space;
  const partnerName = me === 'a' ? couple.nameB : couple.nameA;
  // Si cambiaron los nombres o la fecha (por ejemplo, se sumó la pareja), se ven sin reingresar.
  useStore.setState({ couple, me });

  const result = await syncShared({ coupleId, me, backend: backendFor(supabase), store: storeAccess });

  const notes = await syncNotesAll({ coupleId, backend: notesBackendFor(supabase), store: notesStoreAccess });

  const lists = await syncSongsAndReminders(supabase, coupleId);

  if (result.datesDown > 0) {
    showToast(result.datesDown === 1 ? `${partnerName} planeó una cita` : `${partnerName} planeó ${result.datesDown} citas`);
  } else if (result.reviewsFromPartner > 0) {
    showToast(`${partnerName} puntuó una cita`);
  }
  else if (notes.fromPartner > 0) {
    showToast(notes.fromPartner === 1 ? `${partnerName} tocó una nota` : `${partnerName} tocó ${notes.fromPartner} notas`);
  }
  else if (lists.reminders > 0) {
    showToast(`${partnerName} sumó un recordatorio`);
  } else if (lists.songs > 0) {
    showToast(`${partnerName} sumó una canción`);
  }
  if (result.failed + notes.failed + lists.failed > 0) throw new Error('algunas cosas no se subieron');
}

/**
 * Sincroniza y avisa cuando termina; falla si algo no se pudo (y lo reintenta solo más tarde).
 * Si ya hay una en curso, se suma a ella y se repite apenas termine la vuelta actual.
 */
export function syncSharedNow(): Promise<void> {
  if (current) {
    again = true;
    return current;
  }
  clearTimeout(retryTimer);
  current = (async () => {
    try {
      do {
        again = false;
        await once();
      } while (again);
    } catch (e) {
      retryTimer = setTimeout(requestSharedSync, RETRY_MS);
      throw e;
    } finally {
      current = null;
    }
  })();
  return current;
}

/** Pide una sincronización sin esperar el resultado. */
export function requestSharedSync() {
  void syncSharedNow().catch(() => {});
}

/** Lo que cambia cuando hay algo pendiente de subir o borrar; vacío = todo al día. */
export function sharedPendingSignature(): string {
  const { dates, dateTombstones, reviews, reviewTombstones, notes, noteTombstones, noteSections: sections, sectionTombstones, songs, songTombstones, reminders, reminderTombstones } =
    useStore.getState();
  return [
    ...dates.filter((d) => !d.coupleId || d.dirty).map((d) => `d${d.id}`),
    ...dateTombstones.map((t) => `xd${t.id}`),
    ...reviews.filter((r) => !r.coupleId || r.dirty).map((r) => `r${r.id}${r.updatedAt}`),
    ...reviewTombstones.map((t) => `xr${t.id}`),
    ...notes.filter((n) => !n.coupleId || n.dirty).map((n) => `n${n.id}${n.updatedAt}`),
    ...noteTombstones.map((t) => `xn${t.id}`),
    ...sections.filter((s) => !s.coupleId || s.dirty).map((s) => `s${s.id}${s.name}`),
    ...sectionTombstones.map((t) => `xs${t.id}`),
    ...songs.filter((s) => !s.coupleId || s.dirty).map((s) => `m${s.id}`),
    ...songTombstones.map((t) => `xm${t.id}`),
    ...reminders.filter((r) => !r.coupleId || r.dirty).map((r) => `a${r.id}${r.title}${r.when}${r.done}`),
    ...reminderTombstones.map((t) => `xa${t.id}`),
  ].join(',');
}
