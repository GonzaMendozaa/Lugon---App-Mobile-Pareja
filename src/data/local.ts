import { useCallback, useMemo } from 'react';

import { useStore, whoName } from '@/store/store';
import { type TintName } from '@/theme/tokens';

import { type CoupleApi, type DatesApi, type NotesApi, type PhotosApi, type SongsApi } from './repository';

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

export function useDatesLocal(): DatesApi {
  const stored = useStore((s) => s.dates);
  const me = useStore((s) => s.me);
  const addDate = useStore((s) => s.addDate);
  const updateDate = useStore((s) => s.updateDate);
  const removeDate = useStore((s) => s.removeDate);

  const dates = useMemo(() => [...stored].sort((a, b) => a.when.localeCompare(b.when)), [stored]);

  const add: DatesApi['add'] = useCallback(
    (input) =>
      addDate({
        title: input.title,
        when: input.when,
        placeName: input.placeName ?? '',
        address: input.address ?? '',
        lat: input.lat,
        lng: input.lng,
        note: input.note ?? '',
        tint: TINTS[stored.length % TINTS.length],
        by: me,
      }),
    [addDate, me, stored.length],
  );

  return { dates, add, update: updateDate, remove: removeDate };
}

export function useNotesLocal(): NotesApi {
  const notes = useStore((s) => s.notes);
  const save = useStore((s) => s.saveNote);
  const remove = useStore((s) => s.removeNote);
  const sections = useStore((s) => s.noteSections);
  const addSection = useStore((s) => s.addNoteSection);
  const renameSection = useStore((s) => s.renameNoteSection);
  const removeSection = useStore((s) => s.removeNoteSection);
  return { notes, save, remove, sections, addSection, renameSection, removeSection };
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
