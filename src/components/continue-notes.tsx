import { router } from 'expo-router';
import { View } from 'react-native';

import { Avatar, Card, Icon, PressableScale, SectionLabel, Text } from '@/components/ui';
import { SLOT_TINT } from '@/components/sparkles';
import { useCouple, useNotes } from '@/data';
import { checklistProgress, lastNotesBy, noteLabel, timeAgo } from '@/lib/continue-notes';
import { useTheme } from '@/theme/theme-context';
import { space } from '@/theme/tokens';

/** Lo último que tocó cada persona en las notas, para seguir donde lo dejaron. */
export function ContinueNotes({ now }: { now: number }) {
  const { color } = useTheme();
  const { notes } = useNotes();
  const { me, nameOf } = useCouple();
  const partner: 'a' | 'b' = me === 'a' ? 'b' : 'a';

  const people = ([me, partner] as const).map((who) => ({ who, list: lastNotesBy(notes, who) }));
  if (people.every((p) => p.list.length === 0)) return null;

  return (
    <>
      <SectionLabel>Continuar donde lo dejaron</SectionLabel>
      <Card style={{ gap: space.lg }}>
        {people.map(({ who, list }) => (
          <View key={who} style={{ gap: space.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Avatar name={nameOf(who)} tint={SLOT_TINT[who]} size={26} />
              <Text variant="label" tone="muted">
                {who === me ? 'Lo tuyo' : `Lo de ${nameOf(who)}`}
              </Text>
            </View>
            {list.length === 0 ? (
              <Text variant="caption" tone="subtle">
                {who === me ? 'Todavía no escribiste ninguna nota.' : `${nameOf(who)} todavía no tocó ninguna nota.`}
              </Text>
            ) : (
              list.map((n) => {
                const progress = checklistProgress(n);
                return (
                  <PressableScale
                    key={n.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Abrir la nota ${noteLabel(n)}`}
                    scaleTo={0.98}
                    onPress={() => router.push({ pathname: '/nota/[id]', params: { id: n.id } })}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                    <View style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: n.tint ? color.tint[n.tint].bg : color.borderStrong }} />
                    <View style={{ flex: 1 }}>
                      <Text variant="bodyStrong" numberOfLines={1}>
                        {noteLabel(n)}
                      </Text>
                      <Text variant="caption" tone="muted">
                        {timeAgo(n.updatedAt, now)}
                        {progress ? ` · ${progress}` : ''}
                      </Text>
                    </View>
                    <Icon name="chevron-forward" size={18} color={color.inkSubtle} />
                  </PressableScale>
                );
              })
            )}
          </View>
        ))}
      </Card>
    </>
  );
}
