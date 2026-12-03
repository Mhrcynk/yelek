-- Kulübe · 2. adım: veri tabloları ve okuma kuralları. CANLIYA UYGULANMADI (kullanıcı onayı gerekir).
-- Her public.kb_* işlevi önce kulube.kapi() çağırır: test bayrağı açıkken izin listesinde olmayana nötr "bulunamadı" (20261209_kulube_test.sql).
-- Yapım planı: Kulübe projesi, kulube-yapim-plani.md. Sonuç: kulube-adim2-sonuc.md.
--
-- Düzen Ultimate'la aynı: tablolar `kulube` şemasında; anon ve authenticated bu şemaya erişemez.
-- Telefon yalnız public.kb_* sunucu işlevleriyle (security definer, search_path '') okur.
-- Üyelik ve takım Yelek'in yardımcılarından: private.cur_team(), private.is_member(), private.my_player(), private.is_admin().
-- Yazma işlevleri (paket, vitrin, satış, tesis, açık artırma, Meydan) 3. adımda; sezon ve fikstür kurulumu 4. adımda; maç 5. adımda.
--
-- Birimler motorla aynı (kulube/README.md): güç yüzde bir (74,5 → 7450), kondisyon 0 – 10000.

create schema if not exists kulube;
revoke all on schema kulube from public, anon, authenticated;

-- ---------- tablolar ----------
create table kulube.kulup (
  id bigserial primary key,
  team_id integer not null,
  user_id uuid,                                   -- sistem takımında boş
  sistem boolean not null default false,
  ad text not null check (char_length(ad) between 2 and 24),
  seviye integer not null default 1 check (seviye >= 1),
  tes_std smallint not null default 1 check (tes_std between 1 and 5),   -- stadyum
  tes_ant smallint not null default 1 check (tes_ant between 1 and 5),   -- antrenman sahası
  tes_sag smallint not null default 1 check (tes_sag between 1 and 5),   -- sağlık merkezi
  indirim smallint not null default 0 check (indirim in (0, 25, 50, 100)),  -- lig ödülü: sonraki tesis yükseltmesi (100 = ücretsiz)
  ter integer not null default 0 check (ter >= 0),
  meydan_puan integer not null default 0 check (meydan_puan >= 0),
  meydan_hak smallint not null default 3 check (meydan_hak between 0 and 5),
  meydan_hak_gun date,
  kondisyon jsonb not null default '{}'::jsonb,   -- kart id → 0..10000
  son_plan jsonb,                                 -- son resmî maçtaki plan: {dizilis, tarz}
  son_ilk7 jsonb,                                 -- son resmî maçtaki ilk 7: [{player_id, mevki, kademe}]
  son_guc integer,                                -- son resmî maçtaki takım gücü (yüzde bir güç)
  olusturma timestamptz not null default now(),
  check (sistem = (user_id is null))
);
create unique index kulup_uye on kulube.kulup (team_id, user_id) where user_id is not null;

create table kulube.sezon (
  id bigserial primary key,
  team_id integer not null,
  no integer not null,
  baslangic date not null,
  hafta smallint not null default 1 check (hafta between 1 and 8),
  durum text not null default 'kurulum' check (durum in ('kurulum', 'suruyor', 'bitti')),
  unique (team_id, no)
);

create table kulube.kart (
  id bigserial primary key,                       -- motordaki kart kimliği de budur
  kulup_id bigint not null references kulube.kulup on delete cascade,
  sezon_id bigint not null references kulube.sezon on delete cascade,
  player_id uuid not null,
  kademe smallint not null check (kademe between 0 and 3),   -- Bronz, Gümüş, Altın, Haftanın oyuncusu
  kaynak text not null check (kaynak in ('baslangic', 'paket', 'vitrin', 'sahadan', 'hafta')),
  alinma timestamptz not null default now(),
  bitis timestamptz                               -- Haftanın oyuncusu: 2 hafta
);
-- bir sezonda bir oyuncunun tek normal kartı olur (daha iyi kademe gelince güncellenir); Haftanın oyuncusu ayrı
create unique index kart_tek on kulube.kart (kulup_id, sezon_id, player_id) where kademe < 3;

create table kulube.kadro (
  kulup_id bigint primary key references kulube.kulup on delete cascade,
  sahada bigint[] not null default '{}',          -- kart id, en çok 7
  yedek bigint[] not null default '{}',           -- kart id, en çok 4
  plan jsonb not null default '{"dizilis":"2-2-2","tarz":"pas","tempo":"normal","talimatlar":[]}'::jsonb,
  guncelleme timestamptz not null default now(),
  check (cardinality(sahada) <= 7 and cardinality(yedek) <= 4)
);

create table kulube.fikstur (
  id bigserial primary key,
  sezon_id bigint not null references kulube.sezon on delete cascade,
  tur text not null check (tur in ('lig', 'kupa', 'kupa2')),
  asama text,                                     -- kupa: grup, on_eleme, ceyrek, yari, final, ucunculuk
  hafta smallint not null check (hafta between 1 and 8),
  zaman timestamptz not null,
  ev bigint references kulube.kulup,              -- kupa ağacında rakip belli olana kadar boş olabilir
  dep bigint references kulube.kulup,
  mac_id bigint
);
create index fikstur_sezon on kulube.fikstur (sezon_id, zaman);

create table kulube.mac (
  id bigserial primary key,
  team_id integer not null,
  sezon_id bigint references kulube.sezon,
  tur text not null check (tur in ('lig', 'kupa', 'meydan')),
  ev bigint not null references kulube.kulup,
  dep bigint not null references kulube.kulup,
  zaman timestamptz not null,
  tohum text not null,                            -- maç bitene kadar gizli
  mv integer not null,                            -- motor sürümü (kulube/motor.js MV)
  ev_takim jsonb,                                 -- maç başlarken kilitlenen motor girdisi (kadro, kartlar, plan, kondisyon)
  dep_takim jsonb,
  girdiler jsonb not null default '[]'::jsonb,    -- [{b, taraf, tur, ...}]
  bolum smallint not null default 0 check (bolum between 0 and 12),   -- oynanmış bölüm sayısı
  durum text not null default 'bekliyor' check (durum in ('bekliyor', 'oynuyor', 'bitti')),
  sonuc jsonb,                                    -- {skor, penalti, galip, hash, puanlar, istatistik, rapor}
  bitis timestamptz
);
alter table kulube.fikstur add constraint fikstur_mac foreign key (mac_id) references kulube.mac;
create index mac_sezon on kulube.mac (sezon_id, tur, durum);
create index mac_kulup on kulube.mac (ev, zaman desc);
create index mac_kulup2 on kulube.mac (dep, zaman desc);

create table kulube.ter_hareket (
  id bigserial primary key,
  kulup_id bigint not null references kulube.kulup on delete cascade,
  miktar integer not null,
  neden text not null,
  ref text,
  istek uuid not null,                            -- aynı istek iki kez gelirse ikinci kayıt reddedilir
  zaman timestamptz not null default now(),
  unique (kulup_id, istek)
);

create table kulube.paket (
  id bigserial primary key,
  kulup_id bigint not null references kulube.kulup on delete cascade,
  sezon_id bigint not null references kulube.sezon on delete cascade,
  fiyat integer not null,
  kartlar jsonb not null,
  zaman timestamptz not null default now()
);

create table kulube.vitrin (
  sezon_id bigint not null references kulube.sezon on delete cascade,
  hafta smallint not null,
  kartlar jsonb not null,                         -- [{player_id, kademe, fiyat}]
  acilis timestamptz not null,
  primary key (sezon_id, hafta)
);
create table kulube.vitrin_alim (
  kulup_id bigint not null references kulube.kulup on delete cascade,
  sezon_id bigint not null,
  hafta smallint not null,
  player_id uuid not null,
  kademe smallint not null,
  fiyat integer not null,
  zaman timestamptz not null default now(),
  primary key (kulup_id, sezon_id, hafta)         -- haftada 1 kart
);

create table kulube.artirma (
  id bigserial primary key,
  sezon_id bigint not null references kulube.sezon on delete cascade,
  hafta smallint not null,
  player_id uuid not null,
  baslangic_fiyat integer not null,
  acilis timestamptz not null,
  kapanis timestamptz not null,
  durum text not null default 'acik' check (durum in ('acik', 'kapandi')),
  kazanan bigint references kulube.kulup,
  fiyat integer,
  unique (sezon_id, hafta)
);
create table kulube.teklif (
  artirma_id bigint not null references kulube.artirma on delete cascade,
  kulup_id bigint not null references kulube.kulup on delete cascade,
  miktar integer not null check (miktar > 0),
  zaman timestamptz not null default now(),
  primary key (artirma_id, kulup_id)
);

-- aynı iki menajer arasında günde en çok 3 meydan okuma (iki yön birlikte; a < b)
create table kulube.meydan_cift (
  gun date not null,
  a bigint not null references kulube.kulup on delete cascade,
  b bigint not null references kulube.kulup on delete cascade,
  n smallint not null default 0 check (n between 0 and 3),
  primary key (gun, a, b),
  check (a < b)
);

create table kulube.gelen (
  kulup_id bigint primary key references kulube.kulup on delete cascade,
  kayitlar jsonb not null default '[]'::jsonb,
  okundu timestamptz
);

create table kulube.manset (
  id bigserial primary key,
  sezon_id bigint not null references kulube.sezon on delete cascade,
  zaman timestamptz not null default now(),
  tur text not null,
  metin text not null,
  veri jsonb
);

create table kulube.muze (
  id bigserial primary key,
  kulup_id bigint not null references kulube.kulup on delete cascade,
  player_id uuid,
  kademe smallint,
  sezon_no integer,
  neden text not null,                            -- ör. hafta_oyuncusu, sampiyon, kupa
  zaman timestamptz not null default now()
);

-- satır güvenliği açık, politika yok: telefon tablolara hiç dokunamaz; her şey sunucu işlevinden
do $$ declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'kulube' loop
    execute format('alter table kulube.%I enable row level security', t);
    execute format('revoke all on kulube.%I from public, anon, authenticated', t);
  end loop;
end $$;

-- ---------- oyuncudan karta: uygulamadaki baseOf ile aynı hesap ----------
-- sayı okuma: JS'deki +a[k] gibi; sayı değilse boş
create or replace function kulube._num(a jsonb, k text) returns numeric language sql immutable set search_path to '' as $f$
  select case when (a->>k) ~ '^\s*-?[0-9]+(\.[0-9]+)?\s*$' then nullif((a->>k)::numeric, 0) end
$f$;

-- subVal: alt özellik, yoksa ana özellik, yoksa 65; yuvarlanır, 30 – 99 arasına sıkıştırılır
create or replace function kulube._alt(a jsonb, k text, sk text) returns numeric language sql immutable set search_path to '' as $f$
  select least(99, greatest(30, round(coalesce(kulube._num(a, k||'_'||sk), kulube._num(a, k), 65))))
$f$;

-- mainX: ana özellik = alt özelliklerinin ortalaması (kaleci ve saha oyuncusunda farklı listeler)
create or replace function kulube._ana(a jsonb, k text, kaleci boolean) returns numeric language plpgsql immutable set search_path to '' as $f$
declare alt text[];
begin
  alt := case when kaleci then case k
      when 'dal' then '{uza,kos}' when 'ref' then '{ref,yak}' when 'ell' then '{tut,bas}'
      when 'ayk' then '{pas,deg}' when 'poz' then '{yer,bir}' when 'hiz' then '{acc,cab}' end
    else case k
      when 'hiz' then '{acc,spr}' when 'sut' then '{bit,guc,poz}' when 'pas' then '{kis,uzn,viz}'
      when 'dri' then '{kon,sur,cev}' when 'def' then '{kes,bil,mud}' when 'fiz' then '{day,guc,agr}' end
    end;
  if alt is null then
    return coalesce(kulube._num(a, k), 65);
  end if;
  return (select avg(kulube._alt(a, k, s)) from unnest(alt) s);
end $f$;

-- reyting, yüzde bir birimde: uygulamadaki baseOf (ekrandaki tam sayı reyting) × 100
create or replace function kulube.reyting(a jsonb, pos text, epos text) returns integer language plpgsql immutable set search_path to '' as $f$
declare
  w jsonb := '{"KL":{"ref":0.25,"dal":0.22,"poz":0.22,"ell":0.15,"ayk":0.08,"hiz":0.08},
    "SNT":{"hiz":0.2,"sut":0.35,"pas":0.1,"dri":0.2,"def":0,"fiz":0.15},"SĞK":{"hiz":0.3,"sut":0.2,"pas":0.15,"dri":0.3,"def":0,"fiz":0.05},
    "MOO":{"hiz":0.1,"sut":0.2,"pas":0.3,"dri":0.3,"def":0.02,"fiz":0.08},"MO":{"hiz":0.08,"sut":0.1,"pas":0.32,"dri":0.25,"def":0.1,"fiz":0.15},
    "DOS":{"hiz":0.05,"sut":0.03,"pas":0.25,"dri":0.12,"def":0.35,"fiz":0.2},"SĞO":{"hiz":0.25,"sut":0.1,"pas":0.25,"dri":0.25,"def":0.05,"fiz":0.1},
    "STP":{"hiz":0.1,"sut":0,"pas":0.1,"dri":0.05,"def":0.5,"fiz":0.25},"SĞB":{"hiz":0.25,"sut":0,"pas":0.15,"dri":0.1,"def":0.35,"fiz":0.15}}';
  kaleci boolean := pos = 'Kaleci';
  ep text; ww jsonb; k text; s numeric := 0; t numeric := 0; x numeric;
  set_ text[] := case when pos = 'Kaleci' then '{dal,ref,ell,ayk,poz,hiz}'::text[] else '{hiz,sut,pas,dri,def,fiz}'::text[] end;
begin
  a := coalesce(a, '{}'::jsonb);
  ep := case when epos in ('KL','STP','SĞB','SLB','DOS','MO','MOO','SĞO','SLO','SĞK','SLK','SNT') then epos
             else case pos when 'Kaleci' then 'KL' when 'Defans' then 'STP' when 'Orta saha' then 'MO' when 'Forvet' then 'SNT' else 'MO' end end;
  if (ep = 'KL') <> kaleci then
    ep := case pos when 'Kaleci' then 'KL' when 'Defans' then 'STP' when 'Orta saha' then 'MO' when 'Forvet' then 'SNT' else 'MO' end;
  end if;
  ep := case ep when 'SLK' then 'SĞK' when 'SLO' then 'SĞO' when 'SLB' then 'SĞB' else ep end;
  ww := w->ep;
  foreach k in array set_ loop
    x := coalesce((ww->>k)::numeric, 0);
    s := s + x * kulube._ana(a, k, kaleci);
    t := t + x;
  end loop;
  if t = 0 then
    select avg(kulube._ana(a, k2, kaleci)) into s from unnest(set_) k2; t := 1;
  end if;
  return (floor(s / t + 0.000000001) * 100)::integer;
end $f$;

-- mevki: uygulamadaki posOf ile aynı (geçerli epos varsa onun grubu, yoksa pos)
create or replace function kulube.mevki(pos text, epos text) returns text language sql immutable set search_path to '' as $f$
  select case
    when epos = 'KL' then 'K'
    when epos in ('STP','SĞB','SLB') then 'D'
    when epos in ('DOS','MO','MOO','SĞO','SLO') then 'O'
    when epos in ('SĞK','SLK','SNT') then 'F'
    else case pos when 'Kaleci' then 'K' when 'Defans' then 'D' when 'Forvet' then 'F' else 'O' end end
$f$;

-- motorun kart girdisi. Saha oyuncusu: şut, pas, savunma (def), hız ana özelliklerden; kalecilik reyting − 25.
-- Kaleci: kalecilik = reyting, pas = ayakla oyun, hız = hız; şut ve savunma reyting − 12 (motor denemesindeki havuzla aynı kural).
create or replace function kulube.motor_kart(p_kart bigint) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare k kulube.kart; p public.players; r integer; kal boolean; a jsonb;
begin
  select * into k from kulube.kart where id = p_kart;
  if k.id is null then return null; end if;
  select * into p from public.players where id = k.player_id;
  if p.id is null then return null; end if;
  a := coalesce(p.attrs, '{}'::jsonb);
  r := kulube.reyting(a, p.pos, p.epos);
  kal := p.pos = 'Kaleci';
  return jsonb_build_object('id', k.id, 'player_id', p.id, 'mevki', kulube.mevki(p.pos, p.epos), 'kademe', k.kademe, 'reyting', r,
    'sut', case when kal then r - 1200 else floor(kulube._ana(a, 'sut', false) * 100)::int end,
    'pas', floor(kulube._ana(a, case when kal then 'ayk' else 'pas' end, kal) * 100)::int,
    'savunma', case when kal then r - 1200 else floor(kulube._ana(a, 'def', false) * 100)::int end,
    'hiz', floor(kulube._ana(a, 'hiz', kal) * 100)::int,
    'kalecilik', case when kal then r else r - 2500 end);
end $f$;

-- ---------- yardımcılar ----------
create or replace function kulube.benim() returns bigint language sql stable security definer set search_path to '' as $f$
  select k.id from kulube.kulup k where k.team_id = private.cur_team() and k.user_id = auth.uid() and private.is_member()
$f$;
create or replace function kulube.son_sezon(p_team integer) returns bigint language sql stable security definer set search_path to '' as $f$
  select s.id from kulube.sezon s where s.team_id = p_team order by s.no desc limit 1
$f$;
create or replace function kulube.hata(e text) returns jsonb language sql immutable set search_path to '' as $f$
  select jsonb_build_object('ok', false, 'error', e) $f$;

-- ---------- kulüp açma (onaylı üye, takım başına tek kulüp) ----------
-- Başlangıç kartları 3. adımda bu işleve eklenir.
create or replace function public.kb_kulup_ac(p_ad text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare t integer := private.cur_team(); ad text := btrim(regexp_replace(coalesce(p_ad, ''), '[<>&"''`]', '', 'g')); id bigint;
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_member() then return kulube.hata('auth'); end if;
  if char_length(ad) < 2 or char_length(ad) > 24 then return kulube.hata('ad'); end if;
  if kulube.benim() is not null then return kulube.hata('var'); end if;
  insert into kulube.kulup (team_id, user_id, ad) values (t, auth.uid(), ad) returning kulup.id into id;
  insert into kulube.kadro (kulup_id) values (id);
  insert into kulube.gelen (kulup_id) values (id);
  return jsonb_build_object('ok', true, 'id', id);
end $f$;

-- ---------- okuma: kendi kulübüm (her şey) ----------
create or replace function public.kb_ben() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare me bigint; k kulube.kulup; sz bigint;
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_member() then return kulube.hata('auth'); end if;
  me := kulube.benim();
  if me is null then return jsonb_build_object('ok', true, 'kulup', null); end if;
  select * into k from kulube.kulup where id = me;
  sz := kulube.son_sezon(k.team_id);
  return jsonb_build_object('ok', true, 'now', now(),
    'kulup', to_jsonb(k) - 'user_id',
    'kartlar', coalesce((select jsonb_agg(kulube.motor_kart(c.id) || jsonb_build_object('kaynak', c.kaynak, 'bitis', c.bitis) order by c.id)
                         from kulube.kart c where c.kulup_id = me and c.sezon_id = sz), '[]'::jsonb),
    'kadro', (select to_jsonb(d) - 'kulup_id' from kulube.kadro d where d.kulup_id = me),
    'gelen', (select to_jsonb(g) - 'kulup_id' from kulube.gelen g where g.kulup_id = me),
    'sezon', (select to_jsonb(s) - 'team_id' from kulube.sezon s where s.id = sz));
end $f$;

-- ---------- okuma: başka bir kulüp (görülmesi gereken kadar) ----------
-- Görünür: ad, seviye, tesisler, son resmî maçtaki plan (diziliş, tarz) ve ilk 7 (oyuncu, mevki, kademe; Arayüz kararı 13: kademe renkli kartlar).
-- Görünmez: takım gücü ve reyting (Arayüz kararı 13), Ter, Meydan hakkı, kayıtlı plan ve kadro, kart listesi, kondisyon, gelen kutusu.
-- son_guc sunucuda kalır (Meydan puanı hesabı), telefona verilmez.
create or replace function public.kb_kulup(p_id bigint) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare k kulube.kulup;
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_member() then return kulube.hata('auth'); end if;
  select * into k from kulube.kulup where id = p_id and team_id = private.cur_team();
  if k.id is null then return kulube.hata('yok'); end if;
  return jsonb_build_object('ok', true, 'kulup', jsonb_build_object(
    'id', k.id, 'ad', k.ad, 'sistem', k.sistem, 'seviye', k.seviye,
    'tesis', jsonb_build_object('std', k.tes_std, 'ant', k.tes_ant, 'sag', k.tes_sag),
    'son_plan', k.son_plan, 'son_ilk7', k.son_ilk7));
end $f$;

-- ---------- okuma: lig tablosu ----------
create or replace function public.kb_tablo(p_sezon bigint default null) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare t integer := private.cur_team(); sz bigint;
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_member() then return kulube.hata('auth'); end if;
  sz := coalesce(p_sezon, kulube.son_sezon(t));
  if not exists (select 1 from kulube.sezon s where s.id = sz and s.team_id = t) then return kulube.hata('yok'); end if;
  return jsonb_build_object('ok', true, 'sezon', sz, 'tablo', coalesce((
    with tk as (
      select distinct x.kulup from kulube.fikstur f cross join lateral (values (f.ev), (f.dep)) x(kulup)
      where f.sezon_id = sz and f.tur = 'lig' and x.kulup is not null),
    sk as (
      select m.ev kulup, (m.sonuc->'skor'->>0)::int ag, (m.sonuc->'skor'->>1)::int yg from kulube.mac m
      where m.sezon_id = sz and m.tur = 'lig' and m.durum = 'bitti'
      union all
      select m.dep, (m.sonuc->'skor'->>1)::int, (m.sonuc->'skor'->>0)::int from kulube.mac m
      where m.sezon_id = sz and m.tur = 'lig' and m.durum = 'bitti'),
    ozet as (
      select tk.kulup, count(sk.ag) o, count(*) filter (where sk.ag > sk.yg) g, count(*) filter (where sk.ag = sk.yg) b,
             count(*) filter (where sk.ag < sk.yg) m, coalesce(sum(sk.ag), 0) a, coalesce(sum(sk.yg), 0) y
      from tk left join sk on sk.kulup = tk.kulup group by tk.kulup)
    select jsonb_agg(jsonb_build_object('kulup', o.kulup, 'ad', k.ad, 'sistem', k.sistem, 'o', o.o, 'g', o.g, 'b', o.b, 'm', o.m,
             'a', o.a, 'y', o.y, 'p', 3 * o.g + o.b) order by 3 * o.g + o.b desc, o.a - o.y desc, o.a desc, k.ad)
    from ozet o join kulube.kulup k on k.id = o.kulup), '[]'::jsonb));
end $f$;

-- ---------- okuma: fikstür ----------
create or replace function public.kb_fikstur(p_sezon bigint default null) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare t integer := private.cur_team(); sz bigint;
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_member() then return kulube.hata('auth'); end if;
  sz := coalesce(p_sezon, kulube.son_sezon(t));
  if not exists (select 1 from kulube.sezon s where s.id = sz and s.team_id = t) then return kulube.hata('yok'); end if;
  return jsonb_build_object('ok', true, 'sezon', sz, 'maclar', coalesce((
    select jsonb_agg(jsonb_build_object('id', f.id, 'tur', f.tur, 'asama', f.asama, 'hafta', f.hafta, 'zaman', f.zaman,
             'ev', f.ev, 'dep', f.dep, 'mac', f.mac_id, 'durum', m.durum,
             'skor', case when m.durum = 'bitti' then m.sonuc->'skor' end,
             'penalti', case when m.durum = 'bitti' then m.sonuc->'penalti' end) order by f.zaman, f.id)
    from kulube.fikstur f left join kulube.mac m on m.id = f.mac_id where f.sezon_id = sz), '[]'::jsonb));
end $f$;

-- ---------- okuma: maç ----------
-- bekliyor: yalnız kimin kiminle, ne zaman (iki tarafın kayıtlı planı gizli).
-- oynuyor: iki takımın kilitlenmiş girdisi ve başlamış bölümlerin girdileri; menajer kendi girdilerinin hepsini görür.
--          Rakibin girdisi ancak uygulandığı bölüm başladığında görünür (b < bolum). Tohum gizli.
-- bitti: her şey; tohum dahil (tekrar izleme tohum + girdilerden üretilir).
create or replace function public.kb_mac(p_id bigint) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare m kulube.mac; me bigint := kulube.benim(); taraf integer; o jsonb;
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_member() then return kulube.hata('auth'); end if;
  select * into m from kulube.mac where id = p_id and team_id = private.cur_team();
  if m.id is null then return kulube.hata('yok'); end if;
  taraf := case when me = m.ev then 0 when me = m.dep then 1 else -1 end;
  o := jsonb_build_object('ok', true, 'id', m.id, 'tur', m.tur, 'ev', m.ev, 'dep', m.dep, 'zaman', m.zaman, 'mv', m.mv,
                          'durum', m.durum, 'bolum', m.bolum, 'taraf', taraf);
  if m.durum = 'bekliyor' then return o; end if;
  o := o || jsonb_build_object('ev_takim', m.ev_takim, 'dep_takim', m.dep_takim,
    'girdiler', coalesce((select jsonb_agg(g order by i) from jsonb_array_elements(m.girdiler) with ordinality x(g, i)
                          where m.durum = 'bitti' or (g->>'taraf')::int = taraf or (g->>'b')::int < m.bolum), '[]'::jsonb));
  if m.durum = 'bitti' then o := o || jsonb_build_object('tohum', m.tohum, 'sonuc', m.sonuc, 'bitis', m.bitis); end if;
  return o;
end $f$;

-- ---------- izinler ----------
revoke all on all functions in schema kulube from public, anon, authenticated;
do $$ declare f text;
begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'kb\_%' loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
