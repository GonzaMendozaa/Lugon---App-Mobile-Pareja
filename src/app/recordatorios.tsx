import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { ReminderRow } from '@/components/reminder-row';
import { ReminderSheet } from '@/components/reminder-sheet';
import { Button, Card, Empty, Heading, IconButton, Reveal, Screen, SectionLabel, Text } from '@/components/ui';
import { useReminders } from '@/data';
import { formatLong } from '@/lib/date';
import { goBack } from '@/lib/nav';
import { alertHint } from '@/lib/notifications';
import { groupReminders } from '@/lib/reminders';
import { useMinuteClock } from '@/lib/use-clock';
import { type Reminder } from '@/store/store';
import { space } from '@/theme/tokens';

const NO_ALERT = 'Se guardó, pero no va a sonar: activen las notificaciones de Luzalo en los ajustes.';

export default function Recordatorios() {
  const { reminders, add, update, toggle, remove } = useReminders();
  const { add: addParam } = useLocalSearchParams<{ add?: string }>();
  const now = useMinuteClock();
  /** null = cerrada; {} = crear; {reminder} = editar */
  const [sheet, setSheet] = useState<{ reminder?: Reminder } | null>(null);
  const [sheetKey, setSheetKey] = useState(0);
  const [notice, setNotice] = useState('');

  const open = (reminder?: Reminder) => {
    setSheetKey((k) => k + 1);
    setSheet({ reminder });
  };
  const close = () => {
    setSheet(null);
    setSheetKey((k) => k + 1);
    if (addParam) router.setParams({ add: undefined });
  };

  const report = async (scheduled: Promise<boolean>) => setNotice((await scheduled) ? '' : NO_ALERT);

  const groups = groupReminders(reminders, now);
  const pending = reminders.filter((r) => !r.done).length;
  const hint = alertHint();

  return (
    <Screen clearTabBar={false}>
      <Heading
        title="Recordatorios"
        subtitle={pending ? `${pending} ${pending === 1 ? 'pendiente' : 'pendientes'}` : undefined}
        right={
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <IconButton icon="add" label="Nuevo recordatorio" filled onPress={() => open()} />
            <IconButton icon="close" label="Cerrar" filled onPress={() => goBack('/')} />
          </View>
        }
      />

      {notice ? (
        <Text variant="label" tone="danger" accessibilityRole="alert">
          {notice}
        </Text>
      ) : null}

      {groups.length === 0 ? (
        <Reveal index={1}>
          <Empty icon="notifications-outline" title="Todo al día" text="Anoten lo que no quieren olvidarse." />
          <Button label="Crear un recordatorio" icon="add" onPress={() => open()} />
        </Reveal>
      ) : (
        groups.map((group, i) => (
          <Reveal key={group.key} index={Math.min(i + 1, 6)}>
            <SectionLabel>{group.title}</SectionLabel>
            <Card style={{ gap: space.md }}>
              {group.items.map((r) => (
                <ReminderRow
                  key={r.id}
                  reminder={r}
                  // En Atrasados y Hechos el grupo no dice el día, así que se muestra completo.
                  detail={group.key === 'overdue' || group.key === 'done' ? formatLong(r.when) : undefined}
                  late={!r.done && new Date(r.when).getTime() < now}
                  onToggle={() => report(toggle(r.id))}
                  onOpen={() => open(r)}
                />
              ))}
            </Card>
          </Reveal>
        ))
      )}

      {hint ? (
        <Text variant="caption" tone="muted" style={{ paddingTop: space.xl, textAlign: 'center' }}>
          {hint}
        </Text>
      ) : null}

      <ReminderSheet
        key={sheetKey}
        visible={sheet !== null || addParam === '1'}
        initial={sheet?.reminder}
        onClose={close}
        onSubmit={(input) => report(sheet?.reminder ? update(sheet.reminder.id, input) : add(input))}
        onDelete={() => sheet?.reminder && remove(sheet.reminder.id)}
      />
    </Screen>
  );
}
