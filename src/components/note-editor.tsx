import * as Crypto from 'expo-crypto';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { LinkPreview } from '@/components/link-preview';
import { SectionSheet } from '@/components/section-sheet';
import { Button, Chip, Icon, IconButton, PressableScale, Screen, SectionLabel, Text } from '@/components/ui';
import { type NoteDraft, useCouple, useNotes } from '@/data';
import { confirmAsync } from '@/lib/confirm';
import { goBack } from '@/lib/nav';
import { extractLinks } from '@/lib/note-links';
import { addTag, isEmptyNote } from '@/lib/notes';
import { useDebounced } from '@/lib/use-debounced';
import { type ChecklistItem } from '@/store/store';
import { useTheme } from '@/theme/theme-context';
import { font, radius, space, type TintName, type } from '@/theme/tokens';

const AUTOSAVE_MS = 400;

const COLORS: { tint: TintName | null; label: string }[] = [
  { tint: null, label: 'Blanca' },
  { tint: 'yellow', label: 'Amarilla' },
  { tint: 'green', label: 'Verde' },
  { tint: 'lilac', label: 'Lila' },
  { tint: 'peach', label: 'Durazno' },
];

/** Editor con guardado automático. Una nota que queda vacía no se conserva. */
export function NoteEditor({ initial }: { initial: NoteDraft }) {
  const { color } = useTheme();
  const { save, remove, sections, addSection } = useNotes();
  const { nameOf } = useCouple();
  const [draft, setDraft] = useState(initial);
  const [tagText, setTagText] = useState('');
  const [focusItem, setFocusItem] = useState<string | null>(null);
  const [sectionSheet, setSectionSheet] = useState(false);
  const [sheetKey, setSheetKey] = useState(0);
  // Los enlaces se leen al dejar de escribir, para no previsualizar URLs a medias.
  const linkText = useDebounced([draft.body, ...draft.items.map((i) => i.text)].join('\n'), 700);
  const links = extractLinks(linkText).slice(0, 6);
  const sectionId = sections.some((s) => s.id === draft.sectionId) ? draft.sectionId : null;

  const latest = useRef(initial);
  const dirty = useRef(false);
  const deleted = useRef(false);

  const change = (patch: Partial<NoteDraft>) => {
    latest.current = { ...latest.current, ...patch };
    dirty.current = true;
    setDraft(latest.current);
  };

  /** `leaving`: al salir, una nota vacía se elimina y los ítems en blanco se descartan. */
  const flush = useCallback(
    (leaving: boolean) => {
      if (deleted.current || !dirty.current) return;
      const note = latest.current;
      if (isEmptyNote(note)) {
        if (leaving) remove(note.id);
        return;
      }
      save(leaving ? { ...note, items: note.items.filter((i) => i.text.trim()) } : note);
    },
    [save, remove],
  );

  useEffect(() => {
    const timer = setTimeout(() => flush(false), AUTOSAVE_MS);
    return () => clearTimeout(timer);
  }, [draft, flush]);

  useEffect(() => () => flush(true), [flush]);

  const setItem = (id: string, patch: Partial<ChecklistItem>) =>
    change({ items: latest.current.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) });

  const addItem = () => {
    const id = Crypto.randomUUID();
    change({ items: [...latest.current.items, { id, text: '', done: false }] });
    setFocusItem(id);
  };

  const commitTag = () => {
    change({ tags: addTag(latest.current.tags, tagText) });
    setTagText('');
  };

  const onDelete = async () => {
    if (await confirmAsync('Eliminar nota', 'Se borra para los dos y no se puede deshacer.')) {
      deleted.current = true;
      remove(draft.id);
      goBack('/notas');
    }
  };

  const tint = draft.tint ? color.tint[draft.tint] : null;
  const ink = tint?.ink ?? color.ink;
  const bodyLines = draft.body.split('\n').reduce((sum, l) => sum + Math.max(1, Math.ceil(l.length / 34)), 0);

  return (
    <Screen clearTabBar={false} background={tint?.bg}>
      <View style={styles.toolbar}>
        <IconButton icon="arrow-back" label="Volver" filled onPress={() => goBack('/notas')} />
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <IconButton
            icon={draft.pinned ? 'pin' : 'pin-outline'}
            label={draft.pinned ? 'Dejar de fijar' : 'Fijar nota'}
            filled
            onPress={() => change({ pinned: !latest.current.pinned })}
          />
          <IconButton icon="trash-outline" label="Eliminar nota" filled onPress={onDelete} />
        </View>
      </View>

      <TextInput
        accessibilityLabel="Título"
        value={draft.title}
        onChangeText={(title) => change({ title })}
        placeholder="Título"
        placeholderTextColor={color.inkSubtle}
        style={[type.title, { color: ink, paddingVertical: space.sm }]}
      />
      <TextInput
        accessibilityLabel="Texto de la nota"
        value={draft.body}
        onChangeText={(body) => change({ body })}
        placeholder="Escribí acá…"
        placeholderTextColor={color.inkSubtle}
        multiline
        autoFocus={isEmptyNote(initial)}
        style={[type.body, { color: ink, height: Math.max(120, (bodyLines + 1) * 24), textAlignVertical: 'top' }]}
      />

      <View style={{ gap: space.xs }}>
        {draft.items.map((item) => (
          <View key={item.id} style={styles.item}>
            <PressableScale
              accessibilityRole="checkbox"
              accessibilityLabel={item.text || 'Ítem vacío'}
              accessibilityState={{ checked: item.done }}
              hitSlop={8}
              onPress={() => setItem(item.id, { done: !item.done })}>
              <Icon name={item.done ? 'checkbox' : 'square-outline'} size={22} color={ink} />
            </PressableScale>
            <TextInput
              accessibilityLabel="Ítem de la lista"
              value={item.text}
              onChangeText={(text) => setItem(item.id, { text })}
              onSubmitEditing={addItem}
              submitBehavior="submit"
              returnKeyType="next"
              autoFocus={focusItem === item.id}
              placeholder="Ítem"
              placeholderTextColor={color.inkSubtle}
              style={[
                type.body,
                styles.itemInput,
                { color: ink, opacity: item.done ? 0.55 : 1, textDecorationLine: item.done ? 'line-through' : 'none' },
              ]}
            />
            <IconButton
              icon="close"
              label="Quitar ítem"
              onPress={() => change({ items: latest.current.items.filter((i) => i.id !== item.id) })}
            />
          </View>
        ))}
        <Button variant="ghost" icon="add" label={draft.items.length ? 'Agregar ítem' : 'Agregar lista'} onPress={addItem} />
      </View>

      {links.length > 0 ? (
        <View style={{ gap: space.sm }}>
          <SectionLabel>{links.length === 1 ? 'Enlace' : 'Enlaces'}</SectionLabel>
          {links.map((link) => (
            <LinkPreview key={link.url} link={link} />
          ))}
        </View>
      ) : null}

      <SectionLabel>Sección</SectionLabel>
      <View style={styles.wrap}>
        <Chip label="Sin sección" active={!sectionId} onPress={() => change({ sectionId: null })} />
        {sections.map((s) => (
          <Chip key={s.id} label={s.name} active={sectionId === s.id} onPress={() => change({ sectionId: s.id })} />
        ))}
        <Chip
          label="+ Nueva"
          onPress={() => {
            setSheetKey((k) => k + 1);
            setSectionSheet(true);
          }}
        />
      </View>

      <View style={{ gap: space.sm, paddingTop: space.xl }}>
        {draft.tags.length > 0 ? (
          <View style={styles.wrap}>
            {draft.tags.map((t) => (
              <Chip key={t} label={`#${t}  ✕`} onPress={() => change({ tags: latest.current.tags.filter((x) => x !== t) })} />
            ))}
          </View>
        ) : null}
        <TextInput
          accessibilityLabel="Agregar etiqueta"
          value={tagText}
          onChangeText={setTagText}
          onSubmitEditing={commitTag}
          onBlur={commitTag}
          submitBehavior="submit"
          returnKeyType="done"
          autoCapitalize="none"
          placeholder="Agregar etiqueta"
          placeholderTextColor={color.inkSubtle}
          style={[styles.tagInput, { color: color.ink, backgroundColor: color.surface, borderColor: color.border }]}
        />

        <View style={[styles.wrap, { paddingTop: space.sm }]}>
          {COLORS.map((c) => {
            const active = draft.tint === c.tint;
            return (
              <PressableScale
                key={c.label}
                accessibilityRole="button"
                accessibilityLabel={`Color ${c.label}`}
                accessibilityState={{ selected: active }}
                scaleTo={0.9}
                onPress={() => change({ tint: c.tint })}
                style={[
                  styles.swatch,
                  {
                    backgroundColor: c.tint ? color.tint[c.tint].bg : color.surface,
                    borderColor: active ? color.ink : color.borderStrong,
                    borderWidth: active ? 2 : 1,
                  },
                ]}>
                {active ? <Icon name="checkmark" size={18} color={c.tint ? color.tint[c.tint].ink : color.ink} /> : null}
              </PressableScale>
            );
          })}
        </View>

        <Text variant="caption" style={{ color: ink, opacity: 0.7, paddingVertical: space.md }}>
          Última edición de {nameOf(draft.by)}. Se guarda sola.
        </Text>
      </View>

      <SectionSheet
        key={sheetKey}
        visible={sectionSheet}
        onClose={() => setSectionSheet(false)}
        onSave={(name) => change({ sectionId: addSection(name) })}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: space.lg, paddingBottom: space.sm },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  itemInput: { flex: 1, paddingVertical: space.xs },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  tagInput: {
    fontSize: 16,
    fontFamily: font.regular,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  swatch: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
