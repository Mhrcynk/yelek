-- Kulübe sunucu testleri için Supabase taklidi (yerel Postgres). Canlıya uygulanmaz.
-- Canlıdaki yapının yalnız Kulübe'nin dayandığı parçası: roller, auth.uid(), private.members, üyelik yardımcıları, public.players.
-- Yardımcıların gövdesi canlıdakiyle aynı (3 Aralık 2026'da okundu).
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role nologin bypassrls; end if;
end $$;
grant anon, authenticated, service_role to current_user;

create schema if not exists auth;
create or replace function auth.uid() returns uuid language sql stable as
$$ select nullif(nullif(current_setting('request.jwt.claims', true),'')::json->>'sub','')::uuid $$;
grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;

create schema if not exists private;
revoke all on schema private from public;
create table if not exists private.members (
  user_id uuid not null, email text, name text, avatar text, player_id uuid, role text, status text,
  invite_code text, created_at timestamptz default now(), decided_at timestamptz, decided_by uuid,
  claim_player uuid, team_id integer not null default 1, new_card jsonb);
alter table private.members enable row level security;

create or replace function private.cur_team() returns integer language plpgsql stable set search_path to '' as $f$
declare v text;
begin
  begin v := current_setting('request.headers',true)::json->>'x-team'; exception when others then v := null; end;
  if v ~ '^[0-9]{1,9}$' then return v::int; end if;
  return 1;
end $f$;
create or replace function private.is_member() returns boolean language sql stable security definer set search_path to '' as
$f$ select exists(select 1 from private.members m where m.user_id=auth.uid() and m.status='onayli' and m.team_id=private.cur_team()) $f$;
create or replace function private.is_admin() returns boolean language sql stable security definer set search_path to '' as
$f$ select exists(select 1 from private.members m where m.user_id=auth.uid() and m.status='onayli' and m.role='yonetici' and m.team_id=private.cur_team()) $f$;
create or replace function private.my_player() returns uuid language sql stable security definer set search_path to '' as
$f$ select m.player_id from private.members m where m.user_id=auth.uid() and m.status='onayli' and m.team_id=private.cur_team() $f$;

create table if not exists public.players (
  id uuid primary key default gen_random_uuid(), name text, pos text, no text, attrs jsonb, status jsonb, status_log jsonb,
  created_at timestamptz default now(), archived boolean default false, photo_v integer, guest boolean default false,
  epos text, alt_pos text, yedek boolean, birth_year integer, team_id integer default 1);
alter table public.players enable row level security;
grant usage on schema public to anon, authenticated;

-- Yelek'in gerçek maç tablosu (Kulübe yalnız okur; 4. adımın kullandığı sütunlar)
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(), date date, state text, kind text, stats jsonb, notes jsonb, motm uuid, finished_at timestamptz,
  created_at timestamptz default now(), team_id integer default 1);
alter table public.matches enable row level security;

-- Yelek'in bildirim göndericisi (canlıda private.push_send: Yelek'in tercihleri, abonelikleri ve ikimiz-push işlevi). Yerelde yalnız kaydeder.
create table if not exists private.push_kayit (id bigserial primary key, users uuid[], title text, body text, url text, tag text, zaman timestamptz default now());
create or replace function private.push_send(p_users uuid[], p_title text, p_body text, p_url text, p_tag text) returns void
language sql security definer set search_path to '' as $f$
  insert into private.push_kayit (users, title, body, url, tag) select p_users, p_title, p_body, p_url, p_tag where cardinality(coalesce(p_users, '{}')) > 0
$f$;
