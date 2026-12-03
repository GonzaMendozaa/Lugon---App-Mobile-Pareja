import { useEffect } from 'react';
import { StyleSheet } from 'react-native';

import { SparkleStrip } from '@/components/art/tile-art';
import { celebrate } from '@/components/celebration';
import { Icon, PressableScale, Text } from '@/components/ui';
import { type Anniversary } from '@/lib/anniversary';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/theme-context';
import { radius, space } from '@/theme/tokens';

/** Último día en que ya se mostró solo el festejo (mientras la app siga abierta). */
let celebrated = '';

/** Cartel del aniversario. El festejo se muestra al verlo por primera vez y al tocarlo. */
export function AnniversaryBanner({ anniversary }: { anniversary: Anniversary }) {
  const { kind, months, years, message } = anniversary;
  const { color } = useTheme();

  useEffect(() => {
    const today = new Date().toDateString();
    if (celebrated === today) return;
    celebrated = today;
    celebrate({ kind, months, years, message });
  }, [kind, months, years, message]);

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${message}. Festejar`}
      onPress={() => {
        haptic.tap();
        celebrate(anniversary);
      }}
      style={[styles.banner, { backgroundColor: color.tint.peach.bg }]}>
      <SparkleStrip tint="peach" />
      <Icon name="heart" size={20} color={color.tint.peach.ink} />
      <Text variant="bodyStrong" tint="peach" style={{ flex: 1 }}>
        {message}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.lg, marginBottom: space.md, overflow: 'hidden' },
});
