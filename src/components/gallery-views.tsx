import { Image } from 'expo-image';
import { router } from 'expo-router';
import { type RefObject } from 'react';
import { ScrollView, StyleSheet, View, type ViewInstance } from 'react-native';

import { PhotoMosaic } from '@/components/photo-mosaic';
import { ScorePill } from '@/components/sparkles';
import { Button, PressableScale, SectionLabel, Text } from '@/components/ui';
import { type MonthGroup, type PlaceGroup, type Memory } from '@/lib/gallery';
import { formatShort } from '@/lib/date';
import { type DatePlan, type Photo } from '@/store/store';
import { useTheme } from '@/theme/theme-context';
import { onPhoto, radius, space } from '@/theme/tokens';

/** "Un día como hoy": fotos de este mismo día en meses o años anteriores. */
export function MemoriesStrip({ memories }: { memories: Memory<Photo>[] }) {
  const { color } = useTheme();
  if (memories.length === 0) return null;
  return (
    <View style={{ gap: space.sm }}>
      <SectionLabel>Un día como hoy</SectionLabel>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        {memories.map(({ photo, label }) => (
          <PressableScale
            key={photo.id}
            accessibilityRole="imagebutton"
            accessibilityLabel={`${label}: ${photo.caption || 'foto'}`}
            scaleTo={0.97}
            onPress={() => router.push({ pathname: '/foto/[id]', params: { id: photo.id } })}
            style={[styles.memory, { backgroundColor: color.surfaceMuted }]}>
            <Image source={{ uri: photo.uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
            <View style={[StyleSheet.absoluteFill, { backgroundColor: onPhoto.scrim }]} />
            <Text variant="label" style={{ color: onPhoto.ink, padding: space.md }}>
              {label}
            </Text>
          </PressableScale>
        ))}
      </ScrollView>
    </View>
  );
}

/** Fotos separadas por mes (siempre), cada mes con su recap. */
export function MonthSections({ groups, sections }: { groups: MonthGroup<Photo>[]; sections?: RefObject<Record<string, ViewInstance | null>> }) {
  return (
    <View style={{ gap: space.xl }}>
      {groups.map((g) => (
        <View
          key={g.key}
          collapsable={false}
          ref={(node) => {
            if (sections?.current) sections.current[g.key] = node;
          }}
          style={{ gap: space.sm }}>
          <View style={styles.monthHead}>
            <View style={{ flex: 1 }}>
              <Text variant="heading">{g.label}</Text>
              <Text variant="caption" tone="muted">
                {g.photos.length} {g.photos.length === 1 ? 'foto' : 'fotos'}
              </Text>
            </View>
            {g.photos.length > 1 ? (
              <Button variant="secondary" icon="play" label="Recap" onPress={() => router.push({ pathname: '/recap', params: { month: g.key } })} />
            ) : null}
          </View>
          <PhotoMosaic photos={g.photos} />
        </View>
      ))}
    </View>
  );
}

/** Lugares donde estuvieron, con su foto, cuántas veces fueron y el puntaje. */
export function PlaceCards({ groups }: { groups: PlaceGroup<Photo, DatePlan>[] }) {
  const { color } = useTheme();
  if (groups.length === 0) {
    return (
      <Text variant="label" tone="muted">
        Cuando vinculen fotos a una cita con lugar, el lugar aparece acá con su recap. Se vincula desde los detalles de cada foto.
      </Text>
    );
  }
  return (
    <View style={{ gap: space.md }}>
      {groups.map((g) => (
        <PressableScale
          key={g.key}
          accessibilityRole="button"
          accessibilityLabel={`Recap de ${g.name}`}
          scaleTo={0.98}
          onPress={() => router.push({ pathname: '/recap', params: { place: g.key } })}
          style={[styles.place, { backgroundColor: color.surfaceMuted }]}>
          <Image source={{ uri: g.photos[0].uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: onPhoto.scrimStrong }]} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {g.average !== null ? <ScorePill score={g.average} /> : <View />}
            <Text variant="label" style={{ color: onPhoto.ink }}>
              {g.photos.length} {g.photos.length === 1 ? 'foto' : 'fotos'}
            </Text>
          </View>
          <View>
            <Text variant="title" style={{ color: onPhoto.ink }} numberOfLines={2}>
              {g.name}
            </Text>
            <Text variant="label" style={{ color: onPhoto.ink, opacity: 0.85 }}>
              {g.dates.length === 1 ? `Una visita · ${formatShort(g.last)}` : `${g.dates.length} visitas · la última ${formatShort(g.last)}`}
            </Text>
          </View>
        </PressableScale>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  memory: { width: 150, height: 190, borderRadius: radius.lg, overflow: 'hidden', justifyContent: 'flex-end' },
  monthHead: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  place: { height: 190, borderRadius: radius.xl, overflow: 'hidden', padding: space.lg, justifyContent: 'space-between' },
});
