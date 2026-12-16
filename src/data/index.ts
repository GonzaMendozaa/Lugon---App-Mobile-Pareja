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
  useReviewsLocal as useReviews,
  useSongsLocal as useSongs,
} from './local';
export type {
  CoupleApi,
  DatesApi,
  NewDate,
  NewPhoto,
  NewReminder,
  NewReview,
  NewSong,
  NoteDraft,
  NotesApi,
  PhotosApi,
  RemindersApi,
  ReviewsApi,
  SongsApi,
} from './repository';
