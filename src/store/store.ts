import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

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

export interface Reminder {
  id: string;
  title: string;
  /** ISO */
  when: string;
  done: boolean;
  notificationId?: string;
  by: Who;
}

export interface Note {
  id: string;
  title: string;
  body: string;
  updatedAt: string;
  by: Who;
}

interface State {
  couple: Couple | null;
  /** Quién usa este dispositivo. Con cuentas (Fase 4) se deriva del usuario. */
  me: Who;
  photos: Photo[];
  songs: Song[];
  dates: DatePlan[];
  reminders: Reminder[];
  notes: Note[];

  setCouple: (c: Couple) => void;
  reset: () => void;

  addPhotos: (items: Omit<Photo, 'id' | 'createdAt'>[]) => void;
  updatePhoto: (id: string, patch: Partial<Photo>) => void;
  removePhoto: (id: string) => void;

  addSong: (s: Omit<Song, 'id' | 'createdAt'>) => void;
  removeSong: (id: string) => void;

  addDate: (d: Omit<DatePlan, 'id'>) => void;
  updateDate: (id: string, patch: Partial<DatePlan>) => void;
  removeDate: (id: string) => void;

  addReminder: (r: Omit<Reminder, 'id' | 'done'>) => string;
  updateReminder: (id: string, patch: Partial<Reminder>) => void;
  removeReminder: (id: string) => void;

  saveNote: (n: Omit<Note, 'updatedAt' | 'id'> & { id?: string }) => void;
  removeNote: (id: string) => void;
}

const uid = () => Crypto.randomUUID();
const now = () => new Date().toISOString();

const empty = {
  couple: null,
  me: 'a' as Who,
  photos: [],
  songs: [],
  dates: [],
  reminders: [],
  notes: [],
};

export const useStore = create<State>()(
  persist(
    (set) => ({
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
        set((s) => ({ photos: s.photos.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),
      removePhoto: (id) => set((s) => ({ photos: s.photos.filter((p) => p.id !== id) })),

      addSong: (song) =>
        set((s) => ({ songs: [{ ...song, id: uid(), createdAt: now() }, ...s.songs] })),
      removeSong: (id) => set((s) => ({ songs: s.songs.filter((x) => x.id !== id) })),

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

      saveNote: (n) =>
        set((s) => {
          const stamp = now();
          if (n.id && s.notes.some((x) => x.id === n.id)) {
            return {
              notes: s.notes.map((x) =>
                x.id === n.id ? { ...x, title: n.title, body: n.body, by: n.by, updatedAt: stamp } : x,
              ),
            };
          }
          return {
            notes: [
              { id: uid(), title: n.title, body: n.body, by: n.by, updatedAt: stamp },
              ...s.notes,
            ],
          };
        }),
      removeNote: (id) => set((s) => ({ notes: s.notes.filter((n) => n.id !== id) })),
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
