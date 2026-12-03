import { StyleSheet, View } from 'react-native';

import { PressableScale, Text } from '@/components/ui';
import { sameDay, WEEKDAY_SHORT, weekDays } from '@/lib/date';
import { useTheme } from '@/theme/theme-context';
import { font, radius } from '@/theme/tokens';

type Props = {
  /** Instante "ahora" (ms), para marcar hoy y elegir la semana */
  now: number;
  selected: Date | null;
  hasEvent: (day: Date) => boolean;
  /** Se llama con el día tocado, o null si se toca el día ya seleccionado */
  onSelect: (day: Date | null) => void;
};

/** Tira de la semana actual con un punto en los días que tienen cita. */
export function WeekStrip({ now, selected, hasEvent, onSelect }: Props) {
  const { color } = useTheme();
  const days = weekDays(now);

  return (
    <View style={styles.row} accessibilityRole="tablist">
      {days.map((day, i) => {
        const active = selected !== null && sameDay(day, selected);
        const today = sameDay(day, now);
        const event = hasEvent(day);
        const ink = active ? color.inverseInk : color.ink;
        return (
          <PressableScale
            key={day.toISOString()}
            accessibilityRole="button"
            accessibilityLabel={`${WEEKDAY_SHORT[i]} ${day.getDate()}${event ? ', con cita' : ''}${today ? ', hoy' : ''}`}
            accessibilityState={{ selected: active }}
            scaleTo={0.92}
            onPress={() => onSelect(active ? null : day)}
            style={[
              styles.day,
              { backgroundColor: active ? color.ink : 'transparent', borderColor: today && !active ? color.borderStrong : 'transparent' },
            ]}>
            <Text variant="caption" style={{ color: active ? color.inkSubtle : color.inkMuted }}>
              {WEEKDAY_SHORT[i]}
            </Text>
            <Text variant="heading" style={{ color: ink, fontFamily: font.display }}>
              {day.getDate()}
            </Text>
            <View
              style={[
                styles.dot,
                { backgroundColor: event ? (active ? color.tint.yellow.bg : color.accent) : 'transparent' },
              ]}
            />
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 2 },
  day: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    gap: 2,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 2 },
});
