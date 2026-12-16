import { type RealtimeChannel } from '@supabase/supabase-js';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { pendingSignature, requestPhotoSync } from '@/data/photo-sync';
import { supabase } from '@/lib/supabase';
import { useStore } from '@/store/store';

const DEBOUNCE_MS = 1500;

/** Mantiene las fotos al día: al abrir, al volver a la app, al cambiar algo y cuando la pareja sube algo. */
export function PhotoSyncHost() {
  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const soon = () => {
      clearTimeout(timer);
      timer = setTimeout(requestPhotoSync, DEBOUNCE_MS);
    };

    // La pareja sube o borra algo: llega al instante con la app abierta. Solo con sesión iniciada.
    let channel: RealtimeChannel | null = null;
    const listen = (signedIn: boolean) => {
      if (signedIn && !channel) {
        channel = client
          .channel('photos-sync')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'photos' }, soon)
          .subscribe();
      } else if (!signedIn && channel) {
        void client.removeChannel(channel);
        channel = null;
      }
    };

    requestPhotoSync();
    void client.auth.getSession().then(({ data }) => listen(!!data.session));

    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active') requestPhotoSync();
    });

    // Solo cuando hay algo pendiente: así los cambios que hace la propia sincronización no la repiten.
    let last = pendingSignature();
    const unsubscribeStore = useStore.subscribe(() => {
      const next = pendingSignature();
      if (next !== last) {
        last = next;
        if (next) soon();
      }
    });

    const { data: auth } = client.auth.onAuthStateChange((event, session) => {
      listen(!!session);
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') soon();
    });

    return () => {
      clearTimeout(timer);
      app.remove();
      unsubscribeStore();
      auth.subscription.unsubscribe();
      listen(false);
    };
  }, []);

  return null;
}
