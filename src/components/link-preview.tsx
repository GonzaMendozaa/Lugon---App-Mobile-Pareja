import { Image } from 'expo-image';
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { MapView } from '@/components/map/MapView';
import { NavSheet } from '@/components/nav-sheet';
import { Button, Card, Icon, type IconName, Text } from '@/components/ui';
import { type LatLng, searchPlaces } from '@/lib/geo';
import { openUrl } from '@/lib/links';
import { expandShortPlace, type NoteLink } from '@/lib/note-links';
import { useTheme } from '@/theme/theme-context';
import { radius, space } from '@/theme/tokens';

const ICONS: Record<NoteLink['kind'], IconName> = {
  place: 'location-outline',
  'short-place': 'location-outline',
  youtube: 'logo-youtube',
  web: 'link-outline',
};

type Found = { coords: LatLng; label?: string };

/** Vista previa de un enlace: mapa si es un lugar, miniatura si es un video. */
export function LinkPreview({ link }: { link: NoteLink }) {
  const { color } = useTheme();
  const [found, setFound] = useState<Found | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [navOpen, setNavOpen] = useState(false);

  const coords = link.coords ?? found?.coords;
  const title = found?.label ?? link.label;
  const isPlace = link.kind === 'place' || link.kind === 'short-place';
  // Un enlace corto solo se puede resolver desde el celular (el navegador lo bloquea).
  const canLocate = !coords && ((link.kind === 'place' && !!link.query) || (link.kind === 'short-place' && Platform.OS !== 'web'));

  const locate = async () => {
    setBusy(true);
    setMessage('');
    try {
      const target = link.kind === 'short-place' ? await expandShortPlace(link) : link;
      if (target?.coords) {
        setFound({ coords: target.coords, label: target.label });
        return;
      }
      const [first] = target?.query ? await searchPlaces(target.query) : [];
      if (first) setFound({ coords: first, label: first.name });
      else setMessage('No pudimos ubicarlo. Abrí el enlace para verlo.');
    } catch {
      setMessage('No pudimos ubicarlo ahora. Abrí el enlace para verlo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card style={{ gap: space.sm }} padded>
      <View style={styles.header}>
        <Icon name={ICONS[link.kind]} size={20} />
        <View style={{ flex: 1 }}>
          <Text variant="bodyStrong" numberOfLines={2}>
            {title}
          </Text>
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {link.host}
          </Text>
        </View>
      </View>

      {link.videoId ? (
        <Image
          accessibilityLabel="Miniatura del video"
          source={{ uri: `https://i.ytimg.com/vi/${link.videoId}/hqdefault.jpg` }}
          style={[styles.thumb, { backgroundColor: color.surfaceMuted }]}
          contentFit="cover"
        />
      ) : null}

      {coords ? <MapView height={180} markers={[{ ...coords, kind: 'dest' }]} /> : null}

      {link.kind === 'short-place' && !coords && Platform.OS === 'web' ? (
        <Text variant="caption" tone="muted">
          Es un enlace corto: el mapa se puede ver desde el celular. Para verlo acá, pegá el enlace largo.
        </Text>
      ) : null}

      {message ? (
        <Text variant="label" tone="danger" accessibilityRole="alert">
          {message}
        </Text>
      ) : null}

      {canLocate ? (
        <Button
          variant="secondary"
          icon="map-outline"
          label={busy ? 'Buscando…' : 'Ver en el mapa'}
          disabled={busy}
          onPress={locate}
        />
      ) : null}

      <View style={styles.actions}>
        <View style={{ flex: 1 }}>
          <Button variant="secondary" icon="open-outline" label="Abrir" onPress={() => openUrl(link.url)} />
        </View>
        {isPlace && coords ? (
          <View style={{ flex: 1 }}>
            <Button icon="navigate-outline" label="Comenzar" onPress={() => setNavOpen(true)} />
          </View>
        ) : null}
      </View>

      {coords ? <NavSheet visible={navOpen} onClose={() => setNavOpen(false)} destination={coords} mode="driving" /> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  actions: { flexDirection: 'row', gap: space.sm },
  thumb: { width: '100%', aspectRatio: 16 / 9, borderRadius: radius.md },
});
