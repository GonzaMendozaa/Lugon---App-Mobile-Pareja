-- Luzalo: tablas, reglas de acceso (RLS), emparejado y almacenamiento de fotos.
-- Se pega entero en Supabase > SQL Editor > Run. Se puede volver a ejecutar sin romper nada.

-- ───────────── Espacio de pareja ─────────────

create table if not exists public.couples (
  id uuid primary key default gen_random_uuid(),
  name_a text not null check (char_length(name_a) between 1 and 40),
  name_b text not null check (char_length(name_b) between 1 and 40),
  start_date timestamptz not null,
  created_at timestamptz not null default now()
);

-- Cada cuenta pertenece a un solo espacio y cada espacio tiene dos lugares: 'a' y 'b'.
create table if not exists public.members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  couple_id uuid not null references public.couples (id) on delete cascade,
  slot text not null check (slot in ('a', 'b')),
  unique (couple_id, slot)
);

create table if not exists public.invites (
  couple_id uuid primary key references public.couples (id) on delete cascade,
  code text not null unique,
  expires_at timestamptz not null
);

/* El espacio de quien está conectado. "security definer" evita que las reglas se consulten a sí mismas. */
create or replace function public.my_couple_id()
returns uuid
language sql stable security definer set search_path = ''
as $$ select couple_id from public.members where user_id = auth.uid() $$;

-- ───────────── Contenido ─────────────

create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  path text not null,
  caption text not null default '',
  width int,
  height int,
  by text not null check (by in ('a', 'b')),
  created_at timestamptz not null default now()
);

create table if not exists public.songs (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  title text not null,
  artist text not null default '',
  url text not null default '',
  note text not null default '',
  cover_path text,
  tint text not null,
  by text not null check (by in ('a', 'b')),
  created_at timestamptz not null default now()
);

create table if not exists public.dates (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  title text not null,
  starts_at timestamptz not null,
  place_name text not null default '',
  address text not null default '',
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  note text not null default '',
  tint text not null,
  by text not null check (by in ('a', 'b'))
);

-- Permite que otras tablas apunten a una cita asegurando que sea del mismo espacio.
create unique index if not exists dates_id_couple_key on public.dates (id, couple_id);

-- Cada cita guarda cuándo se tocó por última vez: gana el cambio más reciente.
alter table public.dates add column if not exists updated_at timestamptz not null default now();
-- Portada de la cita: vacío, 'photo:<id>' o la dirección de una foto del lugar.
alter table public.dates add column if not exists cover text not null default '';

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = ''
as $$ begin new.updated_at = now(); return new; end $$;

drop trigger if exists dates_touch on public.dates;
create trigger dates_touch before update on public.dates
  for each row execute function public.touch_updated_at();

-- Puntaje y reseña de cada persona sobre la cita ('date') o el lugar ('place').
create table if not exists public.date_reviews (
  id text primary key,
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  date_id uuid not null,
  who text not null check (who in ('a', 'b')),
  target text not null check (target in ('date', 'place')),
  score int not null check (score between 1 and 5),
  text text not null default '' check (char_length(text) <= 280),
  updated_at timestamptz not null default now(),
  check (id = date_id::text || ':' || who || ':' || target),
  foreign key (date_id, couple_id) references public.dates (id, couple_id) on delete cascade
);

-- Una foto puede quedar vinculada a la cita (y su lugar) donde se sacó.
-- Sin clave foránea a propósito: la foto puede llegar antes que la cita; la app ignora los vínculos huérfanos.
alter table public.photos add column if not exists date_id uuid;

-- Instantáneas: una foto rápida que le llega a la otra persona (y a su widget). La imagen vive en el bucket 'photos', carpeta snaps.
create table if not exists public.snaps (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  path text not null,
  caption text not null default '' check (char_length(caption) <= 60),
  by text not null check (by in ('a', 'b')),
  created_at timestamptz not null default now()
);
create index if not exists snaps_couple_created on public.snaps (couple_id, created_at desc);

-- Avisos push: cada celular guarda su token para que la otra persona le pueda avisar de una instantánea.
create table if not exists public.push_tokens (
  token text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  updated_at timestamptz not null default now()
);
alter table public.push_tokens enable row level security;
-- Sin políticas a propósito: el token solo se escribe con register_push_token y lo lee el aviso de abajo.

create or replace function public.register_push_token(t text)
returns void language sql security definer set search_path = ''
as $$
  insert into public.push_tokens (token, user_id) values (t, auth.uid())
  on conflict (token) do update set user_id = auth.uid(), updated_at = now()
$$;
revoke all on function public.register_push_token(text) from public, anon;
grant execute on function public.register_push_token(text) to authenticated;

create extension if not exists pg_net with schema extensions;

-- Al llegar una instantánea, le avisa al otro celular (mensaje sin texto: la app lo muestra y actualiza el widget).
create or replace function public.notify_snap()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  sender text;
  msgs jsonb;
begin
  select case new."by" when 'a' then c.name_a else c.name_b end into sender
    from public.couples c where c.id = new.couple_id;
  select jsonb_agg(jsonb_build_object(
      'to', p.token,
      'priority', 'high',
      'ttl', 86400,
      'data', jsonb_build_object('type', 'snap', 'from', sender, 'caption', new.caption)))
    into msgs
    from public.members m
    join public.push_tokens p on p.user_id = m.user_id
   where m.couple_id = new.couple_id and m.slot <> new."by";
  if msgs is not null then
    perform net.http_post(
      url := 'https://exp.host/--/api/v2/push/send',
      body := msgs,
      headers := jsonb_build_object('Content-Type', 'application/json'));
  end if;
  return new;
exception when others then
  return new; -- un aviso que falla nunca debe impedir guardar la instantánea
end $$;

drop trigger if exists snaps_notify on public.snaps;
create trigger snaps_notify after insert on public.snaps
  for each row execute function public.notify_snap();

create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  title text not null,
  due_at timestamptz not null,
  done boolean not null default false,
  advance jsonb not null default '[]',
  by text not null check (by in ('a', 'b'))
);

create table if not exists public.note_sections (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  name text not null,
  unique (id, couple_id)
);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  title text not null default '',
  body text not null default '',
  items jsonb not null default '[]',
  tags text[] not null default '{}',
  tint text,
  pinned boolean not null default false,
  section_id uuid,
  by text not null check (by in ('a', 'b')),
  updated_at timestamptz not null default now(),
  -- La sección tiene que ser del mismo espacio.
  foreign key (section_id, couple_id)
    references public.note_sections (id, couple_id) on delete set null (section_id)
);

-- Quién tocó la nota por última vez, y hora del servidor en cada cambio.
alter table public.notes add column if not exists edited_by text check (edited_by in ('a', 'b'));
drop trigger if exists notes_touch on public.notes;
create trigger notes_touch before update on public.notes
  for each row execute function public.touch_updated_at();

-- ───────────── Reglas de acceso ─────────────

-- Canciones y recordatorios guardan cuándo se tocaron por última vez: gana el cambio más reciente.
alter table public.songs add column if not exists updated_at timestamptz not null default now();
alter table public.reminders add column if not exists updated_at timestamptz not null default now();
drop trigger if exists songs_touch on public.songs;
create trigger songs_touch before update on public.songs
  for each row execute function public.touch_updated_at();
drop trigger if exists reminders_touch on public.reminders;
create trigger reminders_touch before update on public.reminders
  for each row execute function public.touch_updated_at();

alter table public.couples enable row level security;
alter table public.members enable row level security;
alter table public.invites enable row level security;

revoke all on public.couples, public.members, public.invites from anon, authenticated;
grant select, update on public.couples to authenticated;
grant select on public.members, public.invites to authenticated;

drop policy if exists "ver mi espacio" on public.couples;
create policy "ver mi espacio" on public.couples for select to authenticated
  using (id = public.my_couple_id());

drop policy if exists "editar mi espacio" on public.couples;
create policy "editar mi espacio" on public.couples for update to authenticated
  using (id = public.my_couple_id()) with check (id = public.my_couple_id());

drop policy if exists "ver quienes somos" on public.members;
create policy "ver quienes somos" on public.members for select to authenticated
  using (couple_id = public.my_couple_id());

drop policy if exists "ver nuestra invitación" on public.invites;
create policy "ver nuestra invitación" on public.invites for select to authenticated
  using (couple_id = public.my_couple_id());

do $$
declare t text;
begin
  foreach t in array array['photos', 'songs', 'dates', 'date_reviews', 'snaps', 'reminders', 'note_sections', 'notes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists "solo nuestro espacio" on public.%I', t);
    execute format(
      'create policy "solo nuestro espacio" on public.%I for all to authenticated
         using (couple_id = public.my_couple_id()) with check (couple_id = public.my_couple_id())', t);
    -- Tiempo real: los cambios le llegan a la otra persona al instante.
    if not exists (select 1 from pg_publication_tables
                   where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

/* Cada quien solo puede escribir sus propios puntajes; los dos los pueden leer. */
create or replace function public.my_slot()
returns text
language sql stable security definer set search_path = ''
as $$ select slot from public.members where user_id = auth.uid() $$;

revoke execute on function public.my_slot() from public, anon;
grant execute on function public.my_slot() to authenticated;

drop policy if exists "solo nuestro espacio" on public.date_reviews;
drop policy if exists "ver los puntajes de los dos" on public.date_reviews;
create policy "ver los puntajes de los dos" on public.date_reviews for select to authenticated
  using (couple_id = public.my_couple_id());
drop policy if exists "escribir mi puntaje" on public.date_reviews;
create policy "escribir mi puntaje" on public.date_reviews for all to authenticated
  using (couple_id = public.my_couple_id() and who = public.my_slot())
  with check (couple_id = public.my_couple_id() and who = public.my_slot());

-- ───────────── Emparejado ─────────────

create or replace function public.make_code()
returns text language sql volatile set search_path = ''
as $$ select upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)) $$;

/* Crea el espacio y devuelve el código para invitar a la pareja. */
create or replace function public.create_couple(name_a text, name_b text, start_date timestamptz, my_slot text)
returns text language plpgsql security definer set search_path = ''
as $$
declare
  new_id uuid;
  new_code text := public.make_code();
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if public.my_couple_id() is not null then raise exception 'already_paired'; end if;

  insert into public.couples (name_a, name_b, start_date)
    values (trim(create_couple.name_a), trim(create_couple.name_b), create_couple.start_date)
    returning id into new_id;
  insert into public.members (user_id, couple_id, slot) values (auth.uid(), new_id, my_slot);
  insert into public.invites (couple_id, code, expires_at) values (new_id, new_code, now() + interval '7 days');
  return new_code;
end $$;

/* Entra al espacio con un código. El código sirve una sola vez.
   Quien creó un espacio por su cuenta y sigue sin pareja ni contenido puede cambiarse. */
create or replace function public.join_couple(invite_code text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  target uuid;
  free_slot text;
  mine uuid := public.my_couple_id();
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if mine is not null then
    -- Bloquea mi invitación: así nadie puede estar entrando a mi espacio mientras lo dejo.
    perform 1 from public.invites where couple_id = mine for update;
    if (select count(*) from public.members where couple_id = mine) > 1
      or exists (select 1 from public.photos where couple_id = mine)
      or exists (select 1 from public.songs where couple_id = mine)
      or exists (select 1 from public.dates where couple_id = mine)
      or exists (select 1 from public.reminders where couple_id = mine)
      or exists (select 1 from public.note_sections where couple_id = mine)
      or exists (select 1 from public.notes where couple_id = mine)
    then raise exception 'already_paired'; end if;
  end if;

  select couple_id into target from public.invites
    where code = upper(trim(invite_code)) and expires_at > now()
    for update;
  if target is null then raise exception 'invalid_code'; end if;
  if target = mine then raise exception 'own_code'; end if;

  select s into free_slot from unnest(array['a', 'b']) as s
    where not exists (select 1 from public.members m where m.couple_id = target and m.slot = s)
    limit 1;
  if free_slot is null then raise exception 'couple_full'; end if;

  -- El espacio propio quedaba vacío: se borra (con su membresía e invitación).
  if mine is not null then delete from public.couples where id = mine; end if;
  insert into public.members (user_id, couple_id, slot) values (auth.uid(), target, free_slot);
  delete from public.invites where couple_id = target;
  return target;
end $$;

/* Código nuevo (si venció), solo mientras falte la otra persona. */
create or replace function public.new_invite()
returns text language plpgsql security definer set search_path = ''
as $$
declare
  mine uuid := public.my_couple_id();
  new_code text := public.make_code();
begin
  if mine is null then raise exception 'not_paired'; end if;
  if (select count(*) from public.members where couple_id = mine) >= 2 then raise exception 'couple_full'; end if;

  insert into public.invites (couple_id, code, expires_at) values (mine, new_code, now() + interval '7 days')
    on conflict (couple_id) do update set code = excluded.code, expires_at = excluded.expires_at;
  return new_code;
end $$;

revoke execute on function
  public.my_couple_id(), public.make_code(),
  public.create_couple(text, text, timestamptz, text), public.join_couple(text), public.new_invite()
  from public, anon;
grant execute on function
  public.my_couple_id(),
  public.create_couple(text, text, timestamptz, text), public.join_couple(text), public.new_invite()
  to authenticated;

-- ───────────── Fotos (almacenamiento privado) ─────────────
-- Cada archivo va en una carpeta con el id del espacio: <couple_id>/<archivo>.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/heic'])
on conflict (id) do nothing;

drop policy if exists "fotos de nuestro espacio" on storage.objects;
create policy "fotos de nuestro espacio" on storage.objects for all to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = public.my_couple_id()::text)
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = public.my_couple_id()::text);
