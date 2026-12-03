/**
 * Dónde estaba la miniatura que se tocó, para que la foto "crezca" desde ahí
 * al abrirse. Se usa una sola vez.
 */
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

let origin: { id: string; rect: Rect; at: number } | null = null;

export function setPhotoOrigin(id: string, rect: Rect) {
  origin = { id, rect, at: Date.now() };
}

export function takePhotoOrigin(id: string): Rect | null {
  const found = origin && origin.id === id && Date.now() - origin.at < 1500 ? origin.rect : null;
  origin = null;
  return found;
}
