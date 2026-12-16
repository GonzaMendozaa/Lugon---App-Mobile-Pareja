/** Puntajes y reseñas de las citas: cuentas y búsqueda de visitas anteriores al mismo lugar. */

export type ReviewTarget = 'date' | 'place';
export type Slot = 'a' | 'b';

export interface ReviewLike {
  dateId: string;
  who: Slot;
  target: ReviewTarget;
  /** 1 a 5 destellos */
  score: number;
  text: string;
}

export interface PlaceLike {
  id: string;
  when: string;
  placeName: string;
  lat?: number;
  lng?: number;
}

export const MAX_SCORE = 5;

/** Frase para cada puntaje, para que elegir tenga personalidad. */
export const SCORE_WORDS = ['', 'No fue lo nuestro', 'Estuvo regular', 'Estuvo bien', 'Muy lindo', '¡Inolvidable!'] as const;

export const reviewId = (dateId: string, who: Slot, target: ReviewTarget) => `${dateId}:${who}:${target}`;

/** Puntajes de una cita, ordenados por persona. */
export function reviewsFor<R extends ReviewLike>(reviews: R[], dateId: string, target: ReviewTarget): Record<Slot, R | undefined> {
  const mine = reviews.filter((r) => r.dateId === dateId && r.target === target);
  return { a: mine.find((r) => r.who === 'a'), b: mine.find((r) => r.who === 'b') };
}

/** Promedio de los puntajes que haya (uno o dos). null si nadie puntuó. */
export function averageScore(scores: (number | undefined)[]): number | null {
  const valid = scores.filter((s): s is number => typeof s === 'number' && s > 0);
  if (valid.length === 0) return null;
  return Math.round((valid.reduce((a, b) => a + b, 0) / valid.length) * 10) / 10;
}

/** "4,5": un decimal solo si hace falta. */
export const formatScore = (score: number) => String(score).replace('.', ',');

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

/** Distancia aproximada en metros entre dos coordenadas. */
function meters(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

/** ¿Las dos citas fueron al mismo lugar? Por cercanía si hay coordenadas, o por nombre. */
export function samePlace(a: PlaceLike, b: PlaceLike): boolean {
  if (a.lat != null && a.lng != null && b.lat != null && b.lng != null) {
    if (meters({ lat: a.lat, lng: a.lng }, { lat: b.lat, lng: b.lng }) <= 80) return true;
  }
  const na = normalize(a.placeName);
  return na.length > 0 && na === normalize(b.placeName);
}

export interface PastVisit<D extends PlaceLike> {
  date: D;
  /** Promedio del puntaje del lugar de esa visita */
  average: number | null;
  reviews: Record<Slot, ReviewLike | undefined>;
}

/** Otras citas al mismo lugar, la más reciente primero. */
export function pastVisits<D extends PlaceLike>(current: D, dates: D[], reviews: ReviewLike[]): PastVisit<D>[] {
  return dates
    .filter((d) => d.id !== current.id && samePlace(current, d))
    .sort((x, y) => y.when.localeCompare(x.when))
    .map((date) => {
      const found = reviewsFor(reviews, date.id, 'place');
      return { date, average: averageScore([found.a?.score, found.b?.score]), reviews: found };
    });
}
