/** Reglas de las secciones de notas. Sin dependencias para poder usarlas desde el store. */
import { type Note, type NoteSection } from '@/store/store';

const MAX_NAME = 40;

export const normalizeSectionName = (raw: string) => raw.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME).trim();

const key = (name: string) =>
  normalizeSectionName(name)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export function findSection(sections: NoteSection[], name: string): NoteSection | undefined {
  return sections.find((s) => key(s.name) === key(name));
}

export interface NoteGroup {
  /** null = notas sin sección */
  section: NoteSection | null;
  notes: Note[];
}

/**
 * Agrupa por sección respetando el orden de las notas recibidas. Las notas sin
 * sección (o de una que ya no existe) van al final. `keepEmpty` conserva las
 * secciones sin notas.
 */
export function groupBySection(notes: Note[], sections: NoteSection[], keepEmpty: boolean): NoteGroup[] {
  const known = new Set(sections.map((s) => s.id));
  const groups: NoteGroup[] = sections
    .map((section) => ({ section, notes: notes.filter((n) => n.sectionId === section.id) }))
    .filter((g) => keepEmpty || g.notes.length > 0);
  const loose = notes.filter((n) => !n.sectionId || !known.has(n.sectionId));
  return loose.length > 0 ? [...groups, { section: null, notes: loose }] : groups;
}
