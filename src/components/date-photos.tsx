import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AddPhotoSheet } from '@/components/add-photo-sheet';
import { Button, Card, PressableScale, SectionLabel, Text } from '@/components/ui';
import { usePhotos } from '@/data';
import { photosOfDate } from '@/lib/gallery';
import { type DatePlan } from '@/store/store';
import { useTheme } from '@/theme/theme-context';
import { radius, space } from '@/theme/tokens';

/** Las fotos de esta cita: se ven en fila, se agregan directo y llevan al recap. */
export function DatePhotos({ date }: { date: DatePlan }) {
  const { color } = useTheme();
  const { photos, add } = usePhotos();
  const [adding, setAdding] = useState(false);
  const mine = photosOfDate(photos, date.id);

  return (
    <>
      <SectionLabel>Fotos de la cita</SectionLabel>
      <Card style={{ gap: space.md }}>
        {mine.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
            {mine.map((p) => (
              <PressableScale
                key={p.id}
                accessibilityRole="imagebutton"
                accessibilityLabel={p.caption || 'Foto de la cita'}
                scaleTo={0.96}
                onPress={() => {
                  router.push({ pathname: '/foto/[id]', params: { id: p.id } });
                }}>
                <Image source={{ uri: p.uri }} style={[styles.thumb, { backgroundColor: color.surfaceMuted }]} contentFit="cover" transition={200} />
              </PressableScale>
            ))}
          </ScrollView>
        ) : (
          <Text variant="label" tone="muted">
            Todavía no hay fotos de esta cita. Súmenlas acá, o vinculen una que ya tengan desde la foto.
          </Text>
        )}
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <View style={{ flex: 1 }}>
            <Button variant="secondary" icon="add" label="Agregar fotos" onPress={() => setAdding(true)} />
          </View>
          {mine.length > 1 ? (
            <View style={{ flex: 1 }}>
              <Button icon="play" label="Ver recap" onPress={() => router.push({ pathname: '/recap', params: { date: date.id } })} />
            </View>
          ) : null}
        </View>
      </Card>
      <AddPhotoSheet visible={adding} onClose={() => setAdding(false)} onPicked={(items) => add(items.map((i) => ({ ...i, dateId: date.id })))} />
    </>
  );
}

const styles = StyleSheet.create({
  thumb: { width: 110, height: 140, borderRadius: radius.md },
});
