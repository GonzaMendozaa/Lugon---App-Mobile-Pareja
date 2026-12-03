import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { TogetherArt } from '@/components/art/tile-art';
import { Rolling, useCountUp } from '@/components/counter-motion';
import { IconBadge } from '@/components/home-tile';
import { LivingPhoto } from '@/components/living-photo';
import { PressableScale, Tag, Text } from '@/components/ui';
import { plural, timeTogether } from '@/lib/date';
import { type Photo } from '@/store/store';
import { useTheme } from '@/theme/theme-context';
import { onPhoto, radius, space } from '@/theme/tokens';

const pad = (n: number) => String(n).padStart(2, '0');

function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/** Marco protagonista: última foto (o color) con el contador encima. */
export function HomeHero({ startDate, photo }: { startDate: string; photo?: Photo }) {
  const { color } = useTheme();
  const now = useNow();
  const t = useMemo(() => timeTogether(startDate, now), [startDate, now]);
  const days = useCountUp(t.totalDays);

  const fg = photo ? onPhoto.ink : color.tint.green.ink;

  const detail = [
    t.years > 0 && `${t.years} ${plural(t.years, 'año', 'años')}`,
    t.months > 0 && `${t.months} ${plural(t.months, 'mes', 'meses')}`,
    `${t.days} ${plural(t.days, 'día', 'días')}`,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`Juntos hace ${t.totalDays} días. Abrir recuerdos`}
      onPress={() => router.push('/fotos')}
      scaleTo={0.985}
      style={[styles.frame, { backgroundColor: color.tint.green.bg }]}>
      {photo ? (
        <>
          <LivingPhoto uri={photo.uri} />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: onPhoto.scrim }]} />
        </>
      ) : (
        <TogetherArt />
      )}

      <View style={styles.top}>
        <IconBadge icon="heart" tint="green" onTint={!photo} />
        <Tag label={photo ? 'Último momento' : 'Sumen su primera foto'} tint="yellow" />
      </View>

      <View style={{ gap: 2 }}>
        <Text variant="hero" style={{ color: fg }} accessibilityLabel={`${t.totalDays} días`}>
          {days.toLocaleString('es')}
        </Text>
        <Text variant="heading" style={{ color: fg }}>
          {plural(t.totalDays, 'día juntos', 'días juntos')}
        </Text>
        <Text variant="label" style={{ color: fg, opacity: 0.85, marginTop: space.sm }}>
          {detail}
        </Text>
        <View style={styles.clock}>
          <Text variant="label" style={[styles.digits, { color: fg }]}>
            {pad(t.hours)} h {pad(t.minutes)} min{' '}
          </Text>
          <Rolling value={pad(t.seconds)} style={[styles.digits, { color: fg }]} />
          <Text variant="label" style={[styles.digits, { color: fg }]}>
            {' '}
            s
          </Text>
        </View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  frame: {
    minHeight: 360,
    borderRadius: radius.xl,
    padding: space.xl,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  clock: { flexDirection: 'row' },
  digits: { opacity: 0.85, fontVariant: ['tabular-nums'] },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
