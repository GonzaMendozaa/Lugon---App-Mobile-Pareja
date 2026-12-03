/**
 * Punto único de acceso a datos para las pantallas.
 * En la Fase 4 se cambia cada export por su versión de Supabase.
 */
export {
  useCoupleLocal as useCouple,
  useDatesLocal as useDates,
  useNotesLocal as useNotes,
  usePhotosLocal as usePhotos,
  useRemindersLocal as useReminders,
  useSongsLocal as useSongs,
} from './local';
export type {
  CoupleApi,
  DatesApi,
  NewDate,
  NewPhoto,
  NewReminder,
  NewSong,
  NoteDraft,
  NotesApi,
  PhotosApi,
  RemindersApi,
  SongsApi,
} from './repository';
