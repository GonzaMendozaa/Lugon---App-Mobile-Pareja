/** ¿Hay alguien con la sesión iniciada? Con eso se decide si la app se puede usar. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

import { supabase } from '@/lib/supabase';

export type SessionState = 'loading' | 'in' | 'out';

/** Sesión guardada en el dispositivo, aunque ahora no se pueda renovar (sin internet). */
async function hasStoredSession() {
  const keys = await AsyncStorage.getAllKeys();
  return keys.some((k) => /^sb-.+-auth-token$/.test(k));
}

export function useSession(): SessionState {
  // Sin Supabase configurado no hay cuentas: la app funciona como antes.
  const [state, setState] = useState<SessionState>(supabase ? 'loading' : 'in');

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    const set = (next: SessionState) => alive && setState(next);

    supabase.auth
      .getSession()
      .then(async ({ data }) => set(data.session || (await hasStoredSession()) ? 'in' : 'out'))
      .catch(() => set('out'));

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) set('in');
      else if (event === 'SIGNED_OUT') set('out');
    });
    return () => {
      alive = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  return state;
}
