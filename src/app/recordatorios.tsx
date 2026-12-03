import { router } from 'expo-router';

import { Empty, Heading, IconButton, Screen } from '@/components/ui';

export default function Recordatorios() {
  return (
    <Screen clearTabBar={false}>
      <Heading title="Recordatorios" right={<IconButton icon="close" label="Cerrar" filled onPress={() => router.back()} />} />
      <Empty icon="notifications-outline" title="Todo al día" text="Sus recordatorios van a aparecer acá." />
    </Screen>
  );
}
