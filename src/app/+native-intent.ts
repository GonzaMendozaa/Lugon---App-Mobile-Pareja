/** Cuando otra app comparte algo con Luzalo, Android abre `luzalo://expo-sharing`: se muestra Música. */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    return new URL(path, 'luzalo://app').hostname === 'expo-sharing' ? '/musica' : path;
  } catch {
    return path;
  }
}
