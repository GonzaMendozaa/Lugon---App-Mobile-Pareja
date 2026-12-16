/** Registro del celular para recibir avisos push (Android). La web no tiene: ver `push.web.ts`. */
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { supabase } from './supabase';
import { PUSH_TASK, SNAP_CHANNEL } from './push-task';

let registered = '';

/** Pide permiso, obtiene el token del celular y se lo deja a Supabase. Falla en silencio: es un extra. */
export async function registerForPush(): Promise<void> {
  if (!supabase || Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(SNAP_CHANNEL, { name: 'Instantáneas', importance: AndroidImportance.HIGH });
    const current = await Notifications.getPermissionsAsync();
    const granted = current.granted || (await Notifications.requestPermissionsAsync()).granted;
    if (!granted) return;
    await Notifications.registerTaskAsync(PUSH_TASK);

    const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
    const { data: token } = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
    if (token === registered) return;
    const { error } = await supabase.rpc('register_push_token', { t: token });
    if (!error) registered = token;
  } catch {
    /* sin Firebase en esta versión de la app, sin permiso o sin conexión: se reintenta la próxima vez */
  }
}

/** Llama a `open` con la ruta cuando se toca un aviso de la app; devuelve cómo dejar de escuchar. */
export function listenForPushOpen(open: (href: string) => void): () => void {
  if (Platform.OS !== 'android') return () => {};
  const sub = Notifications.addNotificationResponseReceivedListener((response) => {
    const href = response.notification.request.content.data?.href;
    if (typeof href === 'string' && href.startsWith('/')) open(href);
  });
  return () => sub.remove();
}
