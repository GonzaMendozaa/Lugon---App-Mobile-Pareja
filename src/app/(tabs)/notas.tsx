import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { NoteGrid } from '@/components/note-card';
import { SectionSheet } from '@/components/section-sheet';
import { Button, Chip, Empty, Heading, Icon, IconButton, PressableScale, Reveal, Screen, SectionLabel, Text } from '@/components/ui';
import { useNotes } from '@/data';
import { allTags, filterNotes, splitNotes } from '@/lib/notes';
import { groupBySection } from '@/lib/sections';
import { type NoteSection } from '@/store/store';
import { useTheme } from '@/theme/theme-context';
import { font, radius, space } from '@/theme/tokens';

const create = (sectionId?: string) =>
  router.push({ pathname: '/nota/[id]', params: sectionId ? { id: 'nueva', seccion: sectionId } : { id: 'nueva' } });

export default function Notas() {
  const { color } = useTheme();
  const { notes, sections, addSection, renameSection, removeSection } = useNotes();
  const [query, setQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<string[]>([]);
  /** null = cerrada; {} = crear; {section} = editar */
  const [sheet, setSheet] = useState<{ section?: NoteSection } | null>(null);
  const [sheetKey, setSheetKey] = useState(0);

  const openSheet = (section?: NoteSection) => {
    setSheetKey((k) => k + 1);
    setSheet({ section });
  };

  const tags = allTags(notes);
  // Si la etiqueta elegida ya no existe (se borró), no filtramos por ella.
  const tag = selectedTag && tags.includes(selectedTag) ? selectedTag : null;
  const found = filterNotes(notes, query, tag);
  const filtering = !!tag || !!query.trim();
  const { pinned, others } = splitNotes(found);
  const groups = groupBySection(others, sections, !filtering);
  const nothing = notes.length === 0 && sections.length === 0;

  const toggle = (id: string) => setCollapsed((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));

  return (
    <Screen>
      <Heading
        title="Notas"
        subtitle={notes.length ? `${notes.length} ${notes.length === 1 ? 'nota' : 'notas'}` : undefined}
        right={
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <IconButton icon="folder-outline" label="Nueva sección" filled onPress={() => openSheet()} />
            <IconButton icon="add" label="Nueva nota" filled onPress={() => create()} />
          </View>
        }
      />

      {nothing ? (
        <Reveal index={1}>
          <Empty icon="document-text-outline" art="notes" title="Escriban algo" text="Listas, ideas y mensajes para los dos." />
          <Button label="Escribir una nota" icon="add" onPress={() => create()} />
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

          {filtering && found.length === 0 ? (
            <Empty icon="search-outline" art="search" title="Nada por acá" text="Probá con otra palabra o etiqueta." />
          ) : (
            <View style={{ paddingTop: space.md }}>
              {pinned.length > 0 ? (
                <>
                  <SectionLabel>Fijadas</SectionLabel>
                  <NoteGrid notes={pinned} />
                </>
              ) : null}

              {sections.length === 0 ? (
                <>
                  {pinned.length > 0 && others.length > 0 ? <SectionLabel>Otras</SectionLabel> : null}
                  <NoteGrid notes={others} />
                </>
              ) : (
                groups.map(({ section, notes: list }) => {
                  const id = section?.id ?? 'sin-seccion';
                  const name = section?.name ?? 'Sin sección';
                  // Al buscar se muestra todo, aunque la sección esté plegada.
                  const open = filtering || !collapsed.includes(id);
                  const pinnedHere = section ? pinned.some((n) => n.sectionId === section.id) : false;
                  return (
                    <View key={id}>
                      <View style={styles.sectionHeader}>
                        <PressableScale
                          accessibilityRole="button"
                          accessibilityLabel={`Sección ${name}`}
                          accessibilityState={{ expanded: open }}
                          scaleTo={0.98}
                          onPress={() => toggle(id)}
                          style={styles.sectionTitle}>
                          <Icon name={open ? 'chevron-down' : 'chevron-forward'} size={16} color={color.inkMuted} />
                          <Text variant="heading" numberOfLines={1} style={{ flexShrink: 1 }}>
                            {name}
                          </Text>
                          <Text variant="caption" tone="muted">
                            {list.length}
                          </Text>
                        </PressableScale>
                        {section ? (
                          <>
                            <IconButton icon="ellipsis-horizontal" label={`Editar sección ${name}`} onPress={() => openSheet(section)} />
                            <IconButton icon="add" label={`Nueva nota en ${name}`} onPress={() => create(section.id)} />
                          </>
                        ) : null}
                      </View>
                      {open ? (
                        list.length > 0 ? (
                          <NoteGrid notes={list} />
                        ) : (
                          <Text variant="label" tone="muted" style={{ paddingBottom: space.sm }}>
                            {pinnedHere ? 'Sus notas están en Fijadas.' : 'Todavía no hay notas acá.'}
                          </Text>
                        )
                      ) : null}
                    </View>
                  );
                })
              )}
            </View>
          )}
        </>
      )}

      <SectionSheet
        key={sheetKey}
        visible={sheet !== null}
        section={sheet?.section}
        onClose={() => setSheet(null)}
        onSave={(name) => (sheet?.section ? renameSection(sheet.section.id, name) : addSection(name))}
        onDelete={() => sheet?.section && removeSection(sheet.section.id)}
      />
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
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginTop: space.xl, marginBottom: space.sm },
  sectionTitle: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 40 },
});
