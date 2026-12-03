import { Image } from 'expo-image';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

const DRIFT_MS = 14_000;

/** Foto de fondo que respira: un acercamiento muy lento, y fundido cuando cambia. */
export function LivingPhoto({ uri, delay = 0 }: { uri: string; delay?: number }) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reduced) return;
    // `delay` desfasa las tarjetas para que no se muevan al unísono.
    const timer = setTimeout(() => {
      progress.set(withRepeat(withTiming(1, { duration: DRIFT_MS, easing: Easing.inOut(Easing.sin) }), -1, true));
    }, delay);
    return () => clearTimeout(timer);
  }, [reduced, delay, progress]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: 1 + progress.value * 0.08 }] }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={900} />
    </Animated.View>
  );
}
