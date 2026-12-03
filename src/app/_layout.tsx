import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

/** Layout mínimo de la Fase 0. El sistema de diseño llega en la Fase 1. */
export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
