import { type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/theme-context';
import { layout, radius, space } from '@/theme/tokens';

import { Reveal } from './motion';
import { Text } from './text';

/** Contenedor de pantalla: fondo, safe area, scroll y ancho máximo en web. */
export function Screen({
  children,
  scroll = true,
  clearTabBar = true,
}: {
  children: ReactNode;
  scroll?: boolean;
  /** Deja espacio abajo para la barra flotante */
  clearTabBar?: boolean;
}) {
  const { color } = useTheme();
  const bottom = clearTabBar ? layout.tabBarClearance : space.xl;
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: color.background }]} edges={['top', 'left', 'right']}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: layout.screenPadding, paddingBottom: bottom, flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.column}>{children}</View>
        </ScrollView>
      ) : (
        <View style={[styles.column, { flex: 1, paddingHorizontal: layout.screenPadding, paddingBottom: bottom }]}>
          {children}
        </View>
      )}
    </SafeAreaView>
  );
}

export function Heading({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  return (
    <Reveal style={styles.heading}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="display">{title}</Text>
        {subtitle ? (
          <Text variant="label" tone="muted">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </Reveal>
  );
}

export function Card({
  children,
  style,
  padded = true,
}: {
  children: ReactNode;
  style?: ViewStyle;
  padded?: boolean;
}) {
  const { color } = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: color.surface,
          borderColor: color.border,
          borderWidth: StyleSheet.hairlineWidth,
          borderRadius: radius.lg,
          padding: padded ? space.lg : 0,
          overflow: 'hidden',
        },
        style,
      ]}>
      {children}
    </View>
  );
}

export function SectionLabel({ children, action }: { children: string; action?: ReactNode }) {
  return (
    <View style={styles.sectionLabel}>
      <Text variant="label" tone="muted">
        {children}
      </Text>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  column: { width: '100%', maxWidth: layout.maxWidth, alignSelf: 'center' },
  heading: { flexDirection: 'row', alignItems: 'flex-end', paddingTop: space.xl, paddingBottom: space.lg },
  sectionLabel: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: space.xl,
    marginBottom: space.sm,
  },
});
