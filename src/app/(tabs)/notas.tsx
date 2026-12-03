import { Empty, Heading, Screen } from '@/components/ui';

export default function Notas() {
  return (
    <Screen>
      <Heading title="Notas" />
      <Empty icon="document-text-outline" title="Escriban algo" text="Sus notas compartidas van a aparecer acá." />
    </Screen>
  );
}
