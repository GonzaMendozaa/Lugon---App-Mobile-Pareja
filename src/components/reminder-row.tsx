import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { Avatar, CheckBox, PressableScale, SwipeRow, Text } from '@/components/ui';
import { useCouple } from '@/data';
import { toTimeInput } from '@/lib/date';
import { advanceText } from '@/lib/reminders';
import { type Reminder } from '@/store/store';
import { space } from '@/theme/tokens';

type Props = {
  reminder: Reminder;
  /** Texto bajo el título; por defecto, la hora */
  detail?: string;
  late?: boolean;
  onToggle: () => void;
  onOpen: () => void;
  /** Deslizar hacia la izquierda borra */
  onRemove?: () => void;
};

/** Tiempo para ver el tilde y el tachado antes de que la fila se mude de grupo. */
const SETTLE_MS = 450;

/** Marca al instante y avisa un poco después. Si la fila se desmonta antes, avisa igual. */
function useDelayedToggle(done: boolean, onToggle: () => void) {
  const [flipped, setFlipped] = useState(false);
  const pending = useRef<{ timer: ReturnType<typeof setTimeout>; run: () => void } | null>(null);

  useEffect(
    () => () => {
      if (!pending.current) return;
      clearTimeout(pending.current.timer);
      pending.current.run();
    },
    [],
  );

  const toggle = () => {
    // Tocar de nuevo antes de que se mueva lo deja como estaba.
    if (pending.current) {
      clearTimeout(pending.current.timer);
      pending.current = null;
      setFlipped(false);
      return;
    }
    const run = () => {
      pending.current = null;
      setFlipped(false);
      onToggle();
    };
    setFlipped(true);
    pending.current = { run, timer: setTimeout(run, SETTLE_MS) };
  };

  return { checked: flipped ? !done : done, toggle };
}

/** Casilla + título. La casilla marca como hecho; el resto abre el recordatorio. */
export function ReminderRow({ reminder, detail, late, onToggle, onOpen, onRemove }: Props) {
  const { nameOf } = useCouple();
  const { checked, toggle } = useDelayedToggle(reminder.done, onToggle);

  return (
    <SwipeRow
      right={{ label: reminder.done ? 'Pendiente' : 'Hecho', icon: reminder.done ? 'arrow-undo' : 'checkmark', onTrigger: onToggle }}
      left={onRemove ? { label: 'Borrar', icon: 'trash-outline', onTrigger: onRemove } : undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 44 }}>
        <CheckBox checked={checked} label={`Hecho: ${reminder.title}`} onPress={toggle} />
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={`Abrir recordatorio ${reminder.title}`}
          scaleTo={0.98}
          onPress={onOpen}
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <View style={{ flex: 1 }}>
            <Text
              variant="bodyStrong"
              tone={checked ? 'muted' : undefined}
              style={{ textDecorationLine: checked ? 'line-through' : 'none' }}>
              {reminder.title}
            </Text>
            <Text variant="caption" tone={late && !checked ? 'danger' : 'muted'}>
              {detail ?? toTimeInput(new Date(reminder.when))}
              {!checked && !late && reminder.advance?.length
                ? ` · avisa ${reminder.advance.map(advanceText).join(', ')} antes`
                : ''}
            </Text>
          </View>
          <Avatar name={nameOf(reminder.by)} tint={reminder.by === 'a' ? 'green' : 'peach'} size={22} />
        </PressableScale>
      </View>
    </SwipeRow>
  );
}
