import { useState } from 'react';
import { RefreshControl, type RefreshControlProps } from 'react-native';

import { syncNow } from '@/data/sync-now';
import { useTheme } from '@/theme/theme-context';

import { showToast } from './toast';

/** Deslizar hacia abajo para sincronizar (en la web no hace nada: está el botón de Cuenta). */
export function PullToSync(props: Partial<RefreshControlProps>) {
  const { color } = useTheme();
  const [busy, setBusy] = useState(false);
  return (
    // Android envuelve el scroll con este control: hay que pasarle las props que recibe.
    <RefreshControl
      {...props}
      refreshing={busy}
      colors={[color.ink]}
      tintColor={color.ink}
      progressBackgroundColor={color.surface}
      onRefresh={async () => {
        setBusy(true);
        const message = await syncNow();
        setBusy(false);
        showToast(message);
      }}
    />
  );
}
