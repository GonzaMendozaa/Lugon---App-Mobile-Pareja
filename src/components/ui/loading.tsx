import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/theme-context';
import { motion, radius, space } from '@/theme/tokens';

import { Text } from './text';

const STEP_MS = 140;

function Dot({ index, color, size }: { index: number; color: string; size: number }) {
  const reduced = useReducedMotion();
  const up = useSharedValue(0);

  useEffect(() => {
    if (reduced) return;
    up.set(
      withDelay(
        index * STEP_MS,
        withRepeat(withSequence(withTiming(1, { duration: 280 }), withTiming(0, { duration: 280 }), withTiming(0, { duration: 220 })), -1),
      ),
    );
  }, [index, reduced, up]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: -up.get() * size * 0.8 }],
    opacity: 0.45 + up.get() * 0.55,
  }));

  return <Animated.View style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }, style]} />;
}

/** Tres puntos que rebotan: "estoy trabajando". Con "reducir movimiento" quedan quietos. */
export function Dots({ color: tone, size = 7 }: { color?: string; size?: number }) {
  const { color } = useTheme();
  return (
    <View style={[styles.dots, { gap: size * 0.7, height: size * 2 }]}>
      {[0, 1, 2].map((i) => (
        <Dot key={i} index={i} size={size} color={tone ?? color.ink} />
      ))}
    </View>
  );
}

/** Bloque de espera con texto y, si se conoce el avance, una barra. */
export function Loading({ label, progress }: { label: string; progress?: number }) {
  const { color } = useTheme();
  const fill = useSharedValue(progress ?? 0);

  useEffect(() => {
    fill.set(withSpring(progress ?? 0, motion.spring));
  }, [fill, progress]);

  const bar = useAnimatedStyle(() => ({ width: `${Math.min(1, Math.max(0, fill.get())) * 100}%` }));

  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityLiveRegion="polite" style={styles.block}>
      <Dots size={10} />
      <Text variant="bodyStrong" style={{ textAlign: 'center' }}>
        {label}
      </Text>
      {progress === undefined ? null : (
        <View style={[styles.track, { backgroundColor: color.surfaceMuted }]}>
          <Animated.View style={[styles.fill, { backgroundColor: color.accent }, bar]} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  dots: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' },
  block: { alignItems: 'center', gap: space.md, paddingVertical: space.xl },
  track: { alignSelf: 'stretch', height: 8, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill },
});
