import { useState } from 'react';
import { View } from 'react-native';

import { Button, Chip, Field, Text } from '@/components/ui';
import { advanceText, MAX_ADVANCE, sameAdvance, toggleAdvance } from '@/lib/reminders';
import { type Advance, type AdvanceUnit } from '@/store/store';
import { space } from '@/theme/tokens';

const PRESETS: Advance[] = [
  { amount: 1, unit: 'days' },
  { amount: 3, unit: 'days' },
  { amount: 1, unit: 'weeks' },
  { amount: 2, unit: 'weeks' },
];

const UNITS: { unit: AdvanceUnit; label: string }[] = [
  { unit: 'hours', label: 'Horas' },
  { unit: 'days', label: 'Días' },
  { unit: 'weeks', label: 'Semanas' },
];

const row = { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm } as const;

type Props = { value: Advance[]; onChange: (value: Advance[]) => void };

/** Elige con cuánta anticipación avisar: atajos más un "N horas/días/semanas antes" a medida. */
export function AdvancePicker({ value, onChange }: Props) {
  const [custom, setCustom] = useState(false);
  const [amount, setAmount] = useState('');
  const [unit, setUnit] = useState<AdvanceUnit>('days');
  const number = Number(amount);

  const selected = (a: Advance) => value.some((v) => sameAdvance(v, a));
  // Los elegidos a medida aparecen junto a los atajos, para poder quitarlos.
  const options = [...PRESETS, ...value.filter((v) => !PRESETS.some((p) => sameAdvance(p, v)))];

  const addCustom = () => {
    const item = { amount: number, unit };
    if (!selected(item)) onChange(toggleAdvance(value, item));
    setAmount('');
    setCustom(false);
  };

  return (
    <View style={{ gap: space.sm }}>
      <Text variant="label" tone="muted">
        Avisar antes (además de a la hora)
      </Text>
      <View style={row}>
        {options.map((a) => (
          <Chip
            key={`${a.amount}-${a.unit}`}
            label={`${advanceText(a)} antes`}
            active={selected(a)}
            onPress={() => onChange(toggleAdvance(value, a))}
          />
        ))}
        <Chip label="Otro…" active={custom} onPress={() => setCustom((c) => !c)} />
      </View>
      {custom ? (
        <View style={{ gap: space.sm }}>
          <Field
            label="Cuánto antes"
            value={amount}
            onChangeText={(t) => setAmount(t.replace(/\D/g, ''))}
            placeholder="5"
            keyboardType="number-pad"
            maxLength={String(MAX_ADVANCE).length}
          />
          <View style={row}>
            {UNITS.map((u) => (
              <Chip key={u.unit} label={u.label} active={unit === u.unit} onPress={() => setUnit(u.unit)} />
            ))}
          </View>
          <Button variant="secondary" icon="add" label="Agregar aviso" disabled={!number} onPress={addCustom} />
        </View>
      ) : null}
    </View>
  );
}
