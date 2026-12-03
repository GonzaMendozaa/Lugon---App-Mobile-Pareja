import { type Note } from '@/store/store';

const MAX_TAG = 24;

/** Minúsculas y sin acentos, para buscar "cafe" y encontrar "Café". */
export const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/** "#  Viajes  Lindos " → "viajes lindos". Devuelve '' si no queda nada. */
export function normalizeTag(raw: string): string {
  return raw.replace(/^[#\s]+/, '').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, MAX_TAG).trim();
}

export function addTag(tags: string[], raw: string): string[] {
  const tag = normalizeTag(raw);
  if (!tag || tags.some((t) => fold(t) === fold(tag))) return tags;
  return [...tags, tag];
}

/** Todas las etiquetas en uso, sin repetir, en orden alfabético. */
export function allTags(notes: Note[]): string[] {
  return [...new Set(notes.flatMap((n) => n.tags))].sort((a, b) => a.localeCompare(b, 'es'));
}

export function isEmptyNote(note: Pick<Note, 'title' | 'body' | 'items'>): boolean {
  return !note.title.trim() && !note.body.trim() && note.items.every((i) => !i.text.trim());
}

/** Filtra por texto (título, cuerpo, lista y etiquetas; todas las palabras) y por etiqueta. */
export function filterNotes(notes: Note[], query: string, tag: string | null): Note[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  return notes.filter((n) => {
    if (tag && !n.tags.includes(tag)) return false;
    if (words.length === 0) return true;
    const haystack = fold([n.title, n.body, ...n.items.map((i) => i.text), ...n.tags].join('\n'));
    return words.every((w) => haystack.includes(w));
  });
}

/** Fijadas primero; dentro de cada grupo, la editada más recientemente arriba. */
export function splitNotes(notes: Note[]): { pinned: Note[]; others: Note[] } {
  const sorted = [...notes].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return { pinned: sorted.filter((n) => n.pinned), others: sorted.filter((n) => !n.pinned) };
}

/** Alto aproximado de una tarjeta, solo para repartir el masonry en columnas. */
export function estimateHeight(note: Note): number {
  const lines = (text: string, perLine: number) =>
    text ? text.split('\n').reduce((sum, l) => sum + Math.max(1, Math.ceil(l.length / perLine)), 0) : 0;
  return (
    2 +
    Math.min(2, lines(note.title, 14)) * 1.4 +
    Math.min(6, lines(note.body, 20)) +
    Math.min(5, note.items.length) +
    (note.tags.length ? 1.5 : 0)
  );
}
