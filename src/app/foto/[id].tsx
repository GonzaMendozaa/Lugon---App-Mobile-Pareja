import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { PhotoViewer } from '@/components/photo-viewer';
import { Avatar, Button, Empty, Field, IconButton, Reveal, Screen, Text } from '@/components/ui';
import { useCouple, usePhotos } from '@/data';
import { formatShort } from '@/lib/date';
import { confirmAsync } from '@/lib/confirm';
import { goBack } from '@/lib/nav';
import { space } from '@/theme/tokens';

export default function PhotoDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { photos, update, remove } = usePhotos();
  const { nameOf } = useCouple();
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

  const ratio = photo.width && photo.height ? Math.min(1.4, Math.max(0.7, photo.width / photo.height)) : 1;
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
    <Screen clearTabBar={false}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: space.lg, paddingBottom: space.md }}>
        <IconButton icon="arrow-back" label="Volver" filled onPress={() => goBack('/fotos')} />
        <IconButton icon="trash-outline" label="Eliminar foto" filled onPress={onDelete} />
      </View>

      <PhotoViewer photo={photo} ratio={ratio} hasPrevious={index > 0} hasNext={index < photos.length - 1} onStep={step} />

      {photos.length > 1 ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.lg, paddingTop: space.md }}>
          <IconButton icon="chevron-back" label="Foto anterior" onPress={() => step(-1)} />
          <Text variant="label" tone="muted">
            {index + 1} de {photos.length}
          </Text>
          <IconButton icon="chevron-forward" label="Foto siguiente" onPress={() => step(1)} />
        </View>
      ) : null}

      <Reveal index={1} style={{ gap: space.lg, paddingTop: space.xl }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Avatar name={nameOf(photo.by)} tint={photo.by === 'a' ? 'green' : 'peach'} />
          <Text variant="label" tone="muted">
            {nameOf(photo.by)} · {formatShort(photo.createdAt)}
          </Text>
        </View>
        <Field
          key={photo.id}
          label="Pie de foto"
          value={photo.caption}
          onChangeText={(caption) => update(photo.id, { caption })}
          placeholder="¿Qué recuerdan de este momento?"
          multiline
        />
      </Reveal>
    </Screen>
  );
}
