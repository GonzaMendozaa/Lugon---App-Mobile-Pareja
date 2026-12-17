import { router } from 'expo-router';
import { type RealtimeChannel } from '@supabase/supabase-js';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { onSnapArrived } from '@/data/snap-events';
import { requestSharedSync, sharedPendingSignature } from '@/data/shared-sync';
import { refreshSnapWidget } from '@/widget/refresh';
import { listenForPushOpen, registerForPush } from '@/lib/push';
import { supabase } from '@/lib/supabase';
import { useStore } from '@/store/store';

const DEBOUNCE_MS = 1500;

/** Mantiene las citas y los puntajes al día: al abrir, al volver a la app, al cambiar algo y cuando la pareja cambia algo. */
export function SharedSyncHost() {
  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const soon = () => {
      clearTimeout(timer);
      timer = setTimeout(requestSharedSync, DEBOUNCE_MS);
    };

    let channel: RealtimeChannel | null = null;
    const listen = (signedIn: boolean) => {
      if (signedIn) void registerForPush();
      if (signedIn && !channel) {
        channel = client
          .channel('shared-sync')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'dates' }, soon)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'date_reviews' }, soon)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'notes' }, soon)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'songs' }, soon)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'reminders' }, soon)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'note_sections' }, soon)
          .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'snaps' }, () => void onSnapArrived())
          .subscribe();
      } else if (!signedIn && channel) {
        void client.removeChannel(channel);
        channel = null;
      }
    };

    requestSharedSync();
    void client.auth.getSession().then(({ data }) => listen(!!data.session));

    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        requestSharedSync();
        void refreshSnapWidget();
      }
    });

    let last = sharedPendingSignature();
    const unsubscribeStore = useStore.subscribe(() => {
      const next = sharedPendingSignature();
      if (next !== last) {
        last = next;
        if (next) soon();
      }
    });

    const { data: auth } = client.auth.onAuthStateChange((event, session) => {
      listen(!!session);
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') soon();
    });

    const stopPush = listenForPushOpen((href) => router.push(href as never));

    return () => {
      stopPush();
      clearTimeout(timer);
      app.remove();
      unsubscribeStore();
      auth.subscription.unsubscribe();
      listen(false);
    };
  }, []);

  return null;
}
