/**
 * Búsqueda de lugares, trayectos y enlaces a apps de navegación.
 * Servicios abiertos y sin clave: Nominatim (búsqueda) y OSRM (trayectos).
 * Son de uso razonable; para dos personas sobra. Se llaman solo cuando
 * el usuario lo pide (Buscar / Ver trayecto), nunca en segundo plano.
 */

export interface LatLng {
  lat: number;
  lng: number;
}

export type TravelMode = 'driving' | 'walking' | 'cycling';

export interface Place extends LatLng {
  name: string;
  label: string;
}

export interface Route {
  /** Puntos del trayecto como [lat, lng] */
  points: [number, number][];
  /** Metros */
  distance: number;
  /** Segundos */
  duration: number;
}

type FetchLike = (input: string, init?: { headers?: Record<string, string>; signal?: AbortSignal }) => Promise<{
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}>;

const USER_AGENT = 'Luzalo/1.0';
const TIMEOUT_MS = 15_000;

const ROUTE_BASE: Record<TravelMode, string> = {
  driving: 'https://router.project-osrm.org/route/v1/driving',
  // Estas instancias usan "driving" en la ruta para todos los perfiles.
  walking: 'https://routing.openstreetmap.de/routed-foot/route/v1/driving',
  cycling: 'https://routing.openstreetmap.de/routed-bike/route/v1/driving',
};

const withTimeout = () => (typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal ? AbortSignal.timeout(TIMEOUT_MS) : undefined);

const isFiniteNumber = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

export function isValidCoords(lat: unknown, lng: unknown): boolean {
  return isFiniteNumber(lat) && isFiniteNumber(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
}

/**
 * Con el teléfono en horario argentino se prefieren (sin excluir al resto) los
 * resultados de Argentina: "Obelisco" no debería llevar a Italia.
 */
function regionBias(): string {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  const argentina = zone.startsWith('America/Argentina') || zone === 'America/Buenos_Aires';
  return argentina ? '&viewbox=-73.6,-21.8,-53.6,-55.1' : '';
}

/** Busca lugares por texto (hasta 5). Devuelve [] si el texto es muy corto. */
export async function searchPlaces(query: string, fetchImpl: FetchLike = fetch as unknown as FetchLike): Promise<Place[]> {
  const q = query.trim();
  if (q.length < 3) return [];
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=es${regionBias()}&q=${encodeURIComponent(q)}`;
  const res = await fetchImpl(url, { headers: { 'User-Agent': USER_AGENT }, signal: withTimeout() });
  if (!res.ok) throw new Error('No pudimos buscar ahora. Probá de nuevo en un rato.');
  const data = (await res.json()) as { lat?: string; lon?: string; name?: string; display_name?: string }[];
  if (!Array.isArray(data)) return [];

  return data
    .map((item) => {
      const lat = Number(item.lat);
      const lng = Number(item.lon);
      const label = String(item.display_name ?? '');
      return { lat, lng, label, name: String(item.name || label.split(',')[0] || '').trim() };
    })
    .filter((p) => isValidCoords(p.lat, p.lng) && p.label);
}

/** Calcula el trayecto entre dos puntos. Lanza un Error con mensaje legible si falla. */
export async function fetchRoute(
  from: LatLng,
  to: LatLng,
  mode: TravelMode,
  fetchImpl: FetchLike = fetch as unknown as FetchLike,
): Promise<Route> {
  if (!isValidCoords(from.lat, from.lng) || !isValidCoords(to.lat, to.lng)) {
    throw new Error('Las coordenadas no son válidas.');
  }
  const coords = `${from.lng.toFixed(6)},${from.lat.toFixed(6)};${to.lng.toFixed(6)},${to.lat.toFixed(6)}`;
  const url = `${ROUTE_BASE[mode]}/${coords}?overview=full&geometries=geojson`;

  const res = await fetchImpl(url, { headers: { 'User-Agent': USER_AGENT }, signal: withTimeout() });
  if (!res.ok) throw new Error('No pudimos calcular el trayecto ahora. Probá de nuevo en un rato.');
  const data = (await res.json()) as {
    code?: string;
    routes?: { distance?: number; duration?: number; geometry?: { coordinates?: [number, number][] } }[];
  };
  const route = data.routes?.[0];
  const line = route?.geometry?.coordinates;
  if (data.code !== 'Ok' || !route || !line || line.length < 2) {
    throw new Error('No encontramos un trayecto para ese modo de viaje.');
  }
  return {
    points: line.map(([lng, lat]) => [lat, lng] as [number, number]),
    distance: route.distance ?? 0,
    duration: route.duration ?? 0,
  };
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.max(10, Math.round(meters / 10) * 10)} m`;
  const km = meters / 1000;
  return `${(km < 10 ? Math.round(km * 10) / 10 : Math.round(km)).toString().replace('.', ',')} km`;
}

export function formatDuration(seconds: number): string {
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

export type Destination = LatLng | { query: string };

const hasCoords = (d: Destination): d is LatLng => 'lat' in d;
const point = (d: LatLng) => `${d.lat.toFixed(6)},${d.lng.toFixed(6)}`;

export interface NavLinks {
  google: string;
  waze: string;
  apple: string;
  /** Esquema `geo:` de Android: abre el selector del sistema con las apps de mapas instaladas */
  geo: string;
}

const GOOGLE_MODE: Record<TravelMode, string> = { driving: 'driving', walking: 'walking', cycling: 'bicycling' };
const APPLE_MODE: Record<TravelMode, string> = { driving: '&dirflg=d', walking: '&dirflg=w', cycling: '' };

/**
 * Enlaces para continuar la navegación en la app preferida. Los https son
 * "universal links": abren la app si está instalada y la versión web si no.
 */
export function navLinks(dest: Destination, mode: TravelMode = 'driving'): NavLinks {
  if (hasCoords(dest)) {
    const p = point(dest);
    return {
      google: `https://www.google.com/maps/dir/?api=1&destination=${p}&travelmode=${GOOGLE_MODE[mode]}`,
      waze: `https://waze.com/ul?ll=${p}&navigate=yes`,
      apple: `https://maps.apple.com/?daddr=${p}${APPLE_MODE[mode]}`,
      geo: `geo:${p}?q=${p}`,
    };
  }
  const q = encodeURIComponent(dest.query.trim());
  return {
    google: `https://www.google.com/maps/dir/?api=1&destination=${q}&travelmode=${GOOGLE_MODE[mode]}`,
    waze: `https://waze.com/ul?q=${q}&navigate=yes`,
    apple: `https://maps.apple.com/?daddr=${q}${APPLE_MODE[mode]}`,
    geo: `geo:0,0?q=${q}`,
  };
}
