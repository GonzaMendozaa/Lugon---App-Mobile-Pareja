import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { TogetherArt } from '@/components/art/tile-art';
import { Button, Field, Reveal, Screen, Text } from '@/components/ui';
import { maskDate, maskTime, parseDateTime } from '@/lib/date';
import { useStore } from '@/store/store';
import { useTheme } from '@/theme/theme-context';
import { radius, space } from '@/theme/tokens';

export default function Onboarding() {
  const { color } = useTheme();
  const setCouple = useStore((s) => s.setCouple);
  const [nameA, setNameA] = useState('');
  const [nameB, setNameB] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [error, setError] = useState('');

  /** Edita un campo y limpia el error anterior. */
  const edit = (setter: (v: string) => void) => (value: string) => {
    setter(value);
    setError('');
  };

  const submit = () => {
    const a = nameA.trim();
    const b = nameB.trim();
    if (!a || !b) return setError('Escriban los dos nombres.');
    const start = parseDateTime(date, time || undefined);
    if (!start) return setError('Ingresá la fecha como DD/MM/AAAA y la hora, si la ponés, como HH:MM.');
    if (start.getTime() > Date.now()) return setError('La fecha de inicio no puede ser futura.');
    setCouple({ nameA: a, nameB: b, startDate: start.toISOString() });
  };

  return (
    <Screen clearTabBar={false}>
      <Reveal style={{ paddingTop: space.xl, gap: space.lg }}>
        <Text variant="label" tone="muted">
          Luzalo
        </Text>
        <View
          style={{
            backgroundColor: color.tint.green.bg,
            borderRadius: radius.xl,
            paddingVertical: space.huge,
            paddingHorizontal: space.xl,
            gap: space.sm,
            overflow: 'hidden',
          }}>
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, right: 0, width: 175 }}>
            <TogetherArt />
          </View>
          <Text variant="display" tint="green" numberOfLines={2}>
            {nameA.trim() || 'Tú'} y {nameB.trim() || 'tu amor'}
          </Text>
          <Text variant="label" tint="green">
            Su rincón privado
          </Text>
        </View>
      </Reveal>

      <Reveal index={1} style={{ gap: space.lg, paddingTop: space.xl }}>
        <Field label="Tu nombre" value={nameA} onChangeText={edit(setNameA)} placeholder="Gonzalo" autoCapitalize="words" />
        <Field label="Nombre de tu pareja" value={nameB} onChangeText={edit(setNameB)} placeholder="Luana" autoCapitalize="words" />
        <Field
          label="Día en que empezaron"
          value={date}
          onChangeText={(t) => edit(setDate)(maskDate(t))}
          placeholder="DD/MM/AAAA"
          keyboardType="number-pad"
          maxLength={10}
        />
        <Field
          label="Hora (opcional)"
          value={time}
          onChangeText={(t) => edit(setTime)(maskTime(t))}
          placeholder="HH:MM"
          keyboardType="number-pad"
          maxLength={5}
        />
        {error ? (
          <Text variant="label" tone="danger" accessibilityRole="alert">
            {error}
          </Text>
        ) : null}
        <Button label="Empezar nuestra historia" icon="heart-outline" onPress={submit} />
        <Button variant="ghost" label="Ya tengo cuenta o un código" onPress={() => router.push('/cuenta')} />
        <Text variant="caption" tone="muted" style={{ textAlign: 'center' }}>
          Por ahora todo se guarda en este dispositivo.
        </Text>
      </Reveal>
    </Screen>
  );
}
