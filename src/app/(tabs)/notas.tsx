import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { NoteGrid } from '@/components/note-card';
import { Button, Chip, Empty, Heading, Icon, IconButton, Reveal, Screen, SectionLabel } from '@/components/ui';
import { useNotes } from '@/data';
import { allTags, filterNotes, splitNotes } from '@/lib/notes';
import { useTheme } from '@/theme/theme-context';
import { font, radius, space } from '@/theme/tokens';

const create = () => router.push({ pathname: '/nota/[id]', params: { id: 'nueva' } });

export default function Notas() {
  const { color } = useTheme();
  const { notes } = useNotes();
  const [query, setQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const tags = allTags(notes);
  // Si la etiqueta elegida ya no existe (se borró), no filtramos por ella.
  const tag = selectedTag && tags.includes(selectedTag) ? selectedTag : null;
  const found = filterNotes(notes, query, tag);
  const { pinned, others } = splitNotes(found);

  return (
    <Screen>
      <Heading
        title="Notas"
        subtitle={notes.length ? `${notes.length} ${notes.length === 1 ? 'nota' : 'notas'}` : undefined}
        right={<IconButton icon="add" label="Nueva nota" filled onPress={create} />}
      />

      {notes.length === 0 ? (
        <Reveal index={1}>
          <Empty icon="document-text-outline" title="Escriban algo" text="Listas, ideas y mensajes para los dos." />
          <Button label="Escribir una nota" icon="add" onPress={create} />
        </Reveal>
      ) : (
        <>
          <Reveal index={1} style={{ gap: space.sm }}>
            <View style={[styles.search, { backgroundColor: color.surface, borderColor: color.border }]}>
              <Icon name="search-outline" size={18} color={color.inkSubtle} />
              <TextInput
                accessibilityLabel="Buscar notas"
                value={query}
                onChangeText={setQuery}
                placeholder="Buscar"
                placeholderTextColor={color.inkSubtle}
                autoCorrect={false}
                style={[styles.searchInput, { color: color.ink }]}
              />
              {query ? <IconButton icon="close" label="Borrar búsqueda" onPress={() => setQuery('')} /> : null}
            </View>

            {tags.length > 0 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
                <Chip label="Todas" active={!tag} onPress={() => setSelectedTag(null)} />
                {tags.map((t) => (
                  <Chip key={t} label={`#${t}`} active={tag === t} onPress={() => setSelectedTag(tag === t ? null : t)} />
                ))}
              </ScrollView>
            ) : null}
          </Reveal>

          {found.length === 0 ? (
            <Empty icon="search-outline" title="Nada por acá" text="Probá con otra palabra o etiqueta." />
          ) : (
            <View style={{ paddingTop: space.md }}>
              {pinned.length > 0 ? (
                <>
                  <SectionLabel>Fijadas</SectionLabel>
                  <NoteGrid notes={pinned} />
                  {others.length > 0 ? <SectionLabel>Otras</SectionLabel> : null}
                </>
              ) : null}
              <NoteGrid notes={others} />
            </View>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.pill,
    paddingHorizontal: space.lg,
    minHeight: 48,
  },
  searchInput: { flex: 1, fontSize: 16, fontFamily: font.regular, paddingVertical: space.sm },
});
