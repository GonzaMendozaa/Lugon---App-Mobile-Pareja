import { Empty, Heading, Screen } from '@/components/ui';

export default function Fotos() {
  return (
    <Screen>
      <Heading title="Recuerdos" />
      <Empty icon="images-outline" title="Su primer momento" text="Las fotos que guarden van a aparecer acá." />
    </Screen>
  );
}
