-- Ultimate+ · canlı Ultimate şemasının yapısı (verisiz). 7 Aralık 2026'da canlı Supabase'ten yalnız okunarak alındı.
-- İçerik: private.ult_* tabloları ve sayaçları, ult_* / ult20_* işlevleri (public + private), yetkiler, satır güvenliği,
--         Ultimate'ın iki zamanlanmış işi. Tetikleyici ve satır kuralı (policy) canlıda yok; tablolarda satır güvenliği açık,
--         erişim yalnız işlevler üzerinden.
-- Dahil değil: Kulübe (kulube.*, kb_*, kbs_*), hiçbir satır verisi, gizli anahtar.
-- Bu dosya canlıya uygulanmak için değil, Ultimate+ çalışmasının başlangıç kaydıdır.
-- Dayandığı, Yelek'e ait (bu dosyada olmayan) yapılar: anon/authenticated/service_role rolleri, auth.uid(), auth.role(),
--   private şeması, private.members, private.cur_team(), private.is_member(), private.is_admin(), private.my_player(),
--   private.push_send(), private.push_prefs, private.team_url(), public.players, public.matches, isteğe bağlı pg_cron.
--   Yerel denemede bunları tests/ultplus-ortam.sql taklit eder.
-- İşlev metinleri canlıyla birebir aynıdır (md5 ile denetlendi: tests/ultplus-sema-ozet.txt).

set check_function_bodies = false;
set client_min_messages = warning;

-- 1) Sayaçlar
create sequence private.ult_art_tk_id_seq as bigint start 1 increment 1 minvalue 1 maxvalue 9223372036854775807 cache 1 no cycle;
create sequence private.ult_duyuru_id_seq as bigint start 1 increment 1 minvalue 1 maxvalue 9223372036854775807 cache 1 no cycle;
create sequence private.ult_events_id_seq as bigint start 1 increment 1 minvalue 1 maxvalue 9223372036854775807 cache 1 no cycle;

-- 2) Tablolar (ult_*_bak_* olanlar canlıdaki eski yedek tablolarıdır; private.ult_reset() onlara yazar)
create table private.ult_art (
  team_id integer not null,
  wk text not null,
  pid uuid not null,
  r integer not null,
  base integer not null,
  ac timestamp with time zone not null,
  kap timestamp with time zone not null,
  top integer,
  kim uuid,
  n integer not null,
  h1 boolean not null
);
create table private.ult_art_tk (
  id bigint not null,
  team_id integer not null,
  wk text not null,
  player_id uuid not null,
  n integer not null,
  at timestamp with time zone not null
);
create table private.ult_cfg (
  team_id integer not null,
  lig_d smallint,
  lig_m smallint,
  lig_since timestamp with time zone,
  kp_d smallint,
  kp_m smallint,
  kp_since timestamp with time zone,
  updated_by uuid,
  updated_at timestamp with time zone not null,
  lig_d2 smallint
);
create table private.ult_cm (
  team_id integer not null,
  kind text not null,
  k text not null,
  a uuid not null,
  b uuid not null,
  t0 timestamp with time zone,
  ka jsonb,
  kb jsonb,
  ja timestamp with time zone,
  jb timestamp with time zone,
  sa timestamp with time zone,
  sb timestamp with time zone,
  k1a timestamp with time zone,
  k1b timestamp with time zone,
  c1a jsonb,
  c1b jsonb,
  r1 timestamp with time zone,
  k2a timestamp with time zone,
  k2b timestamp with time zone,
  c2a jsonb,
  c2b jsonb,
  r2 timestamp with time zone,
  cg timestamp with time zone,
  created_at timestamp with time zone not null,
  cb uuid,
  mv integer,
  gi jsonb not null,
  tuz text not null,
  sonuc jsonb,
  bld jsonb not null
);
create table private.ult_cm_iz (
  id bigint generated always as identity not null,
  team_id integer not null,
  kind text not null,
  k text not null,
  player_id uuid not null,
  at timestamp with time zone not null,
  olay text not null,
  bilgi jsonb
);
create table private.ult_davet (
  team_id integer not null,
  k text not null,
  season integer not null,
  a uuid not null,
  b uuid not null,
  ka jsonb not null,
  kb jsonb,
  created_at timestamp with time zone not null,
  accepted_at timestamp with time zone,
  red_at timestamp with time zone
);
create table private.ult_draft (
  team_id integer not null,
  player_id uuid not null,
  wk text not null,
  pick jsonb not null,
  ms jsonb not null,
  created_at timestamp with time zone not null,
  updated_at timestamp with time zone not null,
  bas jsonb
);
create table private.ult_duyuru (
  id bigint not null,
  team_id integer not null,
  player_id uuid not null,
  at timestamp with time zone not null
);
create table private.ult_events (
  id bigint not null,
  team_id integer not null,
  kind text not null,
  a uuid not null,
  b uuid,
  k text,
  payload jsonb not null,
  created_at timestamp with time zone not null
);
create table private.ult_events_bak_20261126 (
  id bigint,
  team_id integer,
  kind text,
  a uuid,
  b uuid,
  k text,
  payload jsonb,
  created_at timestamp with time zone
);
create table private.ult_kupa (
  team_id integer not null,
  id text not null,
  start_at timestamp with time zone not null,
  players uuid[] not null
);
create table private.ult_lig (
  team_id integer not null,
  season integer not null,
  start_wk integer not null,
  players uuid[] not null,
  created_at timestamp with time zone not null,
  len integer not null,
  sz integer,
  tur2 integer
);
create table private.ult_lig_bak_20261126 (
  team_id integer,
  season integer,
  start_wk integer,
  players uuid[],
  created_at timestamp with time zone
);
create table private.ult_meta (
  team_id integer not null,
  ep integer not null,
  reset_at timestamp with time zone
);
create table private.ult_nabiz (
  team_id integer not null,
  player_id uuid not null,
  at timestamp with time zone not null,
  mac boolean not null
);
create table private.ult_onur (
  team_id integer not null,
  k text not null,
  p uuid not null,
  bilgi jsonb not null,
  created_at timestamp with time zone not null
);
create table private.ult_ozel (
  team_id integer not null,
  k text not null,
  payload jsonb not null,
  created_by uuid,
  created_at timestamp with time zone not null
);
create table private.ult_sir (
  k text not null,
  v text not null
);
create table private.ult_state (
  team_id integer not null,
  player_id uuid not null,
  data jsonb not null,
  pub jsonb not null,
  updated_at timestamp with time zone not null
);
create table private.ult_state_bak_20261126 (
  team_id integer,
  player_id uuid,
  data jsonb,
  pub jsonb,
  updated_at timestamp with time zone
);
create table private.ult_state_bak_20261129 (
  team_id integer,
  player_id uuid,
  data jsonb,
  pub jsonb,
  updated_at timestamp with time zone
);

alter sequence private.ult_art_tk_id_seq owned by private.ult_art_tk.id;
alter sequence private.ult_duyuru_id_seq owned by private.ult_duyuru.id;
alter sequence private.ult_events_id_seq owned by private.ult_events.id;

-- 3) Varsayılan değerler
alter table private.ult_art alter column n set default 0;
alter table private.ult_art alter column h1 set default false;
alter table private.ult_art_tk alter column id set default nextval('private.ult_art_tk_id_seq'::regclass);
alter table private.ult_art_tk alter column at set default now();
alter table private.ult_cfg alter column updated_at set default now();
alter table private.ult_cm alter column created_at set default now();
alter table private.ult_cm alter column gi set default '[]'::jsonb;
alter table private.ult_cm alter column tuz set default substr(md5(((random())::text || (clock_timestamp())::text)), 1, 12);
alter table private.ult_cm alter column bld set default '[]'::jsonb;
alter table private.ult_cm_iz alter column at set default now();
alter table private.ult_davet alter column created_at set default now();
alter table private.ult_draft alter column ms set default '[]'::jsonb;
alter table private.ult_draft alter column created_at set default now();
alter table private.ult_draft alter column updated_at set default now();
alter table private.ult_duyuru alter column id set default nextval('private.ult_duyuru_id_seq'::regclass);
alter table private.ult_duyuru alter column at set default now();
alter table private.ult_events alter column id set default nextval('private.ult_events_id_seq'::regclass);
alter table private.ult_events alter column payload set default '{}'::jsonb;
alter table private.ult_events alter column created_at set default now();
alter table private.ult_kupa alter column start_at set default now();
alter table private.ult_lig alter column created_at set default now();
alter table private.ult_lig alter column len set default 7;
alter table private.ult_meta alter column ep set default 1;
alter table private.ult_nabiz alter column at set default now();
alter table private.ult_nabiz alter column mac set default false;
alter table private.ult_onur alter column bilgi set default '{}'::jsonb;
alter table private.ult_onur alter column created_at set default now();
alter table private.ult_ozel alter column created_at set default now();
alter table private.ult_state alter column data set default '{}'::jsonb;
alter table private.ult_state alter column pub set default '{}'::jsonb;
alter table private.ult_state alter column updated_at set default now();

-- 4) Anahtarlar, denetimler, dizinler
alter table private.ult_art_tk add constraint ult_art_tk_pkey PRIMARY KEY (id);
alter table private.ult_art add constraint ult_art_pkey PRIMARY KEY (team_id, wk);
alter table private.ult_cfg add constraint ult_cfg_pkey PRIMARY KEY (team_id);
alter table private.ult_cm_iz add constraint ult_cm_iz_pkey PRIMARY KEY (id);
alter table private.ult_cm add constraint ult_cm_pkey PRIMARY KEY (team_id, kind, k);
alter table private.ult_davet add constraint ult_davet_pkey PRIMARY KEY (team_id, k);
alter table private.ult_draft add constraint ult_draft_pkey PRIMARY KEY (team_id, player_id, wk);
alter table private.ult_duyuru add constraint ult_duyuru_pkey PRIMARY KEY (id);
alter table private.ult_events add constraint ult_events_kind_check CHECK ((kind = ANY (ARRAY['ch'::text, 'lig'::text, 'hz'::text, 'kp'::text])));
alter table private.ult_events add constraint ult_events_pkey PRIMARY KEY (id);
alter table private.ult_kupa add constraint ult_kupa_pkey PRIMARY KEY (team_id, id);
alter table private.ult_lig add constraint ult_lig_pkey PRIMARY KEY (team_id, season);
alter table private.ult_meta add constraint ult_meta_pkey PRIMARY KEY (team_id);
alter table private.ult_nabiz add constraint ult_nabiz_pkey PRIMARY KEY (team_id, player_id);
alter table private.ult_onur add constraint ult_onur_pkey PRIMARY KEY (team_id, k);
alter table private.ult_ozel add constraint ult_ozel_pkey PRIMARY KEY (team_id, k);
alter table private.ult_sir add constraint ult_sir_pkey PRIMARY KEY (k);
alter table private.ult_state add constraint ult_state_pkey PRIMARY KEY (team_id, player_id);
alter table private.ult_state add constraint ult_state_player_id_fkey FOREIGN KEY (player_id) REFERENCES public.players(id) ON DELETE CASCADE;
CREATE INDEX ult_cm_iz_at ON private.ult_cm_iz USING btree (at);
CREATE INDEX ult_cm_iz_mac ON private.ult_cm_iz USING btree (team_id, kind, k, at);
CREATE INDEX ult_draft_wk ON private.ult_draft USING btree (team_id, wk);
CREATE UNIQUE INDEX ult_events_k ON private.ult_events USING btree (team_id, kind, k) WHERE (k IS NOT NULL);
CREATE INDEX ult_events_t ON private.ult_events USING btree (team_id, created_at DESC);

-- 5) Satır güvenliği (canlıdaki gibi: _bak_ tabloları ve ult_sir kapalı)
alter table private.ult_art enable row level security;
alter table private.ult_art_tk enable row level security;
alter table private.ult_cfg enable row level security;
alter table private.ult_cm enable row level security;
alter table private.ult_cm_iz enable row level security;
alter table private.ult_davet enable row level security;
alter table private.ult_draft enable row level security;
alter table private.ult_duyuru enable row level security;
alter table private.ult_events enable row level security;
alter table private.ult_kupa enable row level security;
alter table private.ult_lig enable row level security;
alter table private.ult_meta enable row level security;
alter table private.ult_nabiz enable row level security;
alter table private.ult_onur enable row level security;
alter table private.ult_ozel enable row level security;
alter table private.ult_state enable row level security;

-- 6) İşlevler (78; canlıdaki metin, sıra: şema, ad)
CREATE OR REPLACE FUNCTION private.ult20_bas(m integer)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select case when m<=20 then (m-1)*2750 else 65000+(m-21)*2750 end $function$
;
CREATE OR REPLACE FUNCTION private.ult20_ileri(t0 timestamp with time zone, n timestamp with time zone)
 RETURNS integer
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select min(m)::int from generate_series(1,40) m where private.ult20_bas(m)::bigint >= floor(extract(epoch from (n-t0))*1000)::bigint+3000 $function$
;
CREATE OR REPLACE FUNCTION private.ult_aktif(t integer)
 RETURNS uuid[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(array_agg(distinct m.player_id order by m.player_id),'{}') from private.members m join public.players p on p.id=m.player_id
  where m.team_id=t and m.status='onayli' and m.player_id is not null and not coalesce(p.guest,false) and not coalesce(p.yedek,false) and not coalesce(p.archived,false)
$function$
;
CREATE OR REPLACE FUNCTION private.ult_art_hatirlat()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare a private.ult_art; kim text; ub uuid[];
begin
  for a in select * from private.ult_art x where not x.h1 and x.kap>now() and x.kap<=now()+interval '60 minutes' for update skip locked loop
    update private.ult_art x set h1=true where x.team_id=a.team_id and x.wk=a.wk;
    begin
      select split_part(trim(name),' ',1) into kim from public.players where id=a.pid;
      select array_agg(distinct m.user_id) into ub from private.members m
        where m.team_id=a.team_id and m.status='onayli'
          and m.player_id in (select t.player_id from private.ult_art_tk t where t.team_id=a.team_id and t.wk=a.wk);
      if ub is not null then
        perform private.push_send(ub,'Açık artırma 1 saatte bitiyor',
          coalesce(kim,'Haftanın')||' Yıldız · en yüksek teklif '||coalesce(a.top,0)||' Ter',
          private.team_url(a.team_id,'#mac/ultimate'),'ult-art-son-'||a.wk);
      end if;
    exception when others then null; end;
  end loop;
end $function$
;
CREATE OR REPLACE FUNCTION private.ult_art_j(a private.ult_art)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select case when a.team_id is null then null else jsonb_build_object('wk',a.wk,'pid',a.pid,'r',a.r,'base',a.base,'ac',a.ac,'kap',a.kap,'top',a.top,'kim',a.kim,'n',a.n) end $function$
;
CREATE OR REPLACE FUNCTION private.ult_ch_bugun(t integer, pl uuid, gun date)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select private.ult_ch_gonderilen(t,pl,gun)
$function$
;
CREATE OR REPLACE FUNCTION private.ult_ch_gonderilen(t integer, pl uuid, gun date)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select count(*)::int from private.ult_davet x where x.team_id=t and x.a=pl and x.red_at is null and split_part(x.k,'|',5)='' and x.k like 'ch|'||gun::text||'|%'
    and (x.accepted_at is not null or x.created_at>now()-interval '6 hours')
$function$
;
CREATE OR REPLACE FUNCTION private.ult_ch_kabul(t integer, pl uuid, gun date)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select count(*)::int from private.ult_davet x where x.team_id=t and x.b=pl and x.accepted_at is not null and split_part(x.k,'|',5)='' and x.k like 'ch|%' and (x.accepted_at at time zone 'utc')::date=gun
$function$
;
CREATE OR REPLACE FUNCTION private.ult_cm_coz(t integer, p_kind text, p_k text)
 RETURNS private.ult_cm
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r private.ult_cm; n timestamptz:=clock_timestamp(); pa boolean; pb boolean; la boolean; lb boolean; d int; s text; son jsonb;
begin
  select * into r from private.ult_cm where team_id=t and kind=p_kind and k=p_k for update;
  if not found or r.t0 is null or n<r.t0 then return r; end if;
  if coalesce(r.mv,0)>=20 then
    if r.r1 is null and n>=r.t0+interval '55 seconds' then r.r1:=n; end if;
    if r.r2 is null and n>=r.t0+interval '120 seconds' then r.r2:=n; end if;
    if r.r2 is null then
      d:=private.ult20_ileri(r.t0,n);
      if d is not null then
        foreach s in array array['a','b'] loop
          if (s='a' and r.ja is not null and r.sa<n-interval '60 seconds') or (s='b' and r.jb is not null and r.sb<n-interval '60 seconds') then
            select x into son from jsonb_array_elements(r.gi) with ordinality q(x,o) where x->>'s'=s order by o desc limit 1;
            if son is not null and son->>'tip'<>'ai' then r.gi:=r.gi||jsonb_build_array(jsonb_build_object('s',s,'tip','ai','dk',d)); end if;
          end if;
        end loop;
      end if;
    end if;
    update private.ult_cm set r1=r.r1,r2=r.r2,gi=r.gi where team_id=t and kind=p_kind and k=p_k;
    return r;
  end if;
  pa:=r.ja is not null and r.sa>n-interval '12 seconds'; pb:=r.jb is not null and r.sb>n-interval '12 seconds';
  if r.r1 is null and (n>r.t0+interval '240 seconds' or ((pa or pb) and (not pa or r.k1a is not null) and (not pb or r.k1b is not null) and (r.k1a is not null or r.k1b is not null))) then r.r1:=n; end if;
  if r.r1 is not null and r.r2 is null then
    la:=r.c1a is not null or (coalesce(r.mv,0)>=16 and r.ja is not null); lb:=r.c1b is not null or (coalesce(r.mv,0)>=16 and r.jb is not null);
    if (not la and not lb) or n>r.r1+interval '150 seconds'
      or (((la and pa) or (lb and pb)) and (not (la and pa) or r.k2a is not null) and (not (lb and pb) or r.k2b is not null)) then r.r2:=n; end if;
  end if;
  update private.ult_cm set r1=r.r1,r2=r.r2 where team_id=t and kind=p_kind and k=p_k;
  return r;
end $function$
;
CREATE OR REPLACE FUNCTION private.ult_cm_hatirlat()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c private.ult_cfg; lg private.ult_lig; kp private.ult_kupa; w int; t0 timestamptz; ub uuid[]; r int; s int; z record; ps uuid[]; ws timestamptz; sk record;
begin
  for c in select * from private.ult_cfg loop
   begin
    if c.lig_d is not null and c.lig_since is not null then
      select * into lg from private.ult_lig where team_id=c.team_id order by season desc limit 1;
      if lg.season is not null then
        w:=private.ult_wk()-lg.start_wk; ws:=to_timestamp(((lg.start_wk+w)*7-3)*86400.0);
        for r in 0..coalesce((select q.nr from private.ult_lig_tur(lg,0) q),0)-1 loop
          select * into z from private.ult_lig_tur(lg,r);
          continue when z.wk is distinct from w or ws<c.lig_since or (z.yari=1 and c.lig_d2 is null);
          t0:=ws+make_interval(days=>(case when z.yari=1 then c.lig_d2 else c.lig_d end)::int,mins=>c.lig_m::int-180);
          if t0-now()>interval '10 minutes' and t0-now()<=interval '15 minutes' then
            select array_agg(m.user_id) into ub from private.members m where m.team_id=c.team_id and m.status='onayli' and m.player_id=any(lg.players);
            if ub is not null then perform private.push_send(ub,'Lig maçları 15 dakika sonra','Saat '||to_char(t0 at time zone 'Europe/Istanbul','HH24.MI')||' · kararları canlı vermek için gel',private.team_url(c.team_id,'#mac/ultimate/lig'),'ult-cm-lig-'||lg.season||'-'||r); end if;
          end if;
        end loop;
      end if;
    end if;
    if c.kp_d is not null and c.kp_since is not null then
      select * into kp from private.ult_kupa where team_id=c.team_id order by start_at desc limit 1;
      -- ayardan önce başlamış kupa da (2. turdan itibaren) canlı; saatsiz turlar ult_cm_t0'dan null döner
      if kp.id is not null then
        for r in 1..4 loop
          select * into z from private.ult_cm_t0(c.team_id,'kp','kp|'||kp.id||'|'||r||'|0');
          continue when z.t0 is null or not (z.t0-now()>interval '10 minutes' and z.t0-now()<=interval '15 minutes');
          t0:=z.t0; ps:='{}';
          for s in 0..(16>>r)-1 loop
            select * into z from private.ult_cm_t0(c.team_id,'kp','kp|'||kp.id||'|'||r||'|'||s);
            if z.a is not null and z.b is not null and not exists(select 1 from private.ult_events e where e.team_id=c.team_id and e.kind='kp' and e.k='kp|'||kp.id||'|'||r||'|'||s) then ps:=ps||z.a||z.b; end if;
          end loop;
          select array_agg(m.user_id) into ub from private.members m where m.team_id=c.team_id and m.status='onayli' and m.player_id=any(ps);
          if ub is not null then perform private.push_send(ub,'Kupa maçın 15 dakika sonra','Saat '||to_char(t0 at time zone 'Europe/Istanbul','HH24.MI')||' · kararları canlı vermek için gel',private.team_url(c.team_id,'#mac/ultimate/kupa'),'ult-cm-kp-'||kp.id||'-'||r); end if;
        end loop;
      end if;
    end if;
   exception when others then null; end;
  end loop;
  for sk in select * from private.ult_cm x where x.kind='sk' and x.r2 is null and x.t0-now()>interval '10 minutes' and x.t0-now()<=interval '15 minutes' loop
    begin
      select array_agg(m.user_id) into ub from private.members m where m.team_id=sk.team_id and m.status='onayli' and m.player_id in (sk.a,sk.b);
      if ub is not null then perform private.push_send(ub,'Süper Kupa 15 dakika sonra','Saat '||to_char(sk.t0 at time zone 'Europe/Istanbul','HH24.MI')||' · kararları canlı vermek için gel',private.team_url(sk.team_id,'#mac/ultimate'),'ult-cm-'||replace(sk.k,'|','-')); end if;
    exception when others then null; end;
  end loop;
  delete from private.ult_cm where kind in ('ch','hz') and t0 is null and cg<now()-interval '1 day';
  delete from private.ult_nabiz where at<now()-interval '1 day';
end $function$
;
CREATE OR REPLACE FUNCTION private.ult_cm_j(r private.ult_cm, pl uuid, tam boolean)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select jsonb_build_object('ok',true,'now',clock_timestamp(),'kind',r.kind,'k',r.k,'a',r.a,'b',r.b,'t0',r.t0,'cg',r.cg,'mv',r.mv,
    'ja',r.ja is not null,'jb',r.jb is not null,
    'pa',r.ja is not null and r.sa>clock_timestamp()-interval '12 seconds','pb',r.jb is not null and r.sb>clock_timestamp()-interval '12 seconds',
    'k1',jsonb_build_object('a',r.k1a is not null,'b',r.k1b is not null),'k2',jsonb_build_object('a',r.k2a is not null,'b',r.k2b is not null),
    'r1',r.r1,'r2',r.r2,
    'c1',case when r.r1 is not null then jsonb_build_object('a',r.c1a,'b',r.c1b) when pl=r.a then jsonb_build_object('a',r.c1a) when pl=r.b then jsonb_build_object('b',r.c1b) else '{}'::jsonb end,
    'c2',case when r.r2 is not null then jsonb_build_object('a',r.c2a,'b',r.c2b) when pl=r.a then jsonb_build_object('a',r.c2a) when pl=r.b then jsonb_build_object('b',r.c2b) else '{}'::jsonb end)
    || case when coalesce(r.mv,0)>=20 then jsonb_build_object('gi',r.gi,'sn',r.sonuc is not null)
         || case when r.t0 is not null and clock_timestamp()>=r.t0 then jsonb_build_object('tuz',r.tuz) else '{}'::jsonb end else '{}'::jsonb end
    || case when tam then jsonb_build_object('ka',r.ka,'kb',r.kb) else jsonb_build_object('sa',r.ka is not null,'sb',r.kb is not null) end $function$
;
CREATE OR REPLACE FUNCTION private.ult_cm_krj(cm private.ult_cm)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select (case when x.a is null and x.b is null then '{}'::jsonb else jsonb_build_object('kr',jsonb_strip_nulls(jsonb_build_object('a',x.a,'b',x.b))) end)
    || case when coalesce(cm.mv,0)>=20 then jsonb_build_object('m20',jsonb_build_object(
         'a',(case when cm.mv>=21 and cm.ja is not null then '[{"tip":"insan","dk":0}]'::jsonb else '[]'::jsonb end)
             ||(select coalesce(jsonb_agg(q.x-'s' order by q.o),'[]'::jsonb) from jsonb_array_elements(cm.gi) with ordinality q(x,o) where q.x->>'s'='a'),
         'b',(case when cm.mv>=21 and cm.jb is not null then '[{"tip":"insan","dk":0}]'::jsonb else '[]'::jsonb end)
             ||(select coalesce(jsonb_agg(q.x-'s' order by q.o),'[]'::jsonb) from jsonb_array_elements(cm.gi) with ordinality q(x,o) where q.x->>'s'='b')),
         'tuz',cm.tuz,'v',cm.mv,'motor_v',cm.mv)
         || coalesce((select jsonb_object_agg(e.key,e.value) from jsonb_each(cm.sonuc) e where e.key in ('ga','gb','w','pa','pb')),'{}'::jsonb)
         || case when cm.sonuc is not null and not (cm.sonuc ? 'pa') then jsonb_build_object('pa',null,'pb',null) else '{}'::jsonb end
       else '{}'::jsonb end
  from (select private.ult_cm_krs(cm.c1a,cm.c2a,cm.mv) a, private.ult_cm_krs(cm.c1b,cm.c2b,cm.mv) b) x $function$
;
CREATE OR REPLACE FUNCTION private.ult_cm_krs(c1 jsonb, c2 jsonb, mv integer)
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select case when c1 is not null then jsonb_build_array(c1,coalesce(c2,'{}'::jsonb))
    when coalesce(mv,0)>=16 and jsonb_typeof(c2)='object' and (c2 ? 't' or jsonb_typeof(c2->'s')='array') then jsonb_build_array('{"p":1}'::jsonb,c2) end $function$
;
CREATE OR REPLACE FUNCTION private.ult_cm_mesgul(p_t integer, p_pid uuid, p_k text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists(select 1 from private.ult_cm c where c.team_id=p_t and c.k<>p_k and c.t0 is not null
      and c.t0>now()-interval '5 minutes' and c.t0<now()+interval '1 minute'
      and ((c.a=p_pid and c.ja is not null) or (c.b=p_pid and c.jb is not null))
      and not exists(select 1 from private.ult_events e where e.team_id=p_t and e.kind=c.kind and e.k=c.k))
$function$
;
CREATE OR REPLACE FUNCTION private.ult_cm_t0(t integer, p_kind text, p_k text, OUT t0 timestamp with time zone, OUT a uuid, OUT b uuid)
 RETURNS record
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c private.ult_cfg; lg private.ult_lig; kp private.ult_kupa; w int; x uuid; y uuid; ws timestamptz; r int; s int; kc record; wk0 int; e0 timestamptz; b0 timestamptz; eski boolean; tz record;
begin
  select * into c from private.ult_cfg where team_id=t;
  if not found then return; end if;
  if p_kind='lig' then
    if c.lig_d is null or c.lig_since is null then return; end if;
    begin
      select * into lg from private.ult_lig where team_id=t and season=split_part(p_k,'|',1)::int;
      w:=split_part(p_k,'|',2)::int; x:=split_part(p_k,'|',3)::uuid; y:=split_part(p_k,'|',4)::uuid;
    exception when others then return; end;
    select * into tz from private.ult_lig_tur(lg,w);
    if lg.season is null or tz.wk is null or x>=y or not (x=any(lg.players)) or not (y=any(lg.players)) or split_part(p_k,'|',5)<>'' then return; end if;
    if tz.yari=1 and c.lig_d2 is null then return; end if;
    ws:=to_timestamp(((lg.start_wk+tz.wk)*7-3)*86400.0);
    if ws<c.lig_since then return; end if;
    t0:=ws+make_interval(days=>(case when tz.yari=1 then c.lig_d2 else c.lig_d end)::int,mins=>c.lig_m::int-180);
    if w%2=0 then a:=x; b:=y; else a:=y; b:=x; end if;
  elsif p_kind='kp' then
    if c.kp_d is null or c.kp_since is null then return; end if;
    begin
      select * into kp from private.ult_kupa where team_id=t and id=split_part(p_k,'|',2);
      r:=split_part(p_k,'|',3)::int; s:=split_part(p_k,'|',4)::int;
    exception when others then return; end;
    if kp.id is null or r<1 or r>4 or s<0 or s>=(16>>r) or split_part(p_k,'|',5)<>'' then return; end if;
    -- ayardan önce başlamış kupa: 2. turdan itibaren ayardan sonraki ilk kupa akşamından haftada bir tur; final yarı finalle aynı akşam 30 dk sonra
    eski:=kp.start_at<c.kp_since;
    if eski and r<2 then return; end if;
    b0:=case when eski then c.kp_since else kp.start_at end;
    wk0:=floor((extract(epoch from b0)/86400.0+3)/7)::int;
    e0:=to_timestamp((wk0*7-3)*86400.0)+make_interval(days=>c.kp_d::int,mins=>c.kp_m::int-180);
    if e0<b0+interval '1 hour' then e0:=e0+interval '7 days'; end if;
    if eski then t0:=e0+make_interval(days=>7*(least(r,3)-2),mins=>case when r=4 then 30 else 0 end);
    else t0:=e0+make_interval(days=>7*(r-1)); end if;
    select * into kc from private.ult_kp_cift(t,kp.id,kp.players,r,s);
    if kc.ok and kc.a is not null and kc.b is not null then a:=kc.a; b:=kc.b; end if;
  end if;
end $function$
;
CREATE OR REPLACE FUNCTION private.ult_dr_wk()
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$ select to_char(now() at time zone 'Europe/Istanbul','IYYY')||'-'||(to_char(now() at time zone 'Europe/Istanbul','IW')::int)::text $function$
;
CREATE OR REPLACE FUNCTION private.ult_ep(t integer)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select coalesce((select ep from private.ult_meta where team_id=t),1) $function$
;
CREATE OR REPLACE FUNCTION private.ult_k_hafta(t integer, p_k text, OUT w integer, OUT cw integer, OUT wend timestamp with time zone)
 RETURNS record
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare lg private.ult_lig; begin
  select * into lg from private.ult_lig where team_id=t and season=split_part(p_k,'|',1)::int;
  if lg.season is null then w:=null; return; end if;
  w:=split_part(p_k,'|',2)::int;
  -- anahtardaki sayı lig turudur; turun haftası alınır, lig süresinin dışındaki tur geçersizdir
  select z.wk into w from private.ult_lig_tur(lg,w) z;
  if w is null then return; end if;
  cw:=private.ult_wk()-lg.start_wk; wend:=to_timestamp(((lg.start_wk+w+1)*7-3)*86400.0);
end $function$
;
CREATE OR REPLACE FUNCTION private.ult_kp_ay(m integer)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select (array['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'])[m]||' Kupası' $function$
;
CREATE OR REPLACE FUNCTION private.ult_kp_cift(t integer, kid text, ps uuid[], r integer, s integer, OUT a uuid, OUT b uuid, OUT ok boolean)
 RETURNS record
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare x record; y record;
begin
  if r=1 then a:=ps[2*s+1]; b:=ps[2*s+2]; ok:=true; return; end if;
  select * into x from private.ult_kp_kaz(t,kid,ps,r-1,2*s);
  select * into y from private.ult_kp_kaz(t,kid,ps,r-1,2*s+1);
  a:=x.w; b:=y.w; ok:=coalesce(x.ok,false) and coalesce(y.ok,false);
end $function$
;
CREATE OR REPLACE FUNCTION private.ult_kp_kaz(t integer, kid text, ps uuid[], r integer, s integer, OUT w uuid, OUT ok boolean)
 RETURNS record
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; ws text;
begin
  select * into c from private.ult_kp_cift(t,kid,ps,r,s);
  if not c.ok then w:=null; ok:=false; return; end if;
  if c.a is null then w:=c.b; ok:=true; return; end if;
  if c.b is null then w:=c.a; ok:=true; return; end if;
  select e.payload->>'w' into ws from private.ult_events e where e.team_id=t and e.kind='kp' and e.k='kp|'||kid||'|'||r||'|'||s;
  if ws is null then w:=null; ok:=false; else w:=ws::uuid; ok:=true; end if;
end $function$
;
CREATE OR REPLACE FUNCTION private.ult_kp_son(r integer)
 RETURNS interval
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select case r when 1 then interval '72 hours' when 2 then interval '132 hours' when 3 then interval '192 hours' else interval '240 hours' end $function$
;
CREATE OR REPLACE FUNCTION private.ult_lig_sira(t integer, p_season integer)
 RETURNS TABLE(p uuid, sira integer, puan integer, av integer, ag integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with lg as (select * from private.ult_lig where team_id=t and season=p_season),
  m as (
    select (e.payload->>'h')::uuid h, case when split_part(e.k,'|',3)=e.payload->>'h' then split_part(e.k,'|',4) else split_part(e.k,'|',3) end::uuid d,
           (e.payload->>'ga')::int ga, (e.payload->>'gb')::int gb
    from private.ult_events e where e.team_id=t and e.kind='lig' and e.k like p_season||'|%' and e.payload->>'ga' ~ '^\d+$' and e.payload->>'gb' ~ '^\d+$'),
  r as (
    select h p, ga a, gb y from m union all select d, gb, ga from m),
  s as (
    select x.p, x.o, coalesce(sum(case when r.a>r.y then 3 when r.a=r.y then 1 else 0 end),0)::int puan, coalesce(sum(r.a-r.y),0)::int av, coalesce(sum(r.a),0)::int ag
    from lg, unnest(lg.players) with ordinality x(p,o) left join r on r.p=x.p group by x.p, x.o)
  select s.p, (row_number() over (order by s.puan desc, s.av desc, s.ag desc, s.o))::int, s.puan, s.av, s.ag from s
$function$
;
CREATE OR REPLACE FUNCTION private.ult_lig_tur(lg private.ult_lig, r integer, OUT wk integer, OUT yari integer, OUT nr integer)
 RETURNS record
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select case when r is null or r<0 or r>=z.n then null when lg.tur2 is null or r<lg.tur2 then r else lg.tur2+(r-lg.tur2)/2 end,
         case when lg.tur2 is null or r is null or r<lg.tur2 then 0 else (r-lg.tur2)%2 end,
         z.n
  from (select case when lg.tur2 is null then lg.len else lg.tur2+2*(lg.len-lg.tur2) end n) z
$function$
;
CREATE OR REPLACE FUNCTION private.ult_reset(t integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare n int;
begin
  insert into private.ult_state_bak_20261126 select * from private.ult_state where team_id=t;
  insert into private.ult_events_bak_20261126 select * from private.ult_events where team_id=t;
  insert into private.ult_lig_bak_20261126 select * from private.ult_lig where team_id=t;
  delete from private.ult_davet where team_id=t;
  delete from private.ult_events where team_id=t;
  delete from private.ult_lig where team_id=t;
  delete from private.ult_state where team_id=t;
  insert into private.ult_meta(team_id,ep,reset_at) values(t,2,now())
    on conflict(team_id) do update set ep=private.ult_meta.ep+1,reset_at=now() returning ep into n;
  return n;
end $function$
;
CREATE OR REPLACE FUNCTION private.ult_saat(ts timestamp with time zone)
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$ select to_char(ts at time zone 'Europe/Istanbul','HH24:MI') $function$
;
CREATE OR REPLACE FUNCTION private.ult_tag(p_k text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select case when p_k like 'ch|%' then 'ult-'||split_part(p_k,'|',2)||'-'||left(split_part(p_k,'|',3),8)||left(split_part(p_k,'|',4),8)
    when p_k like 'hz|%' then 'ult-hz-'||left(split_part(p_k,'|',2),8)||left(split_part(p_k,'|',3),8)
    when p_k like 'kp|%' then 'ult-'||replace(p_k,'|','-')
    else 'ult-lig-'||replace(p_k,'|','-') end $function$
;
CREATE OR REPLACE FUNCTION private.ult_url(t integer, p_k text)
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select private.team_url(t, case when p_k like 'ch|%' then '#mac/ultimate/ch/'||split_part(p_k,'|',2)||'/'||split_part(p_k,'|',3)||'/'||split_part(p_k,'|',4)
    when p_k like 'hz|%' then '#mac/ultimate/hz' when p_k like 'kp|%' then '#mac/ultimate/kupa' else '#mac/ultimate/lig' end) $function$
;
CREATE OR REPLACE FUNCTION private.ult_wk()
 RETURNS integer
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$ select floor((extract(epoch from now())/86400.0+3)/7)::int $function$
;
CREATE OR REPLACE FUNCTION public.ult_art(p_wk text, p_pid uuid DEFAULT NULL::uuid, p_r integer DEFAULT NULL::integer, p_base integer DEFAULT NULL::integer, p_ac timestamp with time zone DEFAULT NULL::timestamp with time zone, p_kap timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); a private.ult_art; s private.ult_art; on_ private.ult_art;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_wk is null or p_wk !~ '^\d{4}-\d{2}-\d{2}$' then return jsonb_build_object('ok',false,'error','bad'); end if;
  if p_pid is not null and p_ac is not null and p_kap is not null
     and p_kap-p_ac=interval '24 hours' and now()>=p_ac and now()<p_kap
     and p_r between 40 and 99 and p_base between 31 and 99 and p_r-p_base between 0 and 9
     and exists(select 1 from public.players p where p.id=p_pid and p.team_id=t) then
    insert into private.ult_art(team_id,wk,pid,r,base,ac,kap) values(t,p_wk,p_pid,p_r,p_base,p_ac,p_kap) on conflict do nothing;
  end if;
  select * into a from private.ult_art x where x.team_id=t and x.wk=p_wk;
  select * into s from private.ult_art x where x.team_id=t and x.kap<now() and x.kim is not null order by x.kap desc limit 1;
  select * into on_ from private.ult_art x where x.team_id=t and x.wk<p_wk order by x.wk desc limit 1;
  return jsonb_build_object('ok',true,'now',now(),
    'art',private.ult_art_j(a),'son',private.ult_art_j(s),
    'engel',coalesce(on_.kim=pl and on_.kap<now(),false),
    'kaz',coalesce((select jsonb_agg(private.ult_art_j(x)) from (select * from private.ult_art y where y.team_id=t and y.kim=pl and y.kap<now() order by y.kap desc limit 5) x),'[]'::jsonb));
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_art_teklif(p_wk text, p_n integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); a private.ult_art; on_ private.ult_art; bak int; eski uuid; nm text; ub uuid[];
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  select * into a from private.ult_art x where x.team_id=t and x.wk=p_wk for update;
  if not found or now()<a.ac or now()>=a.kap then return jsonb_build_object('ok',false,'error','kapali'); end if;
  if a.pid=pl then return jsonb_build_object('ok',false,'error','kendi'); end if;
  if a.kim=pl then return jsonb_build_object('ok',false,'error','dusuk'); end if;
  select * into on_ from private.ult_art x where x.team_id=t and x.wk<p_wk order by x.wk desc limit 1;
  if on_.kim=pl and on_.kap<now() then return jsonb_build_object('ok',false,'error','ust'); end if;
  if p_n is null or p_n<greatest(400,coalesce(a.top+25,400)) or p_n>100000 then return jsonb_build_object('ok',false,'error','dusuk','art',private.ult_art_j(a)); end if;
  select case when s.data->'ter'->>'bak' ~ '^\d+$' then (s.data->'ter'->>'bak')::int end into bak from private.ult_state s where s.team_id=t and s.player_id=pl;
  if coalesce(bak,0)<p_n then return jsonb_build_object('ok',false,'error','ter'); end if;
  eski:=a.kim;
  -- son 5 dakikadaki teklif süreyi uzatır ama en geç asıl bitişten 5 dakika sonra kesin kapanır
  update private.ult_art x set top=p_n, kim=pl, n=x.n+1,
      kap=least(greatest(x.kap, now()+interval '5 minutes'), x.ac+interval '24 hours 5 minutes')
    where x.team_id=t and x.wk=p_wk returning * into a;
  insert into private.ult_art_tk(team_id,wk,player_id,n) values(t,p_wk,pl,p_n);
  if eski is not null and eski<>pl then
    begin
      select coalesce(nullif(split_part(trim(name),' ',1),''),'Biri') into nm from public.players where id=pl;
      select array_agg(m.user_id) into ub from private.members m where m.team_id=t and m.status='onayli' and m.player_id=eski;
      if ub is not null then perform private.push_send(ub,'Teklifin geçildi',nm||' '||p_n||' Ter verdi · Ter''in sende kaldı',private.team_url(t,'#mac/ultimate'),'ult-art-'||p_wk); end if;
    exception when others then null; end;
  end if;
  return jsonb_build_object('ok',true,'art',private.ult_art_j(a));
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_ayril()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player();
begin
  if auth.uid() is null or pl is null then return jsonb_build_object('ok',false,'error','auth'); end if;
  delete from private.ult_nabiz where team_id=t and player_id=pl;
  return jsonb_build_object('ok',true);
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_ch_doluluk()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player();
begin
  if auth.uid() is null or pl is null or not private.is_member() then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(p) from unnest(private.ult_aktif(t)) p where private.ult_ch_kabul(t,p,(now() at time zone 'utc')::date)>=3),'[]'::jsonb);
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_cm_cagir(p_k text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); d private.ult_davet; r private.ult_cm; hedef uuid; n timestamptz:=now(); hm boolean; kd text:=split_part(coalesce(p_k,''),'|',1);
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_k is null or kd not in ('ch','hz') then return jsonb_build_object('ok',false,'error','bad'); end if;
  select * into d from private.ult_davet where team_id=t and k=p_k;
  if not found or d.red_at is not null or pl not in (d.a,d.b) then return jsonb_build_object('ok',false,'error','yok'); end if;
  if pl=d.a then
    if d.accepted_at is not null or d.created_at<n-(case when kd='hz' then interval '24 hours' else interval '6 hours' end) then return jsonb_build_object('ok',false,'error','yok'); end if;
    hedef:=d.b;
  else
    if d.accepted_at is null or d.kb is null then return jsonb_build_object('ok',false,'error','yok'); end if;
    hedef:=d.a;
  end if;
  if exists(select 1 from private.ult_events e where e.team_id=t and e.kind=kd and e.k=p_k) then return jsonb_build_object('ok',false,'error','oynandi'); end if;
  -- rakibim beni bu maç için zaten çağırıyorsa yeni çağrı açılmaz, onun çağrısı kabul edilir
  if exists(select 1 from private.ult_cm c where c.team_id=t and c.kind=kd and c.k=p_k and c.t0 is null and c.cg>n-interval '75 seconds' and c.cb=pl) then
    return public.ult_cm_kabul(p_k); end if;
  if private.ult_cm_mesgul(t,pl,p_k) then return jsonb_build_object('ok',false,'error','mesgul_ben'); end if;
  select x.mac into hm from private.ult_nabiz x where x.team_id=t and x.player_id=hedef and x.at>n-interval '20 seconds';
  if not found then return jsonb_build_object('ok',false,'error','cevrimdisi'); end if;
  if hm or private.ult_cm_mesgul(t,hedef,p_k) then return jsonb_build_object('ok',false,'error','mesgul'); end if;
  insert into private.ult_cm(team_id,kind,k,a,b,ka,kb,ja,sa,jb,sb,cg,cb)
    values(t,kd,p_k,d.a,d.b,d.ka,d.kb,case when pl=d.a then n end,case when pl=d.a then n end,case when pl=d.b then n end,case when pl=d.b then n end,n,hedef)
    on conflict(team_id,kind,k) do update set cg=n,cb=excluded.cb,ka=excluded.ka,kb=excluded.kb,
      ja=coalesce(private.ult_cm.ja,excluded.ja),sa=coalesce(excluded.sa,private.ult_cm.sa),jb=coalesce(private.ult_cm.jb,excluded.jb),sb=coalesce(excluded.sb,private.ult_cm.sb)
    where private.ult_cm.t0 is null returning * into r;
  if r.k is null then return jsonb_build_object('ok',false,'error','yok'); end if;
  return private.ult_cm_j(r,pl,false);
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_cm_durum(p_kind text, p_k text, p_tam boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); r private.ult_cm;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  update private.ult_cm set sa=case when a=pl and ja is not null then now() else sa end, sb=case when b=pl and jb is not null then now() else sb end
    where team_id=t and kind=p_kind and k=p_k and pl in (a,b);
  r:=private.ult_cm_coz(t,p_kind,p_k);
  if r.k is null then return jsonb_build_object('ok',false,'error','yok'); end if;
  return private.ult_cm_j(r,pl,coalesce(p_tam,false));
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_cm_gir(p_kind text, p_k text, p_ka jsonb, p_kb jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); z record; r private.ult_cm; n timestamptz:=now();
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_kind not in ('lig','kp','ch','sk','hz') or p_k is null or length(p_k)>140 or octet_length(coalesce(p_ka,'{}'::jsonb)::text)>3000 or octet_length(coalesce(p_kb,'{}'::jsonb)::text)>3000 then return jsonb_build_object('ok',false,'error','bad'); end if;
  if exists(select 1 from private.ult_events e where e.team_id=t and e.kind=p_kind and e.k=p_k) or (p_kind='sk' and exists(select 1 from private.ult_ozel o where o.team_id=t and o.k=p_k)) then return jsonb_build_object('ok',false,'error','oynandi'); end if;
  if p_kind in ('lig','kp') then
    select * into z from private.ult_cm_t0(t,p_kind,p_k);
    if z.t0 is null then return jsonb_build_object('ok',false,'error','saatsiz'); end if;
    if z.a is null or n<z.t0-interval '10 minutes' then return jsonb_build_object('ok',false,'error','erken','t0',z.t0); end if;
    insert into private.ult_cm(team_id,kind,k,a,b,t0) values(t,p_kind,p_k,z.a,z.b,z.t0) on conflict do nothing;
  end if;
  select * into r from private.ult_cm where team_id=t and kind=p_kind and k=p_k for update;
  if not found or r.t0 is null then return jsonb_build_object('ok',false,'error','yok'); end if;
  if p_kind='sk' and n<r.t0-interval '10 minutes' then return jsonb_build_object('ok',false,'error','erken','t0',r.t0); end if;
  if p_kind not in ('ch','hz') then
  if p_ka is not null and ((pl=r.a and (r.ka is null or n<r.t0)) or (pl<>r.a and r.ka is null and n>=r.t0)) then r.ka:=p_ka; end if;
  if p_kb is not null and ((pl=r.b and (r.kb is null or n<r.t0)) or (pl<>r.b and r.kb is null and n>=r.t0)) then r.kb:=p_kb; end if;
  end if;
  if pl=r.a then r.ja:=coalesce(r.ja,n); r.sa:=n; elsif pl=r.b then r.jb:=coalesce(r.jb,n); r.sb:=n; end if;
  update private.ult_cm set ka=r.ka,kb=r.kb,ja=r.ja,jb=r.jb,sa=r.sa,sb=r.sb where team_id=t and kind=p_kind and k=p_k;
  r:=private.ult_cm_coz(t,p_kind,p_k);
  return private.ult_cm_j(r,pl,true);
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_cm_girdi(p_kind text, p_k text, p_in jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); r private.ult_cm; n timestamptz:=clock_timestamp(); s text; d int; h int; dg int; tk int; x jsonb; nt int:=0; nd int:=0; L jsonb:='[]'::jsonb;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_in is null or jsonb_typeof(p_in)<>'array' or jsonb_array_length(p_in)<1 or jsonb_array_length(p_in)>2 or octet_length(p_in::text)>300 then return jsonb_build_object('ok',false,'error','bad'); end if;
  select * into r from private.ult_cm where team_id=t and kind=p_kind and k=p_k for update;
  if not found or r.t0 is null or pl not in (r.a,r.b) or n<r.t0 or coalesce(r.mv,0)<20 then return jsonb_build_object('ok',false,'error','yok'); end if;
  s:=case when pl=r.a then 'a' else 'b' end;
  if (s='a' and r.ja is null) or (s='b' and r.jb is null) then return jsonb_build_object('ok',false,'error','yok'); end if;
  d:=private.ult20_ileri(r.t0,n);
  if d is null or r.r2 is not null then return jsonb_build_object('ok',false,'error','bitti'); end if;
  select count(distinct q->>'h'), count(*) filter (where q->>'tip'='deg'), count(*) filter (where q->>'tip'='tak') into h,dg,tk from jsonb_array_elements(r.gi) q where q->>'s'=s and q->>'tip'<>'ai';
  for x in select * from jsonb_array_elements(p_in) loop
    if x->>'tip'='tak' and tk>=3 then return jsonb_build_object('ok',false,'error','hak'); end if;
    if x->>'tip'='deg' and dg>=3 then return jsonb_build_object('ok',false,'error','hak'); end if;
  end loop;
  for x in select * from jsonb_array_elements(p_in) loop
    if x->>'tip'='tak' and nt=0 and x->>'t' in ('dengeli','hucum','savunma','kontra','pres') then
      nt:=1; L:=L||jsonb_build_array(jsonb_build_object('s',s,'tip','tak','t',x->>'t','dk',d,'h',h+1));
    elsif x->>'tip'='deg' and nd=0 and coalesce(x->>'j','') ~ '^[1-6]$' and coalesce(x->>'yd','') ~ '^[0-9]$'
      and not exists(select 1 from jsonb_array_elements(r.gi) y where y->>'s'=s and y->>'tip'='deg' and y->>'yd'=x->>'yd') then
      nd:=1; L:=L||jsonb_build_array(jsonb_build_object('s',s,'tip','deg','j',(x->>'j')::int,'yd',(x->>'yd')::int,'dk',d,'h',h+1));
    else return jsonb_build_object('ok',false,'error','bad'); end if;
  end loop;
  update private.ult_cm set gi=gi||L, sa=case when s='a' then n else sa end, sb=case when s='b' then n else sb end where team_id=t and kind=p_kind and k=p_k;
  r:=private.ult_cm_coz(t,p_kind,p_k);
  return private.ult_cm_j(r,pl,false)||jsonb_build_object('dk',d);
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_cm_gol(p_kind text, p_k text, p_dk integer, p_ga integer, p_gb integer, p_kim text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); r private.ult_cm; n timestamptz:=clock_timestamp(); key text; s text; kime uuid; ub uuid[]; na text; nb text;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_dk is null or p_dk<1 or p_dk>40 or p_ga is null or p_gb is null or p_ga<0 or p_gb<0 or p_ga>30 or p_gb>30 or length(coalesce(p_kim,''))>40 then return jsonb_build_object('ok',false,'error','bad'); end if;
  select * into r from private.ult_cm where team_id=t and kind=p_kind and k=p_k for update;
  if not found or pl not in (r.a,r.b) or coalesce(r.mv,0)<20 or r.t0 is null or n<r.t0 or n>r.t0+interval '135 seconds' then return jsonb_build_object('ok',false,'error','yok'); end if;
  key:=p_dk||':'||p_ga||'-'||p_gb;
  if r.bld ? key then return jsonb_build_object('ok',true,'dup',true); end if;
  update private.ult_cm set bld=bld||to_jsonb(key) where team_id=t and kind=p_kind and k=p_k;
  select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakip') into na from public.players where id=r.a;
  select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakip') into nb from public.players where id=r.b;
  foreach s in array array['a','b'] loop
    kime:=case when s='a' then r.a else r.b end;
    continue when kime=pl;
    continue when (s='a' and r.ja is not null and r.sa>n-interval '12 seconds') or (s='b' and r.jb is not null and r.sb>n-interval '12 seconds');
    begin
      select array_agg(m.user_id) into ub from private.members m join private.push_prefs pp on pp.user_id=m.user_id
        where m.team_id=t and m.status='onayli' and m.player_id=kime and 'ultgol'=any(pp.off);
      if ub is not null then perform private.push_send(ub,'GOL · '||coalesce(nullif(trim(p_kim),''),'Gol'),
        na||' '||p_ga||'–'||p_gb||' '||nb||' · maça dönmek için dokun',private.ult_url(t,p_k),private.ult_tag(p_k)||'-gol'); end if;
    exception when others then null; end;
  end loop;
  return jsonb_build_object('ok',true);
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_cm_iptal(p_k text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player();
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  delete from private.ult_cm where team_id=t and kind in ('ch','hz') and kind=split_part(coalesce(p_k,''),'|',1) and k=p_k and t0 is null and pl in (a,b) and coalesce(cb,b)<>pl;
  return jsonb_build_object('ok',true);
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_cm_iz(p_kind text, p_k text, p_olay text, p_bilgi jsonb DEFAULT NULL::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player();
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_kind is null or p_kind not in ('lig','kp','ch','sk','hz') or p_k is null or length(p_k)>120 or p_olay is null or length(p_olay)>24
     or (p_bilgi is not null and length(p_bilgi::text)>400) then return jsonb_build_object('ok',false,'error','bad'); end if;
  if (select count(*) from private.ult_cm_iz x where x.team_id=t and x.kind=p_kind and x.k=p_k and x.player_id=pl)>=80 then return jsonb_build_object('ok',true,'dolu',true); end if;
  insert into private.ult_cm_iz(team_id,kind,k,player_id,olay,bilgi) values(t,p_kind,p_k,pl,p_olay,p_bilgi);
  if random()<0.02 then delete from private.ult_cm_iz where at<now()-interval '30 days'; end if;
  return jsonb_build_object('ok',true);
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_cm_kabul(p_k text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); d private.ult_davet; r private.ult_cm; n timestamptz:=now(); gor timestamptz; kd text:=split_part(coalesce(p_k,''),'|',1);
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if kd not in ('ch','hz') then return jsonb_build_object('ok',false,'error','bad'); end if;
  select * into d from private.ult_davet where team_id=t and k=p_k;
  if not found or pl not in (d.a,d.b) or d.accepted_at is null or d.kb is null then return jsonb_build_object('ok',false,'error','yok'); end if;
  select * into r from private.ult_cm where team_id=t and kind=kd and k=p_k for update;
  if not found then return jsonb_build_object('ok',false,'error','yok'); end if;
  if r.t0 is not null then return private.ult_cm_j(r,pl,true); end if;
  if coalesce(r.cb,r.b)<>pl then return jsonb_build_object('ok',false,'error','yok'); end if;
  if private.ult_cm_mesgul(t,pl,p_k) then return jsonb_build_object('ok',false,'error','mesgul_ben'); end if;
  if private.ult_cm_mesgul(t,case when pl=r.a then r.b else r.a end,p_k) then
    delete from private.ult_cm where team_id=t and kind=kd and k=p_k; return jsonb_build_object('ok',false,'error','mesgul'); end if;
  gor:=case when pl=r.b then r.sa else r.sb end;
  if r.cg<n-interval '75 seconds' or gor is null or gor<n-interval '12 seconds' or exists(select 1 from private.ult_events e where e.team_id=t and e.kind=kd and e.k=p_k) then
    delete from private.ult_cm where team_id=t and kind=kd and k=p_k; return jsonb_build_object('ok',false,'error','yok'); end if;
  update private.ult_cm set ka=d.ka,kb=d.kb,t0=n+interval '8 seconds',ja=coalesce(ja,n),jb=coalesce(jb,n),sa=case when pl=a then n else sa end,sb=case when pl=b then n else sb end
    where team_id=t and kind=kd and k=p_k returning * into r;
  return private.ult_cm_j(r,pl,true);
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_cm_karar(p_kind text, p_k text, p_n integer, p_c jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); r private.ult_cm; n timestamptz:=now(); c jsonb:=p_c;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if c is not null and (jsonb_typeof(c)<>'object' or octet_length(c::text)>120) then return jsonb_build_object('ok',false,'error','bad'); end if;
  select * into r from private.ult_cm where team_id=t and kind=p_kind and k=p_k for update;
  if not found or r.t0 is null or pl not in (r.a,r.b) or n<r.t0 then return jsonb_build_object('ok',false,'error','yok'); end if;
  if pl=r.a and r.ja is null or pl=r.b and r.jb is null then return jsonb_build_object('ok',false,'error','yok'); end if;
  if p_n=1 and r.r1 is null then
    if pl=r.a and r.k1a is null then update private.ult_cm set k1a=n,c1a=c,sa=n where team_id=t and kind=p_kind and k=p_k;
    elsif pl=r.b and r.k1b is null then update private.ult_cm set k1b=n,c1b=c,sb=n where team_id=t and kind=p_kind and k=p_k; end if;
  elsif p_n=2 and r.r1 is not null and r.r2 is null then
    if pl=r.a and (r.c1a is not null or coalesce(r.mv,0)>=16) and r.k2a is null then update private.ult_cm set k2a=n,c2a=c,sa=n where team_id=t and kind=p_kind and k=p_k;
    elsif pl=r.b and (r.c1b is not null or coalesce(r.mv,0)>=16) and r.k2b is null then update private.ult_cm set k2b=n,c2b=c,sb=n where team_id=t and kind=p_kind and k=p_k; end if;
  end if;
  r:=private.ult_cm_coz(t,p_kind,p_k);
  return private.ult_cm_j(r,pl,false);
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_cm_mv(p_kind text, p_k text, p_mv integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); r private.ult_cm;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_mv is null or p_mv<1 or p_mv>999 then return jsonb_build_object('ok',false,'error','bad'); end if;
  select * into r from private.ult_cm where team_id=t and kind=p_kind and k=p_k for update;
  if not found or pl not in (r.a,r.b) then return jsonb_build_object('ok',false,'error','yok'); end if;
  if r.mv is null or ((r.t0 is null or clock_timestamp()<r.t0-interval '1 second') and p_mv<r.mv) then
    update private.ult_cm set mv=p_mv where team_id=t and kind=p_kind and k=p_k; r.mv:=p_mv;
  end if;
  return jsonb_build_object('ok',true,'mv',r.mv);
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_cm_oto(p_k text, p_h uuid, p_ka jsonb, p_kb jsonb, p_mv integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); d private.ult_davet; onc private.ult_events; r private.ult_cm; ayak text:=split_part(p_k,'|',5); kd text:=split_part(coalesce(p_k,''),'|',1); baz text; x uuid; y uuid; o uuid; ka jsonb; kb jsonb; uygun boolean:=false;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_k is null or kd not in ('ch','hz') or length(p_k)>140 or p_h is null or octet_length(coalesce(p_ka,'{}'::jsonb)::text)>3000 or octet_length(coalesce(p_kb,'{}'::jsonb)::text)>3000 then return jsonb_build_object('ok',false,'error','bad'); end if;
  begin if kd='hz' then x:=split_part(p_k,'|',2)::uuid; y:=split_part(p_k,'|',3)::uuid; ayak:=''; else x:=split_part(p_k,'|',3)::uuid; y:=split_part(p_k,'|',4)::uuid; end if; exception when others then return jsonb_build_object('ok',false,'error','bad'); end;
  if pl not in (x,y) or p_h not in (x,y) or ayak not in ('','2','3') then return jsonb_build_object('ok',false,'error','bad'); end if;
  if exists(select 1 from private.ult_events e where e.team_id=t and e.kind=kd and e.k=p_k) then return jsonb_build_object('ok',false,'error','oynandi'); end if;
  select * into r from private.ult_cm where team_id=t and kind=kd and k=p_k for update;
  if found and r.t0 is not null then r:=private.ult_cm_coz(t,kd,p_k); return private.ult_cm_j(r,pl,true); end if;
  select * into d from private.ult_davet where team_id=t and k=p_k;
  if d.k is not null and d.accepted_at is not null and pl in (d.a,d.b) then uygun:=true; end if;
  if not uygun and ayak<>'' then
    baz:=split_part(p_k,'|',1)||'|'||split_part(p_k,'|',2)||'|'||split_part(p_k,'|',3)||'|'||split_part(p_k,'|',4);
    select * into onc from private.ult_events e where e.team_id=t and e.kind='ch' and e.k=(case when ayak='2' then baz else baz||'|2' end);
    if onc.id is not null and ((d.k is not null and d.red_at is null and d.created_at<now()-interval '6 hours') or (d.k is null and onc.created_at<now()-interval '6 hours')) then uygun:=true; end if;
  end if;
  if not uygun then return jsonb_build_object('ok',false,'error','erken'); end if;
  o:=case when p_h=x then y else x end;
  ka:=case when d.k is not null and d.a=p_h and d.ka is not null then d.ka when d.k is not null and d.b=p_h and d.kb is not null then d.kb else p_ka end;
  kb:=case when d.k is not null and d.a=o and d.ka is not null then d.ka when d.k is not null and d.b=o and d.kb is not null then d.kb else p_kb end;
  if ka is null or kb is null then return jsonb_build_object('ok',false,'error','bad'); end if;
  insert into private.ult_cm(team_id,kind,k,a,b,ka,kb,t0,mv) values(t,kd,p_k,p_h,o,ka,kb,now()-interval '3 minutes',greatest(20,least(coalesce(p_mv,20),99)))
    on conflict(team_id,kind,k) do update set a=excluded.a,b=excluded.b,ka=excluded.ka,kb=excluded.kb,t0=excluded.t0,mv=excluded.mv,cg=null,cb=null where private.ult_cm.t0 is null;
  r:=private.ult_cm_coz(t,kd,p_k);
  return private.ult_cm_j(r,pl,true);
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_cm_red(p_k text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player();
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  delete from private.ult_cm where team_id=t and kind in ('ch','hz') and kind=split_part(coalesce(p_k,''),'|',1) and k=p_k and t0 is null and pl in (a,b) and coalesce(cb,b)=pl;
  return jsonb_build_object('ok',true);
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_cm_sk(p_k text, p_a uuid, p_b uuid, p_t0 timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); c private.ult_cfg; z timestamp; r private.ult_cm;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_k is null or p_k !~ '^sk\|[0-9]{1,4}$' or p_a is null or p_b is null or p_a=p_b or p_t0 is null then return jsonb_build_object('ok',false,'error','bad'); end if;
  select * into c from private.ult_cfg where team_id=t;
  if not found or c.lig_d is null then return jsonb_build_object('ok',false,'error','saatsiz'); end if;
  if exists(select 1 from private.ult_ozel o where o.team_id=t and o.k=p_k) then return jsonb_build_object('ok',false,'error','oynandi'); end if;
  if (select count(*) from public.players p where p.team_id=t and p.id in (p_a,p_b))<>2 then return jsonb_build_object('ok',false,'error','bad'); end if;
  z:=(p_t0+interval '15 minutes') at time zone 'Europe/Istanbul';
  if extract(isodow from z)::int-1<>c.lig_d or extract(hour from z)::int*60+extract(minute from z)::int<>c.lig_m or extract(second from z)<>0
     or p_t0<now()-interval '14 days' or p_t0>now()+interval '14 days' then return jsonb_build_object('ok',false,'error','bad'); end if;
  insert into private.ult_cm(team_id,kind,k,a,b,t0) values(t,'sk',p_k,p_a,p_b,p_t0)
    on conflict(team_id,kind,k) do update set t0=excluded.t0,a=excluded.a,b=excluded.b
    where private.ult_cm.ja is null and private.ult_cm.jb is null and private.ult_cm.ka is null and private.ult_cm.kb is null and private.ult_cm.r1 is null and private.ult_cm.t0>now();
  select * into r from private.ult_cm where team_id=t and kind='sk' and k=p_k;
  return private.ult_cm_j(r,pl,false);
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_cm_sonuc_yaz(p_team integer, p_kind text, p_k text, p_s jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r private.ult_cm;
begin
  if coalesce(auth.role(),'')<>'service_role' then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_s is null or jsonb_typeof(p_s)<>'object' or coalesce(p_s->>'ga','') !~ '^\d{1,2}$' or coalesce(p_s->>'gb','') !~ '^\d{1,2}$' then return jsonb_build_object('ok',false,'error','bad'); end if;
  select * into r from private.ult_cm where team_id=p_team and kind=p_kind and k=p_k for update;
  if not found or coalesce(r.mv,0)<20 or r.r2 is null then return jsonb_build_object('ok',false,'error','erken'); end if;
  if r.sonuc is null then
    if p_s ? 'w' and p_s->>'w' not in (r.a::text,r.b::text) then return jsonb_build_object('ok',false,'error','bad'); end if;
    update private.ult_cm set sonuc=p_s where team_id=p_team and kind=p_kind and k=p_k; r.sonuc:=p_s;
  end if;
  return jsonb_build_object('ok',true,'sonuc',r.sonuc);
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_cm_tek(p_k text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); d private.ult_davet; r private.ult_cm; n timestamptz:=now(); hedef uuid; hm boolean; var_cm boolean; kd text:=split_part(coalesce(p_k,''),'|',1);
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_k is null or kd not in ('ch','hz') then return jsonb_build_object('ok',false,'error','bad'); end if;
  select * into d from private.ult_davet where team_id=t and k=p_k;
  if not found or pl not in (d.a,d.b) or d.accepted_at is null or d.kb is null then return jsonb_build_object('ok',false,'error','yok'); end if;
  if exists(select 1 from private.ult_events e where e.team_id=t and e.kind=kd and e.k=p_k) then return jsonb_build_object('ok',false,'error','oynandi'); end if;
  select * into r from private.ult_cm where team_id=t and kind=kd and k=p_k for update;
  var_cm:=found;
  if var_cm and r.t0 is not null then
    if private.ult_cm_mesgul(t,pl,p_k) then return jsonb_build_object('ok',false,'error','mesgul_ben'); end if;
    update private.ult_cm set ja=case when pl=a then coalesce(ja,n) else ja end,sa=case when pl=a then n else sa end,
      jb=case when pl=b then coalesce(jb,n) else jb end,sb=case when pl=b then n else sb end
      where team_id=t and kind=kd and k=p_k returning * into r;
    r:=private.ult_cm_coz(t,kd,p_k);
    return private.ult_cm_j(r,pl,true); end if;
  hedef:=case when pl=d.a then d.b else d.a end;
  if private.ult_cm_mesgul(t,pl,p_k) then return jsonb_build_object('ok',false,'error','mesgul_ben'); end if;
  select x.mac into hm from private.ult_nabiz x where x.team_id=t and x.player_id=hedef and x.at>n-interval '20 seconds';
  if coalesce(hm,false) or private.ult_cm_mesgul(t,hedef,p_k) then return jsonb_build_object('ok',false,'error','mesgul'); end if;
  if var_cm then
    update private.ult_cm set ka=d.ka,kb=d.kb,t0=n+interval '3 seconds',cg=null,cb=null,
      ja=case when pl=d.a then n end,sa=case when pl=d.a then n end,jb=case when pl=d.b then n end,sb=case when pl=d.b then n end
      where team_id=t and kind=kd and k=p_k returning * into r;
  else
    insert into private.ult_cm(team_id,kind,k,a,b,ka,kb,t0,ja,sa,jb,sb)
      values(t,kd,p_k,d.a,d.b,d.ka,d.kb,n+interval '3 seconds',case when pl=d.a then n end,case when pl=d.a then n end,case when pl=d.b then n end,case when pl=d.b then n end)
      returning * into r;
  end if;
  return private.ult_cm_j(r,pl,true);
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_davet_gonder(p_k text, p_b uuid, p_ka jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); h record; d private.ult_davet; bz private.ult_davet; nm text; ub uuid[]; ch boolean:=p_k like 'ch|%'; gun date; ayak text:=split_part(p_k,'|',5); baz text;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if not exists(select 1 from private.ult_state s where s.team_id=t and s.player_id=pl and s.data->>'ep'=private.ult_ep(t)::text) then return jsonb_build_object('ok',false,'error','surum'); end if;
  if p_k is null or p_b is null or p_b=pl or position(pl::text in p_k)=0 or position(p_b::text in p_k)=0 or octet_length(coalesce(p_ka,'{}'::jsonb)::text)>3000 then return jsonb_build_object('ok',false,'error','bad'); end if;
  if not (p_b=any(private.ult_aktif(t))) then return jsonb_build_object('ok',false,'error','uye'); end if;
  if ch and ayak='' and not (pl=any(private.ult_aktif(t))) then return jsonb_build_object('ok',false,'error','aktif'); end if;
  if ch and ayak<>'' then
    if ayak not in ('2','3') or split_part(p_k,'|',6)<>'' then return jsonb_build_object('ok',false,'error','bad'); end if;
    baz:=split_part(p_k,'|',1)||'|'||split_part(p_k,'|',2)||'|'||split_part(p_k,'|',3)||'|'||split_part(p_k,'|',4);
    select * into bz from private.ult_davet where team_id=t and k=baz;
    if not found or bz.accepted_at is null then return jsonb_build_object('ok',false,'error','bad'); end if;
    if pl<>(case when ayak='2' then bz.b else bz.a end) then return jsonb_build_object('ok',false,'error','sira'); end if;
    if not exists(select 1 from private.ult_events e where e.team_id=t and e.kind='ch' and e.k=(case when ayak='2' then baz else baz||'|2' end)) then return jsonb_build_object('ok',false,'error','erken'); end if;
  elsif ch then
    begin gun:=split_part(p_k,'|',2)::date; exception when others then return jsonb_build_object('ok',false,'error','bad'); end;
    if gun<(now() at time zone 'utc')::date-1 or gun>(now() at time zone 'utc')::date+1 then return jsonb_build_object('ok',false,'error','gun'); end if;
  else
    select * into h from private.ult_k_hafta(t,p_k);
    if h.w is null or h.w<>h.cw then return jsonb_build_object('ok',false,'error','hafta'); end if;
  end if;
  if exists(select 1 from private.ult_events e where e.team_id=t and e.kind=(case when ch then 'ch' else 'lig' end) and e.k=p_k) then return jsonb_build_object('ok',false,'error','oynandi'); end if;
  select * into d from private.ult_davet where team_id=t and k=p_k;
  -- reddedilmiş ya da süresi dolmuş (kabul edilmemiş) meydan okuma o günün hakkını yakmaz: eskisi silinir, yenisi gönderilir
  if found and ch and ayak='' and d.accepted_at is null and (d.red_at is not null or d.created_at<=now()-interval '6 hours') then
    delete from private.ult_cm c where c.team_id=t and c.kind='ch' and c.k=p_k;
    delete from private.ult_davet x where x.team_id=t and x.k=p_k;
    found:=false;
  end if;
  if found then return jsonb_build_object('ok',true,'dup',true,'dv',to_jsonb(d)); end if;
  if ch and ayak='' and private.ult_ch_bugun(t,pl,gun)>=3 then return jsonb_build_object('ok',false,'error','limit'); end if;
  -- rakibin bugünkü kabul hakkı dolduysa ona yeni meydan okuma gönderilemez
  if ch and ayak='' and private.ult_ch_kabul(t,p_b,(now() at time zone 'utc')::date)>=3 then return jsonb_build_object('ok',false,'error','dolu'); end if;
  insert into private.ult_davet(team_id,k,season,a,b,ka) values(t,p_k,case when ch then 0 else split_part(p_k,'|',1)::int end,pl,p_b,p_ka) returning * into d;
  begin
    select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakibin') into nm from public.players where id=pl;
    select array_agg(user_id) into ub from private.members where team_id=t and status='onayli' and player_id=p_b;
    if ub is not null then
      perform private.push_send(ub,
        case when ch and ayak='2' then 'Rövanş daveti' when ch and ayak='3' then 'Serinin 3. maçı' when ch then 'Sana meydan okundu' else 'Lig maçı daveti' end,
        nm||case when ch and ayak='2' then ' seni rövanşa çağırdı' when ch and ayak='3' then ' seni 3. maça çağırdı' when ch then ' seni 3 maçlık seriye çağırdı' else ' seni bu haftanın lig maçına çağırdı' end
          ||' · son saat '||private.ult_saat(d.created_at+(case when ch then interval '6 hours' else interval '24 hours' end)),
        private.ult_url(t,p_k),private.ult_tag(p_k));
    end if;
  exception when others then null; end;
  return jsonb_build_object('ok',true,'dv',to_jsonb(d));
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_davet_kabul(p_k text, p_kb jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); d private.ult_davet; nm text; ua uuid[]; baz boolean:=p_k like 'ch|%' and split_part(p_k,'|',5)='';
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if octet_length(coalesce(p_kb,'{}'::jsonb)::text)>3000 then return jsonb_build_object('ok',false,'error','bad'); end if;
  select * into d from private.ult_davet where team_id=t and k=p_k for update;
  if not found or d.b<>pl then return jsonb_build_object('ok',false,'error','yok'); end if;
  if d.accepted_at is not null then return jsonb_build_object('ok',true,'dup',true,'dv',to_jsonb(d)); end if;
  if d.red_at is not null then return jsonb_build_object('ok',false,'error','red'); end if;
  if p_k like 'ch|%' and d.created_at<now()-interval '6 hours' then return jsonb_build_object('ok',false,'error','sure'); end if;
  if baz and private.ult_ch_kabul(t,pl,(now() at time zone 'utc')::date)>=3 then return jsonb_build_object('ok',false,'error','limit'); end if;
  update private.ult_davet set kb=p_kb,accepted_at=now() where team_id=t and k=p_k returning * into d;
  begin
    select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakibin') into nm from public.players where id=pl;
    select array_agg(user_id) into ua from private.members where team_id=t and status='onayli' and player_id=d.a;
    if ua is not null then perform private.push_send(ua,case when p_k like 'ch|%' then 'Davetin kabul edildi' else 'Lig davetin kabul edildi' end,
      nm||' kabul etti, maç başladı · izlemek için dokun',private.ult_url(t,p_k),private.ult_tag(p_k)); end if;
  exception when others then null; end;
  return jsonb_build_object('ok',true,'dv',to_jsonb(d));
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_davet_red(p_k text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); d private.ult_davet; nm text; ua uuid[];
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_k not like 'ch|%' or split_part(p_k,'|',5)<>'' then return jsonb_build_object('ok',false,'error','bad'); end if;
  select * into d from private.ult_davet where team_id=t and k=p_k for update;
  if not found or d.b<>pl then return jsonb_build_object('ok',false,'error','yok'); end if;
  if d.accepted_at is not null or d.red_at is not null then return jsonb_build_object('ok',true,'dup',true,'dv',to_jsonb(d)); end if;
  update private.ult_davet set red_at=now() where team_id=t and k=p_k returning * into d;
  begin
    select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakibin') into nm from public.players where id=pl;
    select array_agg(user_id) into ua from private.members where team_id=t and status='onayli' and player_id=d.a;
    if ua is not null then perform private.push_send(ua,'Meydan okuma reddedildi',nm||' kabul etmedi · davet hakkın geri geldi',private.ult_url(t,p_k),private.ult_tag(p_k)); end if;
  exception when others then null; end;
  return jsonb_build_object('ok',true,'dv',to_jsonb(d));
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_dr()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); w text:=private.ult_dr_wk(); r private.ult_draft;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  select * into r from private.ult_draft where team_id=t and player_id=pl and wk=w;
  return jsonb_build_object('ok',true,'wk',w,
    'tz',substr(md5((select s.v from private.ult_sir s where s.k='dr')||'|'||t||'|'||w||'|'||pl),1,10),
    'me',case when r.player_id is null then null else jsonb_build_object('pick',r.pick,'ms',r.ms,'bas',r.bas) end,
    'o',coalesce((select jsonb_agg(jsonb_build_object('p',d.player_id,'pick',d.pick) order by d.created_at) from private.ult_draft d where d.team_id=t and d.wk=w and d.player_id<>pl),'[]'::jsonb));
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_dr_basla(p_opp uuid, p_n integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); w text:=private.ult_dr_wk(); r private.ult_draft;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_n is null or p_n<0 or p_n>3 then return jsonb_build_object('ok',false,'error','bad'); end if;
  select * into r from private.ult_draft where team_id=t and player_id=pl and wk=w for update;
  if r.player_id is null then return jsonb_build_object('ok',false,'error','yok'); end if;
  if jsonb_array_length(r.ms)>p_n then return jsonb_build_object('ok',true,'dup',true,'ms',r.ms); end if;
  if jsonb_array_length(r.ms)<>p_n then return jsonb_build_object('ok',false,'error','sira','ms',r.ms); end if;
  if r.bas is not null and (r.bas->>'n')::int=p_n then return jsonb_build_object('ok',true,'yeni',false,'bas',r.bas,'ms',r.ms); end if;
  if p_opp is not null and (p_opp=pl or not exists(select 1 from private.ult_draft d where d.team_id=t and d.wk=w and d.player_id=p_opp)
     or exists(select 1 from jsonb_array_elements(r.ms) m where m->>'opp'=p_opp::text)) then return jsonb_build_object('ok',false,'error','rakip','ms',r.ms); end if;
  update private.ult_draft set bas=jsonb_build_object('n',p_n,'opp',p_opp,'at',now()),updated_at=now() where team_id=t and player_id=pl and wk=w returning * into r;
  return jsonb_build_object('ok',true,'yeni',true,'bas',r.bas,'ms',r.ms);
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_dr_cm(p_n integer, p_opp uuid, p_ka jsonb, p_kb jsonb, p_mv integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); w text:=private.ult_dr_wk(); r private.ult_draft; c private.ult_cm; kk text; n timestamptz:=now(); ids text[]; pk text[];
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_n is null or p_n<0 or p_n>3 or p_ka is null or p_kb is null or octet_length(p_ka::text)>3000 or octet_length(p_kb::text)>3000 then return jsonb_build_object('ok',false,'error','bad'); end if;
  select * into r from private.ult_draft where team_id=t and player_id=pl and wk=w for update;
  if r.player_id is null then return jsonb_build_object('ok',false,'error','yok'); end if;
  if jsonb_array_length(r.ms)>p_n then return jsonb_build_object('ok',true,'dup',true,'ms',r.ms); end if;
  if jsonb_array_length(r.ms)>=4 then return jsonb_build_object('ok',false,'error','dolu','ms',r.ms); end if;
  if jsonb_array_length(r.ms)<>p_n then return jsonb_build_object('ok',false,'error','sira','ms',r.ms); end if;
  kk:='dr|'||w||'|'||pl||'|'||p_n;
  select * into c from private.ult_cm where team_id=t and kind='dr' and k=kk for update;
  if found and c.t0 is not null then c:=private.ult_cm_coz(t,'dr',kk); return private.ult_cm_j(c,pl,true)||jsonb_build_object('yeni',false); end if;
  if p_opp is not null and (p_opp=pl or not exists(select 1 from private.ult_draft d where d.team_id=t and d.wk=w and d.player_id=p_opp)
     or exists(select 1 from jsonb_array_elements(r.ms) m where m->>'opp'=p_opp::text)) then return jsonb_build_object('ok',false,'error','rakip','ms',r.ms); end if;
  -- kadro Draft seçimiyle aynı olmalı
  select array_agg(x->>'id' order by x->>'id') into ids from jsonb_array_elements(coalesce(p_ka->'c','[]'::jsonb)) x where x->>'id' is not null;
  select array_agg(x order by x) into pk from jsonb_array_elements_text(r.pick) x;
  if ids is distinct from pk then return jsonb_build_object('ok',false,'error','kadro'); end if;
  insert into private.ult_cm(team_id,kind,k,a,b,ka,kb,t0,ja,sa,mv) values(t,'dr',kk,pl,coalesce(p_opp,pl),p_ka,p_kb,n+interval '3 seconds',n,n,greatest(20,least(coalesce(p_mv,20),99)))
    on conflict(team_id,kind,k) do update set ka=excluded.ka,kb=excluded.kb,t0=excluded.t0,ja=excluded.ja,sa=excluded.sa,mv=excluded.mv,b=excluded.b where private.ult_cm.t0 is null
    returning * into c;
  update private.ult_draft set bas=jsonb_build_object('n',p_n,'opp',p_opp,'at',n,'k',kk),updated_at=n where team_id=t and player_id=pl and wk=w;
  return private.ult_cm_j(c,pl,true)||jsonb_build_object('yeni',true);
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_dr_kur(p_pick jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); w text:=private.ult_dr_wk(); r private.ult_draft;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_pick is null or jsonb_typeof(p_pick)<>'array' or jsonb_array_length(p_pick)<>7 or octet_length(p_pick::text)>1500
     or exists(select 1 from jsonb_array_elements(p_pick) e where jsonb_typeof(e)<>'string')
     or (select count(distinct e) from jsonb_array_elements_text(p_pick) e)<>7 then return jsonb_build_object('ok',false,'error','bad'); end if;
  insert into private.ult_draft(team_id,player_id,wk,pick) values(t,pl,w,p_pick) on conflict do nothing;
  select * into r from private.ult_draft where team_id=t and player_id=pl and wk=w;
  return jsonb_build_object('ok',true,'wk',w,'pick',r.pick,'ms',r.ms);
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_dr_mac(p_opp uuid, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); w text:=private.ult_dr_wk(); r private.ult_draft; ga int; gb int; c private.ult_cm;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_payload is null or jsonb_typeof(p_payload)<>'object' or octet_length(p_payload::text)>600
     or coalesce(p_payload->>'ga','') !~ '^\d{1,2}$' or coalesce(p_payload->>'gb','') !~ '^\d{1,2}$' or coalesce(p_payload->>'n','') !~ '^[0-3]$' then return jsonb_build_object('ok',false,'error','bad'); end if;
  if coalesce(case when p_payload->>'v' ~ '^\d+$' then (p_payload->>'v')::int end,1)<2 then return jsonb_build_object('ok',false,'error','guncelle'); end if;
  ga:=(p_payload->>'ga')::int; gb:=(p_payload->>'gb')::int;
  select * into c from private.ult_cm x where x.team_id=t and x.kind='dr' and x.k='dr|'||w||'|'||pl||'|'||(p_payload->>'n');
  if c.k is not null then
    if c.sonuc is null then return jsonb_build_object('ok',false,'error','erken'); end if;
    ga:=(c.sonuc->>'ga')::int; gb:=(c.sonuc->>'gb')::int;
    if c.b<>pl then p_opp:=c.b; else p_opp:=null; end if;
  elsif coalesce(case when p_payload->>'v' ~ '^\d+$' then (p_payload->>'v')::int end,1)>=20 then
    return jsonb_build_object('ok',false,'error','sunucu');
  end if;
  select * into r from private.ult_draft where team_id=t and player_id=pl and wk=w for update;
  if r.player_id is null then return jsonb_build_object('ok',false,'error','yok'); end if;
  -- aynı maç ikinci kez gelirse (başka cihaz, tekrar deneme) ilk sonuç geçerli
  if jsonb_array_length(r.ms)>(p_payload->>'n')::int then return jsonb_build_object('ok',true,'dup',true,'ms',r.ms); end if;
  if jsonb_array_length(r.ms)>=4 then return jsonb_build_object('ok',false,'error','dolu','ms',r.ms); end if;
  if jsonb_array_length(r.ms)<>(p_payload->>'n')::int then return jsonb_build_object('ok',false,'error','sira','ms',r.ms); end if;
  if p_opp is not null and (p_opp=pl or not exists(select 1 from private.ult_draft d where d.team_id=t and d.wk=w and d.player_id=p_opp)
     or exists(select 1 from jsonb_array_elements(r.ms) m where m->>'opp'=p_opp::text)) then return jsonb_build_object('ok',false,'error','rakip','ms',r.ms); end if;
  update private.ult_draft set ms=ms||jsonb_build_array(jsonb_build_object('opp',p_opp,'ga',ga,'gb',gb,'v',(p_payload->>'v')::int,'at',now())), updated_at=now(), bas=null
    where team_id=t and player_id=pl and wk=w returning * into r;
  return jsonb_build_object('ok',true,'ms',r.ms);
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_duyur(p_pid uuid, p_lv text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); nm text; kim text; ub uuid[];
begin
  if auth.uid() is null or pl is null or not private.is_member() or p_lv<>'ikon' then return jsonb_build_object('ok',false); end if;
  if (select count(*) from private.ult_duyuru where team_id=t and player_id=pl and at>now()-interval '24 hours')>=2 then return jsonb_build_object('ok',false,'error','limit'); end if;
  if not exists(select 1 from public.players where id=p_pid and team_id=t) then return jsonb_build_object('ok',false); end if;
  insert into private.ult_duyuru(team_id,player_id) values(t,pl);
  select coalesce(nullif(split_part(trim(name),' ',1),''),'Biri') into nm from public.players where id=pl;
  select trim(name) into kim from public.players where id=p_pid;
  select array_agg(m.user_id) into ub from private.members m where m.team_id=t and m.status='onayli' and m.player_id=any(private.ult_aktif(t)) and m.player_id<>pl;
  begin
    if ub is not null then perform private.push_send(ub,'İkon kart açıldı!',nm||' paketten '||kim||' İkon kartını çıkardı ✨',private.team_url(t,'#mac/ultimate'),'ult-ikon-'||pl::text||'-'||extract(epoch from now())::bigint); end if;
  exception when others then null; end;
  return jsonb_build_object('ok',true);
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_event(p_kind text, p_b uuid, p_k text, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); ex private.ult_events; onc private.ult_events; nid bigint; h record; d private.ult_davet; ub uuid[]; ayak text:=split_part(p_k,'|',5); baz text; kim uuid; nm text; kp private.ult_kupa; kc record; cm private.ult_cm; kr int; ks int; wn text;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if not exists(select 1 from private.ult_state s where s.team_id=t and s.player_id=pl and s.data->>'ep'=private.ult_ep(t)::text) then return jsonb_build_object('ok',false,'error','surum'); end if;
  if p_kind not in ('ch','lig','hz','kp') or p_k is null or octet_length(coalesce(p_payload,'{}'::jsonb)::text)>6000 or length(p_k)>140 then return jsonb_build_object('ok',false,'error','bad'); end if;
  -- eski maç motoruyla hesaplanan sonuç kabul edilmez: uygulama güncellenir
  if coalesce(case when p_payload->>'v' ~ '^\d+$' then (p_payload->>'v')::int end,1)<2 then return jsonb_build_object('ok',false,'error','guncelle'); end if;
  if (p_kind='hz') <> (p_k like 'hz|%') or (p_kind='kp') <> (p_k like 'kp|%') then return jsonb_build_object('ok',false,'error','bad'); end if;
  if p_b is not null and not exists(select 1 from public.players p where p.id=p_b and p.team_id=t) then return jsonb_build_object('ok',false,'error','player'); end if;
  select * into ex from private.ult_events e where e.team_id=t and e.kind=p_kind and e.k=p_k;
  if found then return jsonb_build_object('ok',true,'dup',true,'ev',jsonb_build_object('id',ex.id,'a',ex.a,'b',ex.b,'k',ex.k,'p',ex.payload)); end if;
  select * into d from private.ult_davet where team_id=t and k=p_k;
  select * into cm from private.ult_cm x where x.team_id=t and x.kind=p_kind and x.k=p_k and x.t0 is not null;
  if cm.k is null and p_kind in ('lig','kp') and (select z.t0 from private.ult_cm_t0(t,p_kind,p_k) z) is not null then return jsonb_build_object('ok',false,'error','erken'); end if;
  if cm.k is not null then
    if cm.r2 is null or cm.ka is null or cm.kb is null or (coalesce(cm.mv,0)>=20 and cm.sonuc is null) then return jsonb_build_object('ok',false,'error','erken'); end if;
    p_payload:=(coalesce(p_payload,'{}'::jsonb)-'kr'-'ht')||jsonb_build_object('ka',cm.ka,'kb',cm.kb,'h',cm.a,'cm',1)
      ||private.ult_cm_krj(cm);
    if cm.sonuc is not null then
      p_payload:=p_payload||jsonb_strip_nulls(jsonb_build_object('ga',cm.sonuc->'ga','gb',cm.sonuc->'gb','w',cm.sonuc->'w','pa',cm.sonuc->'pa','pb',cm.sonuc->'pb'));
    end if;
  end if;
  -- Motor 20 ve sonrası: Meydan, lig ve kupa skoru yalnız sunucuda hesaplanır (maç kaydı olmadan yazılamaz)
  if cm.k is null and p_kind in ('ch','lig','kp','hz') and coalesce(case when p_payload->>'v' ~ '^\d+$' then (p_payload->>'v')::int end,1)>=20 then
    return jsonb_build_object('ok',false,'error','sunucu'); end if;
  if p_kind='kp' then
    select * into kp from private.ult_kupa where team_id=t and id=split_part(p_k,'|',2);
    begin kr:=split_part(p_k,'|',3)::int; ks:=split_part(p_k,'|',4)::int; exception when others then return jsonb_build_object('ok',false,'error','bad'); end;
    if kp.id is null or kr<1 or kr>4 or ks<0 or ks>=(16>>kr) or split_part(p_k,'|',5)<>'' then return jsonb_build_object('ok',false,'error','bad'); end if;
    select * into kc from private.ult_kp_cift(t,kp.id,kp.players,kr,ks);
    if not kc.ok or kc.a is null or kc.b is null then return jsonb_build_object('ok',false,'error','erken'); end if;
    if coalesce(p_payload->>'w','') not in (kc.a::text,kc.b::text) or coalesce(p_payload->>'h','') not in (kc.a::text,kc.b::text) then return jsonb_build_object('ok',false,'error','bad'); end if;
    if not (cm.k is not null or (d.k is not null and d.accepted_at is not null and pl in (d.a,d.b)) or (d.k is not null and d.created_at<now()-interval '24 hours') or now()>kp.start_at+private.ult_kp_son(kr)) then return jsonb_build_object('ok',false,'error','erken'); end if;
  elsif p_kind='lig' then
    select * into h from private.ult_k_hafta(t,p_k);
    if h.w is null then return jsonb_build_object('ok',false,'error','bad'); end if;
    if not (cm.k is not null or h.w<h.cw or (d.k is not null and (d.accepted_at is not null or d.created_at<now()-interval '24 hours'))) then return jsonb_build_object('ok',false,'error','erken'); end if;
  elsif p_kind='ch' and ayak<>'' then
    if ayak not in ('2','3') or pl::text not in (split_part(p_k,'|',3),split_part(p_k,'|',4)) then return jsonb_build_object('ok',false,'error','bad'); end if;
    baz:=split_part(p_k,'|',1)||'|'||split_part(p_k,'|',2)||'|'||split_part(p_k,'|',3)||'|'||split_part(p_k,'|',4);
    select * into onc from private.ult_events e where e.team_id=t and e.kind='ch' and e.k=(case when ayak='2' then baz else baz||'|2' end);
    if onc.id is null then return jsonb_build_object('ok',false,'error','erken'); end if;
    if not ((d.k is not null and (d.accepted_at is not null or d.created_at<now()-interval '6 hours')) or (d.k is null and onc.created_at<now()-interval '6 hours')) then return jsonb_build_object('ok',false,'error','erken'); end if;
  else
    if d.k is null or pl not in (d.a,d.b) or d.accepted_at is null then return jsonb_build_object('ok',false,'error','erken'); end if;
  end if;
  insert into private.ult_events(team_id,kind,a,b,k,payload) values(t,p_kind,case when cm.k is not null then cm.a else pl end,case when cm.k is not null then cm.b else p_b end,p_k,coalesce(p_payload,'{}'::jsonb))
    on conflict do nothing returning id into nid;
  if nid is null then
    select * into ex from private.ult_events e where e.team_id=t and e.kind=p_kind and e.k=p_k;
    return jsonb_build_object('ok',true,'dup',true,'ev',jsonb_build_object('id',ex.id,'a',ex.a,'b',ex.b,'k',ex.k,'p',ex.payload));
  end if;
  -- karşı tarafa bildirim: skor yazılmaz, maçı izlerken sonuç bozulmasın
  if cm.k is null and ((d.k is not null and p_kind in ('lig','kp')) or (p_kind='ch' and ayak<>'') or p_kind='hz') then
    begin
      kim:=(case when p_kind='ch' then (case when split_part(p_k,'|',3)=pl::text then split_part(p_k,'|',4) else split_part(p_k,'|',3) end)::uuid when d.a=pl then d.b else d.a end);
      if kim<>pl then
        select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakibin') into nm from public.players where id=pl;
        select array_agg(user_id) into ub from private.members where team_id=t and status='onayli' and player_id=kim;
        if ub is not null then perform private.push_send(ub,case when p_kind='hz' then 'Hazırlık maçın başladı' when p_kind='kp' then 'Kupa maçın başladı' when p_kind='ch' then (case when ayak='3' then 'Serinin 3. maçı başladı' else 'Rövanş başladı' end) else 'Lig maçın başladı' end,
          nm||' maçı başlattı · izlemek için dokun',private.ult_url(t,p_k),private.ult_tag(p_k)); end if;
      end if;
    exception when others then null; end;
  end if;
  -- kupa finali: herkese duyuru
  if p_kind='kp' and kr=4 then
    begin
      select coalesce(nullif(split_part(trim(name),' ',1),''),'Biri') into wn from public.players where id=(p_payload->>'w')::uuid;
      select array_agg(m.user_id) into ub from private.members m where m.team_id=t and m.status='onayli';
      if ub is not null then perform private.push_send(ub,private.ult_kp_ay(split_part(kp.id,'-',2)::int)||' bitti',wn||' kupayı kazandı · tur ağacını görmek için dokun',private.team_url(t,'#mac/ultimate/kupa'),'ult-kp-'||kp.id||'-son'); end if;
    exception when others then null; end;
  end if;
  return jsonb_build_object('ok',true,'id',nid);
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_get()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); r private.ult_state; lg private.ult_lig; kp private.ult_kupa;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  select * into r from private.ult_state where team_id=t and player_id=pl;
  select * into lg from private.ult_lig where team_id=t order by season desc limit 1;
  select * into kp from private.ult_kupa where team_id=t order by start_at desc limit 1;
  return jsonb_build_object('ok',true,'wk',private.ult_wk(),'ep',private.ult_ep(t),'now',now(),'cfg',(select to_jsonb(c)-'team_id'-'updated_by' from private.ult_cfg c where c.team_id=t),
    'me',coalesce(r.data,'{}'::jsonb),'upd',r.updated_at,
    'uye',to_jsonb(private.ult_aktif(t)),
    'pubs',coalesce((select jsonb_agg(jsonb_build_object('p',s.player_id,'pub',s.pub)) from private.ult_state s where s.team_id=t and s.player_id<>pl),'[]'::jsonb),
    'lig',case when lg.season is null then null else jsonb_build_object('season',lg.season,'start',lg.start_wk,'len',lg.len,'sz',lg.sz,'tur2',lg.tur2,'players',to_jsonb(lg.players)) end,
    'kupa',case when kp.id is null then null else jsonb_build_object('id',kp.id,'start',kp.start_at,'players',to_jsonb(kp.players)) end,
    'dv',coalesce((select jsonb_agg(case when exists(select 1 from private.ult_events e where e.team_id=t and e.k=d.k) then to_jsonb(d)-'ka'-'kb' else to_jsonb(d) end) from private.ult_davet d where d.team_id=t and (
        (d.k not like 'ch|%' and d.k not like 'hz|%' and d.k not like 'kp|%' and lg.season is not null and d.season=lg.season)
        or (d.k like 'ch|%' and (d.a=pl or d.b=pl) and d.created_at>now()-interval '6 days')
        or (d.k like 'hz|%' and (d.a=pl or d.b=pl) and d.created_at>now()-interval '2 days')
        or (kp.id is not null and d.k like 'kp|'||kp.id||'|%'))),'[]'::jsonb),
    'ev',coalesce((select jsonb_agg(jsonb_build_object('id',e.id,'kind',e.kind,'a',e.a,'b',e.b,'k',e.k,
          'p',case when e.k like 'ch|%|3' or e.created_at>now()-(case when e.kind in ('ch','hz','kp') then interval '24 hours' else interval '8 days' end) then e.payload else (e.payload-'ka'-'kb')||jsonb_build_object('ar',1) end,
          'at',e.created_at) order by e.id) from (
        select * from private.ult_events e where e.team_id=t and (
          (e.kind='lig' and lg.season is not null and e.k like lg.season||'|%')
          or (e.kind='ch' and (e.a=pl or e.b=pl or e.k like '%'||pl::text||'%') and e.created_at>now()-interval '7 days')
          or (e.kind='hz' and (e.a=pl or e.b=pl) and e.created_at>now()-interval '2 days')
          or (e.kind='kp' and kp.id is not null and e.k like 'kp|'||kp.id||'|%'))
        order by e.id desc limit 400) e),'[]'::jsonb));
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_hz_gonder(p_b uuid, p_ka jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); d private.ult_davet; nm text; ub uuid[]; k text;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if not exists(select 1 from private.ult_state s where s.team_id=t and s.player_id=pl and s.data->>'ep'=private.ult_ep(t)::text) then return jsonb_build_object('ok',false,'error','surum'); end if;
  if p_b is null or p_b=pl or octet_length(coalesce(p_ka,'{}'::jsonb)::text)>3000 then return jsonb_build_object('ok',false,'error','bad'); end if;
  if not (p_b=any(private.ult_aktif(t))) then return jsonb_build_object('ok',false,'error','uye'); end if;
  if not (pl=any(private.ult_aktif(t))) then return jsonb_build_object('ok',false,'error','aktif'); end if;
  select * into d from private.ult_davet x where x.team_id=t and x.k like 'hz|%' and x.a=pl and x.accepted_at is null and x.red_at is null and x.created_at>now()-interval '24 hours' limit 1;
  if found then return jsonb_build_object('ok',false,'error','bekleyen','dv',to_jsonb(d)); end if;
  k:='hz|'||pl::text||'|'||p_b::text||'|'||floor(extract(epoch from clock_timestamp())*1000)::bigint::text;
  insert into private.ult_davet(team_id,k,season,a,b,ka) values(t,k,0,pl,p_b,p_ka) returning * into d;
  begin
    select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakibin') into nm from public.players where id=pl;
    select array_agg(user_id) into ub from private.members where team_id=t and status='onayli' and player_id=p_b;
    if ub is not null then perform private.push_send(ub,'Hazırlık maçı daveti',nm||' seni hazırlık maçına çağırdı · puansız',private.ult_url(t,k),private.ult_tag(k)); end if;
  exception when others then null; end;
  return jsonb_build_object('ok',true,'dv',to_jsonb(d));
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_hz_iptal(p_k text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); d private.ult_davet;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_k is null or p_k not like 'hz|%' then return jsonb_build_object('ok',false,'error','bad'); end if;
  select * into d from private.ult_davet where team_id=t and k=p_k for update;
  if not found then return jsonb_build_object('ok',true,'dup',true); end if;
  if d.a<>pl then return jsonb_build_object('ok',false,'error','yok'); end if;
  if d.accepted_at is not null then return jsonb_build_object('ok',false,'error','kabul'); end if;
  delete from private.ult_davet where team_id=t and k=p_k;
  return jsonb_build_object('ok',true);
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_hz_kabul(p_k text, p_kb jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); d private.ult_davet;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_k is null or p_k not like 'hz|%' or octet_length(coalesce(p_kb,'{}'::jsonb)::text)>3000 then return jsonb_build_object('ok',false,'error','bad'); end if;
  select * into d from private.ult_davet where team_id=t and k=p_k for update;
  if not found or d.b<>pl then return jsonb_build_object('ok',false,'error','yok'); end if;
  if d.accepted_at is not null then return jsonb_build_object('ok',true,'dup',true,'dv',to_jsonb(d)); end if;
  if d.red_at is not null then return jsonb_build_object('ok',false,'error','red'); end if;
  if d.created_at<now()-interval '24 hours' then return jsonb_build_object('ok',false,'error','sure'); end if;
  update private.ult_davet set kb=p_kb,accepted_at=now() where team_id=t and k=p_k returning * into d;
  return jsonb_build_object('ok',true,'dv',to_jsonb(d));
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_hz_red(p_k text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); d private.ult_davet; nm text; ua uuid[];
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_k is null or p_k not like 'hz|%' then return jsonb_build_object('ok',false,'error','bad'); end if;
  select * into d from private.ult_davet where team_id=t and k=p_k for update;
  if not found or d.b<>pl then return jsonb_build_object('ok',false,'error','yok'); end if;
  if d.accepted_at is not null or d.red_at is not null then return jsonb_build_object('ok',true,'dup',true,'dv',to_jsonb(d)); end if;
  update private.ult_davet set red_at=now() where team_id=t and k=p_k returning * into d;
  begin
    select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakibin') into nm from public.players where id=pl;
    select array_agg(user_id) into ua from private.members where team_id=t and status='onayli' and player_id=d.a;
    if ua is not null then perform private.push_send(ua,'Hazırlık daveti reddedildi',nm||' şu an oynamak istemedi · başkasını davet edebilirsin',private.ult_url(t,p_k),private.ult_tag(p_k)); end if;
  exception when others then null; end;
  return jsonb_build_object('ok',true,'dv',to_jsonb(d));
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_imza()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with t as (select private.cur_team() t, private.my_player() pl)
  select case when auth.uid() is null or (select pl from t) is null then jsonb_build_object('ok',false) else jsonb_build_object('ok',true,
    'ep',private.ult_ep((select t from t)),
    'ev',(select coalesce(max(e.id),0) from private.ult_events e, t where e.team_id=t.t and (e.kind in ('lig','kp') or e.a=t.pl or e.b=t.pl or e.k like '%'||t.pl::text||'%')),
    'dv',(select coalesce(max(greatest(d.created_at,coalesce(d.accepted_at,d.created_at),coalesce(d.red_at,d.created_at)))::text,'') from private.ult_davet d, t where d.team_id=t.t and (d.a=t.pl or d.b=t.pl or (d.k not like 'ch|%' and d.k not like 'hz|%'))),
    'n',(select count(*) from private.ult_davet d, t where d.team_id=t.t and (d.a=t.pl or d.b=t.pl or (d.k not like 'ch|%' and d.k not like 'hz|%'))),
    'lg',(select coalesce(max(season),0) from private.ult_lig l, t where l.team_id=t.t),
    'kp',(select count(*) from private.ult_kupa k, t where k.team_id=t.t),
    'up',(select s.updated_at::text from private.ult_state s, t where s.team_id=t.t and s.player_id=t.pl)) end
$function$
;
CREATE OR REPLACE FUNCTION public.ult_kesif(p_pid uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player();
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_pid is null or not exists(select 1 from public.players p where p.id=p_pid and p.team_id=t) then return jsonb_build_object('ok',false,'error','player'); end if;
  return jsonb_build_object('ok',true,'p',p_pid,'l',coalesce((select jsonb_agg(jsonb_build_object('t',x.tk,'f',x.fm,'gf',x.gf,'ga',x.ga,'at',x.at,'k',x.kind,'kt',x.kt) order by x.at desc) from (
    select e.kind, e.created_at at,
      case when y.ev then e.payload->'ka'->>'t' else e.payload->'kb'->>'t' end tk,
      case when y.ev then e.payload->'ka'->>'f' else e.payload->'kb'->>'f' end fm,
      case when y.ev then (e.payload->>'ga')::int else (e.payload->>'gb')::int end gf,
      case when y.ev then (e.payload->>'gb')::int else (e.payload->>'ga')::int end ga,
      (select coalesce(jsonb_agg(z->>'t'),'[]'::jsonb) from jsonb_array_elements(
         case when jsonb_typeof(e.payload->'kr'->(case when y.ev then 'a' else 'b' end))='array' then e.payload->'kr'->(case when y.ev then 'a' else 'b' end) else '[]'::jsonb end) z
       where jsonb_typeof(z)='object' and z->>'t' in ('dengeli','hucum','savunma','kontra','pres')) kt
    from private.ult_events e
    cross join lateral (select coalesce(e.payload->>'h',e.a::text)=p_pid::text ev) y
    where e.team_id=t and e.kind in ('ch','lig','kp') and (e.a=p_pid or e.b=p_pid) and e.payload ? 'ka' and e.payload ? 'kb'
      and e.payload->>'ga' ~ '^\d{1,2}$' and e.payload->>'gb' ~ '^\d{1,2}$'
    order by e.created_at desc limit 10) x),'[]'::jsonb));
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_kp_gonder(p_k text, p_ka jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); kid text:=split_part(p_k,'|',2); r int; s int; kk private.ult_kupa; c record; op uuid; d private.ult_davet; nm text; ub uuid[];
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if not exists(select 1 from private.ult_state x where x.team_id=t and x.player_id=pl and x.data->>'ep'=private.ult_ep(t)::text) then return jsonb_build_object('ok',false,'error','surum'); end if;
  if p_k not like 'kp|%' or split_part(p_k,'|',5)<>'' or octet_length(coalesce(p_ka,'{}'::jsonb)::text)>3000 then return jsonb_build_object('ok',false,'error','bad'); end if;
  begin r:=split_part(p_k,'|',3)::int; s:=split_part(p_k,'|',4)::int; exception when others then return jsonb_build_object('ok',false,'error','bad'); end;
  select * into kk from private.ult_kupa x where x.team_id=t and x.id=kid;
  if not found or r<1 or r>4 or s<0 or s>=(16>>r) then return jsonb_build_object('ok',false,'error','bad'); end if;
  if now()>kk.start_at+private.ult_kp_son(r) then return jsonb_build_object('ok',false,'error','sure'); end if;
  select * into c from private.ult_kp_cift(t,kid,kk.players,r,s);
  if not c.ok or c.a is null or c.b is null or pl not in (c.a,c.b) then return jsonb_build_object('ok',false,'error','eslesme'); end if;
  if exists(select 1 from private.ult_events e where e.team_id=t and e.kind='kp' and e.k=p_k) then return jsonb_build_object('ok',false,'error','oynandi'); end if;
  select * into d from private.ult_davet x where x.team_id=t and x.k=p_k;
  if found then return jsonb_build_object('ok',true,'dup',true,'dv',to_jsonb(d)); end if;
  op:=case when c.a=pl then c.b else c.a end;
  insert into private.ult_davet(team_id,k,season,a,b,ka) values(t,p_k,0,pl,op,p_ka) returning * into d;
  begin
    select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakibin') into nm from public.players where id=pl;
    select array_agg(user_id) into ub from private.members where team_id=t and status='onayli' and player_id=op;
    if ub is not null then perform private.push_send(ub,'Kupa maçı daveti',nm||' seni '||(array['Son 16','çeyrek final','yarı final','final'])[r]||' maçına çağırdı · son saat '||private.ult_saat(least(d.created_at+interval '24 hours',kk.start_at+private.ult_kp_son(r))),private.ult_url(t,p_k),private.ult_tag(p_k)); end if;
  exception when others then null; end;
  return jsonb_build_object('ok',true,'dv',to_jsonb(d));
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_kp_kabul(p_k text, p_kb jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); d private.ult_davet;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_k is null or p_k not like 'kp|%' or octet_length(coalesce(p_kb,'{}'::jsonb)::text)>3000 then return jsonb_build_object('ok',false,'error','bad'); end if;
  select * into d from private.ult_davet where team_id=t and k=p_k for update;
  if not found or d.b<>pl then return jsonb_build_object('ok',false,'error','yok'); end if;
  if d.accepted_at is not null then return jsonb_build_object('ok',true,'dup',true,'dv',to_jsonb(d)); end if;
  if d.created_at<now()-interval '24 hours' then return jsonb_build_object('ok',false,'error','sure'); end if;
  update private.ult_davet set kb=p_kb,accepted_at=now() where team_id=t and k=p_k returning * into d;
  return jsonb_build_object('ok',true,'dv',to_jsonb(d));
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_kp_kur()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); yerel timestamp:=now() at time zone 'Europe/Istanbul'; ay date:=date_trunc('month',yerel)::date; pzt timestamp; kid text; k private.ult_kupa; ps uuid[]; i int; ub uuid[]; op uuid; nm text; ad text;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  pzt:=(ay+((8-extract(isodow from ay)::int)%7))::timestamp+time '10:00';
  kid:=to_char(ay,'YYYY-MM');
  perform pg_advisory_xact_lock(hashtext('ult_kupa'||t));
  select * into k from private.ult_kupa where team_id=t and id=kid;
  if found then return jsonb_build_object('ok',true,'kupa',jsonb_build_object('id',k.id,'start',k.start_at,'players',to_jsonb(k.players))); end if;
  if yerel<pzt then return jsonb_build_object('ok',false,'error','erken','at',pzt); end if;
  if exists(select 1 from private.ult_kupa x where x.team_id=t and x.start_at>now()-interval '240 hours') then return jsonb_build_object('ok',false,'error','suruyor'); end if;
  if exists(select 1 from private.ult_kupa x join private.ult_cfg c on c.team_id=x.team_id where x.team_id=t and c.kp_since is not null and x.start_at>=c.kp_since and x.start_at>now()-interval '45 days'
      and not exists(select 1 from private.ult_events e where e.team_id=t and e.kind='kp' and e.k='kp|'||x.id||'|4|0')
      and now()<(select z.t0 from private.ult_cm_t0(t,'kp','kp|'||x.id||'|4|0') z)+interval '1 hour') then return jsonb_build_object('ok',false,'error','suruyor'); end if;
  ps:=private.ult_aktif(t);
  if coalesce(array_length(ps,1),0)<4 then return jsonb_build_object('ok',false,'error','az'); end if;
  select array_agg(x order by random()) into ps from (select unnest(ps) x union all select null::uuid from generate_series(1,greatest(0,16-array_length(ps,1)))) q;
  ps:=ps[1:16];
  insert into private.ult_kupa(team_id,id,start_at,players) values(t,kid,now(),ps) returning * into k;
  ad:=private.ult_kp_ay(extract(month from ay)::int);
  begin
    for i in 1..16 loop
      continue when ps[i] is null;
      op:=ps[case when i%2=1 then i+1 else i-1 end];
      select array_agg(user_id) into ub from private.members where team_id=t and status='onayli' and player_id=ps[i];
      if ub is null then continue; end if;
      if op is null then nm:='İlk turu maçsız geçtin, çeyrek finaldesin';
      else select 'İlk rakibin '||coalesce(nullif(split_part(trim(name),' ',1),''),'belli')||(case when exists(select 1 from private.ult_cfg c where c.team_id=t and c.kp_since is not null) then ' · maç saati uygulamada' else ' · 3 gün içinde oyna' end) into nm from public.players where id=op; end if;
      perform private.push_send(ub,ad||' başladı',nm,private.team_url(t,'#mac/ultimate/kupa'),'ult-kp-'||kid);
    end loop;
  exception when others then null; end;
  return jsonb_build_object('ok',true,'yeni',true,'kupa',jsonb_build_object('id',k.id,'start',k.start_at,'players',to_jsonb(k.players)));
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_lig_start(p_len integer DEFAULT NULL::integer, p_sz integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); lg private.ult_lig; w int:=private.ult_wk(); ps uuid[];
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  perform pg_advisory_xact_lock(hashtext('ult_lig'||t));
  select * into lg from private.ult_lig where team_id=t order by season desc limit 1;
  if lg.season is not null and lg.start_wk+lg.len>w then return jsonb_build_object('ok',true,'season',lg.season,'start',lg.start_wk,'len',lg.len,'sz',lg.sz,'players',to_jsonb(lg.players)); end if;
  if lg.season is not null and (p_sz is null or (lg.sz is not null and p_sz<=lg.sz)) then return jsonb_build_object('ok',true,'bekle',true,'season',lg.season,'start',lg.start_wk,'len',lg.len,'sz',lg.sz,'players',to_jsonb(lg.players)); end if;
  ps:=private.ult_aktif(t);
  if ps is null or coalesce(array_length(ps,1),0)<2 then return jsonb_build_object('ok',false,'error','az'); end if;
  insert into private.ult_lig(team_id,season,start_wk,players,len,sz,tur2) values(t,coalesce(lg.season,0)+1,w,ps,greatest(1,least(8,coalesce(p_len,8))),p_sz,0) returning * into lg;
  return jsonb_build_object('ok',true,'season',lg.season,'start',lg.start_wk,'len',lg.len,'sz',lg.sz,'players',to_jsonb(lg.players));
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_meydan()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player();
  c0 timestamptz:=date_trunc('week', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul'; c1 timestamptz;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  c1:=c0-interval '7 days';
  -- 23 gün: iki hafta önceki Meydan Kralı haftası hafta sonuna kadar eksiksiz gelsin (geç kalan ödül kontrolü)
  return jsonb_build_object('ok',true,'now',now(),
    'ev',coalesce((select jsonb_agg(jsonb_build_object('k',e.k,'a',e.a,'b',e.b,'at',e.created_at,
        'h',e.payload->>'h','ga',(e.payload->>'ga')::int,'gb',(e.payload->>'gb')::int,
        'hs',(e.payload->'ka'->'x'->>'s')::numeric,'os',(e.payload->'kb'->'x'->>'s')::numeric,
        'hk',(e.payload->'ka'->'c'->0->>'r')::int,'ok',(e.payload->'kb'->'c'->0->>'r')::int,
        'hp',coalesce((e.payload->'ka')::text like '%"penalti"%',false),'op',coalesce((e.payload->'kb')::text like '%"penalti"%',false)) order by e.id)
      from private.ult_events e where e.team_id=t and e.kind='ch' and e.created_at>now()-interval '23 days'),'[]'::jsonb),
    'dv',coalesce((select jsonb_object_agg(d.k,d.a) from private.ult_davet d where d.team_id=t and d.k like 'ch|%' and d.accepted_at is not null and d.created_at>now()-interval '24 days' and split_part(d.k,'|',5)=''),'{}'::jsonb),
    'ez',coalesce((select jsonb_agg(jsonb_build_object('x',q.x,'y',q.y,'n',q.n,'wx',q.wx,'wy',q.wy,'n0',q.n0,'wx0',q.wx0,'wy0',q.wy0,'n1',q.n1,'wx1',q.wx1,'wy1',q.wy1))
      from (select x,y,count(*) n,count(*) filter(where gx>gy) wx,count(*) filter(where gy>gx) wy,
          count(*) filter(where at<c0) n0,count(*) filter(where at<c0 and gx>gy) wx0,count(*) filter(where at<c0 and gy>gx) wy0,
          count(*) filter(where at<c1) n1,count(*) filter(where at<c1 and gx>gy) wx1,count(*) filter(where at<c1 and gy>gx) wy1
        from (select least(h,w) x, greatest(h,w) y, case when h<w then ga else gb end gx, case when h<w then gb else ga end gy, at
          from (select case when coalesce(e.payload->>'h',e.a::text)=e.a::text then e.a else e.b end h,
                       case when coalesce(e.payload->>'h',e.a::text)=e.a::text then e.b else e.a end w,
                       (e.payload->>'ga')::int ga,(e.payload->>'gb')::int gb,e.created_at at
                from private.ult_events e where e.team_id=t and e.kind in ('ch','lig') and e.a is not null and e.b is not null and e.a<>e.b
                  and e.payload->>'ga' ~ '^\d{1,2}$' and e.payload->>'gb' ~ '^\d{1,2}$') z) p group by x,y) q),'[]'::jsonb),
    'ezs',coalesce((select jsonb_agg(jsonb_build_object('o',s.o,'gf',s.gf,'ga',s.ga,'at',s.at) order by s.at desc)
      from (select case when e.a=pl then e.b else e.a end o,
          case when coalesce(e.payload->>'h',e.a::text)=pl::text then (e.payload->>'ga')::int else (e.payload->>'gb')::int end gf,
          case when coalesce(e.payload->>'h',e.a::text)=pl::text then (e.payload->>'gb')::int else (e.payload->>'ga')::int end ga, e.created_at at
        from private.ult_events e where e.team_id=t and e.kind in ('ch','lig') and (e.a=pl or e.b=pl) and e.a is not null and e.b is not null and e.a<>e.b
          and e.payload->>'ga' ~ '^\d{1,2}$' and e.payload->>'gb' ~ '^\d{1,2}$' order by e.created_at desc limit 80) s),'[]'::jsonb));
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_nabiz(p_mac boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player();
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  insert into private.ult_nabiz(team_id,player_id,at,mac) values(t,pl,now(),coalesce(p_mac,false))
    on conflict(team_id,player_id) do update set at=now(),mac=excluded.mac;
  return jsonb_build_object('ok',true,'now',now(),
    'on',coalesce((select jsonb_agg(x.player_id) from private.ult_nabiz x where x.team_id=t and x.player_id<>pl and x.at>now()-interval '20 seconds'),'[]'::jsonb),
    'mc',coalesce((select jsonb_agg(x.player_id) from private.ult_nabiz x where x.team_id=t and x.player_id<>pl and x.mac and x.at>now()-interval '20 seconds'),'[]'::jsonb),
    'ak',coalesce((select jsonb_agg(jsonb_build_object('kind',c.kind,'k',c.k,'t0',c.t0)) from private.ult_cm c
      where c.team_id=t and pl in (c.a,c.b) and c.t0 is not null and c.t0<now() and c.t0>now()-interval '9 minutes'
        and not exists(select 1 from private.ult_events e where e.team_id=t and e.kind=c.kind and e.k=c.k)),'[]'::jsonb),
    'cg',coalesce((select jsonb_agg(jsonb_build_object('kind',c.kind,'k',c.k,'a',case when c.b=pl then c.a else c.b end,'cg',c.cg,'t',c.a=pl)) from private.ult_cm c
      where c.team_id=t and c.kind in ('ch','hz') and coalesce(c.cb,c.b)=pl and pl in (c.a,c.b) and c.t0 is null and c.cg>now()-interval '60 seconds'
        and (case when c.b=pl then c.sa else c.sb end)>now()-interval '12 seconds'),'[]'::jsonb));
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_onur()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player();
begin
  if auth.uid() is null or pl is null or not private.is_member() then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('k',o.k,'p',o.p,'b',o.bilgi,'at',o.created_at) order by o.created_at) from private.ult_onur o where o.team_id=t),'[]'::jsonb);
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_onur_srv(p_team integer, p_k text, p_p uuid, p_bilgi jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o private.ult_onur;
begin
  if p_team is null or p_k is null or p_k !~ '^mk\|\d{4}-\d{1,2}$' or p_p is null or octet_length(coalesce(p_bilgi,'{}'::jsonb)::text)>600 then return jsonb_build_object('ok',false,'error','bad'); end if;
  if not exists(select 1 from public.players p where p.id=p_p and p.team_id=p_team) then return jsonb_build_object('ok',false,'error','player'); end if;
  insert into private.ult_onur(team_id,k,p,bilgi) values(p_team,p_k,p_p,jsonb_strip_nulls(coalesce(p_bilgi,'{}'::jsonb))) on conflict do nothing;
  select * into o from private.ult_onur where team_id=p_team and k=p_k;
  return jsonb_build_object('ok',true,'p',o.p);
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_onur_yaz(p_k text, p_p uuid, p_bilgi jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); lg private.ult_lig; sn int; w1 uuid; w2 uuid; kid text; fe private.ult_events;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_k is null or length(p_k)>80 or p_k !~ '^(mk|lig|kp|sk)\|' or p_p is null or octet_length(coalesce(p_bilgi,'{}'::jsonb)::text)>600 then return jsonb_build_object('ok',false,'error','bad'); end if;
  if not exists(select 1 from public.players p where p.id=p_p and p.team_id=t) then return jsonb_build_object('ok',false,'error','player'); end if;
  if exists(select 1 from private.ult_onur o where o.team_id=t and o.k=p_k) then return jsonb_build_object('ok',true,'dup',true); end if;
  if p_k ~ '^mk\|' then return jsonb_build_object('ok',false,'error','sunucu'); end if;
  if p_k ~ '^lig\|s\d+$' then
    sn:=substring(p_k from 6)::int;
    select * into lg from private.ult_lig where team_id=t and season=sn;
    if lg.season is null then return jsonb_build_object('ok',false,'error','bad'); end if;
    if private.ult_wk()-lg.start_wk<lg.len then return jsonb_build_object('ok',false,'error','erken'); end if;
    select q.p into w1 from private.ult_lig_sira(t,sn) q where q.sira=1;
    select q.p into w2 from private.ult_lig_sira(t,sn) q where q.sira=2;
    if w1 is null then return jsonb_build_object('ok',false,'error','bad'); end if;
    p_p:=w1; p_bilgi:=coalesce(p_bilgi,'{}'::jsonb)||jsonb_build_object('iki',w2);
  elsif p_k ~ '^kp\|' then
    kid:=substring(p_k from 4);
    select * into fe from private.ult_events e where e.team_id=t and e.kind='kp' and e.k='kp|'||kid||'|4|0';
    if fe.id is null or coalesce(fe.payload->>'w','')!~'^[0-9a-f-]{36}$' then return jsonb_build_object('ok',false,'error','erken'); end if;
    p_p:=(fe.payload->>'w')::uuid;
  end if;
  insert into private.ult_onur(team_id,k,p,bilgi) values(t,p_k,p_p,coalesce(p_bilgi,'{}'::jsonb)) on conflict do nothing;
  return jsonb_build_object('ok',true,'p',p_p);
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_ozel()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player();
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  return jsonb_build_object('ok',true,'l',coalesce((select jsonb_agg(jsonb_build_object('k',x.k,'at',x.created_at,
      'p',case when x.rn<=2 then x.payload else x.payload-'ka'-'kb' end) order by x.created_at desc)
    from (select o.*, row_number() over(partition by split_part(o.k,'|',1) order by o.created_at desc) rn from private.ult_ozel o where o.team_id=t) x where x.rn<=8),'[]'::jsonb));
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_ozel_yaz(p_k text, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); r private.ult_ozel; cm private.ult_cm;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_k is null or length(p_k)>60 or p_k !~ '^(rv\|[0-9a-f-]{36}|sk\|[0-9]{1,4})$' or p_payload is null or jsonb_typeof(p_payload)<>'object' or octet_length(p_payload::text)>7000
     or coalesce(p_payload->>'ga','') !~ '^\d{1,2}$' or coalesce(p_payload->>'gb','') !~ '^\d{1,2}$' then return jsonb_build_object('ok',false,'error','bad'); end if;
  if coalesce(case when p_payload->>'v' ~ '^\d+$' then (p_payload->>'v')::int end,1)<2 then return jsonb_build_object('ok',false,'error','guncelle'); end if;
  if p_k like 'rv|%' and not exists(select 1 from public.matches m where m.id=split_part(p_k,'|',2)::uuid and m.team_id=t and m.finished_at is not null) then return jsonb_build_object('ok',false,'error','mac'); end if;
  if p_k like 'sk|%' and (coalesce(p_payload->>'h','')='' or coalesce(p_payload->>'w','')='' or coalesce(p_payload->>'aw','')=''
     or not exists(select 1 from public.players p where p.team_id=t and p.id::text=p_payload->>'h')
     or not exists(select 1 from public.players p where p.team_id=t and p.id::text=p_payload->>'aw')
     or p_payload->>'w' not in (p_payload->>'h',p_payload->>'aw')) then return jsonb_build_object('ok',false,'error','bad'); end if;
  if p_k like 'sk|%' and not exists(select 1 from private.ult_ozel o where o.team_id=t and o.k=p_k) then
    select * into cm from private.ult_cm x where x.team_id=t and x.kind='sk' and x.k=p_k;
    if cm.k is null and exists(select 1 from private.ult_cfg c where c.team_id=t and c.lig_d is not null) then return jsonb_build_object('ok',false,'error','erken'); end if;
    if cm.k is not null then
      if cm.r2 is null or cm.ka is null or cm.kb is null or (coalesce(cm.mv,0)>=20 and cm.sonuc is null) then return jsonb_build_object('ok',false,'error','erken'); end if;
      if p_payload->>'w' not in (cm.a::text,cm.b::text) then return jsonb_build_object('ok',false,'error','bad'); end if;
      p_payload:=(p_payload-'kr'-'oto')||jsonb_build_object('ka',cm.ka,'kb',cm.kb,'h',cm.a,'aw',cm.b,'cm',1)
        ||private.ult_cm_krj(cm);
    end if;
  end if;
  insert into private.ult_ozel(team_id,k,payload,created_by) values(t,p_k,p_payload,pl) on conflict do nothing;
  select * into r from private.ult_ozel where team_id=t and k=p_k;
  return jsonb_build_object('ok',true,'k',r.k,'p',r.payload,'at',r.created_at);
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_saat_ayar(p_lig_d integer, p_lig_m integer, p_kp_d integer, p_kp_m integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); c private.ult_cfg;
begin
  if auth.uid() is null or pl is null or not private.is_admin() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if (p_lig_d is null) <> (p_lig_m is null) or (p_kp_d is null) <> (p_kp_m is null) then return jsonb_build_object('ok',false,'error','bad'); end if;
  if p_lig_d is not null and (p_lig_d<0 or p_lig_d>6 or p_lig_m<1080 or p_lig_m>1410 or p_lig_m%5<>0) then return jsonb_build_object('ok',false,'error','bad'); end if;
  if p_kp_d is not null and (p_kp_d<0 or p_kp_d>6 or p_kp_m<1080 or p_kp_m>1410 or p_kp_m%5<>0) then return jsonb_build_object('ok',false,'error','bad'); end if;
  if p_lig_d is not null and p_kp_d is not null and p_lig_d=p_kp_d then return jsonb_build_object('ok',false,'error','ayni'); end if;
  insert into private.ult_cfg(team_id) values(t) on conflict do nothing;
  select * into c from private.ult_cfg where team_id=t for update;
  update private.ult_cfg set lig_d=p_lig_d,lig_m=p_lig_m,lig_since=case when p_lig_d is null then null else coalesce(c.lig_since,now()) end,
    kp_d=p_kp_d,kp_m=p_kp_m,kp_since=case when p_kp_d is null then null else coalesce(c.kp_since,now()) end,updated_by=pl,updated_at=now() where team_id=t returning * into c;
  return jsonb_build_object('ok',true,'cfg',to_jsonb(c)-'team_id'-'updated_by');
end $function$
;
CREATE OR REPLACE FUNCTION public.ult_save(p_data jsonb, p_pub jsonb, p_upd timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); cur timestamptz; nw timestamptz:=clock_timestamp(); ep int;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_data is null or jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>300000 or octet_length(coalesce(p_pub,'{}'::jsonb)::text)>20000 then return jsonb_build_object('ok',false,'error','size'); end if;
  ep:=private.ult_ep(t);
  -- geçiş: dönem 1'de eski (v4) sürüm dönem bilgisi göndermeden kaydedebilir
  if p_data->>'ep' is null and ep=1 and p_data->>'v'='4' then p_data:=p_data||jsonb_build_object('ep',1); end if;
  if coalesce(p_data->>'ep','')<>ep::text then return jsonb_build_object('ok',false,'error','surum','ep',ep); end if;
  select updated_at into cur from private.ult_state where team_id=t and player_id=pl for update;
  if cur is not null and p_upd is not null and cur>p_upd then
    return jsonb_build_object('ok',false,'error','conflict','me',(select data from private.ult_state where team_id=t and player_id=pl),'upd',cur);
  end if;
  insert into private.ult_state(team_id,player_id,data,pub,updated_at) values(t,pl,p_data,coalesce(p_pub,'{}'::jsonb),nw)
    on conflict(team_id,player_id) do update set data=excluded.data,pub=excluded.pub,updated_at=excluded.updated_at;
  return jsonb_build_object('ok',true,'upd',nw);
end $function$
;

-- 7) Yetkiler (canlıdaki işlev yetkileriyle aynı; tablo ve sayaçlarda sahibin dışında yetki yok)
revoke all on function private.ult_art_hatirlat() from public;
revoke all on function private.ult_cm_coz(integer,text,text) from public;
revoke all on function private.ult_cm_hatirlat() from public;
revoke all on function private.ult_cm_j(private.ult_cm,uuid,boolean) from public;
revoke all on function private.ult_cm_mesgul(integer,uuid,text) from public;
revoke all on function private.ult_cm_t0(integer,text,text) from public;
revoke all on function private.ult_reset(integer) from public;
revoke all on function public.ult_art(text,uuid,integer,integer,timestamp with time zone,timestamp with time zone) from public;
grant execute on function public.ult_art(text,uuid,integer,integer,timestamp with time zone,timestamp with time zone) to authenticated;
grant execute on function public.ult_art(text,uuid,integer,integer,timestamp with time zone,timestamp with time zone) to service_role;
revoke all on function public.ult_art_teklif(text,integer) from public;
grant execute on function public.ult_art_teklif(text,integer) to authenticated;
grant execute on function public.ult_art_teklif(text,integer) to service_role;
revoke all on function public.ult_ayril() from public;
grant execute on function public.ult_ayril() to authenticated;
grant execute on function public.ult_ayril() to service_role;
revoke all on function public.ult_ch_doluluk() from public;
grant execute on function public.ult_ch_doluluk() to authenticated;
grant execute on function public.ult_ch_doluluk() to service_role;
revoke all on function public.ult_cm_cagir(text) from public;
grant execute on function public.ult_cm_cagir(text) to authenticated;
grant execute on function public.ult_cm_cagir(text) to service_role;
revoke all on function public.ult_cm_durum(text,text,boolean) from public;
grant execute on function public.ult_cm_durum(text,text,boolean) to authenticated;
grant execute on function public.ult_cm_durum(text,text,boolean) to service_role;
revoke all on function public.ult_cm_gir(text,text,jsonb,jsonb) from public;
grant execute on function public.ult_cm_gir(text,text,jsonb,jsonb) to authenticated;
grant execute on function public.ult_cm_gir(text,text,jsonb,jsonb) to service_role;
revoke all on function public.ult_cm_girdi(text,text,jsonb) from public;
grant execute on function public.ult_cm_girdi(text,text,jsonb) to authenticated;
grant execute on function public.ult_cm_girdi(text,text,jsonb) to service_role;
revoke all on function public.ult_cm_gol(text,text,integer,integer,integer,text) from public;
grant execute on function public.ult_cm_gol(text,text,integer,integer,integer,text) to authenticated;
grant execute on function public.ult_cm_gol(text,text,integer,integer,integer,text) to service_role;
revoke all on function public.ult_cm_iptal(text) from public;
grant execute on function public.ult_cm_iptal(text) to authenticated;
grant execute on function public.ult_cm_iptal(text) to service_role;
revoke all on function public.ult_cm_iz(text,text,text,jsonb) from public;
grant execute on function public.ult_cm_iz(text,text,text,jsonb) to authenticated;
grant execute on function public.ult_cm_iz(text,text,text,jsonb) to service_role;
revoke all on function public.ult_cm_kabul(text) from public;
grant execute on function public.ult_cm_kabul(text) to authenticated;
grant execute on function public.ult_cm_kabul(text) to service_role;
revoke all on function public.ult_cm_karar(text,text,integer,jsonb) from public;
grant execute on function public.ult_cm_karar(text,text,integer,jsonb) to authenticated;
grant execute on function public.ult_cm_karar(text,text,integer,jsonb) to service_role;
revoke all on function public.ult_cm_mv(text,text,integer) from public;
grant execute on function public.ult_cm_mv(text,text,integer) to authenticated;
grant execute on function public.ult_cm_mv(text,text,integer) to service_role;
revoke all on function public.ult_cm_oto(text,uuid,jsonb,jsonb,integer) from public;
grant execute on function public.ult_cm_oto(text,uuid,jsonb,jsonb,integer) to anon;
grant execute on function public.ult_cm_oto(text,uuid,jsonb,jsonb,integer) to authenticated;
grant execute on function public.ult_cm_oto(text,uuid,jsonb,jsonb,integer) to public;
grant execute on function public.ult_cm_oto(text,uuid,jsonb,jsonb,integer) to service_role;
revoke all on function public.ult_cm_red(text) from public;
grant execute on function public.ult_cm_red(text) to authenticated;
grant execute on function public.ult_cm_red(text) to service_role;
revoke all on function public.ult_cm_sk(text,uuid,uuid,timestamp with time zone) from public;
grant execute on function public.ult_cm_sk(text,uuid,uuid,timestamp with time zone) to authenticated;
grant execute on function public.ult_cm_sk(text,uuid,uuid,timestamp with time zone) to service_role;
revoke all on function public.ult_cm_sonuc_yaz(integer,text,text,jsonb) from public;
grant execute on function public.ult_cm_sonuc_yaz(integer,text,text,jsonb) to service_role;
revoke all on function public.ult_cm_tek(text) from public;
grant execute on function public.ult_cm_tek(text) to authenticated;
grant execute on function public.ult_cm_tek(text) to service_role;
revoke all on function public.ult_davet_gonder(text,uuid,jsonb) from public;
grant execute on function public.ult_davet_gonder(text,uuid,jsonb) to anon;
grant execute on function public.ult_davet_gonder(text,uuid,jsonb) to authenticated;
grant execute on function public.ult_davet_gonder(text,uuid,jsonb) to public;
grant execute on function public.ult_davet_gonder(text,uuid,jsonb) to service_role;
revoke all on function public.ult_davet_kabul(text,jsonb) from public;
grant execute on function public.ult_davet_kabul(text,jsonb) to anon;
grant execute on function public.ult_davet_kabul(text,jsonb) to authenticated;
grant execute on function public.ult_davet_kabul(text,jsonb) to public;
grant execute on function public.ult_davet_kabul(text,jsonb) to service_role;
revoke all on function public.ult_davet_red(text) from public;
grant execute on function public.ult_davet_red(text) to anon;
grant execute on function public.ult_davet_red(text) to authenticated;
grant execute on function public.ult_davet_red(text) to public;
grant execute on function public.ult_davet_red(text) to service_role;
revoke all on function public.ult_dr() from public;
grant execute on function public.ult_dr() to authenticated;
grant execute on function public.ult_dr() to service_role;
revoke all on function public.ult_dr_basla(uuid,integer) from public;
grant execute on function public.ult_dr_basla(uuid,integer) to anon;
grant execute on function public.ult_dr_basla(uuid,integer) to authenticated;
grant execute on function public.ult_dr_basla(uuid,integer) to public;
grant execute on function public.ult_dr_basla(uuid,integer) to service_role;
revoke all on function public.ult_dr_cm(integer,uuid,jsonb,jsonb,integer) from public;
grant execute on function public.ult_dr_cm(integer,uuid,jsonb,jsonb,integer) to anon;
grant execute on function public.ult_dr_cm(integer,uuid,jsonb,jsonb,integer) to authenticated;
grant execute on function public.ult_dr_cm(integer,uuid,jsonb,jsonb,integer) to public;
grant execute on function public.ult_dr_cm(integer,uuid,jsonb,jsonb,integer) to service_role;
revoke all on function public.ult_dr_kur(jsonb) from public;
grant execute on function public.ult_dr_kur(jsonb) to authenticated;
grant execute on function public.ult_dr_kur(jsonb) to service_role;
revoke all on function public.ult_dr_mac(uuid,jsonb) from public;
grant execute on function public.ult_dr_mac(uuid,jsonb) to authenticated;
grant execute on function public.ult_dr_mac(uuid,jsonb) to service_role;
revoke all on function public.ult_duyur(uuid,text) from public;
grant execute on function public.ult_duyur(uuid,text) to anon;
grant execute on function public.ult_duyur(uuid,text) to authenticated;
grant execute on function public.ult_duyur(uuid,text) to public;
grant execute on function public.ult_duyur(uuid,text) to service_role;
revoke all on function public.ult_event(text,uuid,text,jsonb) from public;
grant execute on function public.ult_event(text,uuid,text,jsonb) to authenticated;
grant execute on function public.ult_event(text,uuid,text,jsonb) to service_role;
revoke all on function public.ult_get() from public;
grant execute on function public.ult_get() to authenticated;
grant execute on function public.ult_get() to service_role;
revoke all on function public.ult_hz_gonder(uuid,jsonb) from public;
grant execute on function public.ult_hz_gonder(uuid,jsonb) to authenticated;
grant execute on function public.ult_hz_gonder(uuid,jsonb) to service_role;
revoke all on function public.ult_hz_iptal(text) from public;
grant execute on function public.ult_hz_iptal(text) to authenticated;
grant execute on function public.ult_hz_iptal(text) to service_role;
revoke all on function public.ult_hz_kabul(text,jsonb) from public;
grant execute on function public.ult_hz_kabul(text,jsonb) to authenticated;
grant execute on function public.ult_hz_kabul(text,jsonb) to service_role;
revoke all on function public.ult_hz_red(text) from public;
grant execute on function public.ult_hz_red(text) to authenticated;
grant execute on function public.ult_hz_red(text) to service_role;
revoke all on function public.ult_imza() from public;
grant execute on function public.ult_imza() to anon;
grant execute on function public.ult_imza() to authenticated;
grant execute on function public.ult_imza() to public;
grant execute on function public.ult_imza() to service_role;
revoke all on function public.ult_kesif(uuid) from public;
grant execute on function public.ult_kesif(uuid) to authenticated;
grant execute on function public.ult_kesif(uuid) to service_role;
revoke all on function public.ult_kp_gonder(text,jsonb) from public;
grant execute on function public.ult_kp_gonder(text,jsonb) to authenticated;
grant execute on function public.ult_kp_gonder(text,jsonb) to service_role;
revoke all on function public.ult_kp_kabul(text,jsonb) from public;
grant execute on function public.ult_kp_kabul(text,jsonb) to authenticated;
grant execute on function public.ult_kp_kabul(text,jsonb) to service_role;
revoke all on function public.ult_kp_kur() from public;
grant execute on function public.ult_kp_kur() to authenticated;
grant execute on function public.ult_kp_kur() to service_role;
revoke all on function public.ult_lig_start(integer,integer) from public;
grant execute on function public.ult_lig_start(integer,integer) to authenticated;
grant execute on function public.ult_lig_start(integer,integer) to service_role;
revoke all on function public.ult_meydan() from public;
grant execute on function public.ult_meydan() to authenticated;
grant execute on function public.ult_meydan() to service_role;
revoke all on function public.ult_nabiz(boolean) from public;
grant execute on function public.ult_nabiz(boolean) to authenticated;
grant execute on function public.ult_nabiz(boolean) to service_role;
revoke all on function public.ult_onur() from public;
grant execute on function public.ult_onur() to authenticated;
grant execute on function public.ult_onur() to service_role;
revoke all on function public.ult_onur_srv(integer,text,uuid,jsonb) from public;
grant execute on function public.ult_onur_srv(integer,text,uuid,jsonb) to service_role;
revoke all on function public.ult_onur_yaz(text,uuid,jsonb) from public;
grant execute on function public.ult_onur_yaz(text,uuid,jsonb) to authenticated;
grant execute on function public.ult_onur_yaz(text,uuid,jsonb) to service_role;
revoke all on function public.ult_ozel() from public;
grant execute on function public.ult_ozel() to authenticated;
grant execute on function public.ult_ozel() to service_role;
revoke all on function public.ult_ozel_yaz(text,jsonb) from public;
grant execute on function public.ult_ozel_yaz(text,jsonb) to authenticated;
grant execute on function public.ult_ozel_yaz(text,jsonb) to service_role;
revoke all on function public.ult_saat_ayar(integer,integer,integer,integer) from public;
grant execute on function public.ult_saat_ayar(integer,integer,integer,integer) to authenticated;
grant execute on function public.ult_saat_ayar(integer,integer,integer,integer) to service_role;
revoke all on function public.ult_save(jsonb,jsonb,timestamp with time zone) from public;
grant execute on function public.ult_save(jsonb,jsonb,timestamp with time zone) to authenticated;
grant execute on function public.ult_save(jsonb,jsonb,timestamp with time zone) to service_role;

-- 8) Zamanlanmış işler (pg_cron yoksa atlanır; canlıda ikisi de etkin, her 5 dakikada)
do $cron$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('yelek-ult-saat', '*/5 * * * *', 'select private.ult_cm_hatirlat()');
    perform cron.schedule('yelek-ult-artirma', '*/5 * * * *', 'select private.ult_art_hatirlat()');
  else
    raise notice 'pg_cron yok: yelek-ult-saat ve yelek-ult-artirma kurulmadı';
  end if;
end $cron$;
