/** "Continuar donde lo dejaron": las últimas notas que tocó cada persona. */

export interface NoteLike {
  id: string;
  title: string;
  body: string;
  items: { done: boolean }[];
  updatedAt: string;
  by: 'a' | 'b';
  editedBy?: 'a' | 'b';
}

/** Las notas más recientes tocadas por `who`, la última primero. Las notas vacías no cuentan. */
export function lastNotesBy<N extends NoteLike>(notes: N[], who: 'a' | 'b', count = 2): N[] {
  return notes
    .filter((n) => (n.editedBy ?? n.by) === who && (n.title.trim() || n.body.trim() || n.items.length > 0))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, count);
}

/** Título de la nota, o su primera línea, para mostrarla en una fila. */
export function noteLabel(note: Pick<NoteLike, 'title' | 'body'>): string {
  const title = note.title.trim();
  if (title) return title;
  const first = note.body.split('\n').find((l) => l.trim());
  return first ? first.trim() : 'Lista sin título';
}

/** "2 de 5" si la nota es una lista con ítems; null si no. */
export function checklistProgress(note: Pick<NoteLike, 'items'>): string | null {
  const total = note.items.length;
  if (total === 0) return null;
  return `${note.items.filter((i) => i.done).length} de ${total}`;
}

/** "hace 5 min", "hace 2 h", "ayer", "hace 3 días", y luego la fecha. */
export function timeAgo(iso: string, nowMs: number): string {
  const diff = nowMs - new Date(iso).getTime();
  const min = Math.floor(diff / 60_000);
  if (min < 1) return 'recién';
  if (min < 60) return `hace ${min} min`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `hace ${hours} h`;
  const startOfDay = (ms: number) => new Date(new Date(ms).setHours(0, 0, 0, 0)).getTime();
  const days = Math.round((startOfDay(nowMs) - startOfDay(new Date(iso).getTime())) / 86_400_000);
  if (days === 1) return 'ayer';
  if (days < 7) return `hace ${days} días`;
  const d = new Date(iso);
  return `el ${d.getDate()}/${d.getMonth() + 1}`;
}
