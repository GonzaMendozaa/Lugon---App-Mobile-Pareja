import { useState } from 'react';

import { Button, Field, Sheet, Text } from '@/components/ui';
import { confirmAsync } from '@/lib/confirm';
import { normalizeSectionName } from '@/lib/sections';
import { type NoteSection } from '@/store/store';

type Props = {
  visible: boolean;
  onClose: () => void;
  /** Si viene, se renombra o borra esa sección. Cambiar la `key` reinicia el campo. */
  section?: NoteSection;
  onSave: (name: string) => void;
  onDelete?: () => void;
};

export function SectionSheet({ visible, onClose, section, onSave, onDelete }: Props) {
  const [name, setName] = useState(section?.name ?? '');
  const [error, setError] = useState('');

  const submit = () => {
    const clean = normalizeSectionName(name);
    if (!clean) return setError('Ponele un nombre a la sección.');
    onSave(clean);
    onClose();
  };

  const remove = async () => {
    if (!section || !onDelete) return;
    if (await confirmAsync('Eliminar sección', `Las notas de "${section.name}" no se borran: quedan sin sección.`)) {
      onDelete();
      onClose();
    }
  };

  return (
    <Sheet visible={visible} title={section ? 'Editar sección' : 'Nueva sección'} onClose={onClose}>
      <Field
        label="Nombre"
        value={name}
        onChangeText={(t) => {
          setName(t);
          setError('');
        }}
        onSubmitEditing={submit}
        placeholder="Viajes, Casa, Ideas…"
        maxLength={40}
      />
      {error ? (
        <Text variant="label" tone="danger" accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      <Button label={section ? 'Guardar' : 'Crear sección'} icon="checkmark" onPress={submit} />
      {section ? <Button variant="ghost" label="Eliminar sección" icon="trash-outline" onPress={remove} /> : null}
    </Sheet>
  );
}
