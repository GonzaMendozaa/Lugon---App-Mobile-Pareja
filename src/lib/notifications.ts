/** Notificaciones locales en iOS y Android. La versión web está en `notifications.web.ts`. */
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

const CHANNEL = 'recordatorios';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/** Pide permiso si hace falta. Devuelve true si se pueden mostrar avisos. */
export async function ensureAlertPermission(): Promise<boolean> {
  try {
    // En Android 13+ el canal tiene que existir antes de pedir el permiso.
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: 'Recordatorios',
        importance: AndroidImportance.HIGH,
      });
    }
    const current = await Notifications.getPermissionsAsync();
    return current.granted || (await Notifications.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

/** Programa el aviso. Devuelve su id, o undefined si no se pudo. */
export async function scheduleReminder(title: string, when: Date): Promise<string | undefined> {
  if (when.getTime() <= Date.now() || !(await ensureAlertPermission())) return undefined;
  try {
    return await Notifications.scheduleNotificationAsync({
      content: { title: 'Luzalo 💌', body: title },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId: CHANNEL },
    });
  } catch {
    return undefined;
  }
}

export async function cancelReminder(notificationId?: string) {
  if (!notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // ya no existía
  }
}

/** Aclaración sobre cómo avisan los recordatorios en esta plataforma (null = nada que aclarar). */
export const alertHint = (): string | null => null;

/** Solo la web necesita vigilar los horarios mientras está abierta. */
export const showNow: ((title: string) => void) | null = null;
