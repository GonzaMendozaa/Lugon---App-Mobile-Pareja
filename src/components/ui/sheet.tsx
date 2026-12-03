import { type ReactNode, useEffect } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { EmptyArt, type EmptyKind } from '@/components/art/tile-art';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/theme-context';
import { layout, motion, radius, space } from '@/theme/tokens';

import { IconButton } from './controls';
import { Icon, type IconName } from './icon';
import { Text } from './text';

/** Cuánto hay que arrastrar (o con qué velocidad) para cerrar. */
const CLOSE_DISTANCE = 110;
const CLOSE_VELOCITY = 900;

/** Hoja inferior para formularios y menús. Se cierra arrastrando el encabezado hacia abajo. */
export function Sheet({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { color } = useTheme();
  const drag = useSharedValue(0);
  const dragStyle = useAnimatedStyle(() => ({ transform: [{ translateY: drag.get() }] }));

  useEffect(() => {
    if (visible) drag.set(0);
  }, [visible, drag]);

  const close = () => {
    haptic.tap();
    onClose();
  };

  const pan = usePanGesture({
    activeOffsetY: 8,
    onUpdate: (e) => {
      'worklet';
      drag.set(Math.max(0, e.translationY));
    },
    onDeactivate: (e) => {
      'worklet';
      if (!e.canceled && (e.translationY > CLOSE_DISTANCE || e.velocityY > CLOSE_VELOCITY)) scheduleOnRN(close);
      else drag.set(withSpring(0, motion.spring));
    },
  });

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      {/* El Modal es otra raíz nativa: los gestos necesitan la suya. */}
      <GestureHandlerRootView style={styles.root}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={[styles.backdrop, { backgroundColor: color.overlay }]}>
          <Pressable accessibilityLabel="Cerrar" style={StyleSheet.absoluteFill} onPress={onClose} />
          <Animated.View style={[styles.sheet, { backgroundColor: color.background }, dragStyle]}>
            <GestureDetector gesture={pan}>
              <View>
                <View style={[styles.grabber, { backgroundColor: color.borderStrong }]} />
                <View style={styles.header}>
                  <Text variant="title">{title}</Text>
                  <IconButton icon="close" label="Cerrar" onPress={onClose} />
                </View>
              </View>
            </GestureDetector>
            {/* Sin barra: en la web tapa el borde derecho de los campos. */}
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ gap: space.md, paddingBottom: space.xl }}>
              {children}
            </ScrollView>
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

export function Empty({ icon, art, title, text }: { icon: IconName; art?: EmptyKind; title: string; text?: string }) {
  const { color } = useTheme();
  return (
    <View style={styles.empty}>
      {art ? <EmptyArt kind={art} /> : <Icon name={icon} size={34} color={color.inkSubtle} />}
      <Text variant="heading">{title}</Text>
      {text ? (
        <Text variant="body" tone="muted" style={{ textAlign: 'center' }}>
          {text}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: space.xl,
    paddingBottom: space.xl,
    paddingTop: space.md,
    maxHeight: '90%',
    width: '100%',
    maxWidth: layout.maxWidth,
    alignSelf: 'center',
  },
  grabber: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: space.md },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.lg },
  empty: { alignItems: 'center', gap: space.sm, paddingVertical: space.huge, paddingHorizontal: space.xl },
});
