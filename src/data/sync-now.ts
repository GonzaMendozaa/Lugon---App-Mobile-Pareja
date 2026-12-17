/** Sincronización a pedido: trae y sube todo, y dice en palabras qué pasó. */
import { accountError } from '@/lib/account-errors';
import { useStore } from '@/store/store';
import { refreshSnapWidget } from '@/widget/refresh';

import { loadAccount } from './account';
import { requestPhotoSync } from './photo-sync';
import { syncSharedNow } from './shared-sync';

export async function syncNow(): Promise<string> {
  try {
    const account = await loadAccount();
    if (account.status === 'off') return 'Esta versión no tiene cuentas configuradas.';
    if (account.status === 'signed-out') return 'Iniciá sesión en Cuenta para sincronizar.';
    if (account.status === 'no-space') return 'Creá el espacio o unite con un código en Cuenta.';
    useStore.setState({ couple: account.space.couple, me: account.space.me });
    await syncSharedNow();
    requestPhotoSync();
    void refreshSnapWidget();
    return account.space.partnerJoined ? 'Todo al día' : 'Sincronizado, pero tu pareja todavía no se sumó a tu espacio.';
  } catch (e) {
    return accountError(e);
  }
}
