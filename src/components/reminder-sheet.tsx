import { useState } from 'react';
import { View } from 'react-native';

import { AdvancePicker } from '@/components/advance-picker';
import { Button, Chip, Field, Sheet, showToast, Text } from '@/components/ui';
import { type NewReminder } from '@/data';
import { confirmAsync } from '@/lib/confirm';
import { maskDate, maskTime, parseDateTime, toDateInput, toTimeInput } from '@/lib/date';
import { advanceText, advanceTime, nextFullHour } from '@/lib/reminders';
import { useMinuteClock } from '@/lib/use-clock';
import { type Reminder } from '@/store/store';
import { space } from '@/theme/tokens';

type Props = {
  visible: boolean;
  onClose: () => void;
  onSubmit: (input: NewReminder) => void;
  /** Si viene, se edita. Cambiar la `key` del componente reinicia los campos. */
  initial?: Reminder;
  onDelete?: () => void;
};

const inDays = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toDateInput(d);
};

export function ReminderSheet({ visible, onClose, onSubmit, initial, onDelete }: Props) {
  const [start] = useState(() => (initial ? new Date(initial.when) : nextFullHour(Date.now())));
  const [title, setTitle] = useState(initial?.title ?? '');
  const [date, setDate] = useState(() => toDateInput(start));
  const [time, setTime] = useState(() => toTimeInput(start));
  const [error, setError] = useState('');
  const [advance, setAdvance] = useState(initial?.advance ?? []);
  const now = useMinuteClock();

  const chosen = time ? parseDateTime(date, time) : null;
  // Avisos que, con ese día y hora, ya no van a llegar a sonar.
  const missed = chosen && chosen.getTime() > now ? advance.filter((a) => advanceTime(chosen, a).getTime() <= now) : [];

  const edit = (setter: (v: string) => void) => (v: string) => {
    setter(v);
    setError('');
  };

  const submit = () => {
    if (!title.trim()) return setError('Escribí qué hay que recordar.');
    const when = parseDateTime(date, time);
    if (!when || !time) return setError('Ingresá el día como DD/MM/AAAA y la hora como HH:MM.');
    const iso = when.toISOString();
    // Un horario pasado solo se acepta si no se cambió (editar el texto de uno atrasado).
    if (when.getTime() <= Date.now() && iso !== initial?.when) return setError('Ese horario ya pasó.');
    onSubmit({ title: title.trim(), when: iso, advance });
    showToast(initial ? 'Cambios guardados' : 'Recordatorio guardado');
    onClose();
  };

  const remove = async () => {
    if (await confirmAsync('Eliminar recordatorio', 'Se borra para los dos.')) {
      onDelete?.();
      onClose();
    }
  };

  return (
    <Sheet visible={visible} title={initial ? 'Editar recordatorio' : 'Nuevo recordatorio'} onClose={onClose}>
      <Field label="Qué hay que recordar" value={title} onChangeText={edit(setTitle)} placeholder="Comprar las entradas" />
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Chip label="Hoy" active={date === inDays(0)} onPress={() => edit(setDate)(inDays(0))} />
        <Chip label="Mañana" active={date === inDays(1)} onPress={() => edit(setDate)(inDays(1))} />
        <Chip label="En una semana" active={date === inDays(7)} onPress={() => edit(setDate)(inDays(7))} />
      </View>
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <View style={{ flex: 3 }}>
          <Field
            label="Día"
            value={date}
            onChangeText={(t) => edit(setDate)(maskDate(t))}
            placeholder="DD/MM/AAAA"
            keyboardType="number-pad"
            maxLength={10}
          />
        </View>
        <View style={{ flex: 2 }}>
          <Field
            label="Hora"
            value={time}
            onChangeText={(t) => edit(setTime)(maskTime(t))}
            placeholder="HH:MM"
            keyboardType="number-pad"
            maxLength={5}
          />
        </View>
      </View>
      <AdvancePicker value={advance} onChange={setAdvance} />
      {missed.length > 0 ? (
        <Text variant="caption" tone="muted">
          Ya pasó el momento de avisar {missed.map(advanceText).join(', ')} antes: ese aviso no va a sonar.
        </Text>
      ) : null}
      {error ? (
        <Text variant="label" tone="danger" accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      <Button label={initial ? 'Guardar cambios' : 'Guardar recordatorio'} icon="checkmark" onPress={submit} />
      {initial ? <Button variant="ghost" label="Eliminar recordatorio" icon="trash-outline" onPress={remove} /> : null}
    </Sheet>
  );
}
