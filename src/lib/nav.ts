import { type Href, router } from 'expo-router';

/** Vuelve atrás; si no hay historial (p. ej. se abrió el enlace directo), va a `fallback`. */
export function goBack(fallback: Href = '/') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
