import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { Button, Icon, Sheet, Text } from '@/components/ui';
import { readAuthLink } from '@/lib/auth-link';
import { useTheme } from '@/theme/theme-context';
import { motion, space } from '@/theme/tokens';

// Se lee apenas carga la app, antes de que la navegación cambie la dirección, y se limpia (trae las claves de sesión).
const arrived = Platform.OS === 'web' && typeof window !== 'undefined' ? readAuthLink(window.location.hash) : null;
if (arrived) window.history.replaceState(null, '', window.location.pathname);

/** En la web: lo que se ve al volver del link del correo de confirmación. */
export function AuthLinkSheet() {
  const { color } = useTheme();
  const [visible, setVisible] = useState(arrived !== null);
  if (arrived === null) return null;

  const ok = arrived === 'confirmed';
  const tint = ok ? color.tint.green : color.tint.peach;
  return (
    <Sheet visible={visible} title={ok ? '¡Cuenta confirmada!' : 'Ese link ya no sirve'} onClose={() => setVisible(false)}>
      <View style={{ alignItems: 'center', gap: space.md }}>
        <Animated.View
          entering={ZoomIn.delay(150).springify().damping(motion.spring.damping)}
          style={{ width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: tint.bg }}>
          <Icon name={ok ? 'checkmark' : 'time-outline'} size={44} color={tint.ink} />
        </Animated.View>
        <Text variant="body" style={{ textAlign: 'center' }}>
          {ok
            ? 'Ya podés ingresar con tu correo y contraseña, acá o en la app del celular.'
            : 'Venció o ya se había usado. Probá ingresar: puede que la cuenta ya esté confirmada.'}
        </Text>
      </View>
      <Button
        label="Ingresar"
        icon="log-in-outline"
        onPress={() => {
          setVisible(false);
          router.push('/cuenta');
        }}
      />
    </Sheet>
  );
}
