import { describe, expect, it } from 'vitest';

import type { Note, NoteSection, Who } from '../store/store';
import { type NoteFields, type NotesBackend, type NotesStoreAccess, type RemoteNote, syncNotesAll } from './notes-sync-core';
import type { Change, Tombstone } from './shared-sync-core';

const COUPLE = 'couple-1';

function apply<T extends { id: string }>(list: T[], c: Change<T>): T[] {
  const gone = new Set(c.remove ?? []);
  const known = new Set(list.map((x) => x.id));
  const next = list.filter((x) => !gone.has(x.id)).map((x) => (c.update?.[x.id] ? { ...x, ...c.update[x.id] } : x));
  for (const item of c.add ?? []) if (!known.has(item.id)) next.push(item);
  return next;
}

function makeCloud() {
  let clock = 0;
  const stamp = () => `2026-01-01T00:00:${String(++clock).padStart(2, '0')}.000Z`;
  const notes = new Map<string, RemoteNote>();
  const sections = new Map<string, { id: string; name: string }>();
  const backend: NotesBackend = {
    async listSections() {
      return [...sections.values()];
    },
    async upsertSection(s) {
      sections.set(s.id, s);
    },
    async removeSections(ids) {
      for (const id of ids) {
        sections.delete(id);
        for (const n of notes.values()) if (n.sectionId === id) notes.set(n.id, { ...n, sectionId: null, updatedAt: stamp() });
      }
    },
    async listNotes() {
      return [...notes.values()];
    },
    async upsertNote(n: NoteFields) {
      if (n.sectionId && !sections.has(n.sectionId)) throw new Error('la sección no existe');
      const updatedAt = stamp();
      notes.set(n.id, { ...n, updatedAt });
      return updatedAt;
    },
    async removeNotes(ids) {
      for (const id of ids) notes.delete(id);
    },
  };
  return { notes, sections, backend };
}

function makePhone(me: Who, cloud: ReturnType<typeof makeCloud>) {
  let state = { notes: [] as Note[], noteTombstones: [] as Tombstone[], noteSections: [] as NoteSection[], sectionTombstones: [] as Tombstone[] };
  const store: NotesStoreAccess = {
    get: () => state,
    applyNotes(c) {
      state = { ...state, notes: apply(state.notes, c), noteTombstones: state.noteTombstones.filter((t) => !(c.dropTombstones ?? []).includes(t.id)) };
    },
    applySections(c) {
      const gone = new Set(c.remove ?? []);
      state = {
        ...state,
        noteSections: apply(state.noteSections, c),
        notes: state.notes.map((n) => (n.sectionId && gone.has(n.sectionId) ? { ...n, sectionId: null } : n)),
        sectionTombstones: state.sectionTombstones.filter((t) => !(c.dropTombstones ?? []).includes(t.id)),
      };
    },
  };
  const blank = (id: string, title: string, sectionId: string | null = null): Note => ({
    id, title, body: '', items: [], tags: [], tint: null, pinned: false, sectionId, updatedAt: 'local', by: me, editedBy: me,
  });
  return {
    sync: () => syncNotesAll({ coupleId: COUPLE, backend: cloud.backend, store }),
    get state() {
      return state;
    },
    write(id: string, title: string, sectionId: string | null = null) {
      const before = state.notes.find((n) => n.id === id);
      const note: Note = { ...(before ?? blank(id, title, sectionId)), title, sectionId, editedBy: me, dirty: before?.coupleId ? true : undefined };
      state = { ...state, notes: before ? state.notes.map((n) => (n.id === id ? note : n)) : [note, ...state.notes] };
    },
    delete(id: string) {
      const n = state.notes.find((x) => x.id === id)!;
      state = { ...state, notes: state.notes.filter((x) => x.id !== id), noteTombstones: [...state.noteTombstones, { id, coupleId: n.coupleId ?? null }] };
    },
    addSection(id: string, name: string) {
      state = { ...state, noteSections: [...state.noteSections, { id, name }] };
    },
    note: (id: string) => state.notes.find((n) => n.id === id),
  };
}

describe('notas entre dos teléfonos', () => {
  it('la nota de uno aparece en el otro con quién la tocó', async () => {
    const cloud = makeCloud();
    const ana = makePhone('a', cloud);
    const beto = makePhone('b', cloud);
    ana.write('n1', 'Lista del súper');
    await ana.sync();
    const result = await beto.sync();
    expect(result.fromPartner).toBe(1);
    expect(beto.note('n1')).toMatchObject({ title: 'Lista del súper', by: 'a', editedBy: 'a', coupleId: COUPLE });
  });

  it('lo último que toca cada uno viaja, y no se repite', async () => {
    const cloud = makeCloud();
    const ana = makePhone('a', cloud);
    const beto = makePhone('b', cloud);
    ana.write('n1', 'Viaje');
    await ana.sync();
    await beto.sync();
    beto.write('n1', 'Viaje a Mendoza');
    await beto.sync();
    await ana.sync();
    expect(ana.note('n1')).toMatchObject({ title: 'Viaje a Mendoza', editedBy: 'b' });
    expect(ana.note('n1')?.dirty).toBeFalsy();
    await ana.sync();
    expect(cloud.notes.get('n1')?.title).toBe('Viaje a Mendoza');
  });

  it('las secciones viajan antes que las notas que las usan', async () => {
    const cloud = makeCloud();
    const ana = makePhone('a', cloud);
    const beto = makePhone('b', cloud);
    ana.addSection('s1', 'Viajes');
    ana.write('n1', 'Ideas', 's1');
    expect((await ana.sync()).failed).toBe(0);
    await beto.sync();
    expect(beto.state.noteSections.map((s) => s.name)).toEqual(['Viajes']);
    expect(beto.note('n1')?.sectionId).toBe('s1');
  });

  it('borrar una nota la borra en el otro', async () => {
    const cloud = makeCloud();
    const ana = makePhone('a', cloud);
    const beto = makePhone('b', cloud);
    ana.write('n1', 'Borrar');
    await ana.sync();
    await beto.sync();
    ana.delete('n1');
    await ana.sync();
    await beto.sync();
    expect(beto.state.notes).toEqual([]);
    expect(cloud.notes.size).toBe(0);
  });
});
