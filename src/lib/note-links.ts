/**
 * Enlaces dentro de las notas: se detectan en el texto y se clasifican.
 * Las ubicaciones (Google Maps, Apple Maps, Waze, OpenStreetMap) se leen
 * de la propia URL, sin pedir nada a internet.
 */
import { isValidCoords, type LatLng } from './geo';
import { normalizeUrl } from './links';

export type LinkKind = 'place' | 'short-place' | 'youtube' | 'web';

export interface NoteLink {
  url: string;
  kind: LinkKind;
  /** Texto para mostrar: nombre del lugar o dominio */
  label: string;
  host: string;
  coords?: LatLng;
  /** Texto de búsqueda cuando el enlace nombra un lugar pero no trae coordenadas */
  query?: string;
  videoId?: string;
}

const URL_PATTERN = /\b(?:https?:\/\/|www\.|maps\.app\.goo\.gl\/)[^\s<>"']+/gi;

/** Quita la puntuación que suele quedar pegada al final de un enlace en una frase. */
function trimPunctuation(raw: string): string {
  let url = raw.replace(/[.,;:!?…]+$/, '');
  while (url.endsWith(')') && url.split('(').length < url.split(')').length) url = url.slice(0, -1);
  while (url.endsWith(']') && url.split('[').length < url.split(']').length) url = url.slice(0, -1);
  return url.replace(/[.,;:!?…]+$/, '');
}

const GOOGLE_HOST = /^(?:www\.|maps\.)?google\.(?:com|[a-z]{2}|co\.[a-z]{2}|com\.[a-z]{2})$/;
const PAIR = /^(?:loc:|ll\.)?\s*(-?\d{1,3}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/;

function toCoords(lat: string | null | undefined, lng: string | null | undefined): LatLng | undefined {
  if (!lat || !lng) return undefined;
  const point = { lat: Number(lat), lng: Number(lng) };
  return isValidCoords(point.lat, point.lng) ? point : undefined;
}

function pair(value: string | null | undefined): LatLng | undefined {
  const m = value?.trim().match(PAIR);
  return m ? toCoords(m[1], m[2]) : undefined;
}

function decode(text: string): string {
  try {
    return decodeURIComponent(text.replace(/\+/g, ' ')).trim();
  } catch {
    return text.replace(/\+/g, ' ').trim();
  }
}

type PlaceInfo = { coords?: LatLng; query?: string; name?: string };

function googlePlace(url: URL): PlaceInfo {
  const params = url.searchParams;
  const raw = url.pathname + url.search + url.hash;
  // !3d<lat>!4d<lng> es el punto exacto del lugar; "@lat,lng" es solo el centro de la vista.
  const exact = raw.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  const texts = ['q', 'query', 'destination', 'daddr', 'll'].map((k) => params.get(k)).filter(Boolean) as string[];
  const pathPoint = url.pathname.match(/\/(?:place|search|dir)\/(-?\d{1,3}\.\d+),\+?(-?\d{1,3}\.\d+)/);
  const view = url.pathname.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  const named = url.pathname.match(/\/maps\/(?:place|search)\/([^/@]+)/);
  const name = named && !pair(decode(named[1])) ? decode(named[1]) : undefined;

  const coords =
    toCoords(exact?.[1], exact?.[2]) ??
    texts.map(pair).find(Boolean) ??
    toCoords(pathPoint?.[1], pathPoint?.[2]) ??
    toCoords(view?.[1], view?.[2]);
  return { coords, name, query: name ?? texts.find((t) => !pair(t)) };
}

/** Devuelve los datos del lugar si la URL es de un mapa; null si no. */
function placeInfo(url: URL): PlaceInfo | null {
  const host = url.hostname.toLowerCase();
  const params = url.searchParams;

  if (GOOGLE_HOST.test(host) && (url.pathname.startsWith('/maps') || host.startsWith('maps.'))) {
    return googlePlace(url);
  }
  if (host === 'maps.apple.com') {
    const q = params.get('q') ?? params.get('name') ?? params.get('address') ?? params.get('daddr');
    const coords = pair(params.get('ll')) ?? pair(params.get('coordinate')) ?? pair(q);
    const name = q && !pair(q) ? q : undefined;
    return coords || name ? { coords, name, query: name } : null;
  }
  if (host === 'waze.com' || host.endsWith('.waze.com')) {
    const q = params.get('q');
    const coords = pair(params.get('ll')) ?? pair(params.get('latlng')) ?? pair(params.get('to'));
    return coords || q ? { coords, name: q ?? undefined, query: q ?? undefined } : null;
  }
  if (host === 'openstreetmap.org' || host === 'www.openstreetmap.org') {
    const hash = url.hash.match(/map=\d+\/(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)/);
    const coords = toCoords(params.get('mlat'), params.get('mlon')) ?? toCoords(hash?.[1], hash?.[2]);
    return coords ? { coords } : null;
  }
  return null;
}

/** Enlaces acortados de mapas: no traen el lugar hasta seguir la redirección. */
function isShortPlace(url: URL): boolean {
  const host = url.hostname.toLowerCase();
  return host === 'maps.app.goo.gl' || (host === 'goo.gl' && url.pathname.startsWith('/maps')) || host === 'maps.apple';
}

function youtubeId(url: URL): string | undefined {
  const host = url.hostname.toLowerCase().replace(/^(www\.|m\.)/, '');
  let id: string | null | undefined;
  if (host === 'youtu.be') id = url.pathname.split('/')[1];
  else if (host === 'youtube.com' || host === 'music.youtube.com') {
    id = url.searchParams.get('v') ?? url.pathname.match(/^\/(?:shorts|embed)\/([^/]+)/)?.[1];
  }
  return id && /^[\w-]{11}$/.test(id) ? id : undefined;
}

export function parseLink(raw: string): NoteLink | null {
  const normalized = normalizeUrl(trimPunctuation(raw));
  if (!normalized) return null;
  const url = new URL(normalized);
  const host = url.hostname.replace(/^www\./, '');
  const base = { url: normalized, host };

  if (isShortPlace(url)) return { ...base, kind: 'short-place', label: 'Ubicación compartida' };

  const place = placeInfo(url);
  if (place && (place.coords || place.query)) {
    return { ...base, kind: 'place', label: place.name ?? place.query ?? 'Ubicación', coords: place.coords, query: place.query };
  }

  const videoId = youtubeId(url);
  if (videoId) return { ...base, kind: 'youtube', label: 'Video de YouTube', videoId };

  return { ...base, kind: 'web', label: host };
}

/** Enlaces de varios textos, sin repetidos y en orden de aparición. */
export function extractLinks(...texts: string[]): NoteLink[] {
  const seen = new Map<string, NoteLink>();
  for (const text of texts) {
    for (const match of text.match(URL_PATTERN) ?? []) {
      const link = parseLink(match);
      if (link && !seen.has(link.url)) seen.set(link.url, link);
    }
  }
  return [...seen.values()];
}

/** El texto sin las URLs, para las vistas previas de las tarjetas. */
export function stripLinks(text: string): string {
  return text
    .replace(URL_PATTERN, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Sigue la redirección de un enlace corto de mapas. Solo funciona en el celular:
 * el navegador lo bloquea (CORS). Solo se piden dominios cortos conocidos.
 */
export async function expandShortPlace(
  link: NoteLink,
  fetchImpl: (url: string) => Promise<{ url: string }> = fetch,
): Promise<NoteLink | null> {
  if (link.kind !== 'short-place') return null;
  const response = await fetchImpl(link.url);
  const expanded = parseLink(response.url);
  return expanded?.kind === 'place' ? expanded : null;
}
