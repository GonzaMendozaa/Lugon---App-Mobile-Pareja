import * as Location from 'expo-location';

export type CoordsResult = { ok: true; lat: number; lng: number } | { ok: false; message: string };

/** Pide permiso y devuelve la ubicación actual (celular o navegador). */
export async function getCurrentCoords(): Promise<CoordsResult> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) {
      return { ok: false, message: 'Necesitamos permiso de ubicación. Podés activarlo en los ajustes.' };
    }
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return { ok: true, lat: pos.coords.latitude, lng: pos.coords.longitude };
  } catch {
    return { ok: false, message: 'No pudimos obtener tu ubicación. Probá de nuevo.' };
  }
}
