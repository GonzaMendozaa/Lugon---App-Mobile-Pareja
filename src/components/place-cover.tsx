import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { usePhotos } from '@/data';
import { coverPhotoId } from '@/lib/place-image';
import { onPhoto } from '@/theme/tokens';

/** La dirección de imagen de la portada de una cita, o null si no tiene (o su foto ya no está). */
export function useCoverUri(cover: string | undefined): string | null {
  const { photos } = usePhotos();
  if (!cover) return null;
  const id = coverPhotoId(cover);
  if (id) return photos.find((p) => p.id === id)?.uri ?? null;
  return cover;
}

/** Imagen de fondo con un velo para que el texto blanco se lea sobre cualquier foto. */
export function CoverBackdrop({ uri, strong }: { uri: string; strong?: boolean }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: strong ? onPhoto.scrimStrong : onPhoto.scrim }]} />
    </View>
  );
}
