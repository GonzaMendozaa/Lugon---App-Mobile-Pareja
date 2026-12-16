import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { Avatar, PressableScale, Text } from '@/components/ui';
import { haptic } from '@/lib/haptics';
import { formatScore, MAX_SCORE, SCORE_WORDS, type Slot } from '@/lib/reviews';
import { useTheme } from '@/theme/theme-context';
import { motion, radius, space, type TintName } from '@/theme/tokens';

/** Destello de cuatro puntas, más gordito que el de las ilustraciones para que se lea como puntaje. */
const PLUMP = 'M0-11C1.5-4.5 4.5-1.5 11 0C4.5 1.5 1.5 4.5 0 11C-1.5 4.5-4.5 1.5-11 0C-4.5-1.5-1.5-4.5 0-11Z';

/** Cada persona tiene siempre el mismo color, en los dos teléfonos. */
export const SLOT_TINT: Record<Slot, TintName> = { a: 'green', b: 'peach' };

/** Un destello. Al llenarse da un giro con rebote. */
export function SparkleIcon({ size = 24, filled, delay = 0 }: { size?: number; filled: boolean; delay?: number }) {
  const { color } = useTheme();
  const reduced = useReducedMotion();
  const pop = useSharedValue(1);
  const turn = useSharedValue(0);
  const was = useRef(filled);

  useEffect(() => {
    if (filled && !was.current && !reduced) {
      pop.set(withDelay(delay, withSequence(withTiming(1.45, { duration: 110 }), withSpring(1, motion.spring))));
      turn.set(withDelay(delay, withTiming(turn.get() + 90, { duration: 380 })));
    }
    was.current = filled;
  }, [filled, delay, reduced, pop, turn]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: pop.get() }, { rotate: `${turn.get()}deg` }] }));
  const { bg, ink } = color.tint.yellow;

  return (
    <Animated.View style={style}>
      <Svg width={size} height={size} viewBox="-12 -12 24 24">
        <Path
          d={PLUMP}
          fill={filled ? bg : 'none'}
          stroke={filled ? ink : color.borderStrong}
          strokeWidth={filled ? 1.1 : 1.3}
          strokeLinejoin="round"
        />
      </Svg>
    </Animated.View>
  );
}

/** Cinco destellos. Tocar uno puntúa; tocar el mismo otra vez saca el puntaje. */
export function SparkleRating({
  value,
  onChange,
  size = 36,
  label = 'Puntaje',
}: {
  value: number;
  /** Sin esta función los destellos solo se muestran */
  onChange?: (score: number) => void;
  size?: number;
  label?: string;
}) {
  const stars = Array.from({ length: MAX_SCORE }, (_, i) => i + 1);
  const gap = size * 0.18;

  if (!onChange) {
    return (
      <View accessibilityRole="image" accessibilityLabel={`${label}: ${value} de ${MAX_SCORE}`} style={{ flexDirection: 'row', gap }}>
        {stars.map((n) => (
          <SparkleIcon key={n} size={size} filled={n <= value} />
        ))}
      </View>
    );
  }

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', gap }}>
      {stars.map((n) => (
        <PressableScale
          key={n}
          accessibilityRole="radio"
          accessibilityLabel={`${n} de ${MAX_SCORE}`}
          accessibilityState={{ checked: n === value }}
          hitSlop={4}
          scaleTo={0.8}
          onPress={() => {
            haptic.tap();
            onChange(n === value ? 0 : n);
          }}>
          {/* Al subir el puntaje los destellos se encienden uno tras otro. */}
          <SparkleIcon size={size} filled={n <= value} delay={Math.max(0, n - 1) * 45} />
        </PressableScale>
      ))}
    </View>
  );
}

/** Puntaje con su frase ("Muy lindo"), que cambia al elegir. */
export function ScorePicker({ value, onChange, label }: { value: number; onChange: (score: number) => void; label: string }) {
  return (
    <View style={{ gap: space.sm, alignItems: 'flex-start' }}>
      <SparkleRating value={value} onChange={onChange} size={40} label={label} />
      <Animated.View key={value} entering={FadeIn.duration(180)}>
        <Text variant="label" tone="muted">
          {value > 0 ? SCORE_WORDS[value] : 'Tocá un destello para puntuar'}
        </Text>
      </Animated.View>
    </View>
  );
}

/** Pastilla chica con el puntaje: un destello y el número. */
export function ScorePill({ score }: { score: number }) {
  const { color } = useTheme();
  return (
    <View style={[styles.pill, { backgroundColor: color.tint.yellow.bg }]} accessibilityLabel={`Puntaje ${formatScore(score)} de ${MAX_SCORE}`}>
      <Svg width={12} height={12} viewBox="-12 -12 24 24">
        <Path d={PLUMP} fill={color.tint.yellow.ink} />
      </Svg>
      <Text variant="caption" style={{ color: color.tint.yellow.ink }}>
        {formatScore(score)}
      </Text>
    </View>
  );
}

/**
 * Lo que dijo una persona, como un globo de diálogo al lado de su avatar.
 * Sin puntaje, el globo queda punteado y avisa que falta.
 */
export function ReviewBubble({
  who,
  name,
  score,
  text,
  mine,
  onPress,
  delay = 0,
}: {
  who: Slot;
  name: string;
  score?: number;
  text?: string;
  /** Es la reseña de quien usa el teléfono: se puede tocar para cambiarla */
  mine?: boolean;
  onPress?: () => void;
  delay?: number;
}) {
  const { color } = useTheme();
  const tint = color.tint[SLOT_TINT[who]];
  const done = !!score;

  const bubble = (
    <View
      style={[
        styles.bubble,
        done
          ? { backgroundColor: tint.bg, borderColor: tint.bg }
          : { backgroundColor: 'transparent', borderColor: color.borderStrong, borderStyle: 'dashed' },
      ]}>
      {done ? (
        <>
          <View style={styles.scoreRow}>
            <SparkleRating value={score} size={18} label={`Puntaje de ${name}`} />
            <Text variant="label" style={{ color: tint.ink }}>
              {formatScore(score)}/{MAX_SCORE}
            </Text>
          </View>
          {text ? (
            <Text variant="body" style={{ color: tint.ink }}>
              “{text}”
            </Text>
          ) : null}
        </>
      ) : (
        <Text variant="label" tone="muted">
          {mine ? 'Tocá para puntuar' : `${name} todavía no puntuó`}
        </Text>
      )}
    </View>
  );

  return (
    <Animated.View entering={FadeInDown.delay(delay).springify().damping(motion.spring.damping)} style={styles.line}>
      <Avatar name={name} tint={SLOT_TINT[who]} size={36} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="caption" tone="muted">
          {name}
          {mine ? ' (vos)' : ''}
        </Text>
        {onPress ? (
          <PressableScale accessibilityRole="button" accessibilityLabel={`Puntaje de ${name}`} onPress={onPress} scaleTo={0.98}>
            {bubble}
          </PressableScale>
        ) : (
          bubble
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm },
  // La esquina de arriba a la izquierda queda recta: es la "colita" del globo, que apunta al avatar.
  bubble: {
    gap: space.xs,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.lg,
    borderTopLeftRadius: 4,
    borderWidth: 1,
  },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
