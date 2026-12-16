import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { DateBlock } from '@/components/date-parts';
import { DatePhotos } from '@/components/date-photos';
import { DateReviews } from '@/components/date-reviews';
import { DateSheet } from '@/components/date-sheet';
import { CoverBackdrop, useCoverUri } from '@/components/place-cover';
import { RouteCard } from '@/components/route-card';
import { Avatar, Button, Card, Empty, Icon, IconButton, Reveal, Screen, Tag, Text } from '@/components/ui';
import { useCouple, useDates } from '@/data';
import { confirmAsync } from '@/lib/confirm';
import { describeCountdown, formatLong } from '@/lib/date';
import { goBack } from '@/lib/nav';
import { useMinuteClock } from '@/lib/use-clock';
import { onPhoto, radius, space } from '@/theme/tokens';

export default function DateDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { dates, update, remove } = useDates();
  const { nameOf, names } = useCouple();
  const now = useMinuteClock();
  const [editing, setEditing] = useState(false);
  const date = dates.find((d) => d.id === id);
  const cover = useCoverUri(date?.cover);

  if (!date) {
    return (
      <Screen clearTabBar={false}>
        <Empty icon="calendar-outline" title="Esta cita ya no está" />
        <Button label="Volver" variant="secondary" onPress={() => goBack('/citas')} />
      </Screen>
    );
  }

  const hasPlace = !!(date.placeName || date.address || date.lat != null);
  const onDelete = async () => {
    if (await confirmAsync('Eliminar cita', `"${date.title}" se borra para los dos.`)) {
      remove(date.id);
      goBack('/citas');
    }
  };

  return (
    <Screen clearTabBar={false}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: space.lg, paddingBottom: space.md }}>
        <IconButton icon="arrow-back" label="Volver" filled onPress={() => goBack('/citas')} />
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <IconButton icon="create-outline" label="Editar cita" filled onPress={() => setEditing(true)} />
          <IconButton icon="trash-outline" label="Eliminar cita" filled onPress={onDelete} />
        </View>
      </View>

      <Reveal
        style={
          cover
            ? { gap: space.lg, padding: space.xl, paddingTop: space.huge, borderRadius: radius.xl, overflow: 'hidden', minHeight: 280, justifyContent: 'flex-end' }
            : { gap: space.lg }
        }>
        {cover ? <CoverBackdrop uri={cover} strong /> : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
          <DateBlock date={date} size="lg" />
          <View style={{ flex: 1, gap: space.sm }}>
            <Tag label={describeCountdown(date.when, now)} tint={date.tint} />
            <Text variant="label" tone={cover ? 'inverse' : 'muted'}>
              {formatLong(date.when)}
            </Text>
          </View>
        </View>
        <Text variant="display" style={cover ? { color: onPhoto.ink } : undefined}>
          {date.title}
        </Text>
        {cover && date.placeName ? (
          <Text variant="label" style={{ color: onPhoto.ink }}>
            {date.placeName}
          </Text>
        ) : null}
      </Reveal>

      <Reveal index={1} style={{ gap: space.md, paddingTop: space.xl }}>
        {hasPlace ? (
          <Card style={{ gap: space.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Icon name="location-outline" size={20} />
              <View style={{ flex: 1 }}>
                {date.placeName ? <Text variant="bodyStrong">{date.placeName}</Text> : null}
                {date.address ? (
                  <Text variant="label" tone="muted">
                    {date.address}
                  </Text>
                ) : null}
                {date.lat != null && !date.address && !date.placeName ? (
                  <Text variant="label" tone="muted">
                    Ubicación guardada
                  </Text>
                ) : null}
              </View>
            </View>
            <RouteCard date={date} onLocated={(coords) => update(date.id, coords)} />
          </Card>
        ) : null}

        {date.note ? (
          <Card>
            <Text variant="caption" tone="muted">
              Nota de {nameOf(date.by)}
            </Text>
            <Text variant="body">{date.note}</Text>
          </Card>
        ) : null}

        <DateReviews date={date} now={now} />

        <DatePhotos date={date} />

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingTop: space.sm }}>
          <View style={{ flexDirection: 'row' }}>
            <Avatar name={names.me} tint="green" size={26} />
            <View style={{ marginLeft: -8 }}>
              <Avatar name={names.partner} tint="peach" size={26} />
            </View>
          </View>
          <Text variant="label" tone="muted">
            Planeada por {nameOf(date.by)}
          </Text>
        </View>
      </Reveal>

      <DateSheet
        key={`${date.id}-${editing}`}
        visible={editing}
        initial={date}
        onClose={() => setEditing(false)}
        onSubmit={(patch) => update(date.id, patch)}
      />
    </Screen>
  );
}
