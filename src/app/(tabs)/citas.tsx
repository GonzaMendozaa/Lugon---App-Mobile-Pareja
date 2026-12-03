import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { DateFeature, DateRow } from '@/components/date-parts';
import { DateSheet } from '@/components/date-sheet';
import { WeekStrip } from '@/components/week-strip';
import { Button, Chip, Empty, Heading, IconButton, Reveal, Screen, SectionLabel } from '@/components/ui';
import { useDates } from '@/data';
import { describeCountdown, sameDay } from '@/lib/date';
import { useMinuteClock } from '@/lib/use-clock';
import { space } from '@/theme/tokens';

const HOUR = 3_600_000;

export default function Citas() {
  const { dates, add } = useDates();
  const { add: addParam } = useLocalSearchParams<{ add?: string }>();
  const now = useMinuteClock();
  const [open, setOpen] = useState(false);
  const [sheetKey, setSheetKey] = useState(0);
  const [day, setDay] = useState<Date | null>(null);

  const visible = open || addParam === '1';
  const close = () => {
    setOpen(false);
    setSheetKey((k) => k + 1); // reinicia los campos del formulario
    if (addParam) router.setParams({ add: undefined });
  };

  const { upcoming, past } = useMemo(() => {
    const limit = now - HOUR;
    return {
      upcoming: dates.filter((d) => new Date(d.when).getTime() >= limit),
      past: dates.filter((d) => new Date(d.when).getTime() < limit).reverse(),
    };
  }, [dates, now]);

  const onDay = day ? dates.filter((d) => sameDay(d.when, day)) : [];
  const next = upcoming[0];

  return (
    <Screen>
      <Heading
        title="Citas"
        subtitle={next ? describeCountdown(next.when, now) : undefined}
        right={<IconButton icon="add" label="Nueva cita" filled onPress={() => setOpen(true)} />}
      />

      <Reveal index={1}>
        <WeekStrip now={now} selected={day} hasEvent={(d) => dates.some((x) => sameDay(x.when, d))} onSelect={setDay} />
      </Reveal>

      {dates.length === 0 ? (
        <Reveal index={2}>
          <Empty icon="location-outline" art="dates" title="Planeen algo" text="Guarden sus próximas citas con el lugar y la hora." />
          <Button label="Planear una cita" icon="add" onPress={() => setOpen(true)} />
        </Reveal>
      ) : day ? (
        <Reveal index={2}>
          <SectionLabel action={<Chip label="Ver todas" onPress={() => setDay(null)} />}>
            {onDay.length === 0 ? 'Sin citas ese día' : 'Ese día'}
          </SectionLabel>
          <View style={{ gap: space.sm }}>
            {onDay.map((d) => (
              <DateRow key={d.id} date={d} past={new Date(d.when).getTime() < now - HOUR} />
            ))}
          </View>
        </Reveal>
      ) : (
        <>
          {next ? (
            <Reveal index={2} style={{ marginTop: space.lg }}>
              <DateFeature date={next} now={now} />
            </Reveal>
          ) : null}

          {upcoming.length > 1 ? (
            <Reveal index={3}>
              <SectionLabel>Próximas</SectionLabel>
              <View style={{ gap: space.sm }}>
                {upcoming.slice(1).map((d) => (
                  <DateRow key={d.id} date={d} />
                ))}
              </View>
            </Reveal>
          ) : null}

          {past.length > 0 ? (
            <Reveal index={4}>
              <SectionLabel>Ya pasaron</SectionLabel>
              <View style={{ gap: space.sm }}>
                {past.slice(0, 10).map((d) => (
                  <DateRow key={d.id} date={d} past />
                ))}
              </View>
            </Reveal>
          ) : null}
        </>
      )}

      <DateSheet key={sheetKey} visible={visible} onClose={close} onSubmit={add} />
    </Screen>
  );
}
