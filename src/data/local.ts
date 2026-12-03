import { useCallback, useMemo } from 'react';

import { useStore, whoName } from '@/store/store';
import { type TintName } from '@/theme/tokens';

import { type CoupleApi, type PhotosApi, type SongsApi } from './repository';

const TINTS: TintName[] = ['green', 'lilac', 'peach', 'yellow'];

export function useCoupleLocal(): CoupleApi {
  const couple = useStore((s) => s.couple);
  const me = useStore((s) => s.me);
  return useMemo(() => {
    const nameOf = (who: 'a' | 'b') => whoName(couple, who);
    return { couple, me, names: { me: nameOf(me), partner: nameOf(me === 'a' ? 'b' : 'a') }, nameOf };
  }, [couple, me]);
}

export function usePhotosLocal(): PhotosApi {
  const photos = useStore((s) => s.photos);
  const me = useStore((s) => s.me);
  const addPhotos = useStore((s) => s.addPhotos);
  const updatePhoto = useStore((s) => s.updatePhoto);
  const removePhoto = useStore((s) => s.removePhoto);

  const add: PhotosApi['add'] = useCallback(
    (items) => addPhotos(items.map((p) => ({ ...p, caption: p.caption ?? '', by: me }))),
    [addPhotos, me],
  );

  return { photos, add, update: updatePhoto, remove: removePhoto };
}

export function useSongsLocal(): SongsApi {
  const songs = useStore((s) => s.songs);
  const me = useStore((s) => s.me);
  const addSong = useStore((s) => s.addSong);
  const removeSong = useStore((s) => s.removeSong);

  const add: SongsApi['add'] = useCallback(
    (input) =>
      addSong({
        title: input.title,
        artist: input.artist,
        url: input.url ?? '',
        note: input.note ?? '',
        coverUri: input.coverUri,
        // El color se reparte en orden para que canciones seguidas no repitan fondo.
        tint: TINTS[songs.length % TINTS.length],
        by: me,
      }),
    [addSong, me, songs.length],
  );

  return { songs, add, remove: removeSong };
}
