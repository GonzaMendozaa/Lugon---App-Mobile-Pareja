import { View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { Button, Icon, Sheet, Text } from '@/components/ui';
import { useTheme } from '@/theme/theme-context';
import { motion, space } from '@/theme/tokens';

/** Aviso después de crear la cuenta: falta tocar el link del correo. */
export function ConfirmEmailSheet({ email, visible, onClose }: { email: string; visible: boolean; onClose: () => void }) {
  const { color } = useTheme();
  const steps = ['Abrí el correo que te mandamos.', 'Tocá el link para confirmar tu cuenta.', 'Volvé acá e ingresá con tu contraseña.'];

  return (
    <Sheet visible={visible} title="Revisá tu correo" onClose={onClose}>
      <View style={{ alignItems: 'center', gap: space.md }}>
        <Animated.View
          entering={ZoomIn.delay(150).springify().damping(motion.spring.damping)}
          style={{ width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: color.tint.green.bg }}>
          <Icon name="mail-unread-outline" size={40} color={color.tint.green.ink} />
        </Animated.View>
        <Text variant="label" tone="muted" style={{ textAlign: 'center' }}>
          Le mandamos un link de confirmación a
        </Text>
        <Text variant="bodyStrong" style={{ textAlign: 'center' }} selectable>
          {email}
        </Text>
      </View>

      <View style={{ gap: space.sm }}>
        {steps.map((step, i) => (
          <View key={step} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: color.tint.yellow.bg }}>
              <Text variant="label" style={{ color: color.tint.yellow.ink }}>
                {i + 1}
              </Text>
            </View>
            <Text variant="body" style={{ flex: 1 }}>
              {step}
            </Text>
          </View>
        ))}
      </View>

      <Text variant="caption" tone="subtle">
        Si no lo ves, mirá en spam. El link vence y sirve una sola vez.
      </Text>
      <Button label="Listo, quiero ingresar" icon="checkmark" onPress={onClose} />
    </Sheet>
  );
}
