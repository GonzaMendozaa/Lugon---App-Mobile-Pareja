import { Empty, Heading, Screen } from '@/components/ui';

export default function Musica() {
  return (
    <Screen>
      <Heading title="Música" />
      <Empty icon="musical-notes-outline" title="Su banda sonora" text="Acá van a vivir las canciones que se dedican." />
    </Screen>
  );
}
