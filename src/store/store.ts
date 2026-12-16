import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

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
  /** El pie se cambió acá y falta subirlo */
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
  tint: TintName;
  createdAt: string;
  by: Who;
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
  by: Who;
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
  reminders: Reminder[];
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

const uid = () => Crypto.randomUUID();
const now = () => new Date().toISOString();

const empty = {
  couple: null,
  me: 'a' as Who,
  photos: [],
  photoTombstones: [] as { id: string; coupleId: string | null }[],
  songs: [],
  dates: [],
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
              ? { ...p, ...patch, ...(patch.caption !== undefined && p.coupleId ? { captionDirty: true } : {}) }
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
      removeSong: (id) => set((s) => ({ songs: s.songs.filter((x) => x.id !== id) })),
      restoreSong: (song, index) =>
        set((s) => {
          if (s.songs.some((x) => x.id === song.id)) return s;
          const songs = [...s.songs];
          songs.splice(index, 0, song);
          return { songs };
        }),

      addDate: (d) => set((s) => ({ dates: [...s.dates, { ...d, id: uid() }] })),
      updateDate: (id, patch) =>
        set((s) => ({ dates: s.dates.map((d) => (d.id === id ? { ...d, ...patch } : d)) })),
      removeDate: (id) => set((s) => ({ dates: s.dates.filter((d) => d.id !== id) })),

      addReminder: (r) => {
        const id = uid();
        set((s) => ({ reminders: [...s.reminders, { ...r, id, done: false }] }));
        return id;
      },
      updateReminder: (id, patch) =>
        set((s) => ({
          reminders: s.reminders.map((r) => (r.id === id ? { ...r, ...patch } : r)),
        })),
      removeReminder: (id) => set((s) => ({ reminders: s.reminders.filter((r) => r.id !== id) })),
      restoreReminder: (reminder) =>
        set((s) => (s.reminders.some((r) => r.id === reminder.id) ? s : { reminders: [...s.reminders, reminder] })),

      saveNote: (n) =>
        set((s) => {
          const note = { ...n, updatedAt: now() };
          return {
            notes: s.notes.some((x) => x.id === n.id)
              ? s.notes.map((x) => (x.id === n.id ? note : x))
              : [note, ...s.notes],
          };
        }),
      removeNote: (id) => set((s) => ({ notes: s.notes.filter((n) => n.id !== id) })),

      addNoteSection: (name) => {
        const existing = findSection(get().noteSections, name);
        if (existing) return existing.id;
        const id = uid();
        set((s) => ({ noteSections: [...s.noteSections, { id, name: normalizeSectionName(name) }] }));
        return id;
      },
      renameNoteSection: (id, name) =>
        set((s) => ({
          noteSections: s.noteSections.map((x) => (x.id === id ? { ...x, name: normalizeSectionName(name) } : x)),
        })),
      removeNoteSection: (id) =>
        set((s) => ({
          noteSections: s.noteSections.filter((x) => x.id !== id),
          notes: s.notes.map((n) => (n.sectionId === id ? { ...n, sectionId: null } : n)),
        })),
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
