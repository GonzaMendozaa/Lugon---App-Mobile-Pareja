import { type RefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance, StyleSheet, View, type ViewInstance } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Text } from '@/components/ui';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/theme-context';
import { layout, radius, space } from '@/theme/tokens';

const THUMB = 46;
const HIDE_MS = 1400;

export interface ScrubMonth {
  key: string;
  label: string;
}

/**
 * Barra para recorrer la galería por mes, como en Google Fotos: aparece al desplazarse
 * y se arrastra para saltar; mientras se arrastra muestra el mes al que se llega.
 * Devuelve el `onScroll` que hay que conectar a la pantalla y el `overlay` que se dibuja encima.
 */
export function useMonthScrubber({
  scrollRef,
  months,
  sections,
}: {
  scrollRef: RefObject<ScrollViewInstance | null>;
  months: ScrubMonth[];
  /** Una referencia por cada mes, para saber dónde empieza */
  sections: RefObject<Record<string, ViewInstance | null>>;
}) {
  const { color } = useTheme();
  const frame = useRef<ViewInstance>(null);
  const scrollY = useSharedValue(0);
  const content = useSharedValue(1);
  const viewport = useSharedValue(1);
  const track = useSharedValue(1);
  const opacity = useSharedValue(0);
  const dragging = useSharedValue(false);

  const [armed, setArmed] = useState(false);
  const [label, setLabel] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** Dónde empieza cada mes dentro del contenido, medido al empezar a arrastrar */
  const starts = useRef<{ label: string; y: number }[]>([]);
  const lastLabel = useRef('');

  useEffect(() => () => clearTimeout(timer.current), []);

  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
      scrollY.set(contentOffset.y);
      content.set(contentSize.height);
      viewport.set(layoutMeasurement.height);
      if (months.length < 2 || contentSize.height <= layoutMeasurement.height * 1.5) return;
      if (!dragging.get()) opacity.set(withSequence(withTiming(1, { duration: 120 }), withDelay(HIDE_MS, withTiming(0, { duration: 250 }))));
      setArmed(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setArmed(false), HIDE_MS + 300);
    },
    [months.length, scrollY, content, viewport, opacity, dragging],
  );

  /** Mide dónde empieza cada mes. La pantalla puede estar desplazada, por eso se suma el desplazamiento. */
  const measure = useCallback(async () => {
    const top = await new Promise<number>((resolve) => (frame.current ? frame.current.measureInWindow((_x, y) => resolve(y)) : resolve(0)));
    const here = scrollY.get();
    const found = await Promise.all(
      months.map(
        (m) =>
          new Promise<{ label: string; y: number }>((resolve) => {
            const node = sections.current?.[m.key];
            if (!node) return resolve({ label: m.label, y: Number.POSITIVE_INFINITY });
            node.measureInWindow((_x, y) => resolve({ label: m.label, y: y - top + here }));
          }),
      ),
    );
    starts.current = found.sort((a, b) => a.y - b.y);
  }, [months, sections, scrollY]);

  const seek = useCallback(
    (fraction: number) => {
      const max = Math.max(0, content.get() - viewport.get());
      const y = Math.min(max, Math.max(0, fraction * max));
      scrollRef.current?.scrollTo({ y, animated: false });
      let current = starts.current[0]?.label ?? '';
      for (const s of starts.current) if (s.y <= y + 60) current = s.label;
      if (current && current !== lastLabel.current) {
        lastLabel.current = current;
        setLabel(current);
        haptic.tap();
      }
    },
    [content, viewport, scrollRef],
  );

  const begin = useCallback(() => {
    clearTimeout(timer.current);
    lastLabel.current = '';
    void measure();
  }, [measure]);

  const finish = useCallback(() => {
    timer.current = setTimeout(() => setArmed(false), HIDE_MS);
    setLabel('');
  }, []);

  const pan = usePanGesture({
    minDistance: 0,
    onActivate: (e) => {
      'worklet';
      dragging.set(true);
      opacity.set(1);
      scheduleOnRN(begin);
      scheduleOnRN(seek, Math.min(1, Math.max(0, e.y / track.get())));
    },
    onUpdate: (e) => {
      'worklet';
      scheduleOnRN(seek, Math.min(1, Math.max(0, e.y / track.get())));
    },
    onDeactivate: () => {
      'worklet';
      dragging.set(false);
      opacity.set(withDelay(HIDE_MS, withTiming(0, { duration: 250 })));
      scheduleOnRN(finish);
    },
  });

  const thumbStyle = useAnimatedStyle(() => {
    const max = Math.max(1, content.get() - viewport.get());
    const f = Math.min(1, Math.max(0, scrollY.get() / max));
    return { transform: [{ translateY: f * Math.max(0, track.get() - THUMB) }, { scaleX: dragging.get() ? 1.6 : 1 }] };
  });
  const fade = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  const overlay = useMemo(
    () => (
      <View ref={frame} collapsable={false} pointerEvents="box-none" style={StyleSheet.absoluteFill}>
        <GestureDetector gesture={pan}>
          <Animated.View
            pointerEvents={armed ? 'auto' : 'none'}
            onLayout={(e) => track.set(e.nativeEvent.layout.height)}
            style={[styles.track, fade]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants">
            <View style={[styles.rail, { backgroundColor: color.border }]} />
            <Animated.View style={[styles.thumb, { backgroundColor: color.ink }, thumbStyle]} />
            {label ? (
              <View style={[styles.bubble, { backgroundColor: color.ink }]}>
                <Text variant="label" tone="inverse" numberOfLines={1}>
                  {label}
                </Text>
              </View>
            ) : null}
          </Animated.View>
        </GestureDetector>
      </View>
    ),
    [pan, armed, label, fade, thumbStyle, track, color.border, color.ink],
  );

  return { onScroll, overlay };
}

const styles = StyleSheet.create({
  track: { position: 'absolute', right: 0, top: 150, bottom: layout.tabBarClearance + space.lg, width: 40, alignItems: 'center' },
  rail: { position: 'absolute', top: 0, bottom: 0, width: 3, borderRadius: 2, opacity: 0.6 },
  thumb: { position: 'absolute', top: 0, width: 6, height: THUMB, borderRadius: radius.pill },
  bubble: { position: 'absolute', right: 44, top: 0, paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.pill },
});
