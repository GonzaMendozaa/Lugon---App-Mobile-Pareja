import { Empty, Heading, Screen } from '@/components/ui';

export default function Citas() {
  return (
    <Screen>
      <Heading title="Citas" />
      <Empty icon="location-outline" title="Planeen algo" text="Sus próximas citas y lugares van a estar acá." />
    </Screen>
  );
}
