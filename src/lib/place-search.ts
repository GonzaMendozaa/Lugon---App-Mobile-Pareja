/**
 * Ubicar una cita a partir de lo que la persona escribió. El buscador exige que
 * todas las palabras existan en el mapa, así que se prueba de lo más preciso a
 * lo más general y se avisa cuando el resultado es solo aproximado.
 */
import { isValidCoords, type Place, searchPlaces } from './geo';
import { expandShortPlace, extractLinks } from './note-links';

export interface PlaceMatches {
  places: Place[];
  /** No se encontró exactamente lo escrito: conviene revisar el punto */
  approximate: boolean;
}

export interface PlaceInput {
  name: string;
  address: string;
}

type Options = {
  search?: (query: string) => Promise<Place[]>;
  /** Pausa entre consultas (Nominatim pide no más de una por segundo) */
  wait?: () => Promise<void>;
};

const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 1100));

const COORDS = /^\s*(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)\s*$/;

const squash = (text: string) =>
  text
    .replace(/\s+/g, ' ')
    .replace(/\s+,/g, ',')
    .replace(/,(\s*,)+/g, ',')
    .replace(/^[\s,]+|[\s,]+$/g, '');

/** Saca piso, departamento y el "al" de "Thames al 1800", que el mapa no entiende. */
export function cleanAddress(address: string): string {
  return squash(
    address
      .replace(/(^|[\s,])(piso|depto\.?|dpto\.?|departamento|local|oficina|timbre)(?![a-záéíóúñ])[^,]*/gi, '$1')
      .replace(/\sal\s+(?=\d)/gi, ' '),
  );
}

/** La calle sin altura ni esquina, para cuando el número no está cargado en el mapa. */
export function streetOnly(address: string): string {
  const [first, ...rest] = cleanAddress(address).split(',');
  const street = first
    .replace(/\s(y|e|esq\.?|esquina)\s.*$/i, '')
    .replace(/\s\d{1,5}\b(?!.*\b\d)/, '');
  return squash([street, ...rest].join(','));
}

const point = (lat: number, lng: number, name: string): Place => ({ lat, lng, name, label: name || `${lat}, ${lng}` });

export async function findPlaces({ name, address }: PlaceInput, options: Options = {}): Promise<PlaceMatches> {
  const search = options.search ?? ((q: string) => searchPlaces(q));
  const wait = options.wait ?? pause;
  let place = name.trim();
  let street = address.trim();

  // Coordenadas pegadas tal cual: no hace falta buscar nada.
  for (const text of [street, place]) {
    const m = text.match(COORDS);
    if (m && isValidCoords(Number(m[1]), Number(m[2]))) {
      return { places: [point(Number(m[1]), Number(m[2]), 'Punto indicado')], approximate: false };
    }
  }

  // Un enlace de Google Maps, Waze, etc.: el punto (o el nombre) sale del enlace.
  const [link] = extractLinks(street, place);
  if (link) {
    let found = link;
    if (link.kind === 'short-place') {
      // En el navegador no se puede seguir la redirección; en el celular sí.
      found = (await expandShortPlace(link).catch(() => null)) ?? link;
    }
    if (found.coords) {
      return { places: [point(found.coords.lat, found.coords.lng, found.query ?? 'Ubicación del enlace')], approximate: false };
    }
    if (extractLinks(street).length) street = found.query ?? '';
    if (extractLinks(place).length) place = '';
  }

  const clean = cleanAddress(street);
  const attempts: { query: string; approximate: boolean }[] = [
    { query: place && clean ? `${place}, ${clean}` : '', approximate: false },
    { query: clean, approximate: false },
    { query: clean ? streetOnly(clean) : '', approximate: true },
    { query: place, approximate: Boolean(clean) },
  ];

  const tried = new Set<string>();
  for (const attempt of attempts) {
    const key = attempt.query.toLowerCase();
    if (attempt.query.length < 3 || tried.has(key)) continue;
    if (tried.size > 0) await wait();
    tried.add(key);
    const places = await search(attempt.query);
    if (places.length > 0) return { places, approximate: attempt.approximate };
  }
  return { places: [], approximate: false };
}
