import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, useReducedMotion, withDelay, withTiming } from 'react-native-reanimated';
import { create } from 'zustand';

import { Icon } from '@/components/ui';
import { useTheme } from '@/theme/theme-context';

const COUNT = 26;
const MAX_DELAY = 1200;
const FALL_MS = 2600;

interface Drop {
  left: number;
  size: number;
  delay: number;
  sway: number;
  tone: number;
}

const makeDrops = (): Drop[] =>
  Array.from({ length: COUNT }, () => ({
    left: Math.random(),
    size: 16 + Math.random() * 22,
    delay: Math.random() * MAX_DELAY,
    sway: (Math.random() - 0.5) * 80,
    tone: Math.floor(Math.random() * 3),
  }));

function Heart({ drop, width, height, tint }: { drop: Drop; width: number; height: number; tint: string }) {
  const fall = useSharedValue(0);

  useEffect(() => {
    fall.set(withDelay(drop.delay, withTiming(1, { duration: FALL_MS, easing: Easing.in(Easing.quad) })));
  }, [drop.delay, fall]);

  const style = useAnimatedStyle(() => ({
    opacity: fall.value === 0 ? 0 : 1 - Math.max(0, fall.value - 0.75) * 4,
    transform: [
      { translateY: -60 + fall.value * (height + 60) },
      { translateX: Math.sin(fall.value * Math.PI * 2) * drop.sway },
    ],
  }));

  return (
    <Animated.View style={[styles.heart, { left: drop.left * (width - drop.size) }, style]}>
      <Icon name="heart" size={drop.size} color={tint} />
    </Animated.View>
  );
}

const useRain = create<{ run: number }>(() => ({ run: 0 }));
let runs = 0;

/** Dispara una lluvia de corazones (la dibuja `HeartRainHost`). */
export function celebrate() {
  runs += 1;
  useRain.setState({ run: runs });
}

const stop = () => useRain.setState({ run: 0 });

export function HeartRainHost() {
  const run = useRain((s) => s.run);
  const reduced = useReducedMotion();
  return run && !reduced ? <HeartRain key={run} onDone={stop} /> : null;
}

/** Lluvia de corazones de una sola vez. No intercepta toques. */
function HeartRain({ onDone }: { onDone: () => void }) {
  const { color } = useTheme();
  const { width, height } = useWindowDimensions();
  const [drops] = useState(makeDrops);
  const tones = [color.danger, color.tint.peach.bg, color.tint.lilac.bg];

  useEffect(() => {
    const timer = setTimeout(onDone, MAX_DELAY + FALL_MS);
    return () => clearTimeout(timer);
  }, [onDone]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {drops.map((drop, i) => (
        <Heart key={i} drop={drop} width={width} height={height} tint={tones[drop.tone]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  heart: { position: 'absolute', top: 0 },
});
