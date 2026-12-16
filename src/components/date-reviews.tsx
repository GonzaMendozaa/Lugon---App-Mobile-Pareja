import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { ReviewBubble, ScorePill, SparkleIcon } from '@/components/sparkles';
import { ReviewSheet } from '@/components/review-sheet';
import { Button, Card, PressableScale, SectionLabel, Text } from '@/components/ui';
import { useCouple, useDates, useReviews } from '@/data';
import { formatLong } from '@/lib/date';
import { averageScore, formatScore, pastVisits, reviewsFor, type Slot } from '@/lib/reviews';
import { type DatePlan } from '@/store/store';
import { space } from '@/theme/tokens';

const SLOTS: Slot[] = ['a', 'b'];

/** Los puntajes de las dos personas sobre la cita y el lugar, y las visitas anteriores al mismo lugar. */
export function DateReviews({ date, now }: { date: DatePlan; now: number }) {
  const { reviews, save } = useReviews();
  const { dates } = useDates();
  const { me, nameOf } = useCouple();
  const [open, setOpen] = useState(false);
  const [sheetKey, setSheetKey] = useState(0);

  const hasPlace = !!date.placeName.trim();
  const happened = new Date(date.when).getTime() <= now;
  const onDate = reviewsFor(reviews, date.id, 'date');
  const onPlace = reviewsFor(reviews, date.id, 'place');
  const average = averageScore([onDate.a?.score, onDate.b?.score]);
  const visits = hasPlace ? pastVisits(date, dates, reviews).slice(0, 4) : [];
  const iVoted = !!(onDate[me] || onPlace[me]);

  const edit = () => {
    setSheetKey((k) => k + 1);
    setOpen(true);
  };

  return (
    <>
      {happened ? (
        <>
          <SectionLabel>Cómo nos fue</SectionLabel>
          <Card style={{ gap: space.lg }}>
            {average !== null ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <SparkleIcon size={30} filled />
                <Text variant="title">{formatScore(average)}</Text>
                <Text variant="label" tone="muted">
                  {onDate.a && onDate.b ? 'entre los dos' : 'por ahora'}
                </Text>
              </View>
            ) : null}

            <View style={{ gap: space.md }}>
              <Text variant="bodyStrong">La cita</Text>
              {SLOTS.map((slot, i) => (
                <ReviewBubble
                  key={slot}
                  who={slot}
                  name={nameOf(slot)}
                  score={onDate[slot]?.score}
                  text={onDate[slot]?.text}
                  mine={slot === me}
                  onPress={slot === me ? edit : undefined}
                  delay={i * 90}
                />
              ))}
            </View>

            {hasPlace ? (
              <View style={{ gap: space.md }}>
                <Text variant="bodyStrong">El lugar · {date.placeName}</Text>
                {SLOTS.map((slot, i) => (
                  <ReviewBubble
                    key={slot}
                    who={slot}
                    name={nameOf(slot)}
                    score={onPlace[slot]?.score}
                    text={onPlace[slot]?.text}
                    mine={slot === me}
                    onPress={slot === me ? edit : undefined}
                    delay={180 + i * 90}
                  />
                ))}
              </View>
            ) : null}

            <Button label={iVoted ? 'Cambiar mi puntaje' : 'Puntuar'} icon="sparkles-outline" variant={iVoted ? 'secondary' : 'primary'} onPress={edit} />
          </Card>
        </>
      ) : (
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <SparkleIcon size={28} filled={false} />
          <Text variant="label" tone="muted" style={{ flex: 1 }}>
            Cuando pase la cita, puntúenla acá y cuenten cómo estuvo.
          </Text>
        </Card>
      )}

      {visits.length > 0 ? (
        <>
          <SectionLabel>{visits.length === 1 ? 'Ya estuvieron acá' : 'Las veces que estuvieron acá'}</SectionLabel>
          <View style={{ gap: space.sm }}>
            {visits.map(({ date: visit, average: avg, reviews: found }) => (
              <PressableScale
                key={visit.id}
                accessibilityRole="button"
                accessibilityLabel={`Ver la cita ${visit.title}`}
                onPress={() => router.push({ pathname: '/cita/[id]', params: { id: visit.id } })}
                scaleTo={0.98}>
                <Card style={{ gap: space.sm }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm }}>
                    <View style={{ flex: 1 }}>
                      <Text variant="bodyStrong" numberOfLines={1}>
                        {visit.title}
                      </Text>
                      <Text variant="caption" tone="muted">
                        {formatLong(visit.when)}
                      </Text>
                    </View>
                    {avg !== null ? <ScorePill score={avg} /> : null}
                  </View>
                  {SLOTS.filter((slot) => found[slot]).map((slot) => (
                    <ReviewBubble key={slot} who={slot} name={nameOf(slot)} score={found[slot]?.score} text={found[slot]?.text} />
                  ))}
                </Card>
              </PressableScale>
            ))}
          </View>
        </>
      ) : null}

      <ReviewSheet
        key={sheetKey}
        visible={open}
        onClose={() => setOpen(false)}
        title={date.title}
        placeName={hasPlace ? date.placeName : undefined}
        dateId={date.id}
        mine={{ date: onDate[me], place: onPlace[me] }}
        onSave={save}
      />
    </>
  );
}
