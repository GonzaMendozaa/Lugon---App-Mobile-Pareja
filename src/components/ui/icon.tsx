import Ionicons from '@expo/vector-icons/Ionicons';

import { useTheme } from '@/theme/theme-context';

export type IconName = keyof typeof Ionicons.glyphMap;

/** Único punto de entrada de íconos: cambiar de librería solo toca este archivo. */
export function Icon({
  name,
  size = 22,
  color,
}: {
  name: IconName;
  size?: number;
  color?: string;
}) {
  const theme = useTheme();
  return <Ionicons name={name} size={size} color={color ?? theme.color.ink} />;
}
