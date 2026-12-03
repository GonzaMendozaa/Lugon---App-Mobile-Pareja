import { describe, expect, it } from 'vitest';

import { type Note } from '../store/store';
import { addTag, allTags, filterNotes, isEmptyNote, normalizeTag, splitNotes } from './notes';

const note = (patch: Partial<Note>): Note => ({
  id: 'x',
  title: '',
  body: '',
  items: [],
  tags: [],
  tint: null,
  pinned: false,
  updatedAt: '2026-01-01T00:00:00.000Z',
  by: 'a',
  ...patch,
});

describe('etiquetas', () => {
  it('normaliza numeral, espacios y mayúsculas', () => {
    expect(normalizeTag('#  Viajes   Lindos ')).toBe('viajes lindos');
    expect(normalizeTag('  # ')).toBe('');
  });

  it('no agrega vacías ni repetidas (aunque cambien los acentos)', () => {
    expect(addTag(['café'], 'Cafe')).toEqual(['café']);
    expect(addTag(['café'], '   ')).toEqual(['café']);
    expect(addTag(['café'], 'Casa')).toEqual(['café', 'casa']);
  });

  it('junta las etiquetas en uso sin repetir', () => {
    expect(allTags([note({ tags: ['viaje', 'casa'] }), note({ tags: ['casa'] })])).toEqual(['casa', 'viaje']);
  });
});

describe('isEmptyNote', () => {
  it('considera vacía una nota solo con espacios e ítems en blanco', () => {
    expect(isEmptyNote(note({ title: ' ', body: '\n', items: [{ id: '1', text: ' ', done: true }] }))).toBe(true);
    expect(isEmptyNote(note({ items: [{ id: '1', text: 'pan', done: false }] }))).toBe(false);
  });
});

describe('filterNotes', () => {
  const notes = [
    note({ id: '1', title: 'Café favorito', tags: ['lugares'] }),
    note({ id: '2', body: 'Comprar entradas', tags: ['planes'] }),
    note({ id: '3', title: 'Súper', items: [{ id: 'i', text: 'Leche y café', done: false }] }),
  ];
  const ids = (list: Note[]) => list.map((n) => n.id);

  it('busca sin acentos en título, cuerpo y lista', () => {
    expect(ids(filterNotes(notes, 'cafe', null))).toEqual(['1', '3']);
    expect(ids(filterNotes(notes, 'ENTRADAS', null))).toEqual(['2']);
  });

  it('exige todas las palabras y también busca en etiquetas', () => {
    expect(ids(filterNotes(notes, 'leche super', null))).toEqual(['3']);
    expect(ids(filterNotes(notes, 'lugares', null))).toEqual(['1']);
    expect(ids(filterNotes(notes, 'leche entradas', null))).toEqual([]);
  });

  it('combina etiqueta y texto', () => {
    expect(ids(filterNotes(notes, '', 'planes'))).toEqual(['2']);
    expect(ids(filterNotes(notes, 'cafe', 'planes'))).toEqual([]);
  });
});

describe('splitNotes', () => {
  it('separa fijadas y ordena por última edición', () => {
    const { pinned, others } = splitNotes([
      note({ id: 'vieja', updatedAt: '2026-01-01T00:00:00.000Z' }),
      note({ id: 'fija', pinned: true }),
      note({ id: 'nueva', updatedAt: '2026-02-01T00:00:00.000Z' }),
    ]);
    expect(pinned.map((n) => n.id)).toEqual(['fija']);
    expect(others.map((n) => n.id)).toEqual(['nueva', 'vieja']);
  });
});
