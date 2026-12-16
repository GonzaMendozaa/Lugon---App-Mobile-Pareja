import { type Couple, type DatePlan, type Note, type NoteSection, type Photo, type Reminder, type Review, type Song, type Who } from '@/store/store';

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
  restore: (song: Song, index: number) => void;
}

export type NewReminder = Pick<Reminder, 'title' | 'when' | 'advance'>;

export interface RemindersApi {
  reminders: Reminder[];
  /** Las promesas resuelven false si no se pudo programar el aviso en el dispositivo */
  add: (input: NewReminder) => Promise<boolean>;
  update: (id: string, input: NewReminder) => Promise<boolean>;
  toggle: (id: string) => Promise<boolean>;
  remove: (id: string) => void;
  /** Deshace un borrado y vuelve a programar sus avisos */
  restore: (reminder: Reminder) => Promise<boolean>;
}

export type NoteDraft = Omit<Note, 'updatedAt'>;

export interface NotesApi {
  notes: Note[];
  /** Crea o reemplaza la nota con ese id */
  save: (note: NoteDraft) => void;
  remove: (id: string) => void;
  /** Secciones en el orden en que se crearon */
  sections: NoteSection[];
  addSection: (name: string) => string;
  renameSection: (id: string, name: string) => void;
  removeSection: (id: string) => void;
}

export type NewDate = Pick<DatePlan, 'title' | 'when'> &
  Partial<Pick<DatePlan, 'placeName' | 'address' | 'lat' | 'lng' | 'note' | 'cover'>>;

export interface DatesApi {
  /** Ordenadas por fecha, la más próxima primero */
  dates: DatePlan[];
  add: (input: NewDate) => void;
  update: (id: string, patch: Partial<NewDate>) => void;
  remove: (id: string) => void;
}

export type NewReview = Pick<Review, 'dateId' | 'target' | 'score' | 'text'>;

export interface ReviewsApi {
  reviews: Review[];
  /** Guarda el puntaje de quien usa el dispositivo; un puntaje 0 borra el suyo */
  save: (input: NewReview) => void;
}

export type NewPhoto = Pick<Photo, 'uri' | 'width' | 'height'> & { caption?: string; dateId?: string };

export interface PhotosApi {
  /** Más recientes primero */
  photos: Photo[];
  add: (items: NewPhoto[]) => void;
  update: (id: string, patch: Partial<Pick<Photo, 'caption' | 'dateId'>>) => void;
  remove: (id: string) => void;
}
