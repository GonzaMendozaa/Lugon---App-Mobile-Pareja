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
import { SharedSyncHost } from '@/components/shared-sync-host';
import { UpdateHost } from '@/components/update-host';
import { ReminderWatcher } from '@/components/reminder-watcher';
import { KeyboardRoot, ToastHost } from '@/components/ui';
import { useHydrated, useStore } from '@/store/store';
import { ThemeProvider, useTheme } from '@/theme/theme-context';

SplashScreen.preventAutoHideAsync();

function Shell() {
  const { color, mode } = useTheme();
  const hasCouple = useStore((s) => s.couple !== null);
  return (
    <>
      <StatusBar style={mode === 'light' ? 'dark' : 'light'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.background } }}>
        <Stack.Protected guard={hasCouple}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="foto/[id]" options={{ animation: 'fade' }} />
          <Stack.Screen name="cita/[id]" />
          <Stack.Screen name="recap" options={{ animation: 'fade' }} />
          <Stack.Screen name="instantanea" />
          <Stack.Screen name="nota/[id]" />
        </Stack.Protected>
        <Stack.Protected guard={!hasCouple}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        {/* Siempre disponible: quien recibe un código entra acá antes de tener datos. */}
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
  const ready = (fontsLoaded || !!fontError) && hydrated;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardRoot>
        <ThemeProvider>
          <Shell />
          <ReminderWatcher />
          <PhotoSyncHost />
          <SharedSyncHost />
          <UpdateHost />
          <AuthLinkSheet />
          <ToastHost />
          <CelebrationHost />
        </ThemeProvider>
      </KeyboardRoot>
    </GestureHandlerRootView>
  );
}
