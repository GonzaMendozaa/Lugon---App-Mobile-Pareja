import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

/**
 * Las URIs que devuelve el selector de imágenes viven en caché y pueden borrarse.
 * En el celular copiamos la foto a la carpeta de documentos de la app para que dure.
 * En web se conserva la URI tal cual.
 */
export async function persistImage(uri: string): Promise<string> {
  if (Platform.OS === 'web') return uri;
  try {
    const dir = new Directory(Paths.document, 'photos');
    if (!dir.exists) dir.create({ intermediates: true });
    const ext = uri.split('?')[0].split('.').pop()?.toLowerCase();
    const safeExt = ext && /^[a-z0-9]{2,4}$/.test(ext) ? ext : 'jpg';
    const dest = new File(dir, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`);
    // Hay que esperar la copia: si no, se guarda una foto que todavía no está.
    await new File(uri).copy(dest);
    return dest.uri;
  } catch {
    return uri;
  }
}
