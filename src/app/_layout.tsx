import { InstrumentSerif_400Regular, InstrumentSerif_400Regular_Italic } from '@expo-google-fonts/instrument-serif';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { CelebrationHost } from '@/components/celebration';
import { PhotoSyncHost } from '@/components/photo-sync-host';
import { AuthLinkSheet } from '@/components/auth-link-sheet';
import { ShareHost } from '@/components/share-host';
import { SharedSyncHost } from '@/components/shared-sync-host';
import { UpdateHost } from '@/components/update-host';
import { ReminderWatcher } from '@/components/reminder-watcher';
import { KeyboardRoot, ToastHost } from '@/components/ui';
import { type SessionState, useSession } from '@/data/use-session';
import { supabase } from '@/lib/supabase';
import { useHydrated, useStore } from '@/store/store';
import { ThemeProvider, useTheme } from '@/theme/theme-context';

SplashScreen.preventAutoHideAsync();

function Shell({ session }: { session: SessionState }) {
  const { color, mode } = useTheme();
  const hasCouple = useStore((s) => s.couple !== null);
  // Para usar la app hay que haber iniciado sesión; sin sesión solo existe la pantalla de Cuenta.
  const signedIn = session === 'in';
  return (
    <>
      <StatusBar style={mode === 'light' ? 'dark' : 'light'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.background } }}>
        <Stack.Protected guard={signedIn && hasCouple}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="foto/[id]" options={{ animation: 'fade' }} />
          <Stack.Screen name="cita/[id]" />
          <Stack.Screen name="recap" options={{ animation: 'fade' }} />
          <Stack.Screen name="instantanea" />
          <Stack.Screen name="nota/[id]" />
        </Stack.Protected>
        {/* La bienvenida sin cuenta solo se usa si esta versión no tiene Supabase configurado. */}
        <Stack.Protected guard={!supabase && !hasCouple}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        {/* Siempre disponible: acá se ingresa, se crea el espacio o se usa el código. */}
        <Stack.Screen name="cuenta" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    InstrumentSerif_400Regular,
    InstrumentSerif_400Regular_Italic,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
  });
  const hydrated = useHydrated();
  const session = useSession();
  const ready = (fontsLoaded || !!fontError) && hydrated && session !== 'loading';

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardRoot>
        <ThemeProvider>
          <Shell session={session} />
          <ReminderWatcher />
          <PhotoSyncHost />
          <SharedSyncHost />
          <UpdateHost />
          <ShareHost ready={session === 'in'} />
          <AuthLinkSheet />
          <ToastHost />
          <CelebrationHost />
        </ThemeProvider>
      </KeyboardRoot>
    </GestureHandlerRootView>
  );
}
