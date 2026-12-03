import { useState } from 'react';
import { View } from 'react-native';

import { Button, Field, Sheet, Tag, Text } from '@/components/ui';
import { type NewDate } from '@/data';
import { maskDate, maskTime, parseDateTime, toDateInput, toTimeInput } from '@/lib/date';
import { getCurrentCoords } from '@/lib/location';
import { type DatePlan } from '@/store/store';
import { space } from '@/theme/tokens';

type Props = {
  visible: boolean;
  onClose: () => void;
  onSubmit: (date: NewDate) => void;
  /** Si viene, el formulario edita esa cita. Cambiar la `key` del componente reinicia los campos. */
  initial?: DatePlan;
};

/** Formulario para crear o editar una cita. */
export function DateSheet({ visible, onClose, onSubmit, initial }: Props) {
  const start = initial ? new Date(initial.when) : null;
  const [title, setTitle] = useState(initial?.title ?? '');
  const [date, setDate] = useState(start ? toDateInput(start) : '');
  const [time, setTime] = useState(start ? toTimeInput(start) : '');
  const [placeName, setPlaceName] = useState(initial?.placeName ?? '');
  const [address, setAddress] = useState(initial?.address ?? '');
  const [note, setNote] = useState(initial?.note ?? '');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    initial?.lat != null && initial?.lng != null ? { lat: initial.lat, lng: initial.lng } : null,
  );
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');

  const edit = (setter: (v: string) => void) => (v: string) => {
    setter(v);
    setError('');
  };

  const useMyLocation = async () => {
    setLocating(true);
    const result = await getCurrentCoords();
    setLocating(false);
    if (result.ok) {
      setCoords({ lat: result.lat, lng: result.lng });
      setError('');
    } else {
      setError(result.message);
    }
  };

  const submit = () => {
    if (!title.trim()) return setError('Ponele un nombre a la cita.');
    const when = parseDateTime(date, time);
    if (!when || !time) return setError('Ingresá el día como DD/MM/AAAA y la hora como HH:MM.');
    onSubmit({
      title: title.trim(),
      when: when.toISOString(),
      placeName: placeName.trim(),
      address: address.trim(),
      lat: coords?.lat,
      lng: coords?.lng,
      note: note.trim(),
    });
    onClose();
  };

  return (
    <Sheet visible={visible} title={initial ? 'Editar cita' : 'Nueva cita'} onClose={onClose}>
      <Field label="Qué van a hacer" value={title} onChangeText={edit(setTitle)} placeholder="Cena en Palermo" />
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <View style={{ flex: 3 }}>
          <Field
            label="Día"
            value={date}
            onChangeText={(t) => edit(setDate)(maskDate(t))}
            placeholder="DD/MM/AAAA"
            keyboardType="number-pad"
            maxLength={10}
          />
        </View>
        <View style={{ flex: 2 }}>
          <Field
            label="Hora"
            value={time}
            onChangeText={(t) => edit(setTime)(maskTime(t))}
            placeholder="HH:MM"
            keyboardType="number-pad"
            maxLength={5}
          />
        </View>
      </View>
      <Field label="Lugar (opcional)" value={placeName} onChangeText={edit(setPlaceName)} placeholder="Nombre del lugar" />
      <Field label="Dirección (opcional)" value={address} onChangeText={edit(setAddress)} placeholder="Calle y número" />

      {coords ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Tag label="Ubicación guardada" tint="green" />
          <Button variant="ghost" label="Quitar" onPress={() => setCoords(null)} />
        </View>
      ) : (
        <Button
          variant="secondary"
          icon="locate-outline"
          label={locating ? 'Buscando ubicación…' : 'Usar mi ubicación actual'}
          disabled={locating}
          onPress={useMyLocation}
        />
      )}

      <Field label="Nota (opcional)" value={note} onChangeText={edit(setNote)} placeholder="Algo para recordar" multiline />
      {error ? (
        <Text variant="label" tone="danger" accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      <Button label={initial ? 'Guardar cambios' : 'Guardar cita'} icon="checkmark" onPress={submit} />
    </Sheet>
  );
}
