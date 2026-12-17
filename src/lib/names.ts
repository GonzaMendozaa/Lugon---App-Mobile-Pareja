/** Nombre y apellido de cada persona. En la app se muestra el nombre de pila. */

export interface PersonName {
  first: string;
  last: string;
}

/** Cómo figura quien todavía no se sumó al espacio. */
export const PARTNER_PLACEHOLDER = 'Tu pareja';

const clean = (v: unknown) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, 40) : '');

/** Lo que se guardó en la cuenta al registrarse; vacío en las cuentas anteriores. */
export function readName(metadata: Record<string, unknown> | undefined): PersonName {
  return { first: clean(metadata?.first_name), last: clean(metadata?.last_name) };
}

export function parseName(first: string, last: string): PersonName | { error: string } {
  const name = { first: clean(first), last: clean(last) };
  if (!name.first || !name.last) return { error: 'Escribí tu nombre y tu apellido.' };
  return name;
}
