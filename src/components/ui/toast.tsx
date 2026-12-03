import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';

import { useTheme } from '@/theme/theme-context';
import { layout, radius, space } from '@/theme/tokens';

import { PressableScale } from './motion';
import { Text } from './text';

const VISIBLE_MS = 5000;

interface ToastData {
  id: number;
  message: string;
  undo?: () => void;
}

const useToastStore = create<{ toast: ToastData | null }>(() => ({ toast: null }));

let nextId = 0;

/** Aviso breve abajo, con "Deshacer" opcional. Un aviso nuevo reemplaza al anterior. */
export function showToast(message: string, undo?: () => void) {
  nextId += 1;
  useToastStore.setState({ toast: { id: nextId, message, undo } });
}

const hide = () => useToastStore.setState({ toast: null });

export function ToastHost() {
  const { color } = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToastStore((s) => s.toast);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(hide, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  if (!toast) return null;
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: Math.max(insets.bottom, space.md) + 76 }]}>
      <Animated.View
        key={toast.id}
        entering={FadeInDown.duration(220)}
        exiting={FadeOutDown.duration(180)}
        accessibilityRole="alert"
        style={[styles.toast, { backgroundColor: color.ink }]}>
        <Text variant="label" style={{ color: color.inverseInk, flex: 1 }} numberOfLines={2}>
          {toast.message}
        </Text>
        {toast.undo ? (
          <PressableScale
            accessibilityRole="button"
            hitSlop={12}
            onPress={() => {
              toast.undo?.();
              hide();
            }}>
            <Text variant="bodyStrong" style={{ color: color.tint.yellow.bg }}>
              Deshacer
            </Text>
          </PressableScale>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: space.lg },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    width: '100%',
    maxWidth: layout.maxWidth,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderRadius: radius.md,
  },
});
