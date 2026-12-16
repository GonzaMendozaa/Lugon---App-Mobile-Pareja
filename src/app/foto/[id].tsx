import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PhotoDetails } from '@/components/photo-details';
import { PhotoViewer } from '@/components/photo-viewer';
import { Button, Empty, IconButton, KeyboardAvoid, Screen } from '@/components/ui';
import { usePhotos } from '@/data';
import { confirmAsync } from '@/lib/confirm';
import { goBack } from '@/lib/nav';
import { space, viewer } from '@/theme/tokens';

/** Alto del panel plegado, que la foto no debe tapar. */
const PANEL_CLOSED = 72;

export default function PhotoDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { photos, update, remove } = usePhotos();
  const insets = useSafeAreaInsets();
  const index = photos.findIndex((p) => p.id === id);
  const photo = photos[index];

  if (!photo) {
    return (
      <Screen clearTabBar={false}>
        <Empty icon="image-outline" title="Esta foto ya no está" />
        <Button label="Volver" variant="secondary" onPress={() => goBack('/fotos')} />
      </Screen>
    );
  }

  // Cambiar el parámetro reemplaza la foto sin apilar pantallas.
  const step = (direction: -1 | 1) => {
    const next = photos[index + direction];
    if (next) router.setParams({ id: next.id });
  };

  const onDelete = async () => {
    if (await confirmAsync('Eliminar foto', 'Se borra para los dos y no se puede deshacer.')) {
      remove(photo.id);
      goBack('/fotos');
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <View
        style={[
          styles.stage,
          { paddingTop: insets.top + 64, paddingBottom: Math.max(insets.bottom, space.md) + PANEL_CLOSED },
        ]}>
        <PhotoViewer photo={photo} hasPrevious={index > 0} hasNext={index < photos.length - 1} onStep={step} />
      </View>

      <View style={[styles.top, { top: insets.top + space.md }]}>
        <IconButton icon="arrow-back" label="Volver" filled onPress={() => goBack('/fotos')} />
        <IconButton icon="trash-outline" label="Eliminar foto" filled onPress={onDelete} />
      </View>

      {/* El panel se apoya sobre la foto, y sube con el teclado. */}
      <KeyboardAvoid pointerEvents="box-none" style={styles.bottom}>
        <PhotoDetails
          photo={photo}
          index={index}
          total={photos.length}
          onStep={step}
          onCaption={(caption) => update(photo.id, { caption })}
          onLink={(dateId) => update(photo.id, { dateId })}
        />
      </KeyboardAvoid>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: viewer.background },
  stage: { flex: 1 },
  top: { position: 'absolute', left: space.lg, right: space.lg, flexDirection: 'row', justifyContent: 'space-between' },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
