import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type ViewInstance } from 'react-native';
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { haptic } from '@/lib/haptics';
import { takePhotoOrigin } from '@/lib/photo-origin';
import { type Photo } from '@/store/store';
import { useTheme } from '@/theme/theme-context';
import { motion, radius } from '@/theme/tokens';

const MAX_ZOOM = 4;
const DOUBLE_TAP_ZOOM = 2.5;
/** Cuánto hay que arrastrar para pasar de foto. */
const SWIPE_DISTANCE = 70;

type Props = {
  photo: Photo;
  ratio: number;
  hasPrevious: boolean;
  hasNext: boolean;
  /** -1 = la anterior, 1 = la siguiente */
  onStep: (step: -1 | 1) => void;
};

/**
 * Foto grande: se desliza a los costados para pasar a otra, se hace zoom con dos
 * dedos (o doble toque) y, al abrirse, crece desde su miniatura.
 */
export function PhotoViewer({ photo, ratio, hasPrevious, hasNext, onStep }: Props) {
  const { color } = useTheme();
  const reduced = useReducedMotion();
  const frame = useRef<ViewInstance>(null);
  const opened = useRef(false);
  const [zoomed, setZoomed] = useState(false);

  const width = useSharedValue(0);
  const height = useSharedValue(0);
  const scale = useSharedValue(1);
  const startScale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const slide = useSharedValue(0);

  // Transformación del marco para la apertura desde la miniatura.
  const growX = useSharedValue(0);
  const growY = useSharedValue(0);
  const growW = useSharedValue(1);
  const growH = useSharedValue(1);

  // Cada foto nueva empieza sin zoom.
  useEffect(() => {
    scale.set(1);
    x.set(0);
    y.set(0);
  }, [photo.id, scale, x, y]);

  const onLayout = () => {
    frame.current?.measureInWindow((px, py, w, h) => {
      width.set(w);
      height.set(h);
      if (opened.current) return;
      opened.current = true;
      const from = takePhotoOrigin(photo.id);
      if (!from || reduced || !w || !h) return;
      growX.set(from.x + from.width / 2 - (px + w / 2));
      growY.set(from.y + from.height / 2 - (py + h / 2));
      growW.set(from.width / w);
      growH.set(from.height / h);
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

  /** Mantiene la foto ampliada cubriendo el marco. */
  const clamp = (value: number, size: number, zoom: number) => {
    'worklet';
    const limit = (size * (zoom - 1)) / 2;
    return Math.min(limit, Math.max(-limit, value));
  };

  const pan = usePanGesture({
    // Sin zoom solo se toma el movimiento horizontal, para no trabar el scroll.
    activeOffsetX: [-12, 12],
    failOffsetY: zoomed ? undefined : [-14, 14],
    maxPointers: 1,
    onActivate: () => {
      'worklet';
      startX.set(x.value);
      startY.set(y.value);
    },
    onUpdate: (e) => {
      'worklet';
      if (scale.value > 1) {
        x.set(clamp(startX.value + e.translationX, width.value, scale.value));
        y.set(clamp(startY.value + e.translationY, height.value, scale.value));
        return;
      }
      const blocked = (e.translationX > 0 && !hasPrevious) || (e.translationX < 0 && !hasNext);
      slide.set(blocked ? e.translationX / 4 : e.translationX);
    },
    onDeactivate: (e) => {
      'worklet';
      if (scale.value > 1) return;
      const direction = e.translationX < 0 ? 1 : -1;
      const allowed = direction === 1 ? hasNext : hasPrevious;
      if (!e.canceled && allowed && Math.abs(e.translationX) > SWIPE_DISTANCE) {
        // La nueva foto entra desde el lado contrario.
        slide.set(direction * width.value * 0.6);
        scheduleOnRN(step, direction);
      }
      slide.set(withSpring(0, motion.spring));
    },
  });

  const pinch = usePinchGesture({
    onActivate: () => {
      'worklet';
      startScale.set(scale.value);
    },
    onUpdate: (e) => {
      'worklet';
      const next = Math.min(MAX_ZOOM, Math.max(1, startScale.value * e.scale));
      scale.set(next);
      x.set(clamp(x.value, width.value, next));
      y.set(clamp(y.value, height.value, next));
    },
    onDeactivate: () => {
      'worklet';
      if (scale.value < 1.05) resetZoom();
      scheduleOnRN(settleZoom, scale.value < 1.05 ? 1 : scale.value);
    },
  });

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    // Con tolerancia corta, un arrastre no cuenta como toque y no tiene que esperarlo.
    maxDistance: 12,
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled) return;
      if (scale.value > 1) {
        resetZoom();
        scheduleOnRN(settleZoom, 1);
      } else {
        scale.set(withTiming(DOUBLE_TAP_ZOOM, { duration: motion.duration.base }));
        scheduleOnRN(settleZoom, DOUBLE_TAP_ZOOM);
      }
    },
  });

  const gesture = useSimultaneousGestures(doubleTap, pinch, pan);

  const frameStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: growX.value }, { translateY: growY.value }, { scaleX: growW.value }, { scaleY: growH.value }],
  }));
  const imageStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value + slide.value }, { translateY: y.value }, { scale: scale.value }],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={frameStyle}>
        <View
          ref={frame}
          onLayout={onLayout}
          accessibilityRole="image"
          accessibilityLabel={photo.caption || 'Foto'}
          style={[styles.frame, { aspectRatio: ratio, backgroundColor: color.surfaceMuted }]}>
          <Animated.View style={[StyleSheet.absoluteFill, imageStyle]}>
            <Image source={{ uri: photo.uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
          </Animated.View>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  frame: { borderRadius: radius.xl, overflow: 'hidden' },
});
