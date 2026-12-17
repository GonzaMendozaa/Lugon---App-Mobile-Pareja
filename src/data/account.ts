/** Cuentas y emparejado. Todo pasa por las reglas definidas en supabase/schema.sql. */
import { type PersonName, readName } from '@/lib/names';
import { supabase } from '@/lib/supabase';
import { type Couple, type Who } from '@/store/store';

export interface Space {
  /** Identificador del espacio compartido */
  coupleId: string;
  couple: Couple;
  /** Qué lugar ocupa quien está conectado */
  me: Who;
  partnerJoined: boolean;
  /** Código para invitar, solo mientras falte la pareja */
  inviteCode: string | null;
}

export type AccountState =
  | { status: 'off' }
  | { status: 'signed-out' }
  | { status: 'no-space'; email: string; name: PersonName }
  | { status: 'paired'; email: string; name: PersonName; space: Space };

function client() {
  if (!supabase) throw new Error('Supabase no está configurado.');
  return supabase;
}

export async function loadAccount(): Promise<AccountState> {
  if (!supabase) return { status: 'off' };
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  const user = data.session?.user;
  if (!user) return { status: 'signed-out' };
  const email = user.email ?? '';
  const name = readName(user.user_metadata);

  const members = await supabase.from('members').select('user_id, slot, couple_id');
  if (members.error) throw members.error;
  const mine = members.data.find((m) => m.user_id === user.id);
  if (!mine) return { status: 'no-space', email, name };

  const couple = await supabase.from('couples').select('name_a, name_b, start_date').single();
  if (couple.error) throw couple.error;
  const partnerJoined = members.data.length > 1;
  let inviteCode: string | null = null;
  if (!partnerJoined) {
    const invite = await supabase.from('invites').select('code, expires_at').maybeSingle();
    if (invite.error) throw invite.error;
    if (invite.data && new Date(invite.data.expires_at).getTime() > Date.now()) inviteCode = invite.data.code;
  }

  return {
    status: 'paired',
    email,
    name,
    space: {
      coupleId: mine.couple_id,
      couple: {
        nameA: couple.data.name_a,
        nameB: couple.data.name_b,
        startDate: new Date(couple.data.start_date).toISOString(),
      },
      me: mine.slot as Who,
      partnerJoined,
      inviteCode,
    },
  };
}

export async function signUp(email: string, password: string, name: PersonName) {
  const { data, error } = await client().auth.signUp({
    email: email.trim(),
    password,
    options: { data: { first_name: name.first, last_name: name.last } },
  });
  if (error) throw error;
  /** Sin sesión: el proyecto todavía pide confirmar el correo */
  return { needsConfirmation: !data.session };
}

/** Pone el nombre de quien está conectado en su lugar del espacio (si ya tiene uno). */
export async function applyMyName(first: string) {
  const account = await loadAccount();
  if (account.status !== 'paired' || !first) return;
  const { coupleId, me } = account.space;
  const { error } = await client()
    .from('couples')
    .update(me === 'a' ? { name_a: first } : { name_b: first })
    .eq('id', coupleId);
  if (error) throw error;
}

/** Cambia tu nombre y apellido, y cómo aparecés en el espacio. */
export async function setMyName(name: PersonName) {
  const { error } = await client().auth.updateUser({ data: { first_name: name.first, last_name: name.last } });
  if (error) throw error;
  await applyMyName(name.first);
}

export async function signIn(email: string, password: string) {
  const { error } = await client().auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
}

export async function signOut() {
  const { error } = await client().auth.signOut();
  if (error) throw error;
}

export async function createSpace(couple: Couple, me: Who) {
  const { error } = await client().rpc('create_couple', {
    name_a: couple.nameA,
    name_b: couple.nameB,
    start_date: couple.startDate,
    my_slot: me,
  });
  if (error) throw error;
}

export async function joinSpace(code: string) {
  const { error } = await client().rpc('join_couple', { invite_code: code });
  if (error) throw error;
}

export async function newInvite() {
  const { error } = await client().rpc('new_invite');
  if (error) throw error;
}
