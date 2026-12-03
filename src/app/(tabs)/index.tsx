import { router } from 'expo-router';
import { View } from 'react-native';

import {
  Avatar,
  AvatarStack,
  Button,
  Card,
  Chip,
  Heading,
  Reveal,
  Screen,
  SectionLabel,
  Tag,
  Text,
} from '@/components/ui';
import { useTheme } from '@/theme/theme-context';
import { radius, space } from '@/theme/tokens';

/** Inicio provisional: muestra el sistema de diseño. La pantalla real llega en la Fase 2. */
export default function Home() {
  const { color } = useTheme();
  return (
    <Screen>
      <Heading title="Inicio" subtitle="Sistema de diseño de Luzalo" />

      <Reveal index={1}>
        <View style={{ borderRadius: radius.xl, backgroundColor: color.tint.green.bg, padding: space.xl, minHeight: 220, justifyContent: 'flex-end' }}>
          <Text variant="hero" tint="green">
            1.284
          </Text>
          <Text variant="heading" tint="green">
            días juntos
          </Text>
        </View>
      </Reveal>

      <SectionLabel>Pasteles</SectionLabel>
      <Reveal index={2} style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
        <Tag label="Cena" tint="yellow" />
        <Tag label="Viajes" tint="green" />
        <Tag label="Nosotros" tint="lilac" />
        <Tag label="Ocio" tint="peach" />
      </Reveal>

      <SectionLabel>Tarjeta y avatares</SectionLabel>
      <Reveal index={3}>
        <Card>
          <Text variant="heading">Cena en Palermo</Text>
          <Text variant="label" tone="muted">
            Sáb 14 dic · 21:00
          </Text>
          <AvatarStack>
            <Avatar name="Gonzalo" tint="green" />
            <View style={{ marginLeft: -8 }}>
              <Avatar name="Luana" tint="peach" />
            </View>
          </AvatarStack>
        </Card>
      </Reveal>

      <SectionLabel>Controles</SectionLabel>
      <Reveal index={4} style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Chip label="Todas" active />
          <Chip label="Casa" />
          <Chip label="Viajes" tint="green" />
        </View>
        <Button label="Cómo llegar" icon="navigate-outline" onPress={() => {}} />
        <Button label="Ver recordatorios" variant="secondary" onPress={() => router.push('/recordatorios')} />
      </Reveal>
    </Screen>
  );
}
