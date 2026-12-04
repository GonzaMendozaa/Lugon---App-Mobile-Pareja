import { type ReactNode } from 'react';
import { StyleSheet, TextInput, type TextInputProps, View } from 'react-native';

import { useTheme } from '@/theme/theme-context';
import { font, radius, space, type TintName } from '@/theme/tokens';

import { Icon, type IconName } from './icon';
import { Dots } from './loading';
import { PressableScale } from './motion';
import { Text } from './text';

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  loading,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  icon?: IconName;
  disabled?: boolean;
  /** Muestra la animación de espera y no deja volver a tocar */
  loading?: boolean;
}) {
  const { color } = useTheme();
  const bg = variant === 'primary' ? color.ink : variant === 'secondary' ? color.surface : 'transparent';
  const fg = variant === 'primary' ? color.inverseInk : color.ink;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={[
        styles.button,
        {
          backgroundColor: bg,
          borderColor: variant === 'secondary' ? color.border : 'transparent',
          opacity: disabled && !loading ? 0.45 : 1,
        },
      ]}>
      {loading ? <Dots color={fg} size={6} /> : icon ? <Icon name={icon} size={18} color={fg} /> : null}
      <Text variant="bodyStrong" style={{ color: fg }}>
        {label}
      </Text>
    </PressableScale>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
  filled,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  filled?: boolean;
}) {
  const { color } = useTheme();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      scaleTo={0.9}
      style={[
        styles.iconButton,
        { backgroundColor: filled ? color.surface : 'transparent', borderColor: filled ? color.border : 'transparent' },
      ]}>
      <Icon name={icon} size={20} />
    </PressableScale>
  );
}

/** Opción seleccionable (filtros, selector de autor). */
export function Chip({
  label,
  active,
  onPress,
  tint,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  tint?: TintName;
}) {
  const { color } = useTheme();
  const bg = active ? color.ink : tint ? color.tint[tint].bg : color.surface;
  const fg = active ? color.inverseInk : tint ? color.tint[tint].ink : color.ink;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      scaleTo={0.94}
      style={[styles.chip, { backgroundColor: bg, borderColor: active || tint ? bg : color.border }]}>
      <Text variant="caption" style={{ color: fg, fontFamily: font.medium }}>
        {label}
      </Text>
    </PressableScale>
  );
}

/** Etiqueta informativa pequeña con color pastel (no interactiva). */
export function Tag({ label, tint = 'yellow' }: { label: string; tint?: TintName }) {
  const { color } = useTheme();
  return (
    <View style={[styles.tag, { backgroundColor: color.tint[tint].bg }]}>
      <Text variant="caption" style={{ color: color.tint[tint].ink, fontFamily: font.medium }}>
        {label}
      </Text>
    </View>
  );
}

export function Field({
  label,
  style,
  ...props
}: TextInputProps & { label: string }) {
  const { color } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text variant="label" tone="muted">
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={color.inkSubtle}
        {...props}
        style={[
          styles.input,
          {
            color: color.ink,
            backgroundColor: color.surface,
            borderColor: color.border,
            fontFamily: font.regular,
          },
          props.multiline && { minHeight: 120, textAlignVertical: 'top' },
          style,
        ]}
      />
    </View>
  );
}

export function Avatar({ name, tint = 'green', size = 28 }: { name: string; tint?: TintName; size?: number }) {
  const { color } = useTheme();
  return (
    <View
      accessibilityLabel={name}
      style={[
        styles.avatar,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: color.tint[tint].bg, borderColor: color.background },
      ]}>
      <Text variant="caption" style={{ color: color.tint[tint].ink, fontFamily: font.semibold, fontSize: size * 0.4 }}>
        {name.trim().charAt(0).toUpperCase()}
      </Text>
    </View>
  );
}

/** Fila de avatares superpuestos. */
export function AvatarStack({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row' }}>{children}</View>;
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    height: 52,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: space.xl,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tag: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  input: {
    fontSize: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  avatar: { alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
});
