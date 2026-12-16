import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';

import { AnniversaryBanner } from '@/components/anniversary-banner';
import { BellArt, CardRouteArt, RouteArt } from '@/components/art/tile-art';
import { celebrate } from '@/components/celebration';
import { ContinueNotes } from '@/components/continue-notes';
import { HomeHero } from '@/components/home-hero';
import { HomeTile } from '@/components/home-tile';
import { ReminderRow } from '@/components/reminder-row';
import { Button, Card, Icon, IconButton, Reveal, Screen, SectionLabel, Text } from '@/components/ui';
import { useReminders } from '@/data';
import { anniversaryToday, monthAnniversary, yearAnniversary } from '@/lib/anniversary';
import { formatLong, formatShort } from '@/lib/date';
import { useMinuteClock } from '@/lib/use-clock';
import { useStore } from '@/store/store';
import { useTheme } from '@/theme/theme-context';
import { space } from '@/theme/tokens';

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
  const anniversary = anniversaryToday(couple.startDate, new Date(now));
  // Las tres fotos más nuevas visten las tres tarjetas: la última va en el contador.

  return (
    <Screen>
      <Reveal style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: space.xl, paddingBottom: space.lg }}>
        {/* Solo en desarrollo: tocar muestra el festejo de año y mantener apretado el de mes. */}
        <Pressable
          disabled={!__DEV__}
          onLongPress={() => celebrate(monthAnniversary(13))}
          delayLongPress={400}
          onPress={() => celebrate(yearAnniversary(4))}>
          <Text variant="label" tone="muted">
            {couple.nameA} y {couple.nameB}
          </Text>
          <Text variant="caption" tone="subtle">
            Desde el {formatShort(couple.startDate)}
          </Text>
        </Pressable>
        <IconButton icon="person-circle-outline" label="Cuenta" filled onPress={() => router.push('/cuenta')} />
      </Reveal>

      {anniversary ? <AnniversaryBanner anniversary={anniversary} /> : null}

      <Reveal index={1}>
        <HomeHero startDate={couple.startDate} photo={photos[0]} />
      </Reveal>

      <Reveal index={2} style={{ flexDirection: 'row', gap: space.md, marginTop: space.md }}>
        <HomeTile
          icon="calendar"
          tint="yellow"
          photo={photos[1]}
          art={<RouteArt />}
          delay={2500}
          label="Próxima cita"
          value={nextDate ? `${new Date(nextDate.when).getDate()} ${MONTHS[new Date(nextDate.when).getMonth()]}` : 'Sin planes'}
          caption={nextDate ? nextDate.title : 'Planeen algo'}
          accessibilityLabel="Ir a citas"
          onPress={() => router.push('/citas')}
        />
        <HomeTile
          icon="notifications"
          tint="lilac"
          photo={photos[2]}
          art={<BellArt />}
          delay={5000}
          label="Hoy"
          value={String(todayReminders.length)}
          caption={todayReminders.length === 1 ? 'recordatorio' : 'recordatorios'}
          accessibilityLabel="Ir a recordatorios"
          onPress={() => router.push('/recordatorios')}
        />
      </Reveal>

      <Reveal index={3}>
        <ContinueNotes now={now} />
      </Reveal>

      {nextDate ? (
        <Reveal index={4}>
          <SectionLabel>Lo que viene</SectionLabel>
          <Card>
            <CardRouteArt tint={nextDate.tint} />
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
        <Reveal index={5}>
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
