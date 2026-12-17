import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Field, PressableScale, Text } from '@/components/ui';
import { searchTracks, type Track } from '@/lib/spotify-search';
import { useTheme } from '@/theme/theme-context';
import { radius, space } from '@/theme/tokens';

const WAIT_MS = 400;

/** Buscador de Spotify: al elegir un tema se completa la canción sola. */
export function SpotifySearch({ onPick }: { onPick: (track: Track) => void }) {
  const { color } = useTheme();
  const [query, setQuery] = useState('');
  const [tracks, setTracks] = useState<Track[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  const change = (text: string) => {
    setQuery(text);
    setNote('');
    const searching = text.trim().length >= 2;
    setBusy(searching);
    if (!searching) setTracks([]);
  };

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    let active = true;
    const timer = setTimeout(() => {
      searchTracks(q).then(
        (found) => {
          if (!active) return;
          setTracks(found);
          setBusy(false);
          setNote(found.length ? '' : 'No encontramos nada con ese nombre.');
        },
        (e: Error) => {
          if (!active) return;
          setTracks([]);
          setBusy(false);
          setNote(e.message);
        },
      );
    }, WAIT_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  return (
    <View style={{ gap: space.sm }}>
      <Field label="Buscar en Spotify" value={query} onChangeText={change} placeholder="Canción o artista" autoCorrect={false} returnKeyType="search" />
      {busy ? <ActivityIndicator color={color.ink} /> : null}
      {note ? (
        <Text variant="caption" tone="muted">
          {note}
        </Text>
      ) : null}
      {tracks.map((track, i) => (
        <Animated.View key={track.id} entering={FadeInDown.delay(i * 30)}>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={`Elegir ${track.title}, de ${track.artist}`}
            scaleTo={0.98}
            onPress={() => {
              onPick(track);
              change('');
            }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.sm, borderRadius: radius.md, backgroundColor: color.surface }}>
            <Image source={{ uri: track.cover }} style={{ width: 44, height: 44, borderRadius: radius.sm, backgroundColor: color.surfaceMuted }} />
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong" numberOfLines={1}>
                {track.title}
              </Text>
              <Text variant="caption" tone="muted" numberOfLines={1}>
                {track.artist}
              </Text>
            </View>
          </PressableScale>
        </Animated.View>
      ))}
    </View>
  );
}
