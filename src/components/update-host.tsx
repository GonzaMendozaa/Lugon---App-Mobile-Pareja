import * as Updates from 'expo-updates';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { showToast } from '@/components/ui';

/**
 * Mantiene la app al día sin que nadie haga nada: busca versiones nuevas al abrir y al volver a la app,
 * las baja en segundo plano y las aplica al volver a abrirla (sin interrumpir lo que se esté haciendo).
 */
export function UpdateHost() {
  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return;
    let downloaded = false;
    let busy = false;

    const check = async () => {
      if (busy || downloaded) return;
      busy = true;
      try {
        const found = await Updates.checkForUpdateAsync();
        if (found.isAvailable) {
          await Updates.fetchUpdateAsync();
          downloaded = true;
          showToast('Hay una versión nueva. Se aplica al volver a abrir la app');
        }
      } catch {
        /* sin conexión: se vuelve a intentar la próxima vez */
      } finally {
        busy = false;
      }
    };

    void check();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        if (downloaded) void Updates.reloadAsync();
        else void check();
      }
    });
    return () => sub.remove();
  }, []);

  return null;
}
