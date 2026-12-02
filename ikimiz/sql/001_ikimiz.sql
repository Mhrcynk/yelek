-- İkimiz: iki kişilik çift uygulaması. Yelek'in Supabase projesinde, ikimiz_ önekli tablolarla durur.
-- Gizli (yalnızca sahibine): ikimiz_notes, ikimiz_gesture_log, ikimiz_days
-- Ortak (çiftin ikisine): ikimiz_msgs, ikimiz_todo, ikimiz_memories, ikimiz_answers (karşı tarafın yanıtı, sen yanıtlayınca açılır)

create schema if not exists ikimiz;
revoke all on schema ikimiz from public, anon;
grant usage on schema ikimiz to authenticated;

create table public.ikimiz_couples (
  id uuid primary key default gen_random_uuid(),
  invite_code text not null unique,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.ikimiz_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  couple_id uuid not null references public.ikimiz_couples(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  created_at timestamptz not null default now()
);
create index on public.ikimiz_members (couple_id);

-- Oturumdaki kişinin çifti. RLS içinde kullanılır; dışarıdan (REST) çağrılamaz.
create or replace function ikimiz.my_couple() returns uuid
language sql stable security definer set search_path = '' as $$
  select couple_id from public.ikimiz_members where user_id = (select auth.uid())
$$;
revoke all on function ikimiz.my_couple() from public, anon;
grant execute on function ikimiz.my_couple() to authenticated;

-- ---------- gizli tablolar ----------
create table public.ikimiz_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('istedi','sevdi','soz','sevmedi','tarih')),
  body text not null check (char_length(body) between 1 and 1000),
  remind_at timestamptz,
  use_for_ideas boolean not null default true,
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.ikimiz_notes (user_id, created_at desc);

create table public.ikimiz_gesture_log (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  key text not null check (char_length(key) <= 80),
  status text not null check (status in ('yapildi','gecildi')),
  created_at timestamptz not null default now(),
  primary key (user_id, key)
);

create table public.ikimiz_days (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  day date not null,
  repeat text not null default 'yillik' check (repeat in ('yillik','aylik','yok')),
  steps jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index on public.ikimiz_days (user_id);

-- ---------- ortak tablolar ----------
create table public.ikimiz_msgs (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.ikimiz_couples(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);
create index on public.ikimiz_msgs (couple_id, created_at desc);

create table public.ikimiz_todo (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.ikimiz_couples(id) on delete cascade,
  added_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  plan text check (char_length(plan) <= 60),
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.ikimiz_todo (couple_id);

create table public.ikimiz_memories (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.ikimiz_couples(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  path text not null,
  caption text check (char_length(caption) <= 120),
  created_at timestamptz not null default now()
);
create index on public.ikimiz_memories (couple_id, created_at desc);

create table public.ikimiz_answers (
  couple_id uuid not null references public.ikimiz_couples(id) on delete cascade,
  qdate date not null,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now(),
  primary key (couple_id, qdate, user_id)
);

-- Ben bu günün sorusunu yanıtladım mı? (yanıtların gizliliği için RLS içinde)
create or replace function ikimiz.i_answered(c uuid, d date) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.ikimiz_answers a
                 where a.couple_id = c and a.qdate = d and a.user_id = (select auth.uid()))
$$;
revoke all on function ikimiz.i_answered(uuid, date) from public, anon;
grant execute on function ikimiz.i_answered(uuid, date) to authenticated;

-- ---------- yetkiler ----------
do $$ declare t text; begin
  foreach t in array array['ikimiz_couples','ikimiz_members','ikimiz_notes','ikimiz_gesture_log','ikimiz_days',
                           'ikimiz_msgs','ikimiz_todo','ikimiz_memories','ikimiz_answers'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

grant select on public.ikimiz_couples, public.ikimiz_members to authenticated;
grant update (name) on public.ikimiz_members to authenticated;
grant select, insert, update, delete on public.ikimiz_notes, public.ikimiz_gesture_log, public.ikimiz_days,
  public.ikimiz_msgs, public.ikimiz_todo, public.ikimiz_memories to authenticated;
grant select, insert, update on public.ikimiz_answers to authenticated;

-- çift ve üyeler: yalnızca kendi çiftini görür
create policy couples_read on public.ikimiz_couples for select to authenticated
  using (id = (select ikimiz.my_couple()));
create policy members_read on public.ikimiz_members for select to authenticated
  using (couple_id = (select ikimiz.my_couple()));
create policy members_rename on public.ikimiz_members for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- gizli: yalnızca sahibi
create policy notes_own on public.ikimiz_notes for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy glog_own on public.ikimiz_gesture_log for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy days_own on public.ikimiz_days for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ortak: çiftin ikisi okur; herkes kendi adına yazar
create policy msgs_read on public.ikimiz_msgs for select to authenticated
  using (couple_id = (select ikimiz.my_couple()));
create policy msgs_write on public.ikimiz_msgs for insert to authenticated
  with check (couple_id = (select ikimiz.my_couple()) and user_id = (select auth.uid()));
create policy msgs_del on public.ikimiz_msgs for delete to authenticated
  using (user_id = (select auth.uid()));

create policy todo_read on public.ikimiz_todo for select to authenticated
  using (couple_id = (select ikimiz.my_couple()));
create policy todo_add on public.ikimiz_todo for insert to authenticated
  with check (couple_id = (select ikimiz.my_couple()) and added_by = (select auth.uid()));
create policy todo_edit on public.ikimiz_todo for update to authenticated
  using (couple_id = (select ikimiz.my_couple())) with check (couple_id = (select ikimiz.my_couple()));
create policy todo_del on public.ikimiz_todo for delete to authenticated
  using (couple_id = (select ikimiz.my_couple()));

create policy mem_read on public.ikimiz_memories for select to authenticated
  using (couple_id = (select ikimiz.my_couple()));
create policy mem_add on public.ikimiz_memories for insert to authenticated
  with check (couple_id = (select ikimiz.my_couple()) and user_id = (select auth.uid())
              and path like (couple_id::text || '/%'));
create policy mem_del on public.ikimiz_memories for delete to authenticated
  using (couple_id = (select ikimiz.my_couple()));

-- yanıtlar: kendi yanıtın her zaman; eşinin yanıtı ancak sen de yanıtladıysan
create policy ans_read on public.ikimiz_answers for select to authenticated
  using (couple_id = (select ikimiz.my_couple())
         and (user_id = (select auth.uid()) or ikimiz.i_answered(couple_id, qdate)));
create policy ans_add on public.ikimiz_answers for insert to authenticated
  with check (couple_id = (select ikimiz.my_couple()) and user_id = (select auth.uid()));
create policy ans_edit on public.ikimiz_answers for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------- istemci fonksiyonları (yalnızca giriş yapmış kişi) ----------
-- Yeni çift kur, davet kodunu döndür
create or replace function public.ikimiz_create(p_name text) returns text
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); c uuid; code text;
begin
  if uid is null then raise exception 'giris_gerekli'; end if;
  if exists (select 1 from public.ikimiz_members where user_id = uid) then raise exception 'zaten_eslesmis'; end if;
  loop
    select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + floor(random() * 31)::int, 1), '')
      into code from generate_series(1, 6);
    exit when not exists (select 1 from public.ikimiz_couples where invite_code = code);
  end loop;
  insert into public.ikimiz_couples (invite_code, created_by) values (code, uid) returning id into c;
  insert into public.ikimiz_members (user_id, couple_id, name) values (uid, c, left(trim(p_name), 40));
  return code;
end $$;

-- Davet koduyla katıl (çift en fazla iki kişi)
create or replace function public.ikimiz_join(p_code text, p_name text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); c uuid;
begin
  if uid is null then raise exception 'giris_gerekli'; end if;
  if exists (select 1 from public.ikimiz_members where user_id = uid) then raise exception 'zaten_eslesmis'; end if;
  select id into c from public.ikimiz_couples where invite_code = upper(trim(p_code)) for update;
  if c is null then raise exception 'kod_yok'; end if;
  if (select count(*) from public.ikimiz_members where couple_id = c) >= 2 then raise exception 'cift_dolu'; end if;
  insert into public.ikimiz_members (user_id, couple_id, name) values (uid, c, left(trim(p_name), 40));
  return true;
end $$;

-- Günün sorusu: kim yanıtladı (içerik değil, yalnızca durum)
create or replace function public.ikimiz_q_status(p_date date) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'mine', exists (select 1 from public.ikimiz_answers a where a.couple_id = m.couple_id and a.qdate = p_date and a.user_id = m.user_id),
    'partner', exists (select 1 from public.ikimiz_answers a where a.couple_id = m.couple_id and a.qdate = p_date and a.user_id <> m.user_id))
  from public.ikimiz_members m where m.user_id = (select auth.uid())
$$;

revoke all on function public.ikimiz_create(text), public.ikimiz_join(text, text), public.ikimiz_q_status(date) from public, anon;
grant execute on function public.ikimiz_create(text), public.ikimiz_join(text, text), public.ikimiz_q_status(date) to authenticated;

-- ---------- fotoğraflar ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ikimiz', 'ikimiz', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy ikimiz_foto_read on storage.objects for select to authenticated
  using (bucket_id = 'ikimiz' and (storage.foldername(name))[1] = (select ikimiz.my_couple())::text);
create policy ikimiz_foto_add on storage.objects for insert to authenticated
  with check (bucket_id = 'ikimiz' and (storage.foldername(name))[1] = (select ikimiz.my_couple())::text);
create policy ikimiz_foto_del on storage.objects for delete to authenticated
  using (bucket_id = 'ikimiz' and (storage.foldername(name))[1] = (select ikimiz.my_couple())::text);
