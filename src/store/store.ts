import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { reviewId, type ReviewTarget } from '@/lib/reviews';
import { findSection, normalizeSectionName } from '@/lib/sections';
import { type TintName } from '@/theme/tokens';

/** Quién agregó algo. Hasta que haya cuentas, se elige entre los dos nombres. */
export type Who = 'a' | 'b';

export interface Couple {
  nameA: string; // Gonzalo
  nameB: string; // Luana
  /** Inicio de la relación (ISO). Se define en el onboarding. */
  startDate: string;
}

export interface Photo {
  id: string;
  uri: string;
  caption: string;
  createdAt: string;
  by: Who;
  width?: number;
  height?: number;
  /** Espacio compartido al que ya se subió; ausente = solo está en este teléfono */
  coupleId?: string;
  /** Cita a la que está vinculada (y por lo tanto, su lugar) */
  dateId?: string;
  /** El pie o el vínculo se cambió acá y falta subirlo */
  captionDirty?: boolean;
}

export interface Song {
  id: string;
  title: string;
  artist: string;
  /** Enlace a la canción (Spotify, YouTube...). Vacío si no hay. */
  url: string;
  note: string;
  /** Portada opcional; sin portada se muestra un bloque del color `tint` */
  coverUri?: string;
  /** Dónde quedó la portada en la nube */
  coverPath?: string;
  tint: TintName;
  createdAt: string;
  by: Who;
  coupleId?: string;
  dirty?: boolean;
  /** Hora del servidor de la última versión sincronizada */
  syncedAt?: string;
}

export interface DatePlan {
  id: string;
  title: string;
  /** ISO */
  when: string;
  placeName: string;
  address: string;
  lat?: number;
  lng?: number;
  note: string;
  tint: TintName;
  by: Who;
  /** Portada: vacío, "photo:<id>" (foto de la galería) o una dirección https */
  cover?: string;
  /** Espacio compartido al que ya se subió; ausente = solo está en este teléfono */
  coupleId?: string;
  /** Se cambió acá y falta subirlo */
  dirty?: boolean;
  /** Hora del servidor de la última versión sincronizada */
  syncedAt?: string;
}

/** Puntaje (1 a 5 destellos) y reseña corta de una persona sobre la cita o el lugar. */
export interface Review {
  /** `${dateId}:${who}:${target}`: una por persona y por tipo */
  id: string;
  dateId: string;
  who: Who;
  target: ReviewTarget;
  score: number;
  text: string;
  updatedAt: string;
  /** Solo en los puntajes propios: ya se subió al espacio compartido */
  coupleId?: string;
  /** Se cambió acá y falta subirlo */
  dirty?: boolean;
}

export type AdvanceUnit = 'hours' | 'days' | 'weeks';

/** Aviso anticipado: "N horas, días o semanas antes". */
export interface Advance {
  amount: number;
  unit: AdvanceUnit;
}

export interface Reminder {
  id: string;
  title: string;
  /** ISO */
  when: string;
  done: boolean;
  /** Avisos anticipados; el aviso a la hora exacta va siempre */
  advance?: Advance[];
  /** Notificaciones programadas en este dispositivo */
  notificationIds?: string[];
  by: Who;
  coupleId?: string;
  dirty?: boolean;
  /** Hora del servidor de la última versión sincronizada */
  syncedAt?: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

/** Carpeta opcional para agrupar notas. */
export interface NoteSection {
  id: string;
  name: string;
  /** Espacio compartido al que ya se subió; ausente = solo está en este teléfono */
  coupleId?: string;
  /** Se cambió acá y falta subirlo */
  dirty?: boolean;
}

export interface Note {
  id: string;
  title: string;
  body: string;
  items: ChecklistItem[];
  tags: string[];
  /** Color de la tarjeta; null = blanca */
  tint: TintName | null;
  pinned: boolean;
  /** Sección a la que pertenece; null o ausente = sin sección */
  sectionId?: string | null;
  updatedAt: string;
  /** Quien la creó */
  by: Who;
  /** Quien la tocó por última vez; sirve para "continuar donde lo dejaron" */
  editedBy?: Who;
  /** Espacio compartido al que ya se subió; ausente = solo está en este teléfono */
  coupleId?: string;
  /** Se cambió acá y falta subirlo */
  dirty?: boolean;
  /** Hora del servidor de la última versión sincronizada */
  syncedAt?: string;
}

interface State {
  couple: Couple | null;
  /** Quién usa este dispositivo. Con cuentas (Fase 4) se deriva del usuario. */
  me: Who;
  photos: Photo[];
  /** Fotos borradas acá que falta borrar en la nube */
  photoTombstones: { id: string; coupleId: string | null }[];
  songs: Song[];
  dates: DatePlan[];
  reviews: Review[];
  /** Citas y puntajes borrados acá que falta borrar en la nube */
  dateTombstones: { id: string; coupleId: string | null }[];
  reviewTombstones: { id: string; coupleId: string | null }[];
  noteTombstones: { id: string; coupleId: string | null }[];
  sectionTombstones: { id: string; coupleId: string | null }[];
  reminders: Reminder[];
  songTombstones: { id: string; coupleId: string | null }[];
  reminderTombstones: { id: string; coupleId: string | null }[];
  applySongSync: (change: Change<Song>) => void;
  applyReminderSync: (change: Change<Reminder>) => void;
  notes: Note[];
  noteSections: NoteSection[];

  setCouple: (c: Couple) => void;
  reset: () => void;

  addPhotos: (items: Omit<Photo, 'id' | 'createdAt'>[]) => void;
  updatePhoto: (id: string, patch: Partial<Photo>) => void;
  removePhoto: (id: string) => void;
  /** Cambios que deja la sincronización de fotos (no marcan nada como "pendiente de subir") */
  applyPhotoSync: (change: {
    remove?: string[];
    update?: Record<string, Partial<Photo>>;
    add?: Photo[];
    dropTombstones?: string[];
  }) => void;

  addSong: (s: Omit<Song, 'id' | 'createdAt'>) => void;
  removeSong: (id: string) => void;
  /** Vuelve a poner una canción borrada en el lugar donde estaba */
  restoreSong: (s: Song, index: number) => void;

  addDate: (d: Omit<DatePlan, 'id'>) => void;
  updateDate: (id: string, patch: Partial<DatePlan>) => void;
  removeDate: (id: string) => void;

  /** Crea o reemplaza el puntaje de esa persona */
  saveReview: (r: Pick<Review, 'dateId' | 'who' | 'target' | 'score' | 'text'>) => void;
  removeReview: (id: string) => void;
  /** Cambios que deja la sincronización de citas y puntajes (no los marcan como pendientes) */
  applyDateSync: (change: Change<DatePlan>) => void;
  applyReviewSync: (change: Change<Review>) => void;
  applyNoteSync: (change: Change<Note>) => void;
  applySectionSync: (change: Change<NoteSection>) => void;

  addReminder: (r: Omit<Reminder, 'id' | 'done'>) => string;
  updateReminder: (id: string, patch: Partial<Reminder>) => void;
  removeReminder: (id: string) => void;
  restoreReminder: (r: Reminder) => void;

  /** Crea o reemplaza la nota con ese id */
  saveNote: (n: Omit<Note, 'updatedAt'>) => void;
  removeNote: (id: string) => void;

  /** Devuelve el id de la sección (la existente si ya hay una con ese nombre) */
  addNoteSection: (name: string) => string;
  renameNoteSection: (id: string, name: string) => void;
  /** Borra la sección; sus notas quedan sin sección */
  removeNoteSection: (id: string) => void;
}

interface Change<T> {
  remove?: string[];
  update?: Record<string, Partial<T>>;
  add?: T[];
  dropTombstones?: string[];
}

const uid = () => Crypto.randomUUID();

/** Aplica un cambio de la sincronización sobre una lista con `id`. */
function applyChange<T extends { id: string }>(list: T[], { remove = [], update = {}, add = [] }: Change<T>): T[] {
  const gone = new Set(remove);
  const known = new Set(list.map((x) => x.id));
  const next = list.filter((x) => !gone.has(x.id)).map((x) => (update[x.id] ? { ...x, ...update[x.id] } : x));
  for (const item of add) if (!known.has(item.id)) next.push(item);
  return next;
}

const withoutIds = <T extends { id: string }>(list: T[], ids: string[] = []) => {
  const drop = new Set(ids);
  return drop.size ? list.filter((x) => !drop.has(x.id)) : list;
};
const now = () => new Date().toISOString();

const empty = {
  couple: null,
  me: 'a' as Who,
  photos: [],
  photoTombstones: [] as { id: string; coupleId: string | null }[],
  songTombstones: [] as { id: string; coupleId: string | null }[],
  reminderTombstones: [] as { id: string; coupleId: string | null }[],
  songs: [],
  dates: [],
  reviews: [] as Review[],
  dateTombstones: [] as { id: string; coupleId: string | null }[],
  reviewTombstones: [] as { id: string; coupleId: string | null }[],
  noteTombstones: [] as { id: string; coupleId: string | null }[],
  sectionTombstones: [] as { id: string; coupleId: string | null }[],
  reminders: [],
  notes: [],
  noteSections: [],
};

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ...empty,

      setCouple: (couple) => set({ couple }),
      reset: () => set({ ...empty }),

      addPhotos: (items) =>
        set((s) => ({
          photos: [
            ...items.map((p) => ({ ...p, id: uid(), createdAt: now() })),
            ...s.photos,
          ],
        })),
      updatePhoto: (id, patch) =>
        set((s) => ({
          photos: s.photos.map((p) =>
            p.id === id
              ? { ...p, ...patch, ...(('caption' in patch || 'dateId' in patch) && p.coupleId ? { captionDirty: true } : {}) }
              : p,
          ),
        })),
      removePhoto: (id) =>
        set((s) => {
          const photo = s.photos.find((p) => p.id === id);
          if (!photo) return s;
          // Aunque nunca se haya terminado de subir, pudo llegar a la nube: la lápida lo cubre.
          const tombstone = { id, coupleId: photo.coupleId ?? null };
          return {
            photos: s.photos.filter((p) => p.id !== id),
            photoTombstones: [...s.photoTombstones.filter((t) => t.id !== id), tombstone],
          };
        }),
      applyPhotoSync: ({ remove = [], update = {}, add = [], dropTombstones = [] }) =>
        set((s) => {
          const gone = new Set(remove);
          const known = new Set(s.photos.map((p) => p.id));
          const photos = s.photos
            .filter((p) => !gone.has(p.id))
            .map((p) => (update[p.id] ? { ...p, ...update[p.id] } : p));
          for (const p of add) if (!known.has(p.id)) photos.push(p);
          photos.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          const drop = new Set(dropTombstones);
          return {
            photos,
            photoTombstones: drop.size ? s.photoTombstones.filter((t) => !drop.has(t.id)) : s.photoTombstones,
          };
        }),

      addSong: (song) =>
        set((s) => ({ songs: [{ ...song, id: uid(), createdAt: now() }, ...s.songs] })),
      removeSong: (id) =>
        set((s) => ({
          songs: s.songs.filter((x) => x.id !== id),
          songTombstones: [...s.songTombstones.filter((t) => t.id !== id), { id, coupleId: s.songs.find((x) => x.id === id)?.coupleId ?? null }],
        })),
      restoreSong: (song, index) =>
        set((s) => {
          if (s.songs.some((x) => x.id === song.id)) return s;
          const songs = [...s.songs];
          // Al deshacer se vuelve a subir: puede que el borrado ya haya llegado a la nube.
          songs.splice(index, 0, { ...song, coupleId: undefined, syncedAt: undefined });
          return { songs, songTombstones: s.songTombstones.filter((t) => t.id !== song.id) };
        }),

      addDate: (d) => set((s) => ({ dates: [...s.dates, { ...d, id: uid() }] })),
      updateDate: (id, patch) =>
        set((s) => ({
          dates: s.dates.map((d) => (d.id === id ? { ...d, ...patch, ...(d.coupleId ? { dirty: true } : {}) } : d)),
        })),
      removeDate: (id) =>
        set((s) => {
          const date = s.dates.find((d) => d.id === id);
          if (!date) return s;
          return {
            dates: s.dates.filter((d) => d.id !== id),
            reviews: s.reviews.filter((r) => r.dateId !== id),
            dateTombstones: [...s.dateTombstones.filter((t) => t.id !== id), { id, coupleId: date.coupleId ?? null }],
          };
        }),
      applyDateSync: (change) =>
        set((s) => {
          const gone = new Set(change.remove ?? []);
          return {
            dates: applyChange(s.dates, change),
            // Si la pareja borró la cita, sus puntajes se van con ella.
            reviews: gone.size ? s.reviews.filter((r) => !gone.has(r.dateId)) : s.reviews,
            dateTombstones: withoutIds(s.dateTombstones, change.dropTombstones),
          };
        }),

      saveReview: (input) =>
        set((s) => {
          const id = reviewId(input.dateId, input.who, input.target);
          const before = s.reviews.find((r) => r.id === id);
          const review: Review = { ...input, id, text: input.text.trim(), updatedAt: now(), coupleId: before?.coupleId, dirty: true };
          return {
            reviews: [...s.reviews.filter((r) => r.id !== id), review],
            reviewTombstones: s.reviewTombstones.filter((t) => t.id !== id),
          };
        }),
      removeReview: (id) =>
        set((s) => {
          const review = s.reviews.find((r) => r.id === id);
          if (!review) return s;
          return {
            reviews: s.reviews.filter((r) => r.id !== id),
            reviewTombstones: [...s.reviewTombstones.filter((t) => t.id !== id), { id, coupleId: review.coupleId ?? null }],
          };
        }),
      applyReviewSync: (change) =>
        set((s) => ({
          reviews: applyChange(s.reviews, change),
          reviewTombstones: withoutIds(s.reviewTombstones, change.dropTombstones),
        })),

      addReminder: (r) => {
        const id = uid();
        set((s) => ({ reminders: [...s.reminders, { ...r, id, done: false }] }));
        return id;
      },
      updateReminder: (id, patch) =>
        set((s) => ({
          reminders: s.reminders.map((r) =>
            // Guardar los avisos programados en este teléfono no es un cambio para la pareja.
            r.id === id ? { ...r, ...patch, ...('title' in patch || 'when' in patch || 'done' in patch || 'advance' in patch ? { dirty: true } : {}) } : r,
          ),
        })),
      removeReminder: (id) =>
        set((s) => ({
          reminders: s.reminders.filter((r) => r.id !== id),
          reminderTombstones: [...s.reminderTombstones.filter((t) => t.id !== id), { id, coupleId: s.reminders.find((r) => r.id === id)?.coupleId ?? null }],
        })),
      restoreReminder: (reminder) =>
        set((s) =>
          s.reminders.some((r) => r.id === reminder.id)
            ? s
            : {
                reminders: [...s.reminders, { ...reminder, coupleId: undefined, syncedAt: undefined }],
                reminderTombstones: s.reminderTombstones.filter((t) => t.id !== reminder.id),
              },
        ),
      applySongSync: (change) =>
        set((s) => ({
          songs: applyChange(s.songs, change).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
          songTombstones: withoutIds(s.songTombstones, change.dropTombstones),
        })),
      applyReminderSync: (change) =>
        set((s) => ({
          reminders: applyChange(s.reminders, change),
          reminderTombstones: withoutIds(s.reminderTombstones, change.dropTombstones),
        })),

      saveNote: (n) =>
        set((s) => {
          const before = s.notes.find((x) => x.id === n.id);
          const note: Note = {
            ...n,
            updatedAt: now(),
            editedBy: s.me,
            coupleId: before?.coupleId,
            syncedAt: before?.syncedAt,
            dirty: before?.coupleId ? true : undefined,
          };
          return {
            notes: before ? s.notes.map((x) => (x.id === n.id ? note : x)) : [note, ...s.notes],
          };
        }),
      removeNote: (id) =>
        set((s) => {
          const note = s.notes.find((n) => n.id === id);
          if (!note) return s;
          return {
            notes: s.notes.filter((n) => n.id !== id),
            noteTombstones: [...s.noteTombstones.filter((t) => t.id !== id), { id, coupleId: note.coupleId ?? null }],
          };
        }),
      applyNoteSync: (change) =>
        set((s) => ({
          notes: applyChange(s.notes, change),
          noteTombstones: withoutIds(s.noteTombstones, change.dropTombstones),
        })),
      applySectionSync: (change) =>
        set((s) => {
          const gone = new Set(change.remove ?? []);
          return {
            noteSections: applyChange(s.noteSections, change),
            // Si la pareja borró la sección, sus notas quedan sin sección.
            notes: gone.size ? s.notes.map((n) => (n.sectionId && gone.has(n.sectionId) ? { ...n, sectionId: null } : n)) : s.notes,
            sectionTombstones: withoutIds(s.sectionTombstones, change.dropTombstones),
          };
        }),

      addNoteSection: (name) => {
        const existing = findSection(get().noteSections, name);
        if (existing) return existing.id;
        const id = uid();
        set((s) => ({ noteSections: [...s.noteSections, { id, name: normalizeSectionName(name) }] }));
        return id;
      },
      renameNoteSection: (id, name) =>
        set((s) => ({
          noteSections: s.noteSections.map((x) =>
            x.id === id ? { ...x, name: normalizeSectionName(name), ...(x.coupleId ? { dirty: true } : {}) } : x,
          ),
        })),
      removeNoteSection: (id) =>
        set((s) => {
          const section = s.noteSections.find((x) => x.id === id);
          if (!section) return s;
          return {
            noteSections: s.noteSections.filter((x) => x.id !== id),
            // Las notas de esa sección cambian: hay que avisarle a la nube.
            notes: s.notes.map((n) =>
              n.sectionId === id ? { ...n, sectionId: null, ...(n.coupleId ? { dirty: true } : {}) } : n,
            ),
            sectionTombstones: [...s.sectionTombstones.filter((t) => t.id !== id), { id, coupleId: section.coupleId ?? null }],
          };
        }),
    }),
    {
      name: 'luzalo-store-v1',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);

/** true cuando el estado guardado en el dispositivo ya se cargó. */
export function useHydrated() {
  return useSyncExternalStore(
    (onChange) => useStore.persist.onFinishHydration(onChange),
    () => useStore.persist.hasHydrated(),
    () => false,
  );
}

export const whoName = (couple: Couple | null, who: Who) =>
  who === 'a' ? (couple?.nameA ?? 'A') : (couple?.nameB ?? 'B');
