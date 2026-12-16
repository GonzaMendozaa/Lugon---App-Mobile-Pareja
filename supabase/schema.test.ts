/// <reference types="node" />
/**
 * Ejecuta schema.sql en un Postgres local (PGlite) con lo mínimo de Supabase
 * simulado, y comprueba que nadie vea ni toque el espacio de otros.
 */
import { readFileSync } from 'node:fs';

import { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';

const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');

const SUPABASE_STUB = `
  create role anon; create role authenticated;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (bucket_id text, name text);
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql
    as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
  grant usage on schema public, auth, storage to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  grant select, insert, update, delete on storage.objects to authenticated;
  create publication supabase_realtime;
`;

const ANA = '00000000-0000-0000-0000-00000000000a';
const BETO = '00000000-0000-0000-0000-00000000000b';
const EXTRA = '00000000-0000-0000-0000-00000000000c';

let db: PGlite;

/** Ejecuta una consulta como lo haría esa persona desde la app. */
async function as<T = Record<string, unknown>>(user: string | null, sql: string): Promise<T[]> {
  await db.exec(`reset role; select set_config('test.uid', '${user ?? ''}', false); set role ${user ? 'authenticated' : 'anon'};`);
  try {
    return (await db.query<T>(sql)).rows;
  } finally {
    await db.exec('reset role');
  }
}

const create = (user: string) =>
  as<{ code: string }>(user, `select public.create_couple('Ana', 'Beto', '2023-01-01', 'a') as code`).then((r) => r[0].code);

describe('schema.sql', () => {
  let code = '';
  let couple = '';

  beforeAll(async () => {
    db = new PGlite();
    await db.exec(SUPABASE_STUB);
    await db.exec(schema);
    await db.exec(`insert into auth.users values ('${ANA}'), ('${BETO}'), ('${EXTRA}')`);
    code = await create(ANA);
    couple = (await as<{ id: string }>(ANA, 'select id from public.couples'))[0].id;
  }, 60_000);

  it('se puede ejecutar dos veces', async () => {
    await expect(db.exec(schema)).resolves.toBeDefined();
  });

  it('empareja con el código una sola vez', async () => {
    await expect(as(BETO, `select public.join_couple('NOEXISTE00')`)).rejects.toThrow(/invalid_code/);
    await as(BETO, `select public.join_couple('${code.toLowerCase()}')`);
    const members = await as<{ slot: string }>(BETO, 'select slot from public.members order by slot');
    expect(members.map((m) => m.slot)).toEqual(['a', 'b']);
    await expect(as(EXTRA, `select public.join_couple('${code}')`)).rejects.toThrow(/invalid_code/);
    await expect(as(ANA, 'select public.new_invite()')).rejects.toThrow(/couple_full/);
    await expect(create(ANA)).rejects.toThrow(/already_paired/);
  });

  it('los dos comparten el contenido', async () => {
    await as(ANA, `insert into public.notes (title, by) values ('Secreta', 'a')`);
    await as(ANA, `insert into storage.objects values ('photos', '${couple}/foto.jpg')`);
    expect(await as(BETO, 'select title from public.notes')).toEqual([{ title: 'Secreta' }]);
    expect(await as(BETO, 'select name from storage.objects')).toHaveLength(1);
  });

  it('otra cuenta no ve ni toca nada', async () => {
    await create(EXTRA);
    expect(await as(EXTRA, 'select * from public.notes')).toEqual([]);
    expect(await as(EXTRA, `select * from public.couples where id = '${couple}'`)).toEqual([]);
    expect(await as(EXTRA, 'select * from storage.objects')).toEqual([]);
    await as(EXTRA, `update public.notes set title = 'x'`);
    await as(EXTRA, 'delete from public.notes');
    expect(await as(ANA, 'select title from public.notes')).toEqual([{ title: 'Secreta' }]);
    await expect(as(EXTRA, `insert into public.notes (couple_id, by) values ('${couple}', 'a')`)).rejects.toThrow(/row-level security/);
    await expect(as(EXTRA, `insert into storage.objects values ('photos', '${couple}/x.jpg')`)).rejects.toThrow(/row-level security/);
    await expect(as(EXTRA, `insert into public.members values ('${EXTRA}', '${couple}', 'a')`)).rejects.toThrow(/permission denied/);
  });

  it('sin sesión no se accede a nada', async () => {
    await expect(as(null, 'select * from public.notes')).rejects.toThrow(/permission denied/);
    await expect(as(null, 'select * from public.couples')).rejects.toThrow(/permission denied/);
    await expect(as(null, `select public.join_couple('X')`)).rejects.toThrow(/permission denied/);
  });

  it('quien creó un espacio aparte, sin nada, puede unirse al de su pareja', async () => {
    const [DANI, EVA] = ['00000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-00000000000e'];
    await db.exec(`insert into auth.users values ('${DANI}'), ('${EVA}')`);
    const daniCode = await create(DANI);
    const evaCode = await create(EVA);
    await expect(as(EVA, `select public.join_couple('${evaCode}')`)).rejects.toThrow(/own_code/);

    await as(EVA, `insert into public.notes (title, by) values ('Mía', 'a')`);
    await expect(as(EVA, `select public.join_couple('${daniCode}')`)).rejects.toThrow(/already_paired/);
    await as(EVA, 'delete from public.notes');

    await as(EVA, `select public.join_couple('${daniCode}')`);
    expect(await as(DANI, 'select slot from public.members order by slot')).toEqual([{ slot: 'a' }, { slot: 'b' }]);
    expect(await as(EVA, 'select id from public.couples')).toHaveLength(1);
  });

  it('cada persona escribe solo sus puntajes y los dos los ven', async () => {
    const [{ id: dateId }] = await as<{ id: string }>(ANA, `insert into public.dates (title, starts_at, tint, by) values ('Cena', now(), 'green', 'a') returning id`);
    const rid = (who: string) => `${dateId}:${who}:date`;
    await as(ANA, `insert into public.date_reviews (id, date_id, who, target, score, text) values ('${rid('a')}', '${dateId}', 'a', 'date', 5, 'Genial')`);
    // Beto no puede escribir en nombre de Ana, ni cambiarle el puntaje.
    await expect(
      as(BETO, `insert into public.date_reviews (id, date_id, who, target, score) values ('${dateId}:a:place', '${dateId}', 'a', 'place', 1)`),
    ).rejects.toThrow(/row-level security/);
    await as(BETO, `update public.date_reviews set score = 1`);
    await as(BETO, 'delete from public.date_reviews');
    expect(await as(ANA, 'select score from public.date_reviews')).toEqual([{ score: 5 }]);
    // Pero sí escribe el suyo, y Ana lo ve.
    await as(BETO, `insert into public.date_reviews (id, date_id, who, target, score) values ('${rid('b')}', '${dateId}', 'b', 'date', 4)`);
    expect(await as(ANA, 'select who, score from public.date_reviews order by who')).toEqual([{ who: 'a', score: 5 }, { who: 'b', score: 4 }]);
    // Un tercero no ve nada, ni puede colgarse de una cita ajena.
    expect(await as(EXTRA, 'select * from public.date_reviews')).toEqual([]);
    // Los puntajes se borran junto con la cita.
    await as(ANA, `delete from public.dates where id = '${dateId}'`);
    expect(await as(ANA, 'select * from public.date_reviews')).toEqual([]);
  });

  it('borrar una sección deja sus notas sin sección', async () => {
    const [{ id }] = await as<{ id: string }>(ANA, `insert into public.note_sections (name) values ('Viajes') returning id`);
    await as(ANA, `update public.notes set section_id = '${id}'`);
    await as(BETO, 'delete from public.note_sections');
    expect(await as(ANA, 'select section_id from public.notes')).toEqual([{ section_id: null }]);
  });
});
