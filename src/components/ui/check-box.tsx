import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/theme-context';
import { motion } from '@/theme/tokens';

import { Icon } from './icon';
import { PressableScale } from './motion';

/** Casilla redonda: al marcarla el tilde salta y el celular vibra apenas. */
export function CheckBox({
  checked,
  label,
  onPress,
  size = 26,
  color: tone,
  square,
}: {
  checked: boolean;
  label: string;
  onPress: () => void;
  size?: number;
  color?: string;
  /** Para listas dentro de una nota */
  square?: boolean;
}) {
  const { color } = useTheme();
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const press = () => {
    if (!checked) {
      haptic.success();
      if (!reduced) scale.set(withSequence(withTiming(0.6, { duration: motion.duration.fast }), withSpring(1, { damping: 8, stiffness: 260 })));
    } else {
      haptic.tap();
    }
    onPress();
  };

  return (
    <PressableScale
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      hitSlop={10}
      scaleTo={0.85}
      onPress={press}>
      <Animated.View style={animated}>
        <Icon
          name={square ? (checked ? 'checkbox' : 'square-outline') : checked ? 'checkmark-circle' : 'ellipse-outline'}
          size={size}
          color={checked ? (tone ?? color.accent) : (tone ?? color.borderStrong)}
        />
      </Animated.View>
    </PressableScale>
  );
}
