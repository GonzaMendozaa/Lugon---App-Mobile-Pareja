import { router, type Tabs } from 'expo-router';
import { type ComponentProps, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon, type IconName, PressableScale, Text } from '@/components/ui';
import { Sheet } from '@/components/ui';
import { useTheme } from '@/theme/theme-context';
import { layout, radius, space } from '@/theme/tokens';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const ICONS: Record<string, { label: string; off: IconName; on: IconName }> = {
  index: { label: 'Inicio', off: 'home-outline', on: 'home' },
  musica: { label: 'Música', off: 'musical-notes-outline', on: 'musical-notes' },
  fotos: { label: 'Fotos', off: 'images-outline', on: 'images' },
  citas: { label: 'Citas', off: 'location-outline', on: 'location' },
  notas: { label: 'Notas', off: 'document-text-outline', on: 'document-text' },
};

const CAPTURE: { label: string; hint: string; icon: IconName; href: string }[] = [
  { label: 'Foto', hint: 'Guardar un momento', icon: 'camera-outline', href: '/fotos?add=1' },
  { label: 'Nota', hint: 'Escribir algo para los dos', icon: 'create-outline', href: '/nota/nueva' },
  { label: 'Recordatorio', hint: 'No olvidarse de algo', icon: 'notifications-outline', href: '/recordatorios?add=1' },
  { label: 'Cita', hint: 'Planear un lugar y un día', icon: 'location-outline', href: '/citas?add=1' },
];

/** Barra flotante: píldora con los destinos y botón "+" de captura aparte. */
export function FloatingTabBar({ state, navigateToTab, insets }: TabBarProps) {
  const { color } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <>
      <View pointerEvents="box-none" style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, space.md) }]}>
        <View style={styles.row}>
          <View style={[styles.pill, { backgroundColor: color.surface, borderColor: color.border }]}>
            {state.routes.map((route, i) => {
              const meta = ICONS[route.name];
              if (!meta) return null;
              const focused = state.index === i;
              return (
                <PressableScale
                  key={route.key}
                  accessibilityRole="tab"
                  accessibilityLabel={meta.label}
                  accessibilityState={{ selected: focused }}
                  scaleTo={0.88}
                  onPress={() => {
                    if (!focused) navigateToTab(route.key);
                  }}
                  style={[styles.tab, focused && { backgroundColor: color.surfaceMuted }]}>
                  <Icon name={focused ? meta.on : meta.off} size={22} color={focused ? color.ink : color.inkMuted} />
                </PressableScale>
              );
            })}
          </View>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Agregar"
            scaleTo={0.88}
            onPress={() => setOpen(true)}
            style={[styles.plus, { backgroundColor: color.accent }]}>
            <Icon name="add" size={28} color={color.accentInk} />
          </PressableScale>
        </View>
      </View>

      <Sheet visible={open} title="Agregar" onClose={() => setOpen(false)}>
        {CAPTURE.map((item) => (
          <PressableScale
            key={item.label}
            accessibilityRole="button"
            onPress={() => {
              setOpen(false);
              router.push(item.href as never);
            }}
            style={[styles.option, { backgroundColor: color.surface, borderColor: color.border }]}>
            <Icon name={item.icon} size={24} />
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">{item.label}</Text>
              <Text variant="caption" tone="muted">
                {item.hint}
              </Text>
            </View>
            <Icon name="chevron-forward" size={18} color={color.inkSubtle} />
          </PressableScale>
        ))}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingHorizontal: space.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, width: '100%', maxWidth: layout.maxWidth },
  pill: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 6,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tab: { flex: 1, height: 48, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  plus: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
