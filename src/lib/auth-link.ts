/** Con qué vuelve el link de un correo de Supabase (viene en la parte `#...` de la dirección). */
export type AuthLink = 'confirmed' | 'expired' | null;

export function readAuthLink(hash: string): AuthLink {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  if (params.get('error_code') || params.get('error')) return 'expired';
  if (params.get('type') === 'signup' && params.get('access_token')) return 'confirmed';
  return null;
}
