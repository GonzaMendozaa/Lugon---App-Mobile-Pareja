import { router, type Tabs } from 'expo-router';
import { type ComponentProps, useEffect, useRef, useState } from 'react';
import { BackHandler, Pressable, ScrollView, type ScrollViewInstance, StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  FadeOutDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Icon, type IconName, PressableScale, Text } from '@/components/ui';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/theme-context';
import { layout, motion, radius, space } from '@/theme/tokens';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const ICONS: Record<string, { label: string; off: IconName; on: IconName }> = {
  index: { label: 'Inicio', off: 'home-outline', on: 'home' },
  musica: { label: 'Música', off: 'musical-notes-outline', on: 'musical-notes' },
  fotos: { label: 'Fotos', off: 'images-outline', on: 'images' },
  citas: { label: 'Citas', off: 'location-outline', on: 'location' },
  notas: { label: 'Notas', off: 'document-text-outline', on: 'document-text' },
  recordatorios: { label: 'Recordatorios', off: 'notifications-outline', on: 'notifications' },
};

/** Ancho cómodo de un destino; si no entran todos, la cinta se desliza. */
const MIN_TAB = 56;
/** El último asoma a medias: así se nota que hay más al deslizar. */
const VISIBLE_WHEN_SCROLLING = 5.4;

const CAPTURE: { label: string; hint: string; icon: IconName; href: string }[] = [
  { label: 'Foto', hint: 'Guardar un momento', icon: 'camera-outline', href: '/fotos?add=1' },
  { label: 'Instantánea', hint: 'Una foto rápida para su widget', icon: 'flash-outline', href: '/instantanea' },
  { label: 'Nota', hint: 'Escribir algo para los dos', icon: 'create-outline', href: '/nota/nueva' },
  { label: 'Recordatorio', hint: 'No olvidarse de algo', icon: 'notifications-outline', href: '/recordatorios?add=1' },
  { label: 'Cita', hint: 'Planear un lugar y un día', icon: 'location-outline', href: '/citas?add=1' },
];

/** Barra flotante: cinta deslizable con los destinos y botón "+" que despliega las opciones de captura. */
export function FloatingTabBar({ state, navigateToTab, insets }: TabBarProps) {
  const { color } = useTheme();
  const [open, setOpen] = useState(false);
  const [rowWidth, setRowWidth] = useState(0);

  const routes = state.routes.filter((r) => ICONS[r.name]);
  const active = Math.max(
    0,
    routes.findIndex((r) => r.key === state.routes[state.index]?.key),
  );
  const fits = rowWidth >= routes.length * MIN_TAB;
  const tabWidth = routes.length ? rowWidth / (fits ? routes.length : VISIBLE_WHEN_SCROLLING) : 0;
  const strip = useRef<ScrollViewInstance>(null);

  // Si se llega a un destino desde otra parte (Inicio, "+"), la cinta lo trae a la vista.
  useEffect(() => {
    if (fits || !tabWidth) return;
    // Los dos primeros dejan la cinta al principio; del resto se muestra el final.
    strip.current?.scrollTo({ x: active < 2 ? 0 : active >= routes.length - 2 ? routes.length * tabWidth : (active - 2) * tabWidth, animated: true });
  }, [active, tabWidth, fits, routes.length]);

  const x = useSharedValue(0);
  useEffect(() => {
    x.set(withSpring(active * tabWidth, motion.spring));
  }, [active, tabWidth, x]);
  const indicator = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));

  const turn = useSharedValue(0);
  useEffect(() => {
    turn.set(withTiming(open ? 1 : 0, { duration: motion.duration.base }));
  }, [open, turn]);
  const plusIcon = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get() * 45}deg` }] }));

  // El botón "atrás" de Android cierra el menú antes que navegar.
  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setOpen(false);
      return true;
    });
    return () => sub.remove();
  }, [open]);

  const bottom = Math.max(insets.bottom, space.md);

  return (
    <>
      {open ? (
        <View style={StyleSheet.absoluteFill}>
          <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(150)} style={StyleSheet.absoluteFill}>
            <Pressable
              accessibilityLabel="Cerrar menú"
              style={[StyleSheet.absoluteFill, { backgroundColor: color.overlay }]}
              onPress={() => setOpen(false)}
            />
          </Animated.View>
          <View pointerEvents="box-none" style={[styles.menu, { paddingBottom: bottom + 60 + space.md }]}>
            {CAPTURE.map((item, i) => (
              // Aparecen de abajo hacia arriba, empezando por la más cercana al botón.
              <Animated.View
                key={item.label}
                style={styles.optionWrap}
                entering={FadeInDown.delay((CAPTURE.length - 1 - i) * 45).springify().damping(motion.spring.damping)}
                exiting={FadeOutDown.duration(120)}>
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  onPress={() => {
                    haptic.tap();
                    setOpen(false);
                    router.push(item.href as never);
                  }}
                  style={[styles.option, { backgroundColor: color.surface, borderColor: color.border }]}>
                  <Icon name={item.icon} size={22} />
                  <View style={{ flex: 1 }}>
                    <Text variant="bodyStrong">{item.label}</Text>
                    <Text variant="caption" tone="muted">
                      {item.hint}
                    </Text>
                  </View>
                </PressableScale>
              </Animated.View>
            ))}
          </View>
        </View>
      ) : null}

      <View pointerEvents="box-none" style={[styles.wrap, { paddingBottom: bottom }]}>
        <View style={styles.row}>
          <View style={[styles.pill, { backgroundColor: color.surface, borderColor: color.border }]}>
            <ScrollView
              ref={strip}
              horizontal
              bounces={false}
              overScrollMode="never"
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              style={styles.strip}
              onLayout={(e) => setRowWidth(e.nativeEvent.layout.width)}>
              {tabWidth > 0 ? (
                <Animated.View style={[styles.indicator, { width: tabWidth, backgroundColor: color.surfaceMuted }, indicator]} />
              ) : null}
              {routes.map((route, i) => {
                const meta = ICONS[route.name];
                const focused = active === i;
                return (
                  <PressableScale
                    key={route.key}
                    accessibilityRole="tab"
                    accessibilityLabel={meta.label}
                    accessibilityState={{ selected: focused }}
                    scaleTo={0.85}
                    onPress={() => {
                      setOpen(false);
                      if (focused) return;
                      haptic.tap();
                      navigateToTab(route.key);
                    }}
                    style={[styles.tab, { width: tabWidth || MIN_TAB }]}>
                    <Icon name={focused ? meta.on : meta.off} size={22} color={focused ? color.ink : color.inkMuted} />
                  </PressableScale>
                );
              })}
            </ScrollView>
          </View>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Agregar"
            accessibilityState={{ expanded: open }}
            scaleTo={0.88}
            onPress={() => {
              haptic.tap();
              setOpen((o) => !o);
            }}
            style={[styles.plus, { backgroundColor: color.accent }]}>
            <Animated.View style={plusIcon}>
              <Icon name="add" size={28} color={color.accentInk} />
            </Animated.View>
          </PressableScale>
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingHorizontal: space.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, width: '100%', maxWidth: layout.maxWidth },
  pill: { flex: 1, padding: 6, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth },
  strip: { borderRadius: radius.pill, flexGrow: 0 },
  indicator: { position: 'absolute', top: 0, bottom: 0, left: 0, borderRadius: radius.pill },
  tab: { height: 48, alignItems: 'center', justifyContent: 'center' },
  plus: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  menu: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg },
  optionWrap: { width: '100%', maxWidth: layout.maxWidth, alignItems: 'flex-end' },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    width: 260,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
