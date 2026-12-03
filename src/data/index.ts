/**
 * Punto único de acceso a datos para las pantallas.
 * En la Fase 4 se cambia cada export por su versión de Supabase.
 */
export {
  useCoupleLocal as useCouple,
  useDatesLocal as useDates,
  useNotesLocal as useNotes,
  usePhotosLocal as usePhotos,
  useSongsLocal as useSongs,
} from './local';
export type {
  CoupleApi,
  DatesApi,
  NewDate,
  NewPhoto,
  NewSong,
  NoteDraft,
  NotesApi,
  PhotosApi,
  SongsApi,
} from './repository';
