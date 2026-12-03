import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

/** Programa una notificación local. Devuelve su id, o undefined si no se pudo (web / sin permiso). */
export async function scheduleReminder(title: string, when: Date): Promise<string | undefined> {
  if (Platform.OS === 'web' || when.getTime() <= Date.now()) return undefined;
  try {
    const current = await Notifications.getPermissionsAsync();
    const granted =
      current.granted || (await Notifications.requestPermissionsAsync()).granted;
    if (!granted) return undefined;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Recordatorios',
        importance: AndroidImportance.HIGH,
      });
    }
    return await Notifications.scheduleNotificationAsync({
      content: { title: 'Luzalo 💌', body: title },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when },
    });
  } catch {
    return undefined;
  }
}

export async function cancelReminder(notificationId?: string) {
  if (Platform.OS === 'web' || !notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // ya no existía
  }
}
