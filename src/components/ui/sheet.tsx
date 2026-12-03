import { type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/theme-context';
import { layout, radius, space } from '@/theme/tokens';

import { IconButton } from './controls';
import { Icon, type IconName } from './icon';
import { Text } from './text';

/** Hoja inferior para formularios y menús. */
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
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.backdrop, { backgroundColor: color.overlay }]}>
        <Pressable accessibilityLabel="Cerrar" style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: color.background }]}>
          <View style={styles.header}>
            <Text variant="title">{title}</Text>
            <IconButton icon="close" label="Cerrar" onPress={onClose} />
          </View>
          {/* Sin barra: en la web tapa el borde derecho de los campos. */}
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}contentContainerStyle={{ gap: space.md, paddingBottom: space.xl }}>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function Empty({ icon, title, text }: { icon: IconName; title: string; text?: string }) {
  const { color } = useTheme();
  return (
    <View style={styles.empty}>
      <Icon name={icon} size={34} color={color.inkSubtle} />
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
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: space.xl,
    maxHeight: '90%',
    width: '100%',
    maxWidth: layout.maxWidth,
    alignSelf: 'center',
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.lg },
  empty: { alignItems: 'center', gap: space.sm, paddingVertical: space.huge, paddingHorizontal: space.xl },
});
