/** Vibraciones cortas en el celular. En la web no hacen nada. */
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const run = (fn: () => Promise<void>) => {
  if (Platform.OS === 'web') return;
  fn().catch(() => {
    // el dispositivo no tiene vibración o la tiene desactivada
  });
};

export const haptic = {
  /** Cambiar de pestaña, abrir un menú */
  tap: () => run(() => Haptics.selectionAsync()),
  /** Algo se completó */
  success: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  /** Se borró o se llegó a un límite de gesto */
  bump: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
};
