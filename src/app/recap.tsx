import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScorePill, SparkleIcon } from '@/components/sparkles';
import { Button, Empty, IconButton, Screen, Text } from '@/components/ui';
import { useCouple, useDates, usePhotos, useReviews } from '@/data';
import { formatShort } from '@/lib/date';
import { groupByMonth, groupOf, monthLabel, photosOfDate } from '@/lib/gallery';
import { haptic } from '@/lib/haptics';
import { goBack } from '@/lib/nav';
import { onPhoto, space, viewer } from '@/theme/tokens';

const SLIDE_MS = 4200;

/** Barra de avance de una diapositiva: llena mientras corre, entera si ya pasó. */
function Segment({ state, running }: { state: 'done' | 'now' | 'next'; running: boolean }) {
  const reduced = useReducedMotion();
  const fill = useSharedValue(state === 'done' ? 1 : 0);

  useEffect(() => {
    if (state === 'done') fill.set(1);
    else if (state === 'next') fill.set(0);
    else if (!running || reduced) fill.set(withTiming(fill.get(), { duration: 0 }));
    else {
      fill.set(0);
      fill.set(withTiming(1, { duration: SLIDE_MS }));
    }
  }, [state, running, reduced, fill]);

  const style = useAnimatedStyle(() => ({ width: `${fill.get() * 100}%` }));
  return (
    <View style={styles.segment}>
      <Animated.View style={[styles.segmentFill, style]} />
    </View>
  );
}

/** Recap en pantalla completa: pasa las fotos de un lugar, una cita o un mes como una historia. */
export default function Recap() {
  const { date, place, month } = useLocalSearchParams<{ date?: string; place?: string; month?: string }>();
  const { photos } = usePhotos();
  const { dates } = useDates();
  const { reviews } = useReviews();
  const { nameOf } = useCouple();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const recap = useMemo(() => {
    const byTime = (list: typeof photos) => [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    if (place) {
      const group = groupOf(place, dates, photos, reviews);
      if (!group) return null;
      return {
        title: group.name,
        subtitle: `${group.dates.length} ${group.dates.length === 1 ? 'visita' : 'visitas'}`,
        photos: byTime(group.photos),
        average: group.average,
      };
    }
    if (date) {
      const found = dates.find((d) => d.id === date);
      if (!found) return null;
      return { title: found.title, subtitle: found.placeName || formatShort(found.when), photos: byTime(photosOfDate(photos, date)), average: null };
    }
    if (month) {
      const group = groupByMonth(photos).find((g) => g.key === month);
      return { title: monthLabel(month), subtitle: 'Un mes de ustedes', photos: byTime(group?.photos ?? []), average: null };
    }
    return null;
  }, [date, place, month, photos, dates, reviews]);

  const total = recap?.photos.length ?? 0;
  const last = total; // después de la última foto va la diapositiva de cierre
  const running = !paused && index < last;

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setIndex((i) => Math.min(i + 1, last)), SLIDE_MS);
    return () => clearTimeout(timer);
  }, [index, running, last]);

  if (!recap || total === 0) {
    return (
      <Screen clearTabBar={false}>
        <Empty icon="images-outline" title="Todavía no hay fotos para este recap" />
        <Button label="Volver" variant="secondary" onPress={() => goBack('/fotos')} />
      </Screen>
    );
  }

  const go = (to: number) => {
    haptic.tap();
    setIndex(Math.max(0, Math.min(to, last)));
  };
  const photo = recap.photos[index];
  const linked = photo?.dateId ? dates.find((d) => d.id === photo.dateId) : undefined;

  return (
    <View style={[styles.screen, { paddingTop: insets.top + space.md, paddingBottom: Math.max(insets.bottom, space.lg) }]}>
      <StatusBar style="light" />

      <View style={styles.bars}>
        {Array.from({ length: total }, (_, i) => (
          <Segment key={i} state={i < index ? 'done' : i === index ? 'now' : 'next'} running={running} />
        ))}
      </View>

      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text variant="heading" style={{ color: onPhoto.ink }} numberOfLines={1}>
            {recap.title}
          </Text>
          <Text variant="caption" style={{ color: onPhoto.ink, opacity: 0.8 }}>
            {recap.subtitle} · {total} {total === 1 ? 'foto' : 'fotos'}
          </Text>
        </View>
        <IconButton icon={paused ? 'play' : 'pause'} label={paused ? 'Seguir' : 'Pausar'} filled onPress={() => setPaused((p) => !p)} />
        <IconButton icon="close" label="Cerrar" filled onPress={() => goBack('/fotos')} />
      </View>

      <View style={styles.stage}>
        {photo ? (
          <Animated.View key={photo.id} entering={FadeIn.duration(350)} exiting={FadeOut.duration(150)} style={StyleSheet.absoluteFill}>
            <Image source={{ uri: photo.uri }} style={StyleSheet.absoluteFill} contentFit="contain" />
          </Animated.View>
        ) : (
          <Animated.View entering={FadeIn.duration(400)} style={styles.end}>
            <SparkleIcon size={56} filled />
            <Text variant="title" style={{ color: onPhoto.ink, textAlign: 'center' }}>
              {recap.title}
            </Text>
            <Text variant="body" style={{ color: onPhoto.ink, opacity: 0.85, textAlign: 'center' }}>
              {total} {total === 1 ? 'recuerdo' : 'recuerdos'} · {recap.subtitle}
            </Text>
            {recap.average !== null ? <ScorePill score={recap.average} /> : null}
            <Button variant="secondary" icon="refresh" label="Verlo de nuevo" onPress={() => go(0)} />
          </Animated.View>
        )}
        {/* Tocar la izquierda vuelve; la derecha avanza. Mantener apretado pausa. */}
        <View style={styles.touch} pointerEvents="box-none">
          <Pressable accessibilityRole="button" accessibilityLabel="Foto anterior" style={{ flex: 1 }} onPress={() => go(index - 1)} onLongPress={() => setPaused(true)} />
          <Pressable accessibilityRole="button" accessibilityLabel="Foto siguiente" style={{ flex: 2 }} onPress={() => go(index + 1)} onLongPress={() => setPaused(true)} />
        </View>
      </View>

      {photo ? (
        <Animated.View key={`cap-${photo.id}`} entering={FadeIn.delay(200)} style={styles.caption}>
          {photo.caption ? (
            <Text variant="bodyStrong" style={{ color: onPhoto.ink }}>
              {photo.caption}
            </Text>
          ) : null}
          <Text variant="caption" style={{ color: onPhoto.ink, opacity: 0.8 }}>
            {nameOf(photo.by)} · {formatShort(photo.createdAt)}
            {linked && place ? ` · ${linked.title}` : ''}
          </Text>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: viewer.background, paddingHorizontal: space.lg, gap: space.md },
  bars: { flexDirection: 'row', gap: 4 },
  segment: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.3)', overflow: 'hidden' },
  segmentFill: { height: 3, backgroundColor: '#FFFFFF' },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  stage: { flex: 1 },
  touch: { ...StyleSheet.absoluteFill, flexDirection: 'row' },
  end: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: space.lg, padding: space.xl },
  caption: { minHeight: 56, gap: 2 },
});
