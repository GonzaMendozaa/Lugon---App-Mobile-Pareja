import { useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { create } from 'zustand';

import { LivingPhoto } from '@/components/living-photo';
import { Button, Icon, Text } from '@/components/ui';
import { type Anniversary } from '@/lib/anniversary';
import { formatShort } from '@/lib/date';
import { haptic } from '@/lib/haptics';
import { useStore } from '@/store/store';
import { useTheme } from '@/theme/theme-context';
import { celebration, font, radius, space } from '@/theme/tokens';

/** El festejo de mes se va solo; el de año se queda hasta que lo cierren. */
const MONTH_MS = 5500;

const useCelebration = create<{ show: (Anniversary & { run: number }) | null }>(() => ({ show: null }));
let runs = 0;

/** Muestra el festejo de un aniversario (lo dibuja `CelebrationHost`). */
export function celebrate(anniversary: Anniversary) {
  runs += 1;
  useCelebration.setState({ show: { ...anniversary, run: runs } });
}

const close = () => useCelebration.setState({ show: null });

export function CelebrationHost() {
  const show = useCelebration((s) => s.show);

  useEffect(() => {
    if (!show) return;
    haptic.success();
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => back.remove();
  }, [show]);

  if (!show) return null;
  return (
    <Animated.View
      key={show.run}
      entering={FadeIn.duration(350)}
      exiting={FadeOut.duration(250)}
      accessibilityViewIsModal
      style={StyleSheet.absoluteFill}>
      {show.kind === 'year' ? <YearCelebration anniversary={show} /> : <MonthCelebration anniversary={show} />}
    </Animated.View>
  );
}

/* ------------------------------- Mes ------------------------------- */

const RING = 12;
const RING_RADIUS = 92;
const DOT = 14;

/** Un punto del anillo de 12: se encienden en orden los meses cumplidos del año en curso. */
function RingDot({ index, on, last }: { index: number; on: boolean; last: boolean }) {
  const { color } = useTheme();
  const reduced = useReducedMotion();
  const pulse = useSharedValue(1);
  const delay = 250 + index * 70;

  useEffect(() => {
    // El mes recién cumplido late.
    if (!last || reduced) return;
    pulse.set(
      withDelay(delay + 400, withRepeat(withSequence(withTiming(1.5, { duration: 450 }), withTiming(1, { duration: 450 })), 4)),
    );
  }, [last, reduced, delay, pulse]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  const angle = (index / RING) * Math.PI * 2 - Math.PI / 2;

  return (
    <Animated.View
      entering={ZoomIn.delay(delay).springify().damping(11)}
      style={{
        position: 'absolute',
        left: RING_RADIUS + Math.cos(angle) * RING_RADIUS,
        top: RING_RADIUS + Math.sin(angle) * RING_RADIUS,
      }}>
      <Animated.View
        style={[
          { width: DOT, height: DOT, borderRadius: DOT / 2 },
          { backgroundColor: on ? color.tint.peach.ink : color.border },
          style,
        ]}
      />
    </Animated.View>
  );
}

/** Corazón que sube despacio por detrás de la tarjeta. */
function RisingHeart({ left, size, delay, tint, height }: { left: number; size: number; delay: number; tint: string; height: number }) {
  const rise = useSharedValue(0);

  useEffect(() => {
    rise.set(withDelay(delay, withRepeat(withTiming(1, { duration: 4200, easing: Easing.out(Easing.sin) }), -1)));
  }, [delay, rise]);

  const style = useAnimatedStyle(() => ({
    opacity: Math.sin(rise.value * Math.PI) * 0.9,
    transform: [{ translateY: -rise.value * height * 0.75 }, { translateX: Math.sin(rise.value * Math.PI * 3) * 14 }],
  }));

  return (
    <Animated.View style={[styles.rising, { left }, style]}>
      <Icon name="heart" size={size} color={tint} />
    </Animated.View>
  );
}

function MonthCelebration({ anniversary }: { anniversary: Anniversary }) {
  const { color } = useTheme();
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const filled = ((anniversary.months - 1) % RING) + 1;
  const [hearts] = useState(() =>
    Array.from({ length: 9 }, (_, i) => ({
      left: ((i + Math.random() * 0.7) / 9) * (width - 30),
      size: 14 + Math.random() * 16,
      delay: Math.random() * 2500,
    })),
  );

  useEffect(() => {
    const timer = setTimeout(close, MONTH_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Pressable accessibilityLabel="Cerrar festejo" onPress={close} style={[styles.center, { backgroundColor: color.overlay }]}>
      {reduced
        ? null
        : hearts.map((h, i) => (
            <RisingHeart key={i} {...h} height={height} tint={i % 2 ? color.tint.peach.bg : color.tint.lilac.bg} />
          ))}

      <Animated.View
        entering={ZoomIn.springify().damping(14)}
        style={[styles.card, { backgroundColor: color.background }]}>
        <View style={{ width: RING_RADIUS * 2 + DOT, height: RING_RADIUS * 2 + DOT }}>
          {Array.from({ length: RING }, (_, i) => (
            <RingDot key={i} index={i} on={i < filled} last={i === filled - 1} />
          ))}
          <Animated.View entering={FadeIn.delay(500).duration(500)} style={styles.ringCenter}>
            <Text variant="hero" tint="peach">
              {anniversary.months}
            </Text>
            <Text variant="heading" tone="muted">
              {anniversary.months === 1 ? 'mes' : 'meses'}
            </Text>
          </Animated.View>
        </View>

        <Animated.View entering={FadeInDown.delay(1200).duration(500)} style={styles.texts}>
          <Text variant="title" style={styles.centered}>
            Un mes más de ustedes
          </Text>
          <Text variant="label" tone="muted" style={styles.centered}>
            Tocá para seguir
          </Text>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

/* ------------------------------- Año ------------------------------- */

const PIECES = 46;
const BURST_MS = 3200;

interface Piece {
  angle: number;
  speed: number;
  spin: number;
  size: number;
  delay: number;
  tone: number;
  heart: boolean;
}

const makePieces = (): Piece[] =>
  Array.from({ length: PIECES }, (_, i) => ({
    angle: Math.random() * Math.PI * 2,
    speed: 0.35 + Math.random() * 0.65,
    spin: (Math.random() - 0.5) * 900,
    size: 8 + Math.random() * 10,
    delay: Math.random() * 250 + (i % 2) * 1100,
    tone: i % 4,
    heart: i % 3 === 0,
  }));

/** Papelito o corazón que sale disparado desde el centro y cae. */
function Confetti({ piece, reach, tint }: { piece: Piece; reach: number; tint: string }) {
  const t = useSharedValue(0);

  useEffect(() => {
    t.set(withDelay(500 + piece.delay, withTiming(1, { duration: BURST_MS, easing: Easing.out(Easing.quad) })));
  }, [piece.delay, t]);

  const style = useAnimatedStyle(() => ({
    opacity: t.value === 0 ? 0 : 1 - Math.max(0, t.value - 0.6) / 0.4,
    transform: [
      { translateX: Math.cos(piece.angle) * piece.speed * reach * t.value },
      // El último término es la gravedad.
      { translateY: Math.sin(piece.angle) * piece.speed * reach * t.value + t.value * t.value * reach * 0.8 },
      { rotate: `${piece.spin * t.value}deg` },
    ],
  }));

  return (
    <Animated.View style={[styles.piece, style]}>
      {piece.heart ? (
        <Icon name="heart" size={piece.size + 6} color={tint} />
      ) : (
        <View style={{ width: piece.size, height: piece.size * 0.55, borderRadius: 2, backgroundColor: tint }} />
      )}
    </Animated.View>
  );
}

const FAN = [
  { rotate: -11, x: -74, y: 14 },
  { rotate: 10, x: 74, y: 18 },
  { rotate: -1, x: 0, y: 0 },
];

/** Foto estilo polaroid que se abre en abanico. */
function Polaroid({ uri, slot, order }: { uri: string; slot: (typeof FAN)[number]; order: number }) {
  const reduced = useReducedMotion();
  const open = useSharedValue(reduced ? 1 : 0);

  useEffect(() => {
    open.set(withDelay(350 + order * 180, withSpring(1, { damping: 13, stiffness: 120 })));
  }, [order, open]);

  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, open.value * 2),
    transform: [
      { translateX: slot.x * open.value },
      { translateY: slot.y * open.value + (1 - open.value) * 140 },
      { rotate: `${slot.rotate * open.value}deg` },
    ],
  }));

  return (
    <Animated.View style={[styles.polaroid, style]}>
      <View style={styles.polaroidPhoto}>
        <LivingPhoto uri={uri} />
      </View>
    </Animated.View>
  );
}

function YearCelebration({ anniversary }: { anniversary: Anniversary }) {
  const { color } = useTheme();
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const couple = useStore((s) => s.couple);
  const photos = useStore((s) => s.photos);
  const [pieces] = useState(makePieces);
  const [days] = useState(() => (couple ? Math.round((Date.now() - new Date(couple.startDate).getTime()) / 86_400_000) : 0));
  const tones = [celebration.gold, color.tint.peach.bg, color.tint.lilac.bg, color.tint.green.bg];

  // Hasta tres fotos; la más nueva queda al frente (se dibuja última).
  const shown = photos.slice(0, 3).reverse();
  const slots = FAN.slice(FAN.length - shown.length);

  const beat = useSharedValue(1);
  useEffect(() => {
    if (reduced) return;
    beat.set(withRepeat(withSequence(withTiming(1.12, { duration: 380 }), withTiming(1, { duration: 620 })), -1));
  }, [reduced, beat]);
  const beatStyle = useAnimatedStyle(() => ({ transform: [{ scale: beat.value }] }));

  return (
    <View style={[styles.center, { backgroundColor: celebration.night }]}>
      <View style={styles.stage}>
        {shown.length > 0 ? (
          shown.map((p, i) => <Polaroid key={p.id} uri={p.uri} slot={slots[i]} order={i} />)
        ) : (
          <Animated.View style={beatStyle}>
            <Icon name="heart" size={150} color={color.tint.peach.bg} />
          </Animated.View>
        )}
      </View>

      <Animated.View entering={ZoomIn.delay(900).springify().damping(10)} style={styles.yearRow}>
        <Text variant="hero" style={[styles.yearNumber, { color: celebration.gold }]}>
          {anniversary.years}
        </Text>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(1100).duration(600)} style={styles.texts}>
        <Text variant="title" style={[styles.centered, { color: celebration.ink }]}>
          {anniversary.years === 1 ? 'año juntos' : 'años juntos'}
        </Text>
        {couple ? (
          <>
            <Text style={[styles.names, { color: celebration.ink }]}>
              {couple.nameA} & {couple.nameB}
            </Text>
            <Text variant="label" style={[styles.centered, { color: celebration.inkSoft }]}>
              Desde el {formatShort(couple.startDate)} · {days.toLocaleString('es')} días
            </Text>
          </>
        ) : null}
      </Animated.View>

      <Animated.View entering={FadeIn.delay(1800)} style={styles.button}>
        <Button variant="secondary" icon="heart" label="Seguir juntos" onPress={close} />
      </Animated.View>

      {reduced ? null : (
        <View pointerEvents="none" style={[styles.burst, { left: width / 2, top: height * 0.34 }]}>
          {pieces.map((piece, i) => (
            <Confetti key={i} piece={piece} reach={height * 0.45} tint={tones[piece.tone]} />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl, overflow: 'hidden' },
  card: { alignItems: 'center', gap: space.xl, padding: space.xxl, borderRadius: radius.xl, width: '100%', maxWidth: 340 },
  ringCenter: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  texts: { alignItems: 'center', gap: space.xs },
  centered: { textAlign: 'center' },
  rising: { position: 'absolute', bottom: 0 },
  stage: { height: 230, alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch' },
  polaroid: { position: 'absolute', padding: 8, paddingBottom: 28, borderRadius: radius.sm, backgroundColor: celebration.ink },
  polaroidPhoto: { width: 130, height: 150, overflow: 'hidden', borderRadius: 2 },
  yearRow: { paddingTop: space.lg },
  yearNumber: { fontSize: 140, lineHeight: 144 },
  names: { fontFamily: font.displayItalic, fontSize: 34, lineHeight: 42, textAlign: 'center', paddingTop: space.md },
  button: { paddingTop: space.xxl, alignSelf: 'stretch', maxWidth: 300, width: '100%', marginHorizontal: 'auto' },
  burst: { position: 'absolute', width: 0, height: 0 },
  piece: { position: 'absolute' },
});
