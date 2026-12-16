import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { DateStampArt, PlanArt } from '@/components/art/tile-art';
import { CoverBackdrop, useCoverUri } from '@/components/place-cover';
import { ScorePill } from '@/components/sparkles';
import { Icon, PressableScale, Tag, Text } from '@/components/ui';
import { useReviews } from '@/data';
import { describeCountdown, MONTH_SHORT, toTimeInput } from '@/lib/date';
import { averageScore, reviewsFor } from '@/lib/reviews';
import { type DatePlan } from '@/store/store';
import { useTheme } from '@/theme/theme-context';
import { onPhoto, radius, space } from '@/theme/tokens';

const open = (id: string) => router.push({ pathname: '/cita/[id]', params: { id } });

/** Bloque de color con día y mes. */
export function DateBlock({ date, size = 'sm', cover }: { date: DatePlan; size?: 'sm' | 'lg'; cover?: string | null }) {
  const { color } = useTheme();
  const d = new Date(date.when);
  const tint = color.tint[date.tint];
  const big = size === 'lg';
  return (
    <View
      style={{
        backgroundColor: tint.bg,
        borderRadius: big ? radius.lg : radius.md,
        paddingVertical: big ? space.md : 6,
        width: big ? 84 : 52,
        alignItems: 'center',
        overflow: 'hidden',
      }}>
      {cover ? <CoverBackdrop uri={cover} strong /> : <DateStampArt tint={date.tint} />}
      <Text variant={big ? 'label' : 'caption'} style={{ color: cover ? onPhoto.ink : tint.ink }}>
        {MONTH_SHORT[d.getMonth()]}
      </Text>
      <Text variant={big ? 'display' : 'heading'} style={{ color: cover ? onPhoto.ink : tint.ink }}>
        {d.getDate()}
      </Text>
    </View>
  );
}

/** Próxima cita destacada. */
export function DateFeature({ date, now }: { date: DatePlan; now: number }) {
  const { color } = useTheme();
  const tint = color.tint[date.tint];
  const cover = useCoverUri(date.cover);
  const fg = cover ? onPhoto.ink : tint.ink;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`Próxima cita: ${date.title}`}
      onPress={() => open(date.id)}
      scaleTo={0.985}
      style={[styles.feature, { backgroundColor: tint.bg }]}>
      {cover ? <CoverBackdrop uri={cover} strong /> : <PlanArt tint={date.tint} />}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Tag label="Próxima" tint="yellow" />
        <Icon name="arrow-forward" size={20} color={fg} />
      </View>
      <View style={{ gap: 2 }}>
        <Text variant="hero" style={{ color: fg }}>
          {new Date(date.when).getDate()}
        </Text>
        <Text variant="heading" style={{ color: fg }}>
          {MONTH_SHORT[new Date(date.when).getMonth()]} · {toTimeInput(new Date(date.when))}
        </Text>
      </View>
      <View style={{ gap: 2 }}>
        <Text variant="title" style={{ color: fg }} numberOfLines={2}>
          {date.title}
        </Text>
        {date.placeName ? (
          <Text variant="label" style={{ color: fg }} numberOfLines={1}>
            {date.placeName}
          </Text>
        ) : null}
        <Text variant="label" style={{ color: fg, opacity: 0.85 }}>
          {describeCountdown(date.when, now)}
        </Text>
      </View>
    </PressableScale>
  );
}

export function DateRow({ date, past }: { date: DatePlan; past?: boolean }) {
  const { color } = useTheme();
  const { reviews } = useReviews();
  const d = new Date(date.when);
  const mine = reviewsFor(reviews, date.id, 'date');
  const score = averageScore([mine.a?.score, mine.b?.score]);
  const cover = useCoverUri(date.cover);
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${date.title}, ${d.getDate()} de ${MONTH_SHORT[d.getMonth()]}`}
      onPress={() => open(date.id)}
      scaleTo={0.98}
      style={[styles.row, { backgroundColor: color.surface, borderColor: color.border, opacity: past ? 0.7 : 1 }]}>
      <DateBlock date={date} cover={cover} />
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {date.title}
        </Text>
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {toTimeInput(d)}
          {date.placeName ? ` · ${date.placeName}` : ''}
        </Text>
      </View>
      {score !== null ? <ScorePill score={score} /> : null}
      <Icon name="chevron-forward" size={18} color={color.inkSubtle} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  feature: { borderRadius: radius.xl, padding: space.xl, gap: space.xl, minHeight: 300, justifyContent: 'space-between', overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.sm,
    paddingRight: space.lg,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
