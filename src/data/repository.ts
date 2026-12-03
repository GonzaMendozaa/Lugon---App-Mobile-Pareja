import { type Couple, type Photo, type Song, type Who } from '@/store/store';

/**
 * Contratos de datos que consumen las pantallas. Hoy los cumple `local.ts`
 * (dispositivo); en la Fase 4 `supabase.ts` los cumple sin tocar las pantallas.
 */

export interface CoupleApi {
  couple: Couple | null;
  me: Who;
  /** Nombre de quien usa el dispositivo y de su pareja */
  names: { me: string; partner: string };
  nameOf: (who: Who) => string;
}

export type NewSong = Pick<Song, 'title' | 'artist'> & Partial<Pick<Song, 'url' | 'note' | 'coverUri'>>;

export interface SongsApi {
  /** Más recientes primero */
  songs: Song[];
  add: (input: NewSong) => void;
  remove: (id: string) => void;
}

export type NewPhoto = Pick<Photo, 'uri' | 'width' | 'height'> & { caption?: string };

export interface PhotosApi {
  /** Más recientes primero */
  photos: Photo[];
  add: (items: NewPhoto[]) => void;
  update: (id: string, patch: Partial<Pick<Photo, 'caption'>>) => void;
  remove: (id: string) => void;
}
