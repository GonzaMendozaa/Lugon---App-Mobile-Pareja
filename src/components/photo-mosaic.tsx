import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo, useRef } from 'react';
import { StyleSheet, View, type ViewInstance } from 'react-native';

import { PressableScale, Reveal } from '@/components/ui';
import { setPhotoOrigin } from '@/lib/photo-origin';
import { type Photo } from '@/store/store';
import { useTheme } from '@/theme/theme-context';
import { radius, space } from '@/theme/tokens';

/** Proporciones de reserva cuando la foto no trae tamaño. Rompen la monotonía del mosaico. */
const FALLBACK_RATIOS = [0.8, 1.2, 1, 0.9, 1.3, 1];

export const tileRatio = (p: Photo, i: number) =>
  p.width && p.height ? Math.min(1.4, Math.max(0.75, p.width / p.height)) : FALLBACK_RATIOS[i % FALLBACK_RATIOS.length];

/** Miniatura: anota dónde está antes de abrir, para que la foto crezca desde ahí. */
function Tile({ photo, ratio }: { photo: Photo; ratio: number }) {
  const { color } = useTheme();
  const box = useRef<ViewInstance>(null);

  const open = () => {
    const go = () => router.push({ pathname: '/foto/[id]', params: { id: photo.id } });
    if (!box.current) return go();
    box.current.measureInWindow((x, y, width, height) => {
      setPhotoOrigin(photo.id, { x, y, width, height });
      go();
    });
  };

  return (
    <View ref={box} collapsable={false}>
      <PressableScale
        accessibilityRole="imagebutton"
        accessibilityLabel={photo.caption || 'Foto'}
        onPress={open}
        scaleTo={0.97}
        style={{ aspectRatio: ratio, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: color.surfaceMuted }}>
        <Image source={{ uri: photo.uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} />
      </PressableScale>
    </View>
  );
}

/** Mosaico de dos columnas: cada foto va a la columna más corta. */
export function PhotoMosaic({ photos }: { photos: Photo[] }) {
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
              <Tile photo={photo} ratio={ratio} />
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
