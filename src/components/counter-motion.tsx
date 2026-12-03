import { useEffect, useState } from 'react';
import { type StyleProp, StyleSheet, type TextStyle, View } from 'react-native';
import Animated, { FadeInDown, FadeOutUp, useReducedMotion } from 'react-native-reanimated';

import { Text } from '@/components/ui';

const COUNT_MS = 1100;

/** La cuenta desde cero se ve una sola vez cada vez que se abre la app. */
let counted = false;

/** Sube desde 0 hasta `target` al abrir la app; después muestra el valor tal cual. */
export function useCountUp(target: number) {
  const reduced = useReducedMotion();
  const [progress, setProgress] = useState(() => (counted || reduced ? 1 : 0));

  useEffect(() => {
    if (counted || reduced) return;
    let frame: number;
    let start: number | undefined;
    const tick = (time: number) => {
      start ??= time;
      const t = Math.min(1, (time - start) / COUNT_MS);
      // Frena al final.
      setProgress(1 - (1 - t) ** 3);
      if (t < 1) frame = requestAnimationFrame(tick);
      else counted = true;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reduced]);

  return Math.round(target * progress);
}

/** Texto que rueda cada vez que cambia (para los segundos). */
export function Rolling({ value, style }: { value: string; style?: StyleProp<TextStyle> }) {
  return (
    <View style={styles.clip}>
      {/* Copia invisible: reserva el ancho. */}
      <Text variant="label" style={[style, styles.ghost]}>
        {value}
      </Text>
      <Animated.View key={value} entering={FadeInDown.duration(260)} exiting={FadeOutUp.duration(200)} style={StyleSheet.absoluteFill}>
        <Text variant="label" style={style}>
          {value}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  ghost: { opacity: 0 },
});
