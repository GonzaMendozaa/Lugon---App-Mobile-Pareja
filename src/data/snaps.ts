/**
 * Instantáneas: una foto rápida que le llega a la otra persona y se ve en su widget.
 * Son de una sola vez: se borran al marcarlas como vistas, o solas a las 24 horas.
 * Viven solo en la nube (la imagen en el bucket `photos`, carpeta snaps): no se guardan en el teléfono.
 */
import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';

import { supabase } from '@/lib/supabase';

import { loadAccount, type Space } from './account';

const BUCKET = 'photos';
const SIGNED_SECONDS = 3600;
export const MAX_CAPTION = 60;
/** Cuánto dura una instantánea que nadie marcó como vista. */
export const SNAP_HOURS = 24;

const expiryLimit = () => new Date(Date.now() - SNAP_HOURS * 3_600_000).toISOString();

export interface Snap {
  id: string;
  path: string;
  caption: string;
  by: 'a' | 'b';
  createdAt: string;
}

export interface SnapWithUrl extends Snap {
  url: string;
}

type Paired = { space: Space; client: NonNullable<typeof supabase> };

async function paired(): Promise<Paired | null> {
  if (!supabase) return null;
  const account = await loadAccount();
  return account.status === 'paired' ? { space: account.space, client: supabase } : null;
}

const toSnap = (r: { id: string; path: string; caption: string; by: string; created_at: string }): Snap => ({
  id: r.id,
  path: r.path,
  caption: r.caption,
  by: r.by as 'a' | 'b',
  createdAt: new Date(r.created_at).toISOString(),
});

async function withUrls(client: Paired['client'], snaps: Snap[]): Promise<SnapWithUrl[]> {
  if (snaps.length === 0) return [];
  const { data, error } = await client.storage.from(BUCKET).createSignedUrls(
    snaps.map((s) => s.path),
    SIGNED_SECONDS,
  );
  if (error) throw error;
  const byPath = new Map(data.map((d) => [d.path, d.signedUrl]));
  return snaps.flatMap((s) => {
    const url = byPath.get(s.path);
    return url ? [{ ...s, url }] : [];
  });
}

/** Achica la foto: una instantánea no necesita más de 1080 px de ancho. */
async function shrink(uri: string): Promise<string> {
  const context = ImageManipulator.manipulate(uri);
  context.resize({ width: 1080 });
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ compress: 0.7, format: SaveFormat.JPEG });
  return saved.uri;
}

/** Sube la foto y la deja lista para la otra persona. Lanza un Error con mensaje legible si falla. */
export async function sendSnap(input: { uri: string; caption: string }): Promise<void> {
  const ctx = await paired();
  if (!ctx) throw new Error('Para mandar instantáneas necesitan tener la cuenta vinculada.');
  const { space, client } = ctx;

  const small = await shrink(input.uri);
  const bytes = Platform.OS === 'web' ? await (await fetch(small)).arrayBuffer() : await new File(small).arrayBuffer();
  const id = Crypto.randomUUID();
  const path = `${space.coupleId}/snaps/${id}.jpg`;

  const up = await client.storage.from(BUCKET).upload(path, bytes, { contentType: 'image/jpeg' });
  if (up.error) throw new Error('No pudimos subir la foto. Revisá la conexión y probá de nuevo.');
  const { error } = await client.from('snaps').insert({ id, path, caption: input.caption.trim().slice(0, MAX_CAPTION), by: space.me });
  if (error) {
    await client.storage.from(BUCKET).remove([path]);
    throw new Error('No pudimos enviarla. Probá de nuevo.');
  }
}

/** Las últimas instantáneas de los dos, la más nueva primero. */
export async function listSnaps(limit = 24): Promise<{ me: 'a' | 'b'; snaps: SnapWithUrl[] } | null> {
  const ctx = await paired();
  if (!ctx) return null;
  await removeExpired(ctx.client);
  const { data, error } = await ctx.client
    .from('snaps')
    .select('id, path, caption, by, created_at')
    .gt('created_at', expiryLimit())
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return { me: ctx.space.me, snaps: await withUrls(ctx.client, data.map(toSnap)) };
}

/** La última instantánea que mandó la otra persona; null si todavía no mandó ninguna. */
export async function latestFromPartner(): Promise<{ snap: SnapWithUrl; partnerName: string } | { snap: null; partnerName: string } | null> {
  const ctx = await paired();
  if (!ctx) return null;
  const { couple, me } = ctx.space;
  const partnerName = me === 'a' ? couple.nameB : couple.nameA;
  const { data, error } = await ctx.client
    .from('snaps')
    .select('id, path, caption, by, created_at')
    .neq('by', me)
    .gt('created_at', expiryLimit())
    .order('created_at', { ascending: false })
    .limit(1);
  if (error) throw error;
  if (data.length === 0) return { snap: null, partnerName };
  const [withUrl] = await withUrls(ctx.client, [toSnap(data[0])]);
  return withUrl ? { snap: withUrl, partnerName } : { snap: null, partnerName };
}

/** Borra de la nube las que ya vencieron. Si falla no importa: igual no se muestran. */
async function removeExpired(client: Paired['client']) {
  const { data } = await client.from('snaps').delete().lt('created_at', expiryLimit()).select('path');
  if (data?.length) await client.storage.from(BUCKET).remove(data.map((r) => r.path));
}

/** "Visto": la instantánea desaparece para los dos. */
export async function markSeen(id: string): Promise<void> {
  const ctx = await paired();
  if (!ctx) return;
  const { data, error } = await ctx.client.from('snaps').delete().eq('id', id).select('path');
  if (error) throw error;
  if (data.length) await ctx.client.storage.from(BUCKET).remove(data.map((r) => r.path));
}

export async function deleteSnap(snap: Snap): Promise<void> {
  const ctx = await paired();
  if (!ctx) return;
  const { error } = await ctx.client.from('snaps').delete().eq('id', snap.id);
  if (error) throw error;
  await ctx.client.storage.from(BUCKET).remove([snap.path]);
}
