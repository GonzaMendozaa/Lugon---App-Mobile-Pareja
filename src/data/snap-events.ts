import { showToast } from '@/components/ui';
import { refreshSnapWidget } from '@/widget/refresh';

import { latestFromPartner } from './snaps';

let lastAnnounced = '';

/** Llegó algo nuevo a la nube: se actualiza el widget y, si es reciente, se avisa en pantalla. */
export async function onSnapArrived() {
  try {
    const found = await latestFromPartner();
    if (found?.snap && found.snap.id !== lastAnnounced) {
      lastAnnounced = found.snap.id;
      if (Date.now() - new Date(found.snap.createdAt).getTime() < 120_000) {
        showToast(`${found.partnerName} te mandó una instantánea`);
      }
    }
  } catch {
    /* sin conexión: el widget se actualiza igual con lo que pueda */
  }
  await refreshSnapWidget();
}
