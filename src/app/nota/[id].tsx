import * as Crypto from 'expo-crypto';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { NoteEditor } from '@/components/note-editor';
import { Button, Empty, Screen } from '@/components/ui';
import { type NoteDraft, useCouple, useNotes } from '@/data';
import { goBack } from '@/lib/nav';
import { type TintName } from '@/theme/tokens';

const TINTS: TintName[] = ['yellow', 'green', 'lilac', 'peach'];

export default function NoteScreen() {
  const { id, seccion } = useLocalSearchParams<{ id: string; seccion?: string }>();
  const { notes, sections } = useNotes();
  const { me } = useCouple();

  // Se fija al abrir: el editor es dueño del borrador mientras la pantalla está montada.
  const [initial] = useState<NoteDraft | null>(() => {
    if (id === 'nueva') {
      return {
        id: Crypto.randomUUID(),
        title: '',
        body: '',
        items: [],
        tags: [],
        tint: TINTS[notes.length % TINTS.length],
        pinned: false,
        sectionId: sections.find((s) => s.id === seccion)?.id ?? null,
        by: me,
      };
    }
    const found = notes.find((n) => n.id === id);
    if (!found) return null;
    const { updatedAt: _updatedAt, ...draft } = found;
    // Quien la edita pasa a ser el último autor (solo se guarda si hay cambios).
    return { ...draft, by: me };
  });

  if (!initial) {
    return (
      <Screen clearTabBar={false}>
        <Empty icon="document-text-outline" title="Esta nota ya no está" />
        <Button label="Volver" variant="secondary" onPress={() => goBack('/notas')} />
      </Screen>
    );
  }

  return <NoteEditor key={initial.id} initial={initial} />;
}
