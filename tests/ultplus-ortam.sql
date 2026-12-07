-- Ultimate+ yerel deneme için Supabase taklidi (boş yerel Postgres). Canlıya uygulanmaz.
-- Canlı Ultimate şemasının (migrations/ultplus/00_canli_sema_20261207.sql) dayandığı Yelek parçaları:
-- roller, auth.uid(), auth.role(), private şeması, private.members, üyelik yardımcıları, private.push_send, private.push_prefs,
-- private.team_url, public.players, public.matches, public.settings (team_url'in okuduğu kısa ad).
-- Yardımcıların imzası ve gövdesi canlıdakiyle aynı (7 Aralık 2026'da okundu); push_send yerelde yalnız kaydeder.
-- tests/kulube-sunucu-ortam.sql örnek alındı, o dosyaya dokunulmadı.
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role nologin bypassrls; end if;
end $$;
grant anon, authenticated, service_role to current_user;

create schema if not exists auth;
create or replace function auth.uid() returns uuid language sql stable as
$$ select nullif(nullif(current_setting('request.jwt.claims', true),'')::json->>'sub','')::uuid $$;
create or replace function auth.role() returns text language sql stable as
$$ select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role'))::text $$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid(), auth.role() to anon, authenticated, service_role;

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
grant usage on schema public to anon, authenticated, service_role;

-- Yelek'in maç tablosu (Ultimate ult_ozel_yaz'da id, team_id, finished_at okur; Ultimate+ sütunları dosyanın sonunda)
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(), date date, state text, kind text, stats jsonb, notes jsonb, motm uuid, finished_at timestamptz,
  created_at timestamptz default now(), team_id integer default 1);
alter table public.matches enable row level security;

-- team_url'in okuduğu takım kısa adı (canlıda public.settings çok sütunlu; burada yalnız id ve slug)
create table if not exists public.settings (id integer primary key, slug text);
create or replace function private.team_url(t integer, h text) returns text language sql stable set search_path to '' as
$function$ select case when t=1 then './'||h else './?t='||(select slug from public.settings where id=t)||h end $function$;

-- Bildirim tercihleri ve gönderici (canlıda Yelek'in; yerelde gönderici yalnız kaydeder)
create table if not exists private.push_prefs (user_id uuid primary key, off text[], updated_at timestamptz default now(), quiet boolean);
create table if not exists private.push_kayit (id bigserial primary key, users uuid[], title text, body text, url text, tag text, zaman timestamptz default now());
create or replace function private.push_send(p_users uuid[], p_title text, p_body text, p_url text, p_tag text) returns void
language sql security definer set search_path to '' as $f$
  insert into private.push_kayit (users, title, body, url, tag) select p_users, p_title, p_body, p_url, p_tag where cardinality(coalesce(p_users, '{}')) > 0
$f$;

-- Ultimate+ 2. göç (sunucu tarafı) için: sezon ve gerçek maç Yelek'in bu sütunlarından okunur (canlıda var; adları ve türleri 7 Aralık'ta okundu)
alter table public.matches add column if not exists season integer;
alter table public.matches add column if not exists archived boolean default false;
alter table public.matches add column if not exists team_a jsonb;
alter table public.matches add column if not exists team_b jsonb;
alter table public.settings add column if not exists season_len integer;
alter table public.settings add column if not exists season_closed integer;
-- Bakım 1 (05 göçü): haftanın takımı maçın kayıtlı hesabından okunur (canlıda var; jsonb)
alter table public.matches add column if not exists calc jsonb;
