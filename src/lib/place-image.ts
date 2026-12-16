/**
 * Foto de portada de un lugar. Sin claves ni cuentas: se busca en Wikipedia una
 * página con foto justo en ese punto (sirve para sitios conocidos: plazas, museos,
 * estadios). Para un restaurante cualquiera no hay foto libre; ahí se elige una de la galería.
 *
 * La portada de una cita es un texto: vacío = sin portada, "photo:<id>" = una foto
 * de la galería, o una dirección https de una foto en internet.
 */

export const PHOTO_PREFIX = 'photo:';

export const coverPhotoId = (cover: string | undefined): string | null =>
  cover?.startsWith(PHOTO_PREFIX) ? cover.slice(PHOTO_PREFIX.length) : null;

export const photoCover = (photoId: string) => `${PHOTO_PREFIX}${photoId}`;

interface WikiPage {
  title?: string;
  thumbnail?: { source?: string };
  coordinates?: { lat: number; lon: number }[];
}

function meters(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

/** La foto de la página más cercana que esté a menos de `maxMeters` del punto. */
export function pickImage(pages: WikiPage[], at: { lat: number; lng: number }, maxMeters = 150): string | null {
  let best: { url: string; distance: number } | null = null;
  for (const page of pages) {
    const url = page.thumbnail?.source;
    const c = page.coordinates?.[0];
    if (!url || !c || !url.startsWith('https://')) continue;
    const distance = meters(at, { lat: c.lat, lng: c.lon });
    if (distance <= maxMeters && (!best || distance < best.distance)) best = { url, distance };
  }
  return best?.url ?? null;
}

type FetchLike = (url: string) => Promise<{ ok: boolean; json: () => Promise<unknown> }>;

const withTimeout = () => (typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal ? AbortSignal.timeout(8000) : undefined);

/** Devuelve la dirección de una foto del lugar, o null si no hay. Nunca lanza. */
export async function findPlaceImage(at: { lat: number; lng: number }, fetchImpl?: FetchLike): Promise<string | null> {
  const doFetch: FetchLike = fetchImpl ?? ((url) => fetch(url, { signal: withTimeout() }) as never);
  for (const lang of ['es', 'en']) {
    try {
      const url =
        `https://${lang}.wikipedia.org/w/api.php?action=query&generator=geosearch&ggscoord=${at.lat}%7C${at.lng}` +
        `&ggsradius=200&ggslimit=10&prop=pageimages%7Ccoordinates&piprop=thumbnail&pithumbsize=900&format=json&origin=*`;
      const res = await doFetch(url);
      if (!res.ok) continue;
      const data = (await res.json()) as { query?: { pages?: Record<string, WikiPage> } };
      const found = pickImage(Object.values(data.query?.pages ?? {}), at);
      if (found) return found;
    } catch {
      /* sin conexión o sin respuesta: se prueba el otro idioma y si no, sin foto */
    }
  }
  return null;
}
