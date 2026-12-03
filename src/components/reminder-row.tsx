import { View } from 'react-native';

import { Avatar, Icon, PressableScale, Text } from '@/components/ui';
import { useCouple } from '@/data';
import { toTimeInput } from '@/lib/date';
import { advanceText } from '@/lib/reminders';
import { type Reminder } from '@/store/store';
import { useTheme } from '@/theme/theme-context';
import { space } from '@/theme/tokens';

type Props = {
  reminder: Reminder;
  /** Texto bajo el título; por defecto, la hora */
  detail?: string;
  late?: boolean;
  onToggle: () => void;
  onOpen: () => void;
};

/** Casilla + título. La casilla marca como hecho; el resto abre el recordatorio. */
export function ReminderRow({ reminder, detail, late, onToggle, onOpen }: Props) {
  const { color } = useTheme();
  const { nameOf } = useCouple();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 44 }}>
      <PressableScale
        accessibilityRole="checkbox"
        accessibilityLabel={`Hecho: ${reminder.title}`}
        accessibilityState={{ checked: reminder.done }}
        hitSlop={10}
        scaleTo={0.85}
        onPress={onToggle}>
        <Icon
          name={reminder.done ? 'checkmark-circle' : 'ellipse-outline'}
          size={26}
          color={reminder.done ? color.accent : color.borderStrong}
        />
      </PressableScale>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`Abrir recordatorio ${reminder.title}`}
        scaleTo={0.98}
        onPress={onOpen}
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={{ flex: 1 }}>
          <Text
            variant="bodyStrong"
            tone={reminder.done ? 'muted' : undefined}
            style={{ textDecorationLine: reminder.done ? 'line-through' : 'none' }}>
            {reminder.title}
          </Text>
          <Text variant="caption" tone={late ? 'danger' : 'muted'}>
            {detail ?? toTimeInput(new Date(reminder.when))}
            {!reminder.done && !late && reminder.advance?.length
              ? ` · avisa ${reminder.advance.map(advanceText).join(', ')} antes`
              : ''}
          </Text>
        </View>
        <Avatar name={nameOf(reminder.by)} tint={reminder.by === 'a' ? 'green' : 'peach'} size={22} />
      </PressableScale>
    </View>
  );
}
