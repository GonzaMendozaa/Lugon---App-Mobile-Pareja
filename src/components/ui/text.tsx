import { Text as RNText, type TextProps as RNTextProps } from 'react-native';

import { useTheme } from '@/theme/theme-context';
import { type TintName, type TypeVariant, type } from '@/theme/tokens';

type Tone = 'ink' | 'muted' | 'subtle' | 'inverse' | 'accent' | 'danger';

export interface TextProps extends RNTextProps {
  variant?: TypeVariant;
  tone?: Tone;
  /** Usa el color de texto de un pastel */
  tint?: TintName;
}

export function Text({ variant = 'body', tone = 'ink', tint, style, ...props }: TextProps) {
  const { color } = useTheme();
  const tones: Record<Tone, string> = {
    ink: color.ink,
    muted: color.inkMuted,
    subtle: color.inkSubtle,
    inverse: color.inverseInk,
    accent: color.accent,
    danger: color.danger,
  };
  return (
    <RNText
      {...props}
      style={[type[variant], { color: tint ? color.tint[tint].ink : tones[tone] }, style]}
    />
  );
}
