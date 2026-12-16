import { useState } from 'react';
import { View } from 'react-native';

import { ScorePicker } from '@/components/sparkles';
import { Button, Field, Sheet, showToast, Text } from '@/components/ui';
import { type NewReview } from '@/data';
import { haptic } from '@/lib/haptics';
import { type Review } from '@/store/store';
import { space } from '@/theme/tokens';

type Props = {
  visible: boolean;
  onClose: () => void;
  title: string;
  /** Nombre del lugar; sin él solo se puntúa la cita */
  placeName?: string;
  dateId: string;
  /** Lo que ya puntuó quien usa el teléfono (cambiar la `key` reinicia los campos) */
  mine: { date?: Review; place?: Review };
  onSave: (input: NewReview) => void;
};

/** "¿Cómo estuvo?": puntaje con destellos y una reseña corta, de la cita y del lugar. */
export function ReviewSheet({ visible, onClose, title, placeName, dateId, mine, onSave }: Props) {
  const [dateScore, setDateScore] = useState(mine.date?.score ?? 0);
  const [dateText, setDateText] = useState(mine.date?.text ?? '');
  const [placeScore, setPlaceScore] = useState(mine.place?.score ?? 0);
  const [placeText, setPlaceText] = useState(mine.place?.text ?? '');

  const changed =
    dateScore !== (mine.date?.score ?? 0) ||
    dateText !== (mine.date?.text ?? '') ||
    placeScore !== (mine.place?.score ?? 0) ||
    placeText !== (mine.place?.text ?? '');
  const hasAny = dateScore > 0 || (!!placeName && placeScore > 0);

  const submit = () => {
    onSave({ dateId, target: 'date', score: dateScore, text: dateText });
    if (placeName) onSave({ dateId, target: 'place', score: placeScore, text: placeText });
    haptic.success();
    showToast(hasAny ? '¡Gracias! Ya lo ve la otra persona' : 'Puntaje quitado');
    onClose();
  };

  return (
    <Sheet visible={visible} title="¿Cómo estuvo?" onClose={onClose}>
      <Text variant="label" tone="muted">
        {title}
      </Text>

      <View style={{ gap: space.md }}>
        <Text variant="bodyStrong">La cita</Text>
        <ScorePicker value={dateScore} onChange={setDateScore} label="Puntaje de la cita" />
        <Field
          label="Qué recuerdan de la cita (opcional)"
          value={dateText}
          onChangeText={setDateText}
          placeholder="Una frase para acordarse"
          multiline
          maxLength={280}
        />
      </View>

      {placeName ? (
        <View style={{ gap: space.md }}>
          <Text variant="bodyStrong">El lugar · {placeName}</Text>
          <ScorePicker value={placeScore} onChange={setPlaceScore} label="Puntaje del lugar" />
          <Field
            label="¿Volverían? ¿Qué pedir? (opcional)"
            value={placeText}
            onChangeText={setPlaceText}
            placeholder="Para cuando queramos repetir"
            multiline
            maxLength={280}
          />
        </View>
      ) : null}

      <Button label={hasAny || !changed ? 'Guardar' : 'Quitar mi puntaje'} icon="checkmark" disabled={!changed} onPress={submit} />
    </Sheet>
  );
}
