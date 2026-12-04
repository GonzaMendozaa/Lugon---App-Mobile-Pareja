import { Tabs } from 'expo-router';

import { FloatingTabBar } from '@/components/tab-bar';

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <FloatingTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Inicio' }} />
      <Tabs.Screen name="musica" options={{ title: 'Música' }} />
      <Tabs.Screen name="fotos" options={{ title: 'Fotos' }} />
      <Tabs.Screen name="citas" options={{ title: 'Citas' }} />
      <Tabs.Screen name="notas" options={{ title: 'Notas' }} />
      <Tabs.Screen name="recordatorios" options={{ title: 'Recordatorios' }} />
    </Tabs>
  );
}
