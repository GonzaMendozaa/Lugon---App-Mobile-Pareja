import { Platform, StyleSheet, View } from 'react-native';

import { Icon, type IconName, PressableScale, Sheet, Text } from '@/components/ui';
import { type Destination, navLinks, type TravelMode } from '@/lib/geo';
import { openSystemUrl, openUrl } from '@/lib/links';
import { useTheme } from '@/theme/theme-context';
import { radius, space } from '@/theme/tokens';

type Props = {
  visible: boolean;
  onClose: () => void;
  destination: Destination;
  mode: TravelMode;
};

type Option = { label: string; hint: string; icon: IconName; open: () => void };

/** "Comenzar": elegir con qué app seguir la navegación. */
export function NavSheet({ visible, onClose, destination, mode }: Props) {
  const { color } = useTheme();
  const links = navLinks(destination, mode);
  const done = (fn: () => void) => () => {
    fn();
    onClose();
  };

  const options: Option[] = [
    { label: 'Google Maps', hint: 'Abre la app o la web', icon: 'navigate-circle-outline', open: () => openUrl(links.google) },
    // Waze solo navega en auto.
    ...(mode === 'driving'
      ? [{ label: 'Waze', hint: 'Abre la app o la web', icon: 'car-outline' as IconName, open: () => openUrl(links.waze) }]
      : []),
    ...(Platform.OS === 'ios' || Platform.OS === 'web'
      ? [{ label: 'Apple Maps', hint: 'Abre la app o la web', icon: 'map-outline' as IconName, open: () => openUrl(links.apple) }]
      : []),
    ...(Platform.OS === 'android'
      ? [
          {
            label: 'Otra app de mapas',
            hint: 'Elegí entre las que tenés instaladas',
            icon: 'apps-outline' as IconName,
            open: () => openSystemUrl(links.geo, ['geo']),
          },
        ]
      : []),
  ];

  return (
    <Sheet visible={visible} title="Comenzar con" onClose={onClose}>
      {options.map((o) => (
        <PressableScale
          key={o.label}
          accessibilityRole="button"
          onPress={done(o.open)}
          style={[styles.option, { backgroundColor: color.surface, borderColor: color.border }]}>
          <Icon name={o.icon} size={24} />
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong">{o.label}</Text>
            <Text variant="caption" tone="muted">
              {o.hint}
            </Text>
          </View>
          <Icon name="chevron-forward" size={18} color={color.inkSubtle} />
        </PressableScale>
      ))}
      <Text variant="caption" tone="muted">
        La app que elijas calcula su propio camino y puede diferir de la vista previa.
      </Text>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
