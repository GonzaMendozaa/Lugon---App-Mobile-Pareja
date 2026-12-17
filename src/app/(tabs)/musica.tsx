import { useRef, useState } from 'react';
import { type ScrollViewInstance, View } from 'react-native';

import { SongFeature, SongRow } from '@/components/song-parts';
import { SongSheet } from '@/components/song-sheet';
import { Button, Empty, Heading, IconButton, Reveal, Screen, SectionLabel, showToast, SwipeRow } from '@/components/ui';
import { useSongs } from '@/data';
import { confirmAsync } from '@/lib/confirm';
import { mixHex } from '@/theme/color';
import { useTheme } from '@/theme/theme-context';
import { space } from '@/theme/tokens';

export default function Musica() {
  const { color } = useTheme();
  const { songs, add, remove, restore } = useSongs();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const scrollRef = useRef<ScrollViewInstance>(null);

  const featured = songs.find((s) => s.id === selectedId) ?? songs[0];
  // El fondo de la pantalla toma un tono suave del color de la canción.
  const background = featured ? mixHex(color.tint[featured.tint].bg, color.background, 0.5) : undefined;

  const onRemove = async () => {
    if (!featured) return;
    if (await confirmAsync('Eliminar canción', `"${featured.title}" se borra para los dos.`)) {
      remove(featured.id);
      setSelectedId(null);
    }
  };

  const removeWithUndo = (id: string) => {
    const index = songs.findIndex((s) => s.id === id);
    const song = songs[index];
    if (!song) return;
    remove(id);
    if (selectedId === id) setSelectedId(null);
    showToast(`Se borró "${song.title}"`, () => restore(song, index));
  };

  return (
    <Screen background={background} scrollRef={scrollRef}>
      <Heading
        title="Música"
        subtitle={songs.length ? `${songs.length} ${songs.length === 1 ? 'canción' : 'canciones'}` : undefined}
        right={<IconButton icon="add" label="Agregar canción" filled onPress={() => setOpen(true)} />}
      />

      {!featured ? (
        <Reveal index={1}>
          <Empty
            art="music"
            icon="musical-notes-outline"
            title="Su banda sonora"
            text="Guarden las canciones que se dedican y la historia detrás de cada una."
          />
          <Button label="Agregar una canción" icon="add" onPress={() => setOpen(true)} />
        </Reveal>
      ) : (
        <>
          <Reveal key={featured.id}>
            <SongFeature song={featured} onRemove={onRemove} />
          </Reveal>

          {songs.length > 1 ? (
            <Reveal index={2}>
              <SectionLabel>Su playlist</SectionLabel>
              <View style={{ gap: space.xs }}>
                {songs.map((s) => (
                  <SwipeRow
                    key={s.id}
                    background={background}
                    left={{ label: 'Borrar', icon: 'trash-outline', onTrigger: () => removeWithUndo(s.id) }}>
                    <SongRow
                      song={s}
                      active={s.id === featured.id}
                      onPress={() => {
                        setSelectedId(s.id);
                        scrollRef.current?.scrollTo({ y: 0, animated: true });
                      }}
                    />
                  </SwipeRow>
                ))}
              </View>
            </Reveal>
          ) : null}
        </>
      )}

      <SongSheet
        visible={open}
        savedUrls={songs.map((s) => s.url)}
        onClose={() => setOpen(false)}
        onSubmit={(song) => {
          add(song);
          setSelectedId(null); // la nueva queda al frente
        }}
      />
    </Screen>
  );
}
