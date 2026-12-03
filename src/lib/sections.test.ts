import { describe, expect, it } from 'vitest';

import { type Note } from '../store/store';
import { findSection, groupBySection, normalizeSectionName } from './sections';

const note = (id: string, sectionId?: string | null) => ({ id, sectionId }) as Note;
const sections = [
  { id: 'v', name: 'Viajes' },
  { id: 'c', name: 'Casa' },
];

describe('secciones', () => {
  it('normaliza el nombre y reconoce repetidos sin acentos ni mayúsculas', () => {
    expect(normalizeSectionName('  Mis   viajes ')).toBe('Mis viajes');
    expect(findSection([{ id: '1', name: 'Café' }], ' cafe ')?.id).toBe('1');
    expect(findSection(sections, 'Otra')).toBeUndefined();
  });

  it('agrupa en el orden de las secciones, con las sueltas al final', () => {
    const groups = groupBySection([note('a'), note('b', 'c'), note('d', 'v'), note('e', 'borrada')], sections, false);
    expect(groups.map((g) => [g.section?.id ?? null, g.notes.map((n) => n.id)])).toEqual([
      ['v', ['d']],
      ['c', ['b']],
      [null, ['a', 'e']],
    ]);
  });

  it('oculta o conserva las secciones vacías', () => {
    expect(groupBySection([note('d', 'v')], sections, false)).toHaveLength(1);
    expect(groupBySection([note('d', 'v')], sections, true).map((g) => g.section?.id)).toEqual(['v', 'c']);
    expect(groupBySection([], [], true)).toEqual([]);
  });
});
