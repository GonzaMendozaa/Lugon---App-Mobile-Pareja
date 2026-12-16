/**
 * Sincronización de notas y secciones entre los dos teléfonos. Mismo esquema que las citas:
 * el motor no conoce Supabase ni el teléfono, y gana el cambio más reciente según el reloj del servidor.
 * Las secciones se sincronizan primero porque las notas dependen de ellas.
 */
import type { Note, NoteSection } from '../store/store';
import type { Change, Tombstone } from './shared-sync-core';

export type NoteFields = Pick<Note, 'id' | 'title' | 'body' | 'items' | 'tags' | 'tint' | 'pinned' | 'sectionId' | 'by' | 'editedBy'>;
export type RemoteNote = NoteFields & { updatedAt: string };
export type SectionFields = Pick<NoteSection, 'id' | 'name'>;

export interface NotesBackend {
  listSections(): Promise<SectionFields[]>;
  upsertSection(section: SectionFields): Promise<void>;
  removeSections(ids: string[]): Promise<void>;
  listNotes(): Promise<RemoteNote[]>;
  /** Devuelve la hora del servidor con la que quedó guardada */
  upsertNote(note: NoteFields): Promise<string>;
  removeNotes(ids: string[]): Promise<void>;
}

export interface NotesStoreAccess {
  get(): { notes: Note[]; noteTombstones: Tombstone[]; noteSections: NoteSection[]; sectionTombstones: Tombstone[] };
  applyNotes(change: Change<Note>): void;
  applySections(change: Change<NoteSection>): void;
}

const mine = (t: Tombstone, coupleId: string) => t.coupleId === coupleId || t.coupleId === null;

const noteFields = (n: Note): NoteFields => ({
  id: n.id,
  title: n.title,
  body: n.body,
  items: n.items,
  tags: n.tags,
  tint: n.tint,
  pinned: n.pinned,
  sectionId: n.sectionId ?? null,
  by: n.by,
  editedBy: n.editedBy ?? n.by,
});

/** Lo que se compara para saber si una nota cambió mientras se subía. */
const noteKey = (n: NoteFields) => JSON.stringify([n.title, n.body, n.items, n.tags, n.tint, n.pinned, n.sectionId ?? null]);

export async function syncSections(input: { coupleId: string; backend: NotesBackend; store: NotesStoreAccess }) {
  const { coupleId, backend, store } = input;
  const remote = await backend.listSections();
  const remoteById = new Map(remote.map((r) => [r.id, r]));
  const start = store.get();
  const tombstones = start.sectionTombstones.filter((t) => mine(t, coupleId));
  const dead = new Set(tombstones.map((t) => t.id));
  const localIds = new Set(start.noteSections.map((s) => s.id));

  const update: Record<string, Partial<NoteSection>> = {};
  const remove: string[] = [];
  const toSend: NoteSection[] = [];

  for (const section of start.noteSections) {
    if (section.coupleId && section.coupleId !== coupleId) continue;
    const cloud = remoteById.get(section.id);
    if (!section.coupleId) {
      if (cloud) update[section.id] = { coupleId, name: cloud.name };
      else toSend.push(section);
    } else if (!cloud) {
      remove.push(section.id); // la borró la pareja
    } else if (section.dirty) {
      toSend.push(section);
    } else if (section.name !== cloud.name) {
      update[section.id] = { name: cloud.name };
    }
  }
  const add: NoteSection[] = remote.filter((r) => !localIds.has(r.id) && !dead.has(r.id)).map((r) => ({ ...r, coupleId }));
  store.applySections({ remove, update, add });

  if (tombstones.length > 0) {
    await backend.removeSections(tombstones.map((t) => t.id));
    store.applySections({ dropTombstones: tombstones.map((t) => t.id) });
  }
  let failed = 0;
  for (const section of toSend) {
    try {
      await backend.upsertSection({ id: section.id, name: section.name });
      const now = store.get().noteSections.find((s) => s.id === section.id);
      if (now) store.applySections({ update: { [section.id]: { coupleId, dirty: now.name === section.name ? false : true } } });
    } catch {
      failed += 1;
    }
  }
  return { failed };
}

export async function syncNotes(input: { coupleId: string; backend: NotesBackend; store: NotesStoreAccess }) {
  const { coupleId, backend, store } = input;
  const remote = await backend.listNotes();
  const remoteById = new Map(remote.map((r) => [r.id, r]));
  const start = store.get();
  const tombstones = start.noteTombstones.filter((t) => mine(t, coupleId));
  const dead = new Set(tombstones.map((t) => t.id));
  const localIds = new Set(start.notes.map((n) => n.id));
  const result = { fromPartner: 0, failed: 0 };

  const update: Record<string, Partial<Note>> = {};
  const remove: string[] = [];
  const toSend: Note[] = [];

  for (const note of start.notes) {
    if (note.coupleId && note.coupleId !== coupleId) continue;
    const cloud = remoteById.get(note.id);
    if (!note.coupleId) {
      if (cloud) update[note.id] = { coupleId, syncedAt: cloud.updatedAt };
      else toSend.push(note);
    } else if (!cloud) {
      remove.push(note.id); // la borró la pareja
    } else if (note.dirty) {
      toSend.push(note);
    } else if (cloud.updatedAt > (note.syncedAt ?? '')) {
      const { id: _id, updatedAt, ...fields } = cloud;
      update[note.id] = { ...fields, updatedAt, syncedAt: updatedAt };
      if (cloud.editedBy !== cloud.by || cloud.by !== note.by) result.fromPartner += 1;
    }
  }

  const add: Note[] = remote
    .filter((r) => !localIds.has(r.id) && !dead.has(r.id))
    .map(({ updatedAt, ...fields }) => ({ ...fields, updatedAt, coupleId, syncedAt: updatedAt }));
  result.fromPartner += add.length;
  store.applyNotes({ remove, update, add });

  if (tombstones.length > 0) {
    await backend.removeNotes(tombstones.map((t) => t.id));
    store.applyNotes({ dropTombstones: tombstones.map((t) => t.id) });
  }

  for (const note of toSend) {
    try {
      const sent = noteFields(note);
      const syncedAt = await backend.upsertNote(sent);
      const now = store.get().notes.find((n) => n.id === note.id);
      const unchanged = !!now && noteKey(noteFields(now)) === noteKey(sent);
      if (now) {
        store.applyNotes({
          update: { [note.id]: { coupleId, syncedAt, dirty: unchanged ? false : true, ...(unchanged ? { updatedAt: syncedAt } : {}) } },
        });
      }
    } catch {
      result.failed += 1;
    }
  }
  return result;
}

export async function syncNotesAll(input: { coupleId: string; backend: NotesBackend; store: NotesStoreAccess }) {
  const sections = await syncSections(input);
  const notes = await syncNotes(input);
  return { fromPartner: notes.fromPartner, failed: sections.failed + notes.failed };
}
