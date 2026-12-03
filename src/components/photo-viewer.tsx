import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type ViewInstance } from 'react-native';
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { haptic } from '@/lib/haptics';
import { takePhotoOrigin } from '@/lib/photo-origin';
import { type Photo } from '@/store/store';
import { motion } from '@/theme/tokens';

const MAX_ZOOM = 4;
const DOUBLE_TAP_ZOOM = 2.5;
/** Cuánto hay que arrastrar para pasar de foto. */
const SWIPE_DISTANCE = 70;

type Props = {
  photo: Photo;
  hasPrevious: boolean;
  hasNext: boolean;
  /** -1 = la anterior, 1 = la siguiente */
  onStep: (step: -1 | 1) => void;
};

type Size = { width: number; height: number };

/** El rectángulo más grande con esa proporción que entra en el marco. */
const contain = (frame: Size, ratio: number): Size =>
  ratio > frame.width / frame.height
    ? { width: frame.width, height: frame.width / ratio }
    : { width: frame.height * ratio, height: frame.height };

/**
 * Foto completa, sin recortes: se desliza a los costados para pasar a otra, se
 * hace zoom con dos dedos (o doble toque) y, al abrirse, crece desde su miniatura.
 */
export function PhotoViewer({ photo, hasPrevious, hasNext, onStep }: Props) {
  const reduced = useReducedMotion();
  const frame = useRef<ViewInstance>(null);
  const opened = useRef(false);
  const [zoomed, setZoomed] = useState(false);
  const [space, setSpace] = useState<Size | null>(null);
  // Fotos sin tamaño guardado: se usa el que informa la imagen al cargar.
  const [loaded, setLoaded] = useState<{ id: string; ratio: number } | null>(null);

  const ratio =
    photo.width && photo.height ? photo.width / photo.height : loaded?.id === photo.id ? loaded.ratio : 1;
  const box = space ? contain(space, ratio) : null;

  const frameW = useSharedValue(0);
  const frameH = useSharedValue(0);
  const boxW = useSharedValue(0);
  const boxH = useSharedValue(0);
  const scale = useSharedValue(1);
  const startScale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const slide = useSharedValue(0);

  // Apertura desde la miniatura.
  const growX = useSharedValue(0);
  const growY = useSharedValue(0);
  const growW = useSharedValue(1);
  const growH = useSharedValue(1);

  useEffect(() => {
    boxW.set(box?.width ?? 0);
    boxH.set(box?.height ?? 0);
  }, [box?.width, box?.height, boxW, boxH]);

  // Cada foto nueva empieza sin zoom.
  useEffect(() => {
    scale.set(1);
    x.set(0);
    y.set(0);
  }, [photo.id, scale, x, y]);

  const onLayout = () => {
    frame.current?.measureInWindow((px, py, width, height) => {
      if (!width || !height) return;
      setSpace({ width, height });
      frameW.set(width);
      frameH.set(height);
      if (opened.current) return;
      opened.current = true;
      const from = takePhotoOrigin(photo.id);
      if (!from || reduced) return;
      const to = contain({ width, height }, ratio);
      growX.set(from.x + from.width / 2 - (px + width / 2));
      growY.set(from.y + from.height / 2 - (py + height / 2));
      growW.set(from.width / to.width);
      growH.set(from.height / to.height);
      const spring = { damping: 22, stiffness: 200, mass: 0.8 };
      growX.set(withSpring(0, spring));
      growY.set(withSpring(0, spring));
      growW.set(withSpring(1, spring));
      growH.set(withSpring(1, spring));
    });
  };

  const settleZoom = (zoom: number) => {
    setZoomed(zoom > 1);
  };

  const step = (direction: -1 | 1) => {
    setZoomed(false);
    haptic.tap();
    onStep(direction);
  };

  const resetZoom = () => {
    'worklet';
    scale.set(withTiming(1, { duration: motion.duration.base }));
    x.set(withTiming(0, { duration: motion.duration.base }));
    y.set(withTiming(0, { duration: motion.duration.base }));
  };

  /** No deja correr la foto ampliada más allá de sus bordes. */
  const clamp = (value: number, size: number, view: number, zoom: number) => {
    'worklet';
    const limit = Math.max(0, (size * zoom - view) / 2);
    return Math.min(limit, Math.max(-limit, value));
  };

  const pan = usePanGesture({
    // Sin zoom solo se toma el movimiento horizontal.
    activeOffsetX: [-12, 12],
    failOffsetY: zoomed ? undefined : [-14, 14],
    maxPointers: 1,
    onActivate: () => {
      'worklet';
      startX.set(x.get());
      startY.set(y.get());
    },
    onUpdate: (e) => {
      'worklet';
      if (scale.get() > 1) {
        x.set(clamp(startX.get() + e.translationX, boxW.get(), frameW.get(), scale.get()));
        y.set(clamp(startY.get() + e.translationY, boxH.get(), frameH.get(), scale.get()));
        return;
      }
      const blocked = (e.translationX > 0 && !hasPrevious) || (e.translationX < 0 && !hasNext);
      slide.set(blocked ? e.translationX / 4 : e.translationX);
    },
    onDeactivate: (e) => {
      'worklet';
      if (scale.get() > 1) return;
      const direction = e.translationX < 0 ? 1 : -1;
      const allowed = direction === 1 ? hasNext : hasPrevious;
      if (!e.canceled && allowed && Math.abs(e.translationX) > SWIPE_DISTANCE) {
        // La nueva foto entra desde el lado contrario.
        slide.set(direction * frameW.get() * 0.6);
        scheduleOnRN(step, direction);
      }
      slide.set(withSpring(0, motion.spring));
    },
  });

  const pinch = usePinchGesture({
    onActivate: () => {
      'worklet';
      startScale.set(scale.get());
    },
    onUpdate: (e) => {
      'worklet';
      const next = Math.min(MAX_ZOOM, Math.max(1, startScale.get() * e.scale));
      scale.set(next);
      x.set(clamp(x.get(), boxW.get(), frameW.get(), next));
      y.set(clamp(y.get(), boxH.get(), frameH.get(), next));
    },
    onDeactivate: () => {
      'worklet';
      if (scale.get() < 1.05) resetZoom();
      scheduleOnRN(settleZoom, scale.get() < 1.05 ? 1 : scale.get());
    },
  });

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    // Con tolerancia corta, un arrastre no cuenta como toque y no tiene que esperarlo.
    maxDistance: 12,
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled) return;
      if (scale.get() > 1) {
        resetZoom();
        scheduleOnRN(settleZoom, 1);
      } else {
        scale.set(withTiming(DOUBLE_TAP_ZOOM, { duration: motion.duration.base }));
        scheduleOnRN(settleZoom, DOUBLE_TAP_ZOOM);
      }
    },
  });

  const gesture = useSimultaneousGestures(doubleTap, pinch, pan);

  const imageStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: growX.get() + x.get() + slide.get() },
      { translateY: growY.get() + y.get() },
      { scaleX: growW.get() * scale.get() },
      { scaleY: growH.get() * scale.get() },
    ],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <View
        ref={frame}
        onLayout={onLayout}
        collapsable={false}
        accessibilityRole="image"
        accessibilityLabel={photo.caption || 'Foto'}
        style={styles.frame}>
        {box ? (
          <Animated.View style={[box, imageStyle]}>
            <Image
              source={{ uri: photo.uri }}
              style={StyleSheet.absoluteFill}
              contentFit="contain"
              transition={150}
              onLoad={(e) => setLoaded({ id: photo.id, ratio: e.source.width / e.source.height })}
            />
          </Animated.View>
        ) : null}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
