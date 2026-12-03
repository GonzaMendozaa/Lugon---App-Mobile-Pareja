import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Avatar, Button, Empty, Field, IconButton, Reveal, Screen, Text } from '@/components/ui';
import { useCouple, usePhotos } from '@/data';
import { formatShort } from '@/lib/date';
import { confirmAsync } from '@/lib/confirm';
import { goBack } from '@/lib/nav';
import { useTheme } from '@/theme/theme-context';
import { radius, space } from '@/theme/tokens';

export default function PhotoDetail() {
  const { color } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { photos, update, remove } = usePhotos();
  const { nameOf } = useCouple();
  const photo = photos.find((p) => p.id === id);
  const [draft, setDraft] = useState<string | null>(null);

  if (!photo) {
    return (
      <Screen clearTabBar={false}>
        <Empty icon="image-outline" title="Esta foto ya no está" />
        <Button label="Volver" variant="secondary" onPress={() => goBack('/fotos')} />
      </Screen>
    );
  }

  const caption = draft ?? photo.caption;
  const ratio = photo.width && photo.height ? Math.min(1.4, Math.max(0.7, photo.width / photo.height)) : 1;
  const saveCaption = () => {
    if (draft !== null && draft !== photo.caption) update(photo.id, { caption: draft.trim() });
    setDraft(null);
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

      <Reveal>
        <View style={{ aspectRatio: ratio, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: color.surfaceMuted }}>
          <Image source={{ uri: photo.uri }} style={{ flex: 1 }} contentFit="cover" transition={250} />
        </View>
      </Reveal>

      <Reveal index={1} style={{ gap: space.lg, paddingTop: space.xl }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Avatar name={nameOf(photo.by)} tint={photo.by === 'a' ? 'green' : 'peach'} />
          <Text variant="label" tone="muted">
            {nameOf(photo.by)} · {formatShort(photo.createdAt)}
          </Text>
        </View>
        <Field
          label="Pie de foto"
          value={caption}
          onChangeText={setDraft}
          onBlur={saveCaption}
          placeholder="¿Qué recuerdan de este momento?"
          multiline
        />
      </Reveal>
    </Screen>
  );
}
