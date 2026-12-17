import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { SpotifySearch } from '@/components/spotify-search';
import { Button, Dots, Field, PressableScale, Sheet, showToast, Text } from '@/components/ui';
import { type NewSong } from '@/data';
import { haptic } from '@/lib/haptics';
import { normalizeUrl } from '@/lib/links';
import { persistImage } from '@/lib/photos';
import { useTheme } from '@/theme/theme-context';
import { radius, space } from '@/theme/tokens';

type Props = {
  visible: boolean;
  onClose: () => void;
  onSubmit: (song: NewSong) => void;
  /** Enlaces de las canciones que ya están en la lista */
  savedUrls: string[];
};

/**
 * Agregar canciones: se busca en Spotify y un toque la guarda (se pueden sumar varias seguidas).
 * La carga a mano queda para lo que no esté en Spotify.
 */
export function SongSheet({ visible, onClose, onSubmit, savedUrls }: Props) {
  const { color } = useTheme();
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [url, setUrl] = useState('');
  const [note, setNote] = useState('');
  const [coverUri, setCoverUri] = useState<string | undefined>();
  const [error, setError] = useState('');
  const [manual, setManual] = useState(false);
  const [loadingCover, setLoadingCover] = useState(false);

  const edit = (setter: (v: string) => void) => (v: string) => {
    setter(v);
    setError('');
  };

  const reset = () => {
    setTitle('');
    setArtist('');
    setUrl('');
    setNote('');
    setCoverUri(undefined);
    setError('');
    setManual(false);
  };

  const close = () => {
    reset();
    onClose();
  };

  const pickCover = async () => {
    setLoadingCover(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled && result.assets[0]) setCoverUri(await persistImage(result.assets[0].uri));
    } catch {
      setError('No pudimos cargar la portada. Probá de nuevo.');
    } finally {
      setLoadingCover(false);
    }
  };

  const submit = () => {
    if (!title.trim() || !artist.trim()) return setError('Escribí el título y el artista.');
    let link = '';
    if (url.trim()) {
      const normalized = normalizeUrl(url);
      if (!normalized) return setError('Ese enlace no parece válido. Pegá el enlace completo de la canción.');
      link = normalized;
    }
    onSubmit({ title: title.trim(), artist: artist.trim(), url: link, note: note.trim(), coverUri });
    showToast('Canción guardada');
    close();
  };

  return (
    <Sheet visible={visible} title={manual ? 'Cargar a mano' : 'Agregar canciones'} onClose={close}>
      {manual ? (
        <>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={coverUri ? 'Cambiar portada' : 'Agregar portada'}
        onPress={pickCover}
        style={[styles.cover, { backgroundColor: color.surface, borderColor: color.border }]}>
        {loadingCover ? (
          <Dots />
        ) : coverUri ? (
          <Image source={{ uri: coverUri }} style={StyleSheet.absoluteFill} contentFit="cover" />
        ) : (
          <View style={{ alignItems: 'center', gap: 2 }}>
            <Text variant="bodyStrong">Agregar portada</Text>
            <Text variant="caption" tone="muted">
              Opcional
            </Text>
          </View>
        )}
      </PressableScale>
      <Field label="Título" value={title} onChangeText={edit(setTitle)} placeholder="Nombre de la canción" />
      <Field label="Artista" value={artist} onChangeText={edit(setArtist)} placeholder="Quién la canta" />
      <Field
        label="Enlace (opcional)"
        value={url}
        onChangeText={edit(setUrl)}
        placeholder="open.spotify.com/track/..."
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />
      <Field
        label="Qué te recuerda (opcional)"
        value={note}
        onChangeText={edit(setNote)}
        placeholder="Una frase para la otra persona"
        multiline
      />
      {error ? (
        <Text variant="label" tone="danger" accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      <Button label="Guardar canción" icon="musical-notes-outline" disabled={loadingCover} onPress={submit} />
          <Button label="Volver a la búsqueda" variant="ghost" onPress={() => setManual(false)} />
        </>
      ) : (
        <>
          <SpotifySearch
            savedUrls={savedUrls}
            onPick={(track) => {
              haptic.tap();
              onSubmit({ title: track.title, artist: track.artist, url: track.url, note: '', coverUri: track.cover || undefined });
            }}
          />
          <Button label="¿No está? Cargala a mano" variant="ghost" onPress={() => setManual(true)} />
        </>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  cover: {
    alignSelf: 'center',
    width: 140,
    height: 140,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: space.xs,
  },
});
