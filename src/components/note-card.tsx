import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { NoteDoodle } from '@/components/art/tile-art';
import { Avatar, Icon, PressableScale, Reveal, Text } from '@/components/ui';
import { useCouple } from '@/data';
import { extractLinks, stripLinks } from '@/lib/note-links';
import { estimateHeight } from '@/lib/notes';
import { type Note } from '@/store/store';
import { useTheme } from '@/theme/theme-context';
import { radius, space } from '@/theme/tokens';

const MAX_ITEMS = 5;

function NoteCard({ note }: { note: Note }) {
  const { color } = useTheme();
  const { nameOf } = useCouple();
  const tint = note.tint ? color.tint[note.tint] : null;
  const ink = tint?.ink ?? color.ink;
  const items = note.items.filter((i) => i.text.trim());
  const links = extractLinks(note.body, ...note.items.map((i) => i.text));
  const body = stripLinks(note.body);

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`Abrir nota ${note.title || body.slice(0, 30) || links[0]?.label || 'sin título'}`}
      onPress={() => router.push({ pathname: '/nota/[id]', params: { id: note.id } })}
      scaleTo={0.97}
      style={[styles.card, { backgroundColor: tint?.bg ?? color.surface, borderColor: tint?.bg ?? color.border }]}>
      {note.tint ? <NoteDoodle tint={note.tint} /> : null}
      {note.pinned ? <Icon name="pin" size={14} color={ink} /> : null}
      {note.title ? (
        <Text variant="heading" style={{ color: ink }} numberOfLines={2}>
          {note.title}
        </Text>
      ) : null}
      {body ? (
        <Text variant="label" style={{ color: ink }} numberOfLines={6}>
          {body}
        </Text>
      ) : null}
      {items.slice(0, MAX_ITEMS).map((item) => (
        <View key={item.id} style={styles.item}>
          <Icon name={item.done ? 'checkbox' : 'square-outline'} size={14} color={ink} />
          <Text
            variant="label"
            numberOfLines={1}
            style={{ flex: 1, color: ink, opacity: item.done ? 0.55 : 1, textDecorationLine: item.done ? 'line-through' : 'none' }}>
            {stripLinks(item.text) || extractLinks(item.text)[0]?.label || item.text}
          </Text>
        </View>
      ))}
      {items.length > MAX_ITEMS ? (
        <Text variant="caption" style={{ color: ink }}>
          +{items.length - MAX_ITEMS} más
        </Text>
      ) : null}
      {links.slice(0, 2).map((link) => (
        <View key={link.url} style={styles.item}>
          <Icon
            name={link.kind === 'place' || link.kind === 'short-place' ? 'location' : link.kind === 'youtube' ? 'logo-youtube' : 'link'}
            size={14}
            color={ink}
          />
          <Text variant="caption" numberOfLines={1} style={{ flex: 1, color: ink }}>
            {link.label}
          </Text>
        </View>
      ))}
      {links.length > 2 ? (
        <Text variant="caption" style={{ color: ink }}>
          +{links.length - 2} enlaces
        </Text>
      ) : null}
      <View style={styles.footer}>
        <Text variant="caption" style={{ flex: 1, color: ink, opacity: 0.75 }} numberOfLines={1}>
          {note.tags.map((t) => `#${t}`).join('  ')}
        </Text>
        <Avatar name={nameOf(note.by)} tint={note.by === 'a' ? 'green' : 'peach'} size={20} />
      </View>
    </PressableScale>
  );
}

/** Masonry de dos columnas: cada nota va a la columna más corta. */
export function NoteGrid({ notes }: { notes: Note[] }) {
  const columns = useMemo(() => {
    const cols: { items: { note: Note; index: number }[]; height: number }[] = [
      { items: [], height: 0 },
      { items: [], height: 0 },
    ];
    notes.forEach((note, index) => {
      const target = cols[0].height <= cols[1].height ? cols[0] : cols[1];
      target.items.push({ note, index });
      target.height += estimateHeight(note);
    });
    return cols;
  }, [notes]);

  return (
    <View style={styles.row}>
      {columns.map((col, c) => (
        <View key={c} style={styles.column}>
          {col.items.map(({ note, index }) => (
            <Reveal key={note.id} index={Math.min(index, 8)}>
              <NoteCard note={note} />
            </Reveal>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm },
  column: { flex: 1, gap: space.sm },
  card: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: space.md, gap: 6, overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.xs },
});
