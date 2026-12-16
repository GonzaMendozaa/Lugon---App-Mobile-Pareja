import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Dots, Icon, PressableScale, Text } from '@/components/ui';
import { requestPhotoSync, usePhotoSyncStatus } from '@/data/photo-sync';
import { supabase } from '@/lib/supabase';
import { useTheme } from '@/theme/theme-context';
import { space } from '@/theme/tokens';

/** Estado de las fotos compartidas: sin cuenta, subiendo, al día o con un problema. */
export function SyncStatus() {
  const { color } = useTheme();
  const status = usePhotoSyncStatus();

  if (!supabase || status.phase === 'unknown') return null;

  if (!status.paired) {
    return (
      <PressableScale accessibilityRole="button" onPress={() => router.push('/cuenta')} style={styles.wrap}>
        <Card style={styles.row}>
          <Icon name="cloud-offline-outline" size={22} color={color.inkMuted} />
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong">Solo están en este teléfono</Text>
            <Text variant="caption" tone="muted">
              Entrá a tu cuenta y emparejate para que las vea tu pareja.
            </Text>
          </View>
          <Icon name="chevron-forward" size={18} color={color.inkSubtle} />
        </Card>
      </PressableScale>
    );
  }

  if (status.phase === 'syncing') {
    return (
      <View style={[styles.line, styles.wrap]} accessibilityLiveRegion="polite">
        <Dots size={6} />
        <Text variant="label" tone="muted">
          {status.label}
        </Text>
      </View>
    );
  }

  if (status.phase === 'error') {
    return (
      <Card style={{ ...styles.row, ...styles.wrap }}>
        <View style={{ flex: 1 }}>
          <Text variant="label" tone="danger" accessibilityRole="alert">
            {status.error}
          </Text>
        </View>
        <Button variant="secondary" label="Reintentar" onPress={requestPhotoSync} />
      </Card>
    );
  }

  return (
    <View style={[styles.line, styles.wrap]}>
      <Icon name="cloud-done-outline" size={16} color={color.inkMuted} />
      <Text variant="caption" tone="muted">
        {status.partnerJoined ? `Sincronizadas con ${status.partnerName}` : `Guardadas en la nube. ${status.partnerName} las verá cuando se sume.`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: space.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
