import { type ReactNode, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/theme-context';
import { radius, space } from '@/theme/tokens';

import { Icon, type IconName } from './icon';
import { Text } from './text';

export interface SwipeAction {
  label: string;
  icon: IconName;
  onTrigger: () => void;
}

type PanelProps = { action: SwipeAction; progress: SharedValue<number>; bg: string; fg: string; end?: boolean };

function Panel({ action, progress, bg, fg, end }: PanelProps) {
  // Oculto en reposo: si no, sus bordes se asoman detrás de la fila.
  const shown = useAnimatedStyle(() => ({ opacity: progress.value > 0.01 ? 1 : 0 }));
  return (
    <Animated.View style={[styles.panel, { backgroundColor: bg, justifyContent: end ? 'flex-end' : 'flex-start' }, shown]}>
      <Icon name={action.icon} size={20} color={fg} />
      <Text variant="label" style={{ color: fg }}>
        {action.label}
      </Text>
    </Animated.View>
  );
}

/**
 * Fila deslizable: hacia la derecha ejecuta `right`, hacia la izquierda `left`.
 * Es un atajo; las mismas acciones siguen disponibles tocando la fila.
 */
export function SwipeRow({
  children,
  right,
  left,
  background,
}: {
  children: ReactNode;
  right?: SwipeAction;
  left?: SwipeAction;
  /** Color detrás de la fila, si no está sobre una tarjeta blanca */
  background?: string;
}) {
  const { color } = useTheme();
  const ref = useRef<SwipeableMethods>(null);
  const pending = useRef<SwipeAction | undefined>(undefined);

  return (
    <ReanimatedSwipeable
      ref={ref}
      friction={1.6}
      leftThreshold={72}
      rightThreshold={72}
      overshootLeft={false}
      overshootRight={false}
      // El panel de la izquierda se descubre al deslizar hacia la derecha.
      renderLeftActions={right ? (p) => <Panel action={right} progress={p} bg={color.accent} fg={color.accentInk} /> : undefined}
      renderRightActions={left ? (p) => <Panel action={left} progress={p} bg={color.danger} fg={color.accentInk} end /> : undefined}
      onSwipeableWillOpen={(direction) => {
        // `direction` es hacia dónde se movió la fila.
        pending.current = direction === 'right' ? right : left;
        if (pending.current) haptic.bump();
        ref.current?.close();
      }}
      onSwipeableClose={() => {
        const action = pending.current;
        pending.current = undefined;
        // Recién con la fila cerrada: si la acción la borra, no quedan gestos apuntando a ella.
        if (action) setTimeout(action.onTrigger, 50);
      }}>
      <View style={{ backgroundColor: background ?? color.surface }}>{children}</View>
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  panel: { width: 130, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, borderRadius: radius.md },
});
