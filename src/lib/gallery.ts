/** Cuentas de la galería: meses, lugares visitados, recuerdos de "un día como hoy". Todo puro y sin pantalla. */
import { averageScore, reviewsFor, samePlace, type PlaceLike, type ReviewLike } from './reviews';

export interface PhotoLike {
  id: string;
  createdAt: string;
  dateId?: string;
}

export interface DateLike extends PlaceLike {
  title: string;
}

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export const monthKey = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export function monthLabel(key: string): string {
  const [year, month] = key.split('-').map(Number);
  const name = MONTHS[month - 1] ?? '';
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${year}`;
}

export interface MonthGroup<P> {
  key: string;
  label: string;
  photos: P[];
}

/** Fotos agrupadas por mes, el más reciente primero; dentro de cada mes se conserva el orden recibido. */
export function groupByMonth<P extends PhotoLike>(photos: P[]): MonthGroup<P>[] {
  const groups = new Map<string, P[]>();
  for (const photo of photos) {
    const key = monthKey(photo.createdAt);
    groups.set(key, [...(groups.get(key) ?? []), photo]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([key, list]) => ({ key, label: monthLabel(key), photos: list }));
}

/** Fotos vinculadas a una cita que existe (los vínculos a citas que no están se ignoran). */
export function photosOfDate<P extends PhotoLike>(photos: P[], dateId: string): P[] {
  return photos.filter((p) => p.dateId === dateId);
}

export interface PlaceGroup<P, D> {
  /** Id de una de las citas del lugar, para abrir su recap */
  key: string;
  name: string;
  dates: D[];
  photos: P[];
  average: number | null;
  /** Fecha de la última visita */
  last: string;
}

/**
 * Lugares visitados: las citas que fueron al mismo sitio, con las fotos vinculadas a cualquiera de ellas
 * y el promedio de los puntajes del lugar. Solo aparecen los lugares que tienen al menos una foto.
 */
export function placeGroups<P extends PhotoLike, D extends DateLike>(
  dates: D[],
  photos: P[],
  reviews: ReviewLike[],
): PlaceGroup<P, D>[] {
  const withPlace = dates.filter((d) => d.placeName.trim());
  const groups: D[][] = [];
  for (const date of [...withPlace].sort((a, b) => b.when.localeCompare(a.when))) {
    const group = groups.find((g) => samePlace(g[0], date));
    if (group) group.push(date);
    else groups.push([date]);
  }
  return groups
    .map((list) => {
      const ids = new Set(list.map((d) => d.id));
      const scores = list.flatMap((d) => {
        const r = reviewsFor(reviews, d.id, 'place');
        return [r.a?.score, r.b?.score];
      });
      return {
        key: list[0].id,
        name: list[0].placeName.trim(),
        dates: list,
        photos: photos.filter((p) => p.dateId && ids.has(p.dateId)),
        average: averageScore(scores),
        last: list[0].when,
      };
    })
    .filter((g) => g.photos.length > 0)
    .sort((a, b) => b.last.localeCompare(a.last));
}

/** La visita (cita) a la que pertenece un lugar agrupado, a partir de cualquiera de sus citas. */
export function groupOf<P extends PhotoLike, D extends DateLike>(
  dateId: string,
  dates: D[],
  photos: P[],
  reviews: ReviewLike[],
): PlaceGroup<P, D> | undefined {
  return placeGroups(dates, photos, reviews).find((g) => g.dates.some((d) => d.id === dateId));
}

export interface Memory<P> {
  photo: P;
  /** "Hace 3 meses", "Hace 1 año" */
  label: string;
}

/** Fotos sacadas el mismo día del mes (o del año) en el pasado: un recuerdo por cada una. */
export function memoriesFor<P extends PhotoLike>(photos: P[], now: Date, max = 6): Memory<P>[] {
  const out: Memory<P>[] = [];
  for (const photo of photos) {
    const d = new Date(photo.createdAt);
    const months = (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth());
    if (months < 1 || d.getDate() !== now.getDate()) continue;
    const label =
      months % 12 === 0
        ? `Hace ${months / 12} ${months === 12 ? 'año' : 'años'}`
        : `Hace ${months} ${months === 1 ? 'mes' : 'meses'}`;
    out.push({ photo, label });
  }
  return out.slice(0, max);
}
