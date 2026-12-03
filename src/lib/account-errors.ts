/** Traduce los errores de Supabase y de la base a mensajes claros. */
const MESSAGES: [RegExp, string][] = [
  [/invalid login credentials/i, 'El email o la contraseña no coinciden.'],
  [/already registered|already been registered/i, 'Ese email ya tiene cuenta. Probá con "Ingresar".'],
  [/password should be at least|weak password/i, 'La contraseña es muy corta o muy simple.'],
  [/unable to validate email|invalid format|email address .* is invalid/i, 'Ese email no parece válido.'],
  [/signups? not allowed|signups? (is |are )?disabled/i, 'Los registros nuevos están cerrados.'],
  [/rate limit|too many requests/i, 'Hubo demasiados intentos. Esperá un rato y probá de nuevo.'],
  [/invalid_code/, 'Ese código no existe o ya venció.'],
  [/couple_full/, 'Ese espacio ya tiene a las dos personas.'],
  [/own_code/, 'Ese es tu propio código: se lo tenés que pasar a tu pareja.'],
  [/already_paired/, 'Tu espacio ya tiene pareja o cosas guardadas, así que no se puede cambiar.'],
  [/could not find the (function|table)|schema cache|does not exist/i, 'Falta preparar la base de datos (ejecutar schema.sql).'],
  [/network|failed to fetch|fetch failed/i, 'No hay conexión. Revisá internet y probá de nuevo.'],
];

export function accountError(error: unknown): string {
  const text = error instanceof Error ? error.message : String((error as { message?: unknown })?.message ?? error);
  return MESSAGES.find(([pattern]) => pattern.test(text))?.[1] ?? 'Algo salió mal. Probá de nuevo.';
}
