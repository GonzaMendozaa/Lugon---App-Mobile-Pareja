import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { TogetherArt } from '@/components/art/tile-art';
import { CoupleFields } from '@/components/couple-fields';
import { Button, Reveal, Screen, Text } from '@/components/ui';
import { type CoupleForm, emptyCoupleForm, parseCoupleForm } from '@/lib/couple-form';
import { useStore } from '@/store/store';
import { useTheme } from '@/theme/theme-context';
import { radius, space } from '@/theme/tokens';

export default function Onboarding() {
  const { color } = useTheme();
  const setCouple = useStore((s) => s.setCouple);
  const [form, setForm] = useState(emptyCoupleForm);
  const [error, setError] = useState('');

  /** Edita un campo y limpia el error anterior. */
  const edit = (next: CoupleForm) => {
    setForm(next);
    setError('');
  };

  const submit = () => {
    const result = parseCoupleForm(form);
    if ('error' in result) return setError(result.error);
    setCouple(result.couple);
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
            {form.nameA.trim() || 'Tú'} y {form.nameB.trim() || 'tu amor'}
          </Text>
          <Text variant="label" tint="green">
            Su rincón privado
          </Text>
        </View>
      </Reveal>

      <Reveal index={1} style={{ gap: space.lg, paddingTop: space.xl }}>
        <CoupleFields value={form} onChange={edit} />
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
