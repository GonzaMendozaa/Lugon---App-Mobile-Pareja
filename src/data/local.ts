import { useCallback, useMemo } from 'react';
import { Platform } from 'react-native';

import { cancelReminder, scheduleReminder } from '@/lib/notifications';
import { alertsFor } from '@/lib/reminders';
import { reviewId } from '@/lib/reviews';
import { useStore, whoName } from '@/store/store';
import { type TintName } from '@/theme/tokens';

import { type CoupleApi, type DatesApi, type NotesApi, type PhotosApi, type RemindersApi, type ReviewsApi, type SongsApi } from './repository';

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

export function useReviewsLocal(): ReviewsApi {
  const reviews = useStore((s) => s.reviews);
  const me = useStore((s) => s.me);
  const saveReview = useStore((s) => s.saveReview);
  const removeReview = useStore((s) => s.removeReview);

  const save: ReviewsApi['save'] = useCallback(
    (input) => {
      if (input.score <= 0) removeReview(reviewId(input.dateId, me, input.target));
      else saveReview({ ...input, who: me });
    },
    [me, removeReview, saveReview],
  );

  return { reviews, save };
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
        cover: input.cover,
        tint: TINTS[stored.length % TINTS.length],
        by: me,
      }),
    [addDate, me, stored.length],
  );

  return { dates, add, update: updateDate, remove: removeDate };
}

const findReminder = (id: string) => useStore.getState().reminders.find((r) => r.id === id);

/** Sube con cada cambio: así una programación vieja que termina tarde se descarta. */
const alertVersion = new Map<string, number>();

const cancelAll = (ids: (string | undefined)[] = []) => Promise.all(ids.map(cancelReminder));

/**
 * (Re)programa los avisos de un recordatorio (anticipados y a su hora) según su estado actual.
 * Devuelve false si alguno no se pudo programar en el dispositivo.
 */
export async function syncAlert(id: string): Promise<boolean> {
  const version = (alertVersion.get(id) ?? 0) + 1;
  alertVersion.set(id, version);

  const reminder = findReminder(id);
  if (!reminder) return true;
  await cancelAll(reminder.notificationIds);

  const upcoming = alertsFor(reminder).filter((a) => a.at > Date.now());
  const ids: string[] = [];
  // De a uno: así el permiso se pide una sola vez.
  for (const alert of upcoming) {
    const notificationId = await scheduleReminder(alert.text, new Date(alert.at));
    if (notificationId) ids.push(notificationId);
  }
  if (alertVersion.get(id) !== version || !findReminder(id)) {
    await cancelAll(ids);
    return true;
  }
  useStore.getState().updateReminder(id, { notificationIds: ids });
  // En la web no hay ids: los avisos los muestra ReminderWatcher.
  return Platform.OS === 'web' || ids.length === upcoming.length;
}

export function useRemindersLocal(): RemindersApi {
  const reminders = useStore((s) => s.reminders);
  const me = useStore((s) => s.me);
  const addReminder = useStore((s) => s.addReminder);
  const updateReminder = useStore((s) => s.updateReminder);
  const removeReminder = useStore((s) => s.removeReminder);

  const add: RemindersApi['add'] = useCallback(
    (input) => syncAlert(addReminder({ ...input, by: me })),
    [addReminder, me],
  );
  const update: RemindersApi['update'] = useCallback(
    (id, input) => {
      updateReminder(id, input);
      return syncAlert(id);
    },
    [updateReminder],
  );
  const toggle: RemindersApi['toggle'] = useCallback(
    (id) => {
      updateReminder(id, { done: !findReminder(id)?.done });
      return syncAlert(id);
    },
    [updateReminder],
  );
  const remove: RemindersApi['remove'] = useCallback(
    (id) => {
      alertVersion.set(id, (alertVersion.get(id) ?? 0) + 1);
      void cancelAll(findReminder(id)?.notificationIds);
      removeReminder(id);
    },
    [removeReminder],
  );

  const restoreReminder = useStore((s) => s.restoreReminder);
  const restore: RemindersApi['restore'] = useCallback(
    (reminder) => {
      restoreReminder({ ...reminder, notificationIds: [] });
      return syncAlert(reminder.id);
    },
    [restoreReminder],
  );

  return { reminders, add, update, toggle, remove, restore };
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

  const restore = useStore((s) => s.restoreSong);

  return { songs, add, remove: removeSong, restore };
}
