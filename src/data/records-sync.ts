/** Une el motor de listas con las tablas `songs` y `reminders` y con el estado del teléfono. */
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { supabase } from '@/lib/supabase';
import { cancelReminder } from '@/lib/notifications';
import { type Reminder, type Song, useStore } from '@/store/store';

import { syncAlert } from './local';
import { type RecordsBackend, syncRecords } from './records-sync-core';

type Client = NonNullable<typeof supabase>;

const BUCKET = 'photos';
const iso = (value: string) => new Date(value).toISOString();

type RemoteSong = Pick<Song, 'id' | 'title' | 'artist' | 'url' | 'note' | 'tint' | 'by' | 'createdAt'> & { coverPath: string | null; updatedAt: string };
type RemoteReminder = Pick<Reminder, 'id' | 'title' | 'when' | 'done' | 'advance' | 'by'> & { updatedAt: string };

function songsBackend(client: Client, coupleId: string): RecordsBackend<Song, RemoteSong> {
  return {
    async list() {
      const { data, error } = await client.from('songs').select('id, title, artist, url, note, cover_path, tint, by, created_at, updated_at');
      if (error) throw error;
      return data.map((r) => ({
        id: r.id,
        title: r.title,
        artist: r.artist,
        url: r.url,
        note: r.note,
        coverPath: r.cover_path,
        tint: r.tint as Song['tint'],
        by: r.by as Song['by'],
        createdAt: iso(r.created_at),
        updatedAt: iso(r.updated_at),
      }));
    },
    async upsert(song) {
      // Las portadas de Spotify ya están en internet: se guarda la dirección, sin copiarlas.
      let coverPath = song.coverPath ?? (song.coverUri?.startsWith('http') ? song.coverUri : null);
      if (song.coverUri && !coverPath) {
        const bytes = Platform.OS === 'web' ? await (await fetch(song.coverUri)).arrayBuffer() : await new File(song.coverUri).arrayBuffer();
        coverPath = `${coupleId}/songs/${song.id}.jpg`;
        const up = await client.storage.from(BUCKET).upload(coverPath, bytes, { contentType: 'image/jpeg', upsert: true });
        if (up.error) throw up.error;
      }
      const { data, error } = await client
        .from('songs')
        .upsert(
          { id: song.id, title: song.title, artist: song.artist, url: song.url, note: song.note, cover_path: coverPath, tint: song.tint, by: song.by, created_at: song.createdAt },
          { onConflict: 'id' },
        )
        .select('updated_at')
        .single();
      if (error) throw error;
      return { updatedAt: iso(data.updated_at), patch: coverPath ? { coverPath } : undefined };
    },
    async remove(ids) {
      const { data, error } = await client.from('songs').delete().in('id', ids).select('cover_path');
      if (error) throw error;
      const paths = data.flatMap((r) => (r.cover_path && !r.cover_path.startsWith('http') ? [r.cover_path] : []));
      if (paths.length) await client.storage.from(BUCKET).remove(paths);
    },
    async receive({ updatedAt: _u, coverPath, ...song }) {
      if (!coverPath) return { ...song, coverPath: undefined };
      if (coverPath.startsWith('http')) return { ...song, coverPath, coverUri: coverPath };
      const web = Platform.OS === 'web';
      const { data, error } = await client.storage.from(BUCKET).createSignedUrl(coverPath, web ? 31_536_000 : 120);
      if (error) throw error;
      if (web) return { ...song, coverPath, coverUri: data.signedUrl };
      const dir = new Directory(Paths.document, 'photos');
      if (!dir.exists) dir.create({ intermediates: true });
      const file = await File.downloadFileAsync(data.signedUrl, new File(dir, `song-${song.id}.jpg`), { idempotent: true });
      return { ...song, coverPath, coverUri: file.uri };
    },
  };
}

function remindersBackend(client: Client): RecordsBackend<Reminder, RemoteReminder> {
  return {
    async list() {
      const { data, error } = await client.from('reminders').select('id, title, due_at, done, advance, by, updated_at');
      if (error) throw error;
      return data.map((r) => ({
        id: r.id,
        title: r.title,
        when: iso(r.due_at),
        done: r.done,
        advance: (r.advance ?? []) as Reminder['advance'],
        by: r.by as Reminder['by'],
        updatedAt: iso(r.updated_at),
      }));
    },
    async upsert(r) {
      const { data, error } = await client
        .from('reminders')
        .upsert({ id: r.id, title: r.title, due_at: r.when, done: r.done, advance: r.advance ?? [], by: r.by }, { onConflict: 'id' })
        .select('updated_at')
        .single();
      if (error) throw error;
      return { updatedAt: iso(data.updated_at) };
    },
    async remove(ids) {
      const { error } = await client.from('reminders').delete().in('id', ids);
      if (error) throw error;
    },
    async receive({ updatedAt: _u, ...reminder }) {
      return reminder;
    },
  };
}

/** Canciones y recordatorios, en ese orden. */
export async function syncSongsAndReminders(client: Client, coupleId: string): Promise<{ songs: number; reminders: number; failed: number }> {
  const songs = await syncRecords({
    coupleId,
    backend: songsBackend(client, coupleId),
    store: {
      items: () => useStore.getState().songs,
      tombstones: () => useStore.getState().songTombstones,
      apply: (change) => useStore.getState().applySongSync(change),
    },
    key: (s) => JSON.stringify([s.title, s.artist, s.url, s.note, s.tint]),
  });

  const reminders = await syncRecords({
    coupleId,
    backend: remindersBackend(client),
    store: {
      items: () => useStore.getState().reminders,
      tombstones: () => useStore.getState().reminderTombstones,
      apply: (change) => {
        // Los avisos del teléfono acompañan lo que llega: se quitan los borrados y se reprograma el resto.
        const gone = useStore.getState().reminders.filter((r) => change.remove?.includes(r.id));
        useStore.getState().applyReminderSync(change);
        void Promise.all(gone.flatMap((r) => r.notificationIds ?? []).map(cancelReminder));
        const changed = [
          ...(change.add ?? []).map((r) => r.id),
          ...Object.entries(change.update ?? {}).flatMap(([id, patch]) => ('title' in patch ? [id] : [])),
        ];
        for (const id of changed) void syncAlert(id);
      },
    },
    key: (r) => JSON.stringify([r.title, r.when, r.done, r.advance ?? []]),
  });

  return { songs: songs.added, reminders: reminders.added, failed: songs.failed + reminders.failed };
}
