/**
 * Avisos en la web: el navegador no puede programar notificaciones para más tarde,
 * así que se muestran solo mientras la app está abierta (ver `ReminderWatcher`).
 */
const supported = () => typeof window !== 'undefined' && 'Notification' in window;

export async function ensureAlertPermission(): Promise<boolean> {
  if (!supported()) return false;
  if (Notification.permission === 'default') return (await Notification.requestPermission()) === 'granted';
  return Notification.permission === 'granted';
}

export async function scheduleReminder(_title: string, _when: Date): Promise<string | undefined> {
  await ensureAlertPermission();
  return undefined;
}

export async function cancelReminder(_notificationId?: string) {}

export function alertHint(): string | null {
  if (!supported() || Notification.permission === 'denied') {
    return 'En este navegador no hay avisos: los van a ver al abrir la app.';
  }
  return 'En la web los avisos solo suenan con la app abierta. En el celular avisan siempre.';
}

export const showNow: ((title: string) => void) | null = (title) => {
  if (!supported() || Notification.permission !== 'granted') return;
  try {
    new Notification('Luzalo 💌', { body: title });
  } catch {
    // algunos navegadores móviles solo permiten avisos desde un service worker
  }
};
