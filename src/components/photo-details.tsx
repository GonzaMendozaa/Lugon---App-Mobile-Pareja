import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { PhotoLinkSheet } from '@/components/photo-link-sheet';
import { Avatar, Button, Field, Icon, IconButton, PressableScale, Text } from '@/components/ui';
import { useCouple, useDates } from '@/data';
import { formatShort } from '@/lib/date';
import { haptic } from '@/lib/haptics';
import { router } from 'expo-router';
import { type Photo } from '@/store/store';
import { useTheme } from '@/theme/theme-context';
import { layout, radius, space } from '@/theme/tokens';

type Props = {
  photo: Photo;
  index: number;
  total: number;
  onStep: (step: -1 | 1) => void;
  onCaption: (caption: string) => void;
  onLink: (dateId: string | undefined) => void;
};

/** Panel desplegable bajo la foto: posición siempre a la vista; autor, fecha y pie al abrirlo. */
export function PhotoDetails({ photo, index, total, onStep, onCaption, onLink }: Props) {
  const { dates } = useDates();
  const [linking, setLinking] = useState(false);
  const linked = photo.dateId ? dates.find((d) => d.id === photo.dateId) : undefined;
  const { color } = useTheme();
  const { nameOf } = useCouple();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);

  const setPanel = (next: boolean) => {
    if (next === open) return;
    haptic.tap();
    setOpen(next);
  };

  const drag = usePanGesture({
    activeOffsetY: [-12, 12],
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled || Math.abs(e.translationY) < 30) return;
      scheduleOnRN(setPanel, e.translationY < 0);
    },
  });

  return (
    <Animated.View
      layout={LinearTransition.duration(240)}
      style={[styles.panel, { backgroundColor: color.background, paddingBottom: Math.max(insets.bottom, space.md) }]}>
      <GestureDetector gesture={drag}>
        <View>
          <View style={[styles.grabber, { backgroundColor: color.borderStrong }]} />
          <View style={styles.bar}>
            <View style={styles.pager}>
              {total > 1 ? (
                <>
                  <IconButton icon="chevron-back" label="Foto anterior" onPress={() => onStep(-1)} />
                  <Text variant="label" tone="muted">
                    {index + 1} de {total}
                  </Text>
                  <IconButton icon="chevron-forward" label="Foto siguiente" onPress={() => onStep(1)} />
                </>
              ) : null}
            </View>
            <PressableScale
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
              accessibilityLabel={open ? 'Ocultar detalles' : 'Ver detalles'}
              hitSlop={10}
              onPress={() => setPanel(!open)}
              style={styles.toggle}>
              <Text variant="label">Detalles</Text>
              <Icon name={open ? 'chevron-down' : 'chevron-up'} size={18} />
            </PressableScale>
          </View>
        </View>
      </GestureDetector>

      {open ? (
        <Animated.View entering={FadeIn.delay(80)} exiting={FadeOut.duration(100)}>
          <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
            <View style={styles.author}>
              <Avatar name={nameOf(photo.by)} tint={photo.by === 'a' ? 'green' : 'peach'} />
              <Text variant="label" tone="muted">
                {nameOf(photo.by)} · {formatShort(photo.createdAt)}
              </Text>
            </View>
            {linked ? (
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={`Ver la cita ${linked.title}`}
                onPress={() => router.push({ pathname: '/cita/[id]', params: { id: linked.id } })}
                style={[styles.link, { borderColor: color.border, backgroundColor: color.surface }]}>
                <Icon name="calendar-outline" size={20} />
                <View style={{ flex: 1 }}>
                  <Text variant="bodyStrong" numberOfLines={1}>
                    {linked.title}
                  </Text>
                  {linked.placeName ? (
                    <Text variant="caption" tone="muted" numberOfLines={1}>
                      {linked.placeName}
                    </Text>
                  ) : null}
                </View>
                <Icon name="chevron-forward" size={18} color={color.inkSubtle} />
              </PressableScale>
            ) : null}
            <Button
              variant="secondary"
              icon="link-outline"
              label={linked ? 'Cambiar de cita' : 'Vincular a una cita o lugar'}
              onPress={() => setLinking(true)}
            />
            <Field
              key={photo.id}
              label="Pie de foto"
              value={photo.caption}
              onChangeText={onCaption}
              placeholder="¿Qué recuerdan de este momento?"
              multiline
            />
          </ScrollView>
        </Animated.View>
      ) : photo.caption ? (
        <Text variant="body" numberOfLines={1} style={{ paddingTop: space.xs }}>
          {photo.caption}
        </Text>
      ) : null}
      <PhotoLinkSheet visible={linking} onClose={() => setLinking(false)} current={photo.dateId} onPick={onLink} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  panel: {
    width: '100%',
    maxWidth: layout.maxWidth,
    alignSelf: 'center',
    paddingHorizontal: space.xl,
    paddingTop: space.sm,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
  },
  grabber: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: space.xs },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  pager: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  scroll: { maxHeight: 320 },
  content: { gap: space.lg, paddingTop: space.md },
  author: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  link: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.lg, borderWidth: 1 },
});
