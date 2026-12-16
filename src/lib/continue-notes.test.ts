import { describe, expect, it } from 'vitest';

import { checklistProgress, lastNotesBy, noteLabel, timeAgo } from './continue-notes';

const note = (id: string, updatedAt: string, by: 'a' | 'b', editedBy?: 'a' | 'b', title = id) => ({ id, title, body: '', items: [], updatedAt, by, editedBy });

describe('lastNotesBy', () => {
  const notes = [note('1', '2026-01-03', 'a'), note('2', '2026-01-05', 'a', 'b'), note('3', '2026-01-04', 'b'), note('4', '2026-01-01', 'a')];
  it('usa quien la tocó por última vez, o su autor si no hay dato', () => {
    expect(lastNotesBy(notes, 'a').map((n) => n.id)).toEqual(['1', '4']);
    expect(lastNotesBy(notes, 'b').map((n) => n.id)).toEqual(['2', '3']);
  });
  it('respeta el máximo y salta las notas vacías', () => {
    expect(lastNotesBy(notes, 'a', 1)).toHaveLength(1);
    expect(lastNotesBy([note('v', '2026-01-09', 'a', 'a', '')], 'a')).toEqual([]);
  });
});

describe('noteLabel y checklistProgress', () => {
  it('cae a la primera línea del texto', () => {
    expect(noteLabel({ title: ' ', body: '\nCompras\nleche' })).toBe('Compras');
    expect(noteLabel({ title: '', body: '' })).toBe('Lista sin título');
  });
  it('cuenta los ítems hechos', () => {
    expect(checklistProgress({ items: [{ done: true }, { done: false }, { done: false }] })).toBe('1 de 3');
    expect(checklistProgress({ items: [] })).toBeNull();
  });
});

describe('timeAgo', () => {
  const now = new Date(2026, 0, 10, 15, 0).getTime();
  it('describe lo reciente en minutos y horas', () => {
    expect(timeAgo(new Date(2026, 0, 10, 14, 58).toISOString(), now)).toBe('hace 2 min');
    expect(timeAgo(new Date(2026, 0, 10, 12, 0).toISOString(), now)).toBe('hace 3 h');
  });
  it('luego ayer, días y fecha', () => {
    expect(timeAgo(new Date(2026, 0, 9, 10, 0).toISOString(), now)).toBe('ayer');
    expect(timeAgo(new Date(2026, 0, 7, 9, 0).toISOString(), now)).toBe('hace 3 días');
    expect(timeAgo(new Date(2025, 11, 20, 9, 0).toISOString(), now)).toBe('el 20/12');
  });
});
