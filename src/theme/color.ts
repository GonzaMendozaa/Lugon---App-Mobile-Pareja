const toRgb = (hex: string): [number, number, number] => {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
};

const toHex = (n: number) => Math.round(n).toString(16).padStart(2, '0');

/** Mezcla `a` con `b`: t = 0 devuelve `b`, t = 1 devuelve `a`. Ambos en hex (#RRGGBB). */
export function mixHex(a: string, b: string, t: number): string {
  const k = Math.min(1, Math.max(0, t));
  const [ar, ag, ab] = toRgb(a);
  const [br, bg, bb] = toRgb(b);
  return `#${toHex(br + (ar - br) * k)}${toHex(bg + (ag - bg) * k)}${toHex(bb + (ab - bb) * k)}`.toUpperCase();
}
