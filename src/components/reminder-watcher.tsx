import { useEffect } from 'react';

import { showNow } from '@/lib/notifications';
import { alertsBetween } from '@/lib/reminders';
import { useStore } from '@/store/store';

const EVERY_MS = 20_000;

/** En la web, muestra los avisos que tocan mientras la app está abierta. En el celular no hace nada. */
export function ReminderWatcher() {
  useEffect(() => {
    if (!showNow) return;
    let last = Date.now();
    const timer = setInterval(() => {
      const now = Date.now();
      for (const alert of alertsBetween(useStore.getState().reminders, last, now)) showNow?.(alert.text);
      last = now;
    }, EVERY_MS);
    return () => clearInterval(timer);
  }, []);
  return null;
}
