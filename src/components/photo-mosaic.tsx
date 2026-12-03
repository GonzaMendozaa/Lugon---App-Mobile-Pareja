import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { PressableScale, Reveal } from '@/components/ui';
import { type Photo } from '@/store/store';
import { useTheme } from '@/theme/theme-context';
import { radius, space } from '@/theme/tokens';

/** Proporciones de reserva cuando la foto no trae tamaño. Rompen la monotonía del mosaico. */
const FALLBACK_RATIOS = [0.8, 1.2, 1, 0.9, 1.3, 1];

export const tileRatio = (p: Photo, i: number) =>
  p.width && p.height ? Math.min(1.4, Math.max(0.75, p.width / p.height)) : FALLBACK_RATIOS[i % FALLBACK_RATIOS.length];

/** Mosaico de dos columnas: cada foto va a la columna más corta. */
export function PhotoMosaic({ photos }: { photos: Photo[] }) {
  const { color } = useTheme();

  const columns = useMemo(() => {
    const cols: { items: { photo: Photo; ratio: number; index: number }[]; height: number }[] = [
      { items: [], height: 0 },
      { items: [], height: 0 },
    ];
    photos.forEach((photo, index) => {
      const ratio = tileRatio(photo, index);
      const target = cols[0].height <= cols[1].height ? cols[0] : cols[1];
      target.items.push({ photo, ratio, index });
      target.height += 1 / ratio;
    });
    return cols;
  }, [photos]);

  return (
    <View style={styles.row}>
      {columns.map((col, c) => (
        <View key={c} style={styles.col}>
          {col.items.map(({ photo, ratio, index }) => (
            <Reveal key={photo.id} index={Math.min(index, 8)}>
              <PressableScale
                accessibilityRole="imagebutton"
                accessibilityLabel={photo.caption || 'Foto'}
                onPress={() => router.push({ pathname: '/foto/[id]', params: { id: photo.id } })}
                scaleTo={0.97}
                style={{ aspectRatio: ratio, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: color.surfaceMuted }}>
                <Image source={{ uri: photo.uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} />
              </PressableScale>
            </Reveal>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
  col: { flex: 1, gap: space.sm },
});
