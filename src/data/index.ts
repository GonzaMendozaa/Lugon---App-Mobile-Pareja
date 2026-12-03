/**
 * Punto único de acceso a datos para las pantallas.
 * En la Fase 4 se cambia cada export por su versión de Supabase.
 */
export {
  useCoupleLocal as useCouple,
  useDatesLocal as useDates,
  usePhotosLocal as usePhotos,
  useSongsLocal as useSongs,
} from './local';
export type { CoupleApi, DatesApi, NewDate, NewPhoto, NewSong, PhotosApi, SongsApi } from './repository';
