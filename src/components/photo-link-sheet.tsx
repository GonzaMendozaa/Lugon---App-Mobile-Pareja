import { View } from 'react-native';

import { DateBlock } from '@/components/date-parts';
import { useCoverUri } from '@/components/place-cover';
import { Button, PressableScale, Sheet, Text } from '@/components/ui';
import { useDates } from '@/data';
import { type DatePlan } from '@/store/store';
import { useTheme } from '@/theme/theme-context';
import { radius, space } from '@/theme/tokens';

type Props = {
  visible: boolean;
  onClose: () => void;
  /** Cita a la que está vinculada ahora */
  current?: string;
  onPick: (dateId: string | undefined) => void;
};

function Option({ date, selected, onPress }: { date: DatePlan; selected: boolean; onPress: () => void }) {
  const { color } = useTheme();
  const cover = useCoverUri(date.cover);
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${date.title}${date.placeName ? `, ${date.placeName}` : ''}`}
      onPress={onPress}
      scaleTo={0.98}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        padding: space.sm,
        borderRadius: radius.lg,
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? color.accent : color.border,
        backgroundColor: color.surface,
      }}>
      <DateBlock date={date} cover={cover} />
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {date.title}
        </Text>
        {date.placeName ? (
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {date.placeName}
          </Text>
        ) : null}
      </View>
    </PressableScale>
  );
}

/** Elegir a qué cita (y por lo tanto a qué lugar) pertenece una foto. */
export function PhotoLinkSheet({ visible, onClose, current, onPick }: Props) {
  const { dates } = useDates();
  const recent = [...dates].sort((a, b) => b.when.localeCompare(a.when));

  return (
    <Sheet visible={visible} title="¿De qué cita es?" onClose={onClose}>
      {recent.length === 0 ? (
        <Text variant="label" tone="muted">
          Todavía no hay citas. Creen una en la sección Citas y después vinculen la foto.
        </Text>
      ) : (
        <View style={{ gap: space.sm }}>
          {recent.map((d) => (
            <Option
              key={d.id}
              date={d}
              selected={d.id === current}
              onPress={() => {
                onPick(d.id);
                onClose();
              }}
            />
          ))}
        </View>
      )}
      {current ? (
        <Button
          variant="ghost"
          label="Quitar el vínculo"
          onPress={() => {
            onPick(undefined);
            onClose();
          }}
        />
      ) : null}
    </Sheet>
  );
}
