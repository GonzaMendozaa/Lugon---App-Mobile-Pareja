import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { LivingPhoto } from '@/components/living-photo';
import { Icon, type IconName, PressableScale, Text } from '@/components/ui';
import { type Photo } from '@/store/store';
import { useTheme } from '@/theme/theme-context';
import { onPhoto, radius, space, type TintName } from '@/theme/tokens';

/** Círculo con el ícono de la tarjeta, en su color: la distingue también cuando hay foto de fondo. */
export function IconBadge({ icon, tint, onTint }: { icon: IconName; tint: TintName; onTint?: boolean }) {
  const { color } = useTheme();
  return (
    <View style={[styles.badge, { backgroundColor: onTint ? color.surface : color.tint[tint].bg }]}>
      <Icon name={icon} size={18} color={color.tint[tint].ink} />
    </View>
  );
}

type Props = {
  icon: IconName;
  tint: TintName;
  /** Foto de fondo; sin foto se usa el color */
  photo?: Photo;
  label: string;
  value: string;
  caption: string;
  accessibilityLabel: string;
  onPress: () => void;
  /** Desfase del movimiento de la foto */
  delay?: number;
  /** Ilustración que se muestra cuando no hay foto */
  art?: ReactNode;
};

/** Acceso cuadrado de Inicio. */
export function HomeTile({ icon, tint, photo, label, value, caption, accessibilityLabel, onPress, delay, art }: Props) {
  const { color } = useTheme();
  const fg = photo ? onPhoto.ink : color.tint[tint].ink;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={[styles.tile, { backgroundColor: color.tint[tint].bg }]}>
      {photo ? (
        <>
          <LivingPhoto uri={photo.uri} delay={delay} />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: onPhoto.scrimStrong }]} />
        </>
      ) : (
        art
      )}
      <IconBadge icon={icon} tint={tint} onTint={!photo} />
      <View style={{ gap: 2 }}>
        <Text variant="label" style={{ color: fg }}>
          {label}
        </Text>
        <Text variant="title" style={{ color: fg }} numberOfLines={1}>
          {value}
        </Text>
        <Text variant="caption" style={{ color: fg }} numberOfLines={1}>
          {caption}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minHeight: 148,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.md,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  badge: { width: 34, height: 34, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
});
