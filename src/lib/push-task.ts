/**
 * Tarea que Android despierta cuando llega un aviso push, incluso con la app cerrada.
 * Se importa desde index.js para que exista antes de que llegue nada.
 */
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { AppState } from 'react-native';

import { refreshSnapWidget } from '../widget/refresh';

export const PUSH_TASK = 'luzalo-push';
export const SNAP_CHANNEL = 'instantaneas';

interface Payload {
  type?: string;
  from?: string;
  caption?: string;
}

/** Los datos pueden venir sueltos o como texto JSON, según cómo los entregue Android. */
function readData(raw: Record<string, unknown>): Payload {
  if (typeof raw.dataString === 'string') {
    try {
      return JSON.parse(raw.dataString) as Payload;
    } catch {
      return {};
    }
  }
  return raw as Payload;
}

TaskManager.defineTask<Notifications.NotificationTaskPayload>(PUSH_TASK, async ({ data }) => {
  if (!data || 'actionIdentifier' in data) return;
  const info = readData(data.data);
  if (info.type !== 'snap') return;

  await refreshSnapWidget();

  // Con la app a la vista ya se avisa adentro; si no, se muestra el aviso en la barra del teléfono.
  if (AppState.currentState !== 'active') {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Luzalo 💌',
        body: info.caption ? `${info.from ?? 'Tu pareja'}: ${info.caption}` : `${info.from ?? 'Tu pareja'} te mandó una instantánea`,
        data: { href: '/instantanea' },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 1, channelId: SNAP_CHANNEL },
    });
  }
});
