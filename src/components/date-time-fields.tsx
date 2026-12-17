import { type ReactNode, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Button, Chip, Field, Icon, IconButton, PressableScale, Text } from '@/components/ui';
import { MONTH_NAMES, monthGrid, shiftMonth } from '@/lib/calendar';
import { formatLong, maskDate, maskTime, parseDateTime, toDateInput, WEEKDAY_SHORT } from '@/lib/date';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/theme-context';
import { font, radius, space } from '@/theme/tokens';

const HOURS = ['13:00', '18:00', '20:00', '21:00', '22:00'];

/**
 * El selector de fecha de la app: todo lo que pida un día usa esto. Se elige en un calendario
 * propio o se escribe a mano. El valor es siempre "DD/MM/AAAA".
 */
export function DatePickerField({
  label = 'Día',
  value,
  onChange,
  disablePast = false,
  disableFuture = false,
  side,
}: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  /** No deja elegir días anteriores a hoy */
  disablePast?: boolean;
  /** No deja elegir días posteriores a hoy */
  disableFuture?: boolean;
  /** Campo que va al lado, en la misma fila (por ejemplo la hora) */
  side?: ReactNode;
}) {
  const { color } = useTheme();
  const [open, setOpen] = useState(false);
  const [manual, setManual] = useState(false);
  const chosen = parseDateTime(value);

  const toggle = () => {
    Keyboard.dismiss();
    haptic.tap();
    setOpen((o) => !o);
  };

  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'flex-end' }}>
        <View style={{ flex: 3 }}>
          {manual ? (
            <Field
              label={label}
              value={value}
              onChangeText={(t) => onChange(maskDate(t))}
              placeholder="DD/MM/AAAA"
              keyboardType="number-pad"
              maxLength={10}
              autoFocus
            />
          ) : (
            <View style={{ gap: 6 }}>
              <Text variant="label" tone="muted">
                {label}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={chosen ? `${label}: ${value}. Cambiar` : `Elegir: ${label}`}
                accessibilityState={{ expanded: open }}
                onPress={toggle}
                style={[styles.box, { backgroundColor: color.surface, borderColor: open ? color.ink : color.border }]}>
                <Text variant="body" tone={chosen ? undefined : 'subtle'}>
                  {chosen ? value : 'Elegir'}
                </Text>
                <Icon name="calendar-outline" size={20} color={color.inkMuted} />
              </Pressable>
            </View>
          )}
        </View>
        {side ? <View style={{ flex: 2 }}>{side}</View> : null}
      </View>

      {manual ? (
        <Button
          variant="ghost"
          icon="calendar-outline"
          label="Elegir en el calendario"
          onPress={() => {
            Keyboard.dismiss();
            setManual(false);
            setOpen(true);
          }}
        />
      ) : null}

      {open && !manual ? (
        <Calendar
          selected={chosen}
          disablePast={disablePast}
          disableFuture={disableFuture}
          onPick={(d) => {
            haptic.success();
            onChange(toDateInput(d));
            setOpen(false);
          }}
          onManual={() => {
            setOpen(false);
            setManual(true);
          }}
        />
      ) : null}

      {chosen && !open ? (
        <Animated.View entering={FadeIn}>
          <Text variant="caption" tone="muted">
            {formatLong(chosen.toISOString()).split(' · ')[0]}
          </Text>
        </Animated.View>
      ) : null}
    </View>
  );
}

/** Día y hora de una cita o recordatorio; la hora se escribe o se toca una de las habituales. */
export function DateTimeFields({
  date,
  time,
  onDate,
  onTime,
  disablePast,
}: {
  date: string;
  time: string;
  onDate: (v: string) => void;
  onTime: (v: string) => void;
  disablePast?: boolean;
}) {
  return (
    <View style={{ gap: space.sm }}>
      <DatePickerField
        value={date}
        onChange={onDate}
        disablePast={disablePast}
        side={
          <Field label="Hora" value={time} onChangeText={(t) => onTime(maskTime(t))} placeholder="HH:MM" keyboardType="number-pad" maxLength={5} />
        }
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {HOURS.map((h) => (
          <Chip key={h} label={h} active={time === h} onPress={() => onTime(h)} />
        ))}
      </View>
    </View>
  );
}

function Calendar({
  selected,
  disablePast,
  disableFuture,
  onPick,
  onManual,
}: {
  selected: Date | null;
  disablePast: boolean;
  disableFuture: boolean;
  onPick: (d: Date) => void;
  onManual: () => void;
}) {
  const { color } = useTheme();
  const [today] = useState(() => new Date(new Date().setHours(0, 0, 0, 0)));
  const [view, setView] = useState(() => {
    const d = selected ?? today;
    return { year: d.getFullYear(), month: d.getMonth() };
  });

  return (
    <Animated.View
      entering={FadeInDown.duration(220)}
      style={[styles.calendar, { backgroundColor: color.surface, borderColor: color.border }]}>
      <View style={styles.header}>
        <IconButton icon="chevron-back" label="Mes anterior" onPress={() => setView((v) => shiftMonth(v, -1))} />
        <Text variant="heading">{MONTH_NAMES[view.month]}</Text>
        <IconButton icon="chevron-forward" label="Mes siguiente" onPress={() => setView((v) => shiftMonth(v, 1))} />
      </View>
      <View style={[styles.header, { justifyContent: 'center', gap: space.md }]}>
        <IconButton icon="play-back-outline" label="Año anterior" onPress={() => setView((v) => shiftMonth(v, -12))} />
        <Text variant="bodyStrong">{view.year}</Text>
        <IconButton icon="play-forward-outline" label="Año siguiente" onPress={() => setView((v) => shiftMonth(v, 12))} />
      </View>

      <View style={styles.week}>
        {WEEKDAY_SHORT.map((d) => (
          <View key={d} style={styles.cell}>
            <Text variant="caption" tone="subtle">
              {d}
            </Text>
          </View>
        ))}
      </View>

      {monthGrid(view.year, view.month).map((week, w) => (
        <View key={w} style={styles.week}>
          {week.map((day, i) => {
            if (day === null) return <View key={i} style={styles.cell} />;
            const value = new Date(view.year, view.month, day);
            const isSelected = !!selected && value.getTime() === selected.getTime();
            const isToday = value.getTime() === today.getTime();
            const disabled = (disablePast && value < today) || (disableFuture && value > today);
            return (
              <View key={i} style={styles.cell}>
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel={`${day} de ${MONTH_NAMES[view.month]} de ${view.year}`}
                  accessibilityState={{ selected: isSelected, disabled }}
                  disabled={disabled}
                  scaleTo={0.85}
                  onPress={() => onPick(value)}
                  style={[
                    styles.day,
                    isToday && { borderWidth: 1.5, borderColor: color.ink },
                    isSelected && { backgroundColor: color.ink },
                  ]}>
                  <Text
                    variant="label"
                    style={{
                      color: isSelected ? color.background : disabled ? color.inkSubtle : color.ink,
                      fontFamily: isSelected || isToday ? font.semibold : font.regular,
                    }}>
                    {day}
                  </Text>
                </PressableScale>
              </View>
            );
          })}
        </View>
      ))}

      <Button variant="ghost" icon="keypad-outline" label="Escribir a mano" onPress={onManual} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    paddingHorizontal: space.md,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  calendar: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.lg, padding: space.sm },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  week: { flexDirection: 'row' },
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 2 },
  day: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
