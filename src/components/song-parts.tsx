import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { VinylArt } from '@/components/art/tile-art';
import { Avatar, Button, Card, Icon, IconButton, PressableScale, Text } from '@/components/ui';
import { useCouple } from '@/data';
import { musicSource, openUrl } from '@/lib/links';
import { type Song } from '@/store/store';
import { useTheme } from '@/theme/theme-context';
import { radius, space } from '@/theme/tokens';

/** Portada: la imagen si existe, o un bloque del color de la canción. */
export function Cover({ song, size, rounded = radius.md }: { song: Song; size?: number; rounded?: number }) {
  const { color } = useTheme();
  const tint = color.tint[song.tint];
  return (
    <View
      accessibilityLabel={`Portada de ${song.title}`}
      style={[
        { borderRadius: rounded, overflow: 'hidden', backgroundColor: tint.bg, alignItems: 'center', justifyContent: 'center' },
        size ? { width: size, height: size } : { width: '100%', aspectRatio: 1 },
      ]}>
      {song.coverUri ? (
        <Image source={{ uri: song.coverUri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} />
      ) : size ? (
        // En miniatura el vinilo no se lee: alcanza con la nota.
        <Icon name="musical-notes" size={size * 0.42} color={tint.ink} />
      ) : (
        <VinylArt tint={song.tint} />
      )}
    </View>
  );
}

/** Canción destacada: portada grande, quién la eligió, nota y enlace. */
export function SongFeature({ song, onRemove }: { song: Song; onRemove: () => void }) {
  const { nameOf } = useCouple();
  const source = song.url ? musicSource(song.url) : null;

  return (
    <View style={{ gap: space.lg }}>
      <Cover song={song} rounded={radius.xl} />

      <View style={{ gap: space.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Avatar name={nameOf(song.by)} tint={song.by === 'a' ? 'green' : 'peach'} size={22} />
          <Text variant="label" tone="muted">
            Elegida por {nameOf(song.by)}
          </Text>
        </View>
        <Text variant="display" numberOfLines={3}>
          {song.title}
        </Text>
        <Text variant="bodyStrong" tone="muted">
          {song.artist}
        </Text>
      </View>

      {song.note ? (
        <Card>
          <Text variant="heading" style={{ fontFamily: 'InstrumentSerif_400Regular_Italic' }}>
            “{song.note}”
          </Text>
        </Card>
      ) : null}

      <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
        {source ? (
          <View style={{ flex: 1 }}>
            <Button label={`Abrir en ${source}`} icon="open-outline" onPress={() => openUrl(song.url)} />
          </View>
        ) : (
          <Text variant="label" tone="muted" style={{ flex: 1 }}>
            Sin enlace guardado
          </Text>
        )}
        <IconButton icon="trash-outline" label="Eliminar canción" filled onPress={onRemove} />
      </View>
    </View>
  );
}

export function SongRow({ song, active, onPress }: { song: Song; active: boolean; onPress: () => void }) {
  const { color } = useTheme();
  const { nameOf } = useCouple();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={`${song.title}, ${song.artist}`}
      onPress={onPress}
      scaleTo={0.98}
      style={[
        styles.row,
        active && { backgroundColor: color.surface, borderColor: color.border, borderWidth: StyleSheet.hairlineWidth },
      ]}>
      <Cover song={song} size={52} />
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {song.title}
        </Text>
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {song.artist}
        </Text>
      </View>
      <Avatar name={nameOf(song.by)} tint={song.by === 'a' ? 'green' : 'peach'} size={24} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.sm,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'transparent',
  },
});
