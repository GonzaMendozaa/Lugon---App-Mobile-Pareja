import { router } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';

import { HomeHero } from '@/components/home-hero';
import { ReminderRow } from '@/components/reminder-row';
import { Button, Card, Icon, PressableScale, Reveal, Screen, SectionLabel, Text } from '@/components/ui';
import { useReminders } from '@/data';
import { formatLong, formatShort } from '@/lib/date';
import { useMinuteClock } from '@/lib/use-clock';
import { useStore } from '@/store/store';
import { useTheme } from '@/theme/theme-context';
import { radius, space } from '@/theme/tokens';

const isSameDay = (iso: string, ms: number) => new Date(iso).toDateString() === new Date(ms).toDateString();


export default function Home() {
  const { color } = useTheme();
  const couple = useStore((s) => s.couple);
  const photos = useStore((s) => s.photos);
  const dates = useStore((s) => s.dates);
  const { reminders, toggle } = useReminders();

  const now = useMinuteClock();
  const nextDate = useMemo(
    () =>
      [...dates]
        .filter((d) => new Date(d.when).getTime() >= now - 3_600_000)
        .sort((a, b) => a.when.localeCompare(b.when))[0],
    [dates, now],
  );
  // Lo de hoy más lo atrasado que sigue sin hacerse.
  const todayReminders = useMemo(
    () =>
      reminders
        .filter((r) => !r.done && (isSameDay(r.when, now) || new Date(r.when).getTime() < now))
        .sort((a, b) => a.when.localeCompare(b.when)),
    [reminders, now],
  );

  if (!couple) return null;
  const latestPhoto = photos[0];

  return (
    <Screen>
      <Reveal style={{ paddingTop: space.xl, paddingBottom: space.lg }}>
        <Text variant="label" tone="muted">
          {couple.nameA} y {couple.nameB}
        </Text>
        <Text variant="caption" tone="subtle">
          Desde el {formatShort(couple.startDate)}
        </Text>
      </Reveal>

      <Reveal index={1}>
        <HomeHero startDate={couple.startDate} photo={latestPhoto} />
      </Reveal>

      <Reveal index={2} style={{ flexDirection: 'row', gap: space.md, marginTop: space.md }}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Ir a citas"
          onPress={() => router.push('/citas')}
          style={{ flex: 1, backgroundColor: color.tint.yellow.bg, borderRadius: radius.lg, padding: space.lg, gap: 4, minHeight: 112 }}>
          <Text variant="label" tint="yellow">
            Próxima cita
          </Text>
          <Text variant="title" tint="yellow" numberOfLines={2}>
            {nextDate ? new Date(nextDate.when).getDate() + ' ' + MONTHS[new Date(nextDate.when).getMonth()] : 'Sin planes'}
          </Text>
          <Text variant="caption" tint="yellow" numberOfLines={1}>
            {nextDate ? nextDate.title : 'Planeen algo'}
          </Text>
        </PressableScale>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Ir a recordatorios"
          onPress={() => router.push('/recordatorios')}
          style={{ flex: 1, backgroundColor: color.tint.lilac.bg, borderRadius: radius.lg, padding: space.lg, gap: 4, minHeight: 112 }}>
          <Text variant="label" tint="lilac">
            Hoy
          </Text>
          <Text variant="title" tint="lilac">
            {todayReminders.length}
          </Text>
          <Text variant="caption" tint="lilac">
            {todayReminders.length === 1 ? 'recordatorio' : 'recordatorios'}
          </Text>
        </PressableScale>
      </Reveal>

      {nextDate ? (
        <Reveal index={3}>
          <SectionLabel>Lo que viene</SectionLabel>
          <Card>
            <Text variant="heading">{nextDate.title}</Text>
            <Text variant="label" tone="muted">
              {formatLong(nextDate.when)}
            </Text>
            {nextDate.placeName ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Icon name="location-outline" size={16} color={color.inkMuted} />
                <Text variant="label" tone="muted">
                  {nextDate.placeName}
                </Text>
              </View>
            ) : null}
            {nextDate.placeName || nextDate.address || nextDate.lat != null ? (
              <Button variant="secondary" icon="navigate-outline" label="Cómo llegar" onPress={() => router.push({ pathname: '/cita/[id]', params: { id: nextDate.id } })} />
            ) : null}
          </Card>
        </Reveal>
      ) : null}

      {todayReminders.length > 0 ? (
        <Reveal index={4}>
          <SectionLabel>Para hoy</SectionLabel>
          <Card style={{ gap: space.md }}>
            {todayReminders.slice(0, 3).map((r) => (
              <ReminderRow
                key={r.id}
                reminder={r}
                detail={formatLong(r.when)}
                late={new Date(r.when).getTime() < now}
                onToggle={() => void toggle(r.id)}
                onOpen={() => router.push('/recordatorios')}
              />
            ))}
          </Card>
        </Reveal>
      ) : null}
    </Screen>
  );
}

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
