-- Kulübe · sezon ve takvim (yapım planı 4. adım). Canlıya uygulanmadı; uygulama kullanıcının onayıyla.
-- Her public.kb_* işlevi önce kulube.kapi() çağırır: test bayrağı açıkken izin listesinde olmayana nötr "bulunamadı" (20261209_kulube_test.sql).
-- Sezonu yönetici açar (başlangıç Pazartesisini seçer); yeni sezon kendiliğinden açılmaz (kullanıcı kararı, 3 Aralık).
-- Saat: tek zamanlanmış iş dakikada bir kulube.tik() çağırır; her iş dönem anahtarıyla bir kez çalışır, kaçan iş ilk fırsatta yapılır.
-- Lig: çift takım (gerekirse sistem takımı), daire yöntemi, 16 tur; Salı ve Perşembe 21.30. Kupa: 4'lü gruplar (1.–3. hafta Cumartesi),
-- ana kupa 8 takım (4. hafta çeyrek, 5. yarı, 7. final ve 3.'lük), geri kalan herkes İkinci kupada (8'den çoksa 4. hafta ön eleme).
-- Maçların oynatılması 5. adımda; burada fikstür ve "bekliyor" maç kayıtları açılır, biten maç sonuçlarından kupa ilerler.

-- ---------- tablo değişiklikleri ----------
alter table kulube.sezon
  add column tohum text not null default md5(random()::text || clock_timestamp()::text),   -- kura (gizli; telefona verilmez)
  add column hata text,                                                                     -- sezon başlayamadıysa nedeni
  add column acan uuid,
  add column acilis timestamptz not null default now();
alter table kulube.fikstur
  add column tur_no smallint,                     -- lig turu 1..16; kupa grup turu 1..3
  add column grup smallint,                       -- kupa grubu 1..5 (yalnız grup maçları)
  add column ev_kaynak text,                      -- eleme ağacı: 'k:<kulup>' takım, 'g:<fikstur>' kazanan, 'm:<fikstur>' kaybeden
  add column dep_kaynak text,
  add column sira smallint;                       -- ağaçtaki yer (çizim için)
create index fikstur_mac_id on kulube.fikstur (mac_id);
alter table kulube.deger_carpan
  add column hafta date,                          -- haftalık sınır için: haftanın Pazartesi'si
  add column hafta_bas smallint;                  -- o haftanın başındaki yüzde

create table kulube.kupa_grup (
  sezon_id bigint not null references kulube.sezon on delete cascade,
  grup smallint not null,
  kulup_id bigint not null references kulube.kulup on delete cascade,
  yer smallint not null,                          -- grup içi kura sırası 1..4
  primary key (sezon_id, grup, yer)
);
-- Haftanın oyuncusu (açık artırmaya çıkacak oyuncu): o haftanın gerçek maçında maç notu en yüksek oyuncu (kulube.saha_tara yazar).
-- Gerçek maç yoksa boş kalır ve o hafta açık artırma açılmaz.
create table kulube.hafta_oyuncu (
  sezon_id bigint not null references kulube.sezon on delete cascade,
  hafta smallint not null,
  player_id uuid not null,
  primary key (sezon_id, hafta)
);
-- Yelek'te biten gerçek maçlar (bir kez işlenir; Yelek'in tablosuna dokunulmaz, yalnız okunur)
create table kulube.saha_mac (
  match_id uuid primary key,
  team_id integer not null,
  sezon_id bigint references kulube.sezon on delete set null,
  islenme timestamptz not null default now(),
  sonuc jsonb
);
-- sahadan kart seçimi: her gerçek maçtan sonra her menajere aynı 3 aday (Mantık kararı, 3 Aralık gece)
create table kulube.saha_secim (
  kulup_id bigint not null references kulube.kulup on delete cascade,
  match_id uuid not null,
  sezon_id bigint not null references kulube.sezon on delete cascade,
  adaylar uuid[] not null,                        -- maç notuna göre sıralı; birincisi Haftanın oyuncusu
  durum text not null default 'bekliyor' check (durum in ('bekliyor', 'secti', 'otomatik', 'kapandi')),
  secilen uuid,
  sonuc jsonb,                                    -- {kart: yeni|yukseldi|var, ter}
  zaman timestamptz not null default now(),
  secim_zaman timestamptz,
  primary key (kulup_id, match_id)
);
-- zamanlanmış işte bir takımın işi hata verirse (diğer takımlar etkilenmez)
create table kulube.is_hata (
  id bigserial primary key,
  team_id integer,
  zaman timestamptz not null default now(),
  hata text not null
);
do $$ declare t text;
begin
  foreach t in array array['kupa_grup','hafta_oyuncu','saha_mac','saha_secim','is_hata'] loop
    execute format('alter table kulube.%I enable row level security', t);
    execute format('revoke all on kulube.%I from public, anon, authenticated', t);
  end loop;
end $$;

-- ---------- yardımcılar ----------
-- motor sürümü (kulube/motor.js MV; tests/kulube-ayar.js ayar.json ile karşılaştırır)
create or replace function kulube.mv() returns integer language sql immutable set search_path to '' as
$f$ select kulube.ai('{motor,mv}') $f$;
-- tekrar edilebilir kura: aynı tohum ve aynı anahtar hep aynı sayı
create or replace function kulube.kura(p_tohum text, p_x text) returns bigint language sql immutable set search_path to '' as
$f$ select ('x' || substr(md5(p_tohum || ':' || p_x), 1, 15))::bit(60)::bigint $f$;
-- sezonun h. haftasının gün. günü (0 = Pazartesi) saat hh:mm (TSİ)
create or replace function kulube.sezon_an(p_bas date, p_hafta integer, p_gun integer, p_saat time) returns timestamptz
language sql immutable set search_path to '' as
$f$ select ((p_bas + (p_hafta - 1) * 7 + p_gun) + p_saat) at time zone 'Europe/Istanbul' $f$;
create or replace function kulube.mac_saat() returns time language sql immutable set search_path to '' as $f$ select time '21:30' $f$;

-- bir maçın galibi (kulüp); berabere ya da bitmemişse null. Elemede motor penaltıyla galip belirler (sonuc.galip 0 = ev, 1 = dep).
create or replace function kulube.mac_galip(m kulube.mac) returns bigint language sql stable set search_path to '' as $f$
  select case when m.durum = 'bitti' then case (m.sonuc->>'galip')::int when 0 then m.ev when 1 then m.dep end end
$f$;

-- sistem takımı: takım başına tek kulüp, sezonlar arasında aynı
create or replace function kulube.sistem_kulup(p_team integer) returns bigint language plpgsql security definer set search_path to '' as $f$
declare yeni bigint;
begin
  select id into yeni from kulube.kulup where team_id = p_team and sistem order by id limit 1;
  if yeni is not null then return yeni; end if;
  insert into kulube.kulup (team_id, user_id, sistem, ad, meydan_hak_gun, kond_zaman)
    values (p_team, null, true, 'Kulübe Karması', kulube.oyun_gunu(), kulube.simdi()) returning kulup.id into yeni;
  insert into kulube.kadro (kulup_id) values (yeni);
  insert into kulube.gelen (kulup_id) values (yeni);
  return yeni;
end $f$;

-- sezona girecek menajerler: takımın onaylı üyesi olan, sistem olmayan kulüpler
create or replace function kulube.menajerler(p_team integer) returns setof bigint language sql stable security definer set search_path to '' as $f$
  select k.id from kulube.kulup k
  where k.team_id = p_team and not k.sistem
    and exists (select 1 from private.members m where m.user_id = k.user_id and m.team_id = p_team and m.status = 'onayli')
  order by k.id
$f$;

-- kaba takım gücü (yüzde bir güç): kadrodaki ilk 7 (yoksa en iyi kaleci + en iyi 6) kartın reyting + kademe artısı ortalaması.
-- Motordaki takım gücünün diziliş cezası olmayan hali; yalnız sistem takımını ligin ortalamasına ayarlamak için.
create or replace function kulube.kaba_guc(p_kulup bigint, p_sezon bigint) returns integer language plpgsql stable security definer set search_path to '' as $f$
declare sa bigint[]; g integer;
begin
  select sahada into sa from kulube.kadro where kulup_id = p_kulup;
  with kart as (
    select c.id, (kulube.motor_kart(c.id)->>'reyting')::int + (array[0,300,600,800])[c.kademe + 1] guc, kulube.motor_kart(c.id)->>'mevki' mevki
    from kulube.kart c where c.kulup_id = p_kulup and c.sezon_id = p_sezon),
  secim as (
    select guc from kart where cardinality(coalesce(sa, '{}')) = 7 and id = any(sa)
    union all
    select guc from (select guc from kart where mevki = 'K' order by guc desc limit 1) a where cardinality(coalesce(sa, '{}')) <> 7
    union all
    select guc from (select guc from kart where mevki <> 'K' order by guc desc limit 6) b where cardinality(coalesce(sa, '{}')) <> 7)
  select round(avg(guc))::int into g from secim;
  return g;
end $f$;

-- ---------- sistem takımı ----------
-- Kartları takımın gerçek oyuncularından (başlangıç paketi gibi 9 kart). Her Salı gücü ligin ortalamasına ayarlanır:
-- ortalamanın altındaysa en zayıf kartı bir kademe yükseltir (en çok Altın), üstündeyse en güçlü kartı düşürür; fark 0,5 güce inene kadar.
-- Kadrosu kaba güce göre en iyi 7; maç planı maç kilitlenirken motordaki planlayıcıyla kurulur (5. adım).
create or replace function kulube.sistem_ayarla(p_sezon bigint) returns integer language plpgsql security definer set search_path to '' as $f$
declare s kulube.sezon; sk bigint; hedef integer; g integer; c bigint; i integer := 0;
begin
  select * into s from kulube.sezon where id = p_sezon;
  sk := kulube.sistem_kulup(s.team_id);
  perform kulube.baslangic(sk, s.id);
  select round(avg(kulube.kaba_guc(m, s.id)))::int into hedef from kulube.menajerler(s.team_id) m;
  if hedef is null then return 0; end if;
  update kulube.kadro set sahada = '{}', yedek = '{}' where kulup_id = sk;
  loop
    g := kulube.kaba_guc(sk, s.id);
    exit when g is null or abs(g - hedef) <= 50 or i >= 40;
    if g < hedef then
      select c2.id into c from kulube.kart c2 where c2.kulup_id = sk and c2.sezon_id = s.id and c2.kademe < 2
        order by c2.kademe, (kulube.motor_kart(c2.id)->>'reyting')::int desc, c2.id limit 1;
      exit when c is null;
      update kulube.kart set kademe = kademe + 1 where id = c;
    else
      select c2.id into c from kulube.kart c2 where c2.kulup_id = sk and c2.sezon_id = s.id and c2.kademe > 0
        order by c2.kademe desc, c2.id limit 1;
      exit when c is null;
      update kulube.kart set kademe = kademe - 1 where id = c;
    end if;
    i := i + 1;
  end loop;
  -- kadro: en iyi kaleci + en iyi 6, yedekte kalanlar
  update kulube.kadro set
    sahada = (select array_agg(id order by r) from (
               (select c2.id, 0 r from kulube.kart c2 where c2.kulup_id = sk and c2.sezon_id = s.id and kulube.motor_kart(c2.id)->>'mevki' = 'K'
                  order by (kulube.motor_kart(c2.id)->>'reyting')::int + c2.kademe * 300 desc limit 1)
               union all
               (select c2.id, 1 from kulube.kart c2 where c2.kulup_id = sk and c2.sezon_id = s.id and kulube.motor_kart(c2.id)->>'mevki' <> 'K'
                  order by (kulube.motor_kart(c2.id)->>'reyting')::int + c2.kademe * 300 desc limit 6)) x),
    guncelleme = kulube.simdi()
  where kulup_id = sk;
  update kulube.kadro d set yedek = coalesce((select array_agg(z.id order by z.id) from (select c2.id from kulube.kart c2
                                               where c2.kulup_id = sk and c2.sezon_id = s.id and not c2.id = any(d.sahada) order by c2.id limit 4) z), '{}')
  where kulup_id = sk;
  update kulube.kulup set kondisyon = '{}', kond_zaman = kulube.simdi() where id = sk;   -- sistem takımı hep dinç
  return i;
end $f$;

-- ---------- maç kaydı ----------
-- iki takımı belli olan fikstüre "bekliyor" maç kaydı açar (bir kez)
create or replace function kulube.mac_ac(p_fikstur bigint) returns bigint language plpgsql security definer set search_path to '' as $f$
declare f kulube.fikstur; s kulube.sezon; yeni bigint;
begin
  select * into f from kulube.fikstur where id = p_fikstur for update;
  if f.id is null or f.mac_id is not null or f.ev is null or f.dep is null then return f.mac_id; end if;
  select * into s from kulube.sezon where id = f.sezon_id;
  insert into kulube.mac (team_id, sezon_id, tur, ev, dep, zaman, tohum, mv, durum)
    values (s.team_id, s.id, case when f.tur = 'lig' then 'lig' else 'kupa' end, f.ev, f.dep, f.zaman,
            md5(random()::text || clock_timestamp()::text || f.id), kulube.mv(), 'bekliyor')
    returning mac.id into yeni;
  update kulube.fikstur set mac_id = yeni where id = f.id;
  return yeni;
end $f$;

-- ---------- lig ----------
-- Daire yöntemi: kura sırasıyla dizilir; tek sayıdaysa sistem takımı eklenir. Ev sahipliği tur tur değişir.
-- Tek devre 16 turdan kısaysa kalan turlar ilk turların rövanşı (ev sahibi ters); uzunsa ilk 16 tur.
create or replace function kulube.lig_kur(p_sezon bigint) returns integer language plpgsql security definer set search_path to '' as $f$
declare s kulube.sezon; t bigint[]; n integer; r integer; i integer; a bigint; b bigint; tur integer; turlar jsonb := '[]'::jsonb; ps jsonb;
        tur_sayisi integer := 16; k integer := 0; e jsonb;
begin
  select * into s from kulube.sezon where id = p_sezon;
  select array_agg(m order by kulube.kura(s.tohum, 'lig:' || m)) into t from kulube.menajerler(s.team_id) m;
  if cardinality(t) % 2 = 1 then t := t || kulube.sistem_kulup(s.team_id); end if;
  n := cardinality(t);
  for r in 0 .. n - 2 loop
    ps := '[]'::jsonb;
    for i in 0 .. n / 2 - 1 loop
      a := t[i + 1]; b := t[n - i];
      if (i = 0 and r % 2 = 0) or (i > 0 and i % 2 = 1) then ps := ps || jsonb_build_array(jsonb_build_array(a, b));
      else ps := ps || jsonb_build_array(jsonb_build_array(b, a)); end if;
    end loop;
    turlar := turlar || jsonb_build_array(ps);
    t := array[t[1]] || array[t[n]] || t[2:n - 1];
  end loop;
  r := jsonb_array_length(turlar);
  for i in 0 .. tur_sayisi - r - 1 loop   -- rövanş turları
    select jsonb_agg(jsonb_build_array(x->1, x->0)) into ps from jsonb_array_elements(turlar->i) x;
    turlar := turlar || jsonb_build_array(ps);
  end loop;
  for tur in 1 .. tur_sayisi loop
    for e in select * from jsonb_array_elements(turlar->(tur - 1)) loop
      insert into kulube.fikstur (sezon_id, tur, hafta, zaman, ev, dep, tur_no)
        values (s.id, 'lig', (tur + 1) / 2, kulube.sezon_an(s.baslangic, (tur + 1) / 2, case when tur % 2 = 1 then 1 else 3 end, kulube.mac_saat()),
                (e->>0)::bigint, (e->>1)::bigint, tur);
      k := k + 1;
    end loop;
  end loop;
  return k;
end $f$;

-- lig sırası: puan, averaj, atılan gol, aralarındaki maçlar (aynı puan-averaj-golde olanlar arasında puan), kura.
-- Sistem takımı tabloda yer alır ama sıra numarası almaz.
create or replace function kulube.lig_sira(p_sezon bigint) returns table (kulup bigint, sistem boolean, o integer, g integer, b integer, m integer,
  a integer, y integer, p integer, sira integer) language sql stable security definer set search_path to '' as $f$
  with s as (select * from kulube.sezon where id = p_sezon),
  tk as (select distinct x.k from kulube.fikstur f cross join lateral (values (f.ev), (f.dep)) x(k) where f.sezon_id = p_sezon and f.tur = 'lig'),
  sk as (
    select mc.ev k, mc.dep r, (mc.sonuc->'skor'->>0)::int ag, (mc.sonuc->'skor'->>1)::int yg from kulube.mac mc
      where mc.sezon_id = p_sezon and mc.tur = 'lig' and mc.durum = 'bitti'
    union all
    select mc.dep, mc.ev, (mc.sonuc->'skor'->>1)::int, (mc.sonuc->'skor'->>0)::int from kulube.mac mc
      where mc.sezon_id = p_sezon and mc.tur = 'lig' and mc.durum = 'bitti'),
  oz as (
    select tk.k, count(sk.ag)::int o, (count(*) filter (where sk.ag > sk.yg))::int g, (count(*) filter (where sk.ag = sk.yg))::int b,
           (count(*) filter (where sk.ag < sk.yg))::int m, coalesce(sum(sk.ag), 0)::int a, coalesce(sum(sk.yg), 0)::int y
    from tk left join sk on sk.k = tk.k group by tk.k),
  oz2 as (select oz.*, 3 * oz.g + oz.b p from oz),
  ik as (   -- aralarındaki maçlar
    select o1.k, coalesce(sum(case when sk.ag > sk.yg then 3 when sk.ag = sk.yg then 1 else 0 end), 0) ip
    from oz2 o1 left join sk on sk.k = o1.k and sk.r in (select o2.k from oz2 o2 where o2.k <> o1.k and o2.p = o1.p and o2.a - o2.y = o1.a - o1.y and o2.a = o1.a)
    group by o1.k)
  select oz2.k, kl.sistem, oz2.o, oz2.g, oz2.b, oz2.m, oz2.a, oz2.y, oz2.p,
         case when kl.sistem then null else (row_number() over (partition by kl.sistem order by oz2.p desc, oz2.a - oz2.y desc, oz2.a desc, ik.ip desc,
                                                                 kulube.kura((select tohum from s), 'sira:' || oz2.k)))::int end
  from oz2 join ik on ik.k = oz2.k join kulube.kulup kl on kl.id = oz2.k
  order by oz2.p desc, oz2.a - oz2.y desc, oz2.a desc, ik.ip desc, kulube.kura((select tohum from s), 'sira:' || oz2.k)
$f$;

-- ---------- kupa ----------
-- 13–16 menajer → 4 grup, 17–20 → 5 grup; gruplar 4'lü, eksik yer sistem takımıyla dolar (bir grupta en çok bir sistem).
create or replace function kulube.grup_sayisi(p_menajer integer) returns integer language sql immutable set search_path to '' as $f$
  select case when p_menajer between 13 and 16 then 4 when p_menajer between 17 and 20 then 5 end
$f$;

create or replace function kulube.kupa_kur(p_sezon bigint) returns integer language plpgsql security definer set search_path to '' as $f$
declare s kulube.sezon; t bigint[]; m integer; gs integer; i integer; g integer; u bigint[]; sk bigint; k integer := 0;
begin
  select * into s from kulube.sezon where id = p_sezon;
  select array_agg(x order by kulube.kura(s.tohum, 'kupa:' || x)) into t from kulube.menajerler(s.team_id) x;
  m := cardinality(t); gs := kulube.grup_sayisi(m);
  if gs is null then raise exception 'menajer_sayisi'; end if;
  sk := kulube.sistem_kulup(s.team_id);
  for g in 1 .. gs loop
    u := '{}';
    for i in 0 .. m - 1 loop if i % gs = g - 1 then u := u || t[i + 1]; end if; end loop;
    if cardinality(u) < 4 then u := u || sk; end if;
    for i in 1 .. 4 loop insert into kulube.kupa_grup (sezon_id, grup, kulup_id, yer) values (s.id, g, u[i], i); end loop;
    -- 3 tur, Cumartesi 21.30: 1–4, 2–3 · 3–1, 4–2 · 1–2, 3–4
    insert into kulube.fikstur (sezon_id, tur, asama, hafta, zaman, ev, dep, tur_no, grup) values
      (s.id, 'kupa', 'grup', 1, kulube.sezon_an(s.baslangic, 1, 5, kulube.mac_saat()), u[1], u[4], 1, g),
      (s.id, 'kupa', 'grup', 1, kulube.sezon_an(s.baslangic, 1, 5, kulube.mac_saat()), u[2], u[3], 1, g),
      (s.id, 'kupa', 'grup', 2, kulube.sezon_an(s.baslangic, 2, 5, kulube.mac_saat()), u[3], u[1], 2, g),
      (s.id, 'kupa', 'grup', 2, kulube.sezon_an(s.baslangic, 2, 5, kulube.mac_saat()), u[4], u[2], 2, g),
      (s.id, 'kupa', 'grup', 3, kulube.sezon_an(s.baslangic, 3, 5, kulube.mac_saat()), u[1], u[2], 3, g),
      (s.id, 'kupa', 'grup', 3, kulube.sezon_an(s.baslangic, 3, 5, kulube.mac_saat()), u[3], u[4], 3, g);
    k := k + 6;
  end loop;
  return k;
end $f$;

-- grup sırası. Grup içinde: puan, averaj, atılan, aralarındaki maçlar, kura; sistem takımı derece almaz (yerine sıradaki menajer geçer).
-- Gruplar arası kıyas için (birinciler, ikinciler, İkinci kupa sırası) sistem takımıyla oynanan maçlar sayılmaz ve maç başına bakılır
-- (sistemli grupta menajer 2, sistemsiz grupta 3 maç oynar).
create or replace function kulube.grup_sira(p_sezon bigint) returns table (grup smallint, kulup bigint, sistem boolean, derece integer,
  p integer, av integer, a integer, xo integer, xp integer, xav integer, xa integer, kura bigint) language sql stable security definer set search_path to '' as $f$
  with s as (select * from kulube.sezon where id = p_sezon),
  sk as (
    select f.grup, mc.ev k, mc.dep r, (mc.sonuc->'skor'->>0)::int ag, (mc.sonuc->'skor'->>1)::int yg
      from kulube.fikstur f join kulube.mac mc on mc.id = f.mac_id where f.sezon_id = p_sezon and f.asama = 'grup' and mc.durum = 'bitti'
    union all
    select f.grup, mc.dep, mc.ev, (mc.sonuc->'skor'->>1)::int, (mc.sonuc->'skor'->>0)::int
      from kulube.fikstur f join kulube.mac mc on mc.id = f.mac_id where f.sezon_id = p_sezon and f.asama = 'grup' and mc.durum = 'bitti'),
  sk2 as (select sk.*, case when sk.ag > sk.yg then 3 when sk.ag = sk.yg then 1 else 0 end pu, rk.sistem rsis from sk join kulube.kulup rk on rk.id = sk.r),
  oz as (
    select kg.grup, kg.kulup_id k, kl.sistem,
           coalesce(sum(sk2.pu), 0)::int p, coalesce(sum(sk2.ag - sk2.yg), 0)::int av, coalesce(sum(sk2.ag), 0)::int a,
           (count(sk2.ag) filter (where not sk2.rsis))::int xo, coalesce(sum(sk2.pu) filter (where not sk2.rsis), 0)::int xp,
           coalesce(sum(sk2.ag - sk2.yg) filter (where not sk2.rsis), 0)::int xav, coalesce(sum(sk2.ag) filter (where not sk2.rsis), 0)::int xa
    from kulube.kupa_grup kg join kulube.kulup kl on kl.id = kg.kulup_id left join sk2 on sk2.k = kg.kulup_id and sk2.grup = kg.grup
    where kg.sezon_id = p_sezon group by kg.grup, kg.kulup_id, kl.sistem),
  ik as (
    select o1.grup, o1.k, coalesce(sum(sk2.pu), 0) ip from oz o1 left join sk2 on sk2.k = o1.k and sk2.grup = o1.grup
      and sk2.r in (select o2.k from oz o2 where o2.grup = o1.grup and o2.k <> o1.k and o2.p = o1.p and o2.av = o1.av and o2.a = o1.a)
    group by o1.grup, o1.k)
  select oz.grup, oz.k, oz.sistem,
         case when oz.sistem then null else (row_number() over (partition by oz.grup, oz.sistem order by oz.p desc, oz.av desc, oz.a desc, ik.ip desc,
                                                                 kulube.kura((select tohum from s), 'grup:' || oz.k)))::int end,
         oz.p, oz.av, oz.a, oz.xo, oz.xp, oz.xav, oz.xa, kulube.kura((select tohum from s), 'grup:' || oz.k)
  from oz join ik on ik.k = oz.k and ik.grup = oz.grup
$f$;

-- eleme maçı ekle
create or replace function kulube.eleme_ekle(p_sezon bigint, p_tur text, p_asama text, p_hafta integer, p_ev text, p_dep text, p_sira integer)
returns bigint language plpgsql security definer set search_path to '' as $f$
declare s kulube.sezon; yeni bigint;
begin
  select * into s from kulube.sezon where id = p_sezon;
  insert into kulube.fikstur (sezon_id, tur, asama, hafta, zaman, ev_kaynak, dep_kaynak, sira)
    values (s.id, p_tur, p_asama, p_hafta, kulube.sezon_an(s.baslangic, p_hafta, 5, kulube.mac_saat()), p_ev, p_dep, p_sira)
    returning fikstur.id into yeni;
  return yeni;
end $f$;

-- Gruplar bitince eleme ağaçları kurulur (bir kez).
-- Ana kupa (8): 4 grupta A1–B2, C1–D2 | B1–A2, D1–C2. 6 grupta B1–İ2, B4–B5 | B2–İ1, B3–B6 (en iyi 2 ikinci). 5 grupta birinciler B1..B5 ve en iyi 3 ikinci İ1..İ3 (maç başına, sistem maçları hariç):
--   B1–İ3, B4–B5 | B2–İ2, B3–İ1 (aynı gruptan birinci ile ikinci eşleşmesin diye gerekirse ikinciler yer değiştirir).
-- İkinci kupa: geri kalan menajerler grup derecesi, sonra maç başına sonuçla sıralanır. 8'den azsa üst sıradakiler çeyrekte bay geçer;
--   8'den çoksa 4. hafta ön eleme (fazlalık kadar maç: en alt sıradakiler birbiriyle, üstteki alttakiyle), çeyrek 5., yarı 6. hafta.
-- Final ve 3.'lük 7. hafta. Ev sahibi üst sıradaki takım.
create or replace function kulube.eleme_kur(p_sezon bigint) returns integer language plpgsql security definer set search_path to '' as $f$
declare s kulube.sezon; gs integer; b bigint[]; ik bigint[]; ikb bigint[]; ikg integer[]; bg integer[]; q bigint[] := '{}'; perm integer[];
        ok boolean; i integer; j integer; n integer; seed bigint[]; slot text[]; on_sayi integer; h_c integer; h_y integer;
        qf bigint[] := '{}'; sf1 bigint; sf2 bigint; x bigint;
begin
  select * into s from kulube.sezon where id = p_sezon for update;
  if exists (select 1 from kulube.fikstur where sezon_id = s.id and asama in ('ceyrek', 'on_eleme')) then return 0; end if;
  if exists (select 1 from kulube.fikstur f left join kulube.mac mc on mc.id = f.mac_id
             where f.sezon_id = s.id and f.asama = 'grup' and coalesce(mc.durum, '') <> 'bitti') then return 0; end if;
  select max(grup) into gs from kulube.kupa_grup where sezon_id = s.id;
  -- birinciler ve ikinciler (gruba göre)
  if gs = 4 then
    q := array[
      (select kulup from kulube.grup_sira(s.id) where grup = 1 and derece = 1), (select kulup from kulube.grup_sira(s.id) where grup = 2 and derece = 2),
      (select kulup from kulube.grup_sira(s.id) where grup = 3 and derece = 1), (select kulup from kulube.grup_sira(s.id) where grup = 4 and derece = 2),
      (select kulup from kulube.grup_sira(s.id) where grup = 2 and derece = 1), (select kulup from kulube.grup_sira(s.id) where grup = 1 and derece = 2),
      (select kulup from kulube.grup_sira(s.id) where grup = 4 and derece = 1), (select kulup from kulube.grup_sira(s.id) where grup = 3 and derece = 2)];
  else
    select array_agg(kulup order by xp::numeric / greatest(xo, 1) desc, xav::numeric / greatest(xo, 1) desc, xa::numeric / greatest(xo, 1) desc, kura),
           array_agg(grup::int order by xp::numeric / greatest(xo, 1) desc, xav::numeric / greatest(xo, 1) desc, xa::numeric / greatest(xo, 1) desc, kura)
      into b, bg from kulube.grup_sira(s.id) where derece = 1;
    select array_agg(kulup order by o), array_agg(grup::int order by o) into ik, ikg from (
      select kulup, grup, row_number() over (order by xp::numeric / greatest(xo, 1) desc, xav::numeric / greatest(xo, 1) desc,
                                                       xa::numeric / greatest(xo, 1) desc, kura) o
      from kulube.grup_sira(s.id) where derece = 2 order by o limit 8 - gs) z;
    if gs = 5 then
      -- B1–İ3, B2–İ2, B3–İ1; aynı grup olmasın diye ikincilerin sırası değişebilir
      ok := false;
      foreach perm slice 1 in array array[[3,2,1],[2,3,1],[3,1,2],[1,3,2],[2,1,3],[1,2,3]] loop
        if bg[1] <> ikg[perm[1]] and bg[2] <> ikg[perm[2]] and bg[3] <> ikg[perm[3]] then ok := true; exit; end if;
      end loop;
      if not ok then perm := array[3,2,1]; end if;
      q := array[b[1], ik[perm[1]], b[4], b[5], b[2], ik[perm[2]], b[3], ik[perm[3]]];
    else
      -- 6 grup (21 – 24 menajer): B1–İ2, B4–B5 | B2–İ1, B3–B6; B1 ile İ2 aynı gruptansa ikinciler yer değiştirir
      if bg[1] = ikg[2] or bg[2] = ikg[1] then perm := array[1,2]; else perm := array[2,1]; end if;
      if bg[1] = ikg[perm[1]] or bg[2] = ikg[perm[2]] then perm := array[2,1]; end if;
      q := array[b[1], ik[perm[1]], b[4], b[5], b[2], ik[perm[2]], b[3], b[6]];
    end if;
  end if;
  for i in 0 .. 3 loop
    qf := qf || kulube.eleme_ekle(s.id, 'kupa', 'ceyrek', 4, 'k:' || q[2 * i + 1], 'k:' || q[2 * i + 2], i + 1);
  end loop;
  sf1 := kulube.eleme_ekle(s.id, 'kupa', 'yari', 5, 'g:' || qf[1], 'g:' || qf[2], 1);
  sf2 := kulube.eleme_ekle(s.id, 'kupa', 'yari', 5, 'g:' || qf[3], 'g:' || qf[4], 2);
  perform kulube.eleme_ekle(s.id, 'kupa', 'final', 7, 'g:' || sf1, 'g:' || sf2, 1);
  perform kulube.eleme_ekle(s.id, 'kupa', 'ucunculuk', 7, 'm:' || sf1, 'm:' || sf2, 1);

  -- İkinci kupa
  select array_agg(kulup order by derece, xp::numeric / greatest(xo, 1) desc, xav::numeric / greatest(xo, 1) desc, xa::numeric / greatest(xo, 1) desc, kura)
    into seed from kulube.grup_sira(s.id) where not sistem and not kulup = any(q);
  n := coalesce(cardinality(seed), 0);
  if n < 2 then return 4; end if;
  if n > 8 then h_c := 5; h_y := 6; else h_c := 4; h_y := 5; end if;
  slot := array_fill(null::text, array[8]);
  on_sayi := greatest(n - 8, 0);
  for i in 1 .. least(n, 8) - on_sayi loop slot[i] := 'k:' || seed[i]; end loop;
  for j in 1 .. on_sayi loop   -- ön eleme: sıra (16−n+j) ile (n+1−j)
    x := kulube.eleme_ekle(s.id, 'kupa2', 'on_eleme', 4, 'k:' || seed[16 - n + j], 'k:' || seed[n + 1 - j], j);
    slot[16 - n + j] := 'g:' || x;
  end loop;
  -- çeyrek: 1–8, 4–5, 2–7, 3–6; boş yer bay (takım doğrudan yarı finale)
  qf := '{}';
  declare cift integer[] := array[1,8,4,5,2,7,3,6]; yk text[] := '{}';
  begin
    for i in 0 .. 3 loop
      if slot[cift[2 * i + 1]] is null and slot[cift[2 * i + 2]] is null then yk := yk || null::text;
      elsif slot[cift[2 * i + 2]] is null then yk := yk || slot[cift[2 * i + 1]];
      elsif slot[cift[2 * i + 1]] is null then yk := yk || slot[cift[2 * i + 2]];
      else yk := yk || ('g:' || kulube.eleme_ekle(s.id, 'kupa2', 'ceyrek', h_c, slot[cift[2 * i + 1]], slot[cift[2 * i + 2]], i + 1));
      end if;
    end loop;
    if yk[1] is not null and yk[2] is not null then sf1 := kulube.eleme_ekle(s.id, 'kupa2', 'yari', h_y, yk[1], yk[2], 1);
    end if;
    if yk[3] is not null and yk[4] is not null then sf2 := kulube.eleme_ekle(s.id, 'kupa2', 'yari', h_y, yk[3], yk[4], 2);
    end if;
    -- en az 5 takım olduğundan (13 menajerde 5) iki yarı final de var
    if sf1 is not null and sf2 is not null then
      perform kulube.eleme_ekle(s.id, 'kupa2', 'final', 7, 'g:' || sf1, 'g:' || sf2, 1);
      perform kulube.eleme_ekle(s.id, 'kupa2', 'ucunculuk', 7, 'm:' || sf1, 'm:' || sf2, 1);
    end if;
  end;
  return 1;
end $f$;

-- kaynak çöz: 'k:<kulup>' → kulüp; 'g:<fikstur>' → kazanan; 'm:<fikstur>' → kaybeden (maç bitmediyse null)
create or replace function kulube.kaynak(p text) returns bigint language plpgsql stable security definer set search_path to '' as $f$
declare f kulube.fikstur; mc kulube.mac; g bigint;
begin
  if p is null then return null; end if;
  if p like 'k:%' then return substr(p, 3)::bigint; end if;
  select * into f from kulube.fikstur where id = substr(p, 3)::bigint;
  select * into mc from kulube.mac where id = f.mac_id;
  g := kulube.mac_galip(mc);
  if g is null then return null; end if;
  if p like 'g:%' then return g; end if;
  return case when g = mc.ev then mc.dep else mc.ev end;
end $f$;

-- kupa ödülü (Ter; final ve 3.'lük bitince bir kez) ve müze kaydı (kupa kazananı)
create or replace function kulube.kupa_odul(p_fikstur bigint) returns integer language plpgsql security definer set search_path to '' as $f$
declare f kulube.fikstur; mc kulube.mac; s kulube.sezon; g bigint; y bigint; od jsonb; ad text; n integer := 0;
begin
  select * into f from kulube.fikstur where id = p_fikstur;
  select * into mc from kulube.mac where id = f.mac_id;
  g := kulube.mac_galip(mc);
  if g is null or f.asama not in ('final', 'ucunculuk') then return 0; end if;
  select * into s from kulube.sezon where id = f.sezon_id;
  y := case when g = mc.ev then mc.dep else mc.ev end;
  od := kulube.ayar() -> 'odul' -> f.tur;
  ad := case when f.tur = 'kupa' then 'Kupa' else 'İkinci kupa' end;
  if f.asama = 'final' then
    if not exists (select 1 from kulube.ter_hareket where istek = md5('kupa' || f.id || ':' || g)::uuid) then
      perform kulube.ter(g, (od->>0)::int, 'kupa_odul', f.id::text, md5('kupa' || f.id || ':' || g)::uuid);
      perform kulube.ter(y, (od->>1)::int, 'kupa_odul', f.id::text, md5('kupa' || f.id || ':' || y)::uuid);
      perform kulube.gelen_ekle(g, 'bilgi', '+' || (od->>0) || ' Ter — ' || ad || ' şampiyonu oldun', jsonb_build_object('fikstur', f.id));
      perform kulube.gelen_ekle(y, 'bilgi', '+' || (od->>1) || ' Ter — ' || ad || ' ikincisi oldun', jsonb_build_object('fikstur', f.id));
      insert into kulube.muze (kulup_id, sezon_no, neden, zaman) values (g, s.no, f.tur, kulube.simdi());
      n := 2;
    end if;
  else
    if not exists (select 1 from kulube.ter_hareket where istek = md5('kupa' || f.id || ':' || g)::uuid) then
      perform kulube.ter(g, (od->>2)::int, 'kupa_odul', f.id::text, md5('kupa' || f.id || ':' || g)::uuid);
      perform kulube.gelen_ekle(g, 'bilgi', '+' || (od->>2) || ' Ter — ' || ad || ' üçüncüsü oldun', jsonb_build_object('fikstur', f.id));
      n := 1;
    end if;
  end if;
  return n;
end $f$;

-- kupa ilerlemesi: gruplar bitince ağaç kurulur; takımı belli olan eleme fikstürü doldurulur ve maç kaydı açılır; ödüller ödenir
create or replace function kulube.kupa_ilerle(p_sezon bigint) returns integer language plpgsql security definer set search_path to '' as $f$
declare f kulube.fikstur; n integer := 0; e bigint; d bigint;
begin
  perform kulube.eleme_kur(p_sezon);
  for f in select * from kulube.fikstur where sezon_id = p_sezon and asama is distinct from 'grup' and tur <> 'lig' and mac_id is null order by hafta, id loop
    e := coalesce(f.ev, kulube.kaynak(f.ev_kaynak)); d := coalesce(f.dep, kulube.kaynak(f.dep_kaynak));
    if e is not null and d is not null then
      update kulube.fikstur set ev = e, dep = d where id = f.id;
      perform kulube.mac_ac(f.id);
      n := n + 1;
    end if;
  end loop;
  for f in select * from kulube.fikstur where sezon_id = p_sezon and asama in ('final', 'ucunculuk') and mac_id is not null loop
    perform kulube.kupa_odul(f.id);
  end loop;
  return n;
end $f$;

-- ---------- sezon başı ve sonu ----------
-- Sezon başı (başlangıç Pazartesisi 00.00): lig ve kupa kurulur, herkese başlangıç paketi, sistem takımı ayarlanır, maç kayıtları açılır.
-- Menajer sayısı 13–20 dışındaysa başlamaz; neden sezon kaydına yazılır, yönetici görür.
create or replace function kulube.sezon_baslat(p_sezon bigint) returns boolean language plpgsql security definer set search_path to '' as $f$
declare s kulube.sezon; m integer; k bigint; f bigint;
begin
  select * into s from kulube.sezon where id = p_sezon for update;
  if s.durum <> 'kurulum' then return false; end if;
  select count(*) into m from kulube.menajerler(s.team_id);
  if kulube.grup_sayisi(m) is null then
    update kulube.sezon set hata = 'menajer_sayisi:' || m where id = s.id;
    return false;
  end if;
  perform kulube.lig_kur(s.id);
  perform kulube.kupa_kur(s.id);
  for k in select x from kulube.menajerler(s.team_id) x loop
    perform kulube.baslangic(k, s.id);
    update kulube.kadro set sahada = '{}', yedek = '{}', guncelleme = kulube.simdi() where kulup_id = k;
  end loop;
  update kulube.sezon set durum = 'suruyor', hafta = 1, hata = null where id = s.id;
  perform kulube.sistem_ayarla(s.id);
  for f in select id from kulube.fikstur where sezon_id = s.id and ev is not null and dep is not null loop perform kulube.mac_ac(f); end loop;
  return true;
end $f$;

-- Sezon sonu (8. haftadan sonraki Pazartesi 00.00): lig ödülü (şampiyona ücretsiz tesis seviyesi, ikinciye yarı fiyat, üçüncüye %25;
-- daha iyi indirimi varsa o kalır), şampiyon müzeye, Haftanın oyuncusu kartları müzeye. Karma sıfırlama: Ter, kadro, kondisyon,
-- antrenman sıfır; kartlar sezona bağlı olduğu için yeni sezonda yeni başlangıç paketi gelir. Tesis, müze, seviye kalır.
create or replace function kulube.sezon_bitir(p_sezon bigint) returns boolean language plpgsql security definer set search_path to '' as $f$
declare s kulube.sezon; r record; ind jsonb := kulube.ayar() #> '{odul,lig_indirim}'; k kulube.kulup; c kulube.kart;
begin
  select * into s from kulube.sezon where id = p_sezon for update;
  if s.durum <> 'suruyor' then return false; end if;
  for r in select * from kulube.lig_sira(s.id) where sira between 1 and 3 loop
    update kulube.kulup set indirim = greatest(indirim, (ind->>(r.sira - 1))::int) where id = r.kulup;
    perform kulube.gelen_ekle(r.kulup, 'bilgi', 'Ligi ' || r.sira || '. bitirdin · ödül: ' ||
      case r.sira when 1 then 'bir tesis yükseltmesi ücretsiz' when 2 then 'bir tesis yükseltmesi yarı fiyat' else 'bir tesis yükseltmesinde %25 indirim' end,
      jsonb_build_object('sezon', s.no, 'sira', r.sira));
    if r.sira = 1 then insert into kulube.muze (kulup_id, sezon_no, neden, zaman) values (r.kulup, s.no, 'sampiyon', kulube.simdi()); end if;
  end loop;
  for c in select * from kulube.kart where sezon_id = s.id and kademe = 3 loop
    insert into kulube.muze (kulup_id, player_id, kademe, sezon_no, neden, zaman) values (c.kulup_id, c.player_id, 3, s.no, 'hafta_oyuncusu', kulube.simdi());
    delete from kulube.kart where id = c.id;
  end loop;
  for k in select * from kulube.kulup where team_id = s.team_id order by id for update loop
    if k.ter > 0 then perform kulube.ter(k.id, -k.ter, 'sezon_sonu', s.no::text, md5('sezon_sonu' || s.id || ':' || k.id)::uuid); end if;
    update kulube.kulup set kondisyon = '{}', kond_zaman = kulube.simdi(), antrenman = '{"sut":0,"pas":0,"savunma":0}', antrenman_gun = null where id = k.id;
    update kulube.kadro set sahada = '{}', yedek = '{}', guncelleme = kulube.simdi() where kulup_id = k.id;
  end loop;
  perform kulube.saha_kapat(s.id, false);
  update kulube.sezon set durum = 'bitti' where id = s.id;
  return true;
end $f$;

-- ---------- haftalık özet (Pazar 21.00; gelen kutusu; telefona gönderilmesi 7. adımda) ----------
create or replace function kulube.haftalik_ozet(p_team integer) returns integer language plpgsql security definer set search_path to '' as $f$
declare k kulube.kulup; s kulube.sezon; hb timestamptz := kulube.hafta_bas(); sira integer; ter integer; spon integer; kad text; n integer := 0;
begin
  s := kulube.aktif_sezon(p_team);
  for k in select * from kulube.kulup where id in (select kulube.menajerler(p_team)) order by id loop   -- sezon dolu kulübe özet yok
    sira := case when s.id is not null then (select x.sira from kulube.lig_sira(s.id) x where x.kulup = k.id) end;
    select coalesce(sum(miktar), 0) into ter from kulube.ter_hareket where kulup_id = k.id and miktar > 0 and zaman >= hb;
    select count(*) into spon from kulube.sponsor sp, jsonb_array_elements(sp.hedefler) e
      where sp.kulup_id = k.id and sp.hafta = (hb at time zone 'Europe/Istanbul')::date and e->>'durum' = 'tuttu';
    select case when k.meydan_puan >= 260 then 'Elmas' when k.meydan_puan >= 180 then 'Altın' when k.meydan_puan >= 120 then 'Gümüş'
                when k.meydan_puan >= 50 then 'Bronz' else 'kademesiz' end into kad;
    perform kulube.gelen_ekle(k.id, 'bilgi',
      'Haftalık özet · ' || coalesce('ligde ' || sira || '. sıradasın · ', '') || 'bu hafta +' || ter || ' Ter · Meydan: ' || kad ||
      ' · sponsor: ' || spon || '/3 hedef',
      jsonb_build_object('tur', 'haftalik_ozet', 'sira', sira, 'ter', ter, 'meydan', kad, 'sponsor', spon));
    n := n + 1;
  end loop;
  return n;
end $f$;

-- ---------- gerçek maç: sahadan kartlar ve Haftanın oyuncusu (Mantık kararı, 3 Aralık gece) ----------
-- Yelek'te biten iç maç (durumu 'bitti', maç notları yazılmış) süren sezonun başlangıcından sonra oynandıysa bir kez işlenir.
-- Adaylar: maç notu en yüksek 3 oyuncu (misafir hariç); eşitlikte gol + asist, sonra Maçın Adamı, sonra reyting. Herkese aynı 3 aday;
-- menajer birini seçer, kart Bronz gelir. Seçim bir sonraki gerçek maç işlenene kadar açık; seçmeyene adayların birincisi verilir.
-- Adayların birincisi Haftanın oyuncusu: Salı 12.00'de (veri sonra işlendiyse o an) açık artırmaya çıkar, Çarşamba 21.00'de biter.
create or replace function kulube.saha_adaylar(p_match uuid) returns uuid[] language sql stable security definer set search_path to '' as $f$
  select coalesce(array_agg(z.id order by z.nt desc, z.ga desc, z.mo desc, z.ry desc, z.id), '{}') from (
    select p.id, nullif(n.value->>'n', '')::numeric nt,
           coalesce(nullif(m.stats->(p.id::text)->>'g', '')::numeric, 0) + coalesce(nullif(m.stats->(p.id::text)->>'a', '')::numeric, 0) ga,
           coalesce(m.motm = p.id, false) mo, kulube.reyting(coalesce(p.attrs, '{}'::jsonb), p.pos, p.epos) ry
    from public.matches m cross join lateral jsonb_each(coalesce(m.notes, '{}'::jsonb)) n
    join public.players p on p.id::text = n.key
    where m.id = p_match and p.team_id = m.team_id and not coalesce(p.guest, false) and nullif(n.value->>'n', '') is not null
    order by 2 desc, 3 desc, 4 desc, 5 desc, p.id limit 3) z
$f$;

-- sahadan kartı ver: Bronz; elde aynı ya da daha iyisi varsa değerin yarısı Ter olarak döner
create or replace function kulube.saha_ver(p_kulup bigint, p_sezon bigint, p_player uuid, p_match uuid) returns jsonb
language plpgsql security definer set search_path to '' as $f$
declare r text; t integer := 0;
begin
  r := kulube.kart_ver(p_kulup, p_sezon, p_player, 0, 'sahadan');
  if r = 'var' then
    t := round(kulube.deger(p_player, 0) * kulube.ai('{kart,satis_yuzde}') / 100.0)::int;
    if t > 0 then perform kulube.ter(p_kulup, t, 'sahadan_kopya', p_match::text, md5('saha' || p_kulup || ':' || p_match)::uuid); end if;
  end if;
  return jsonb_build_object('kart', r, 'ter', t);
end $f$;

-- açık seçimleri kapat: seçmeyene adayların birincisi verilir (sezon bittiyse kart verilmez)
create or replace function kulube.saha_kapat(p_sezon bigint, p_ver boolean) returns integer language plpgsql security definer set search_path to '' as $f$
declare x kulube.saha_secim; r jsonb; n integer := 0;
begin
  for x in select * from kulube.saha_secim where sezon_id = p_sezon and durum = 'bekliyor' for update loop
    if p_ver then
      r := kulube.saha_ver(x.kulup_id, x.sezon_id, x.adaylar[1], x.match_id);
      update kulube.saha_secim set durum = 'otomatik', secilen = x.adaylar[1], sonuc = r, secim_zaman = kulube.simdi()
        where kulup_id = x.kulup_id and match_id = x.match_id;
      perform kulube.gelen_ekle(x.kulup_id, 'bilgi', 'Sahadan kart seçilmedi; adayların birincisi verildi' ||
        case when r->>'kart' = 'var' then ' (kadronda vardı, +' || (r->>'ter') || ' Ter)' else '' end,
        jsonb_build_object('tur', 'sahadan_kart_otomatik', 'match', x.match_id, 'player_id', x.adaylar[1]));
    else
      update kulube.saha_secim set durum = 'kapandi', secim_zaman = kulube.simdi() where kulup_id = x.kulup_id and match_id = x.match_id;
    end if;
    n := n + 1;
  end loop;
  return n;
end $f$;

create or replace function kulube.saha_tara(p_team integer) returns integer language plpgsql security definer set search_path to '' as $f$
declare s kulube.sezon; mt record; n integer := 0; ad uuid[]; k bigint; hbd date; sali timestamptz; carsamba timestamptz; ac boolean;
begin
  s := kulube.aktif_sezon(p_team);
  if s.id is null then return 0; end if;
  for mt in select m.id from public.matches m
            where m.team_id = p_team and m.state = 'bitti' and coalesce(m.kind, 'ic') = 'ic'
              and coalesce(m.notes, '{}'::jsonb) not in ('{}'::jsonb, '[]'::jsonb, 'null'::jsonb)
              and m.finished_at >= (s.baslangic::timestamp at time zone 'Europe/Istanbul')
              and not exists (select 1 from kulube.saha_mac x where x.match_id = m.id)
            order by m.finished_at loop
    ad := kulube.saha_adaylar(mt.id);
    ac := false;
    if cardinality(ad) > 0 then
      perform kulube.saha_kapat(s.id, true);
      for k in select x from kulube.menajerler(p_team) x loop
        insert into kulube.saha_secim (kulup_id, match_id, sezon_id, adaylar, zaman) values (k, mt.id, s.id, ad, kulube.simdi());
        perform kulube.gelen_ekle(k, 'is', 'Sahadan kart seç', jsonb_build_object('tur', 'sahadan_kart', 'match', mt.id, 'adaylar', to_jsonb(ad)));
      end loop;
      -- Haftanın oyuncusu: haftada bir; veri Salı 12.00'den sonra işlendiyse artırma hemen açılır, Çarşamba 21.00'den sonraysa o hafta açılmaz
      insert into kulube.hafta_oyuncu (sezon_id, hafta, player_id) values (s.id, s.hafta, ad[1]) on conflict do nothing;
      if found then
        hbd := (kulube.hafta_bas() at time zone 'Europe/Istanbul')::date;
        sali := kulube.sezon_an(hbd, 1, 1, time '12:00'); carsamba := kulube.sezon_an(hbd, 1, 2, time '21:00');
        if kulube.simdi() >= sali and kulube.simdi() < carsamba then
          ac := kulube.artirma_ac(s.id, ad[1], kulube.simdi(), carsamba) is not null;
        end if;
      end if;
    end if;
    insert into kulube.saha_mac (match_id, team_id, sezon_id, islenme, sonuc)
      values (mt.id, p_team, s.id, kulube.simdi(), jsonb_build_object('adaylar', to_jsonb(ad), 'artirma', ac));
    n := n + 1;
  end loop;
  return n;
end $f$;

-- menajer sahadan kartını seçer
create or replace function public.kb_saha_sec(p_match uuid, p_player uuid, p_istek uuid) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare bs record; x kulube.saha_secim; s kulube.sezon; r jsonb;
begin
  perform kulube.kapi();
  bs := kulube.basla(p_istek);
  if kulube.giris_hatasi(bs.me) is not null then return kulube.giris_hatasi(bs.me); end if;
  if bs.onceki is not null then return bs.onceki; end if;
  if p_istek is null then return kulube.hata('istek'); end if;
  select * into x from kulube.saha_secim where kulup_id = bs.me and match_id = p_match for update;
  if x.kulup_id is null or x.durum <> 'bekliyor' then return kulube.hata('yok'); end if;
  if not p_player = any(x.adaylar) then return kulube.hata('aday'); end if;
  s := kulube.aktif_sezon((select team_id from kulube.kulup where id = bs.me));
  if s.id is distinct from x.sezon_id then return kulube.hata('sezon'); end if;
  r := kulube.saha_ver(bs.me, x.sezon_id, p_player, p_match);
  update kulube.saha_secim set durum = 'secti', secilen = p_player, sonuc = r, secim_zaman = kulube.simdi()
    where kulup_id = bs.me and match_id = p_match;
  return kulube.bitir(bs.me, p_istek, 'saha_sec', jsonb_build_object('ok', true) || r);
end $f$;

-- açık sahadan kart seçimleri: adaylar (mevki, reyting) ve elde varsa dönecek Ter ("Kadronda var · +X Ter")
create or replace function public.kb_saha() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare me bigint;
begin
  perform kulube.kapi();
  me := kulube.benim();
  if kulube.giris_hatasi(me) is not null then return kulube.giris_hatasi(me); end if;
  return jsonb_build_object('ok', true, 'secimler', coalesce((
    select jsonb_agg(jsonb_build_object('match', x.match_id, 'zaman', x.zaman, 'adaylar', (
      select jsonb_agg(jsonb_build_object('player_id', p.id, 'mevki', kulube.mevki(p.pos, p.epos),
               'reyting', kulube.reyting(coalesce(p.attrs, '{}'::jsonb), p.pos, p.epos) / 100,
               'kadronda', exists (select 1 from kulube.kart c where c.kulup_id = me and c.sezon_id = x.sezon_id and c.player_id = p.id and c.kademe < 3),
               'ter', case when exists (select 1 from kulube.kart c where c.kulup_id = me and c.sezon_id = x.sezon_id and c.player_id = p.id and c.kademe < 3)
                           then round(kulube.deger(p.id, 0) * kulube.ai('{kart,satis_yuzde}') / 100.0)::int end) order by u.o)
      from unnest(x.adaylar) with ordinality u(pid, o) join public.players p on p.id = u.pid)) order by x.zaman)
    from kulube.saha_secim x where x.kulup_id = me and x.durum = 'bekliyor'), '[]'::jsonb));
end $f$;

-- Kart değerinin haftalık oynaması: performanstan değişim yüzdesini hesaplayan kural henüz yok (yalnız sınırlar belli);
-- kural gelince kulube.carpan_uygula ile işlenir.
-- kart değeri çarpanı: haftada en çok ±%10 (haftanın başındaki değere göre), toplam %70 – %130
create or replace function kulube.carpan_uygula(p_team integer, p_player uuid, p_degisim integer) returns integer
language plpgsql security definer set search_path to '' as $f$
declare hb date := (kulube.hafta_bas() at time zone 'Europe/Istanbul')::date; d kulube.deger_carpan; w integer := kulube.ai('{kart,deger_oynama_haftalik_yuzde}');
        t integer := kulube.ai('{kart,deger_oynama_toplam_yuzde}'); yeni integer;
begin
  insert into kulube.deger_carpan (team_id, player_id, yuzde, guncelleme, hafta, hafta_bas) values (p_team, p_player, 100, kulube.simdi(), hb, 100)
    on conflict (team_id, player_id) do nothing;
  select * into d from kulube.deger_carpan where team_id = p_team and player_id = p_player for update;
  if d.hafta is distinct from hb then d.hafta := hb; d.hafta_bas := d.yuzde; end if;
  yeni := greatest(100 - t, least(100 + t, greatest(d.hafta_bas - w, least(d.hafta_bas + w, d.yuzde + p_degisim))));
  update kulube.deger_carpan set yuzde = yeni, hafta = d.hafta, hafta_bas = d.hafta_bas, guncelleme = kulube.simdi()
    where team_id = p_team and player_id = p_player;
  return yeni;
end $f$;

-- ---------- zamanlanmış iş ----------
-- bir işi dönem anahtarıyla bir kez işaretler; ilk kez işaretlendiyse true
create or replace function kulube.bir_kez(p_team integer, p_ad text, p_anahtar text) returns boolean language plpgsql security definer set search_path to '' as $f$
begin
  insert into kulube.is_kaydi (team_id, ad, anahtar, zaman) values (p_team, p_ad, p_anahtar, kulube.simdi()) on conflict do nothing;
  return found;
end $f$;

-- bir takımın o anki işleri
create or replace function kulube.tik_takim(p_team integer) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare s kulube.sezon; su timestamptz := kulube.simdi(); hb timestamptz := kulube.hafta_bas(); hbd date; an text; h integer; y jsonb := '{}'::jsonb;
        p uuid;
begin
  hbd := (hb at time zone 'Europe/Istanbul')::date;
  an := to_char(hbd, 'YYYY-MM-DD');
  -- sezon başı
  select * into s from kulube.sezon where team_id = p_team and durum = 'kurulum' order by no desc limit 1;
  if s.id is not null and su >= (s.baslangic::timestamp at time zone 'Europe/Istanbul') then
    if kulube.sezon_baslat(s.id) then y := y || '{"sezon_basladi":true}'; end if;
  end if;
  s := kulube.aktif_sezon(p_team);
  -- sezon sonu: 8. haftadan sonraki Pazartesi 00.00
  if s.id is not null and su >= kulube.sezon_an(s.baslangic, 9, 0, time '00:00') then   -- hızlı modda 8 gün
    perform kulube.kupa_ilerle(s.id);
    if kulube.sezon_bitir(s.id) then y := y || '{"sezon_bitti":true}'; end if;
    s := null;
  end if;
  -- Pazartesi 00.00: Meydan puanı yarıya (sezon olmasa da). Yalnız Pazartesi günü içinde yapılır: iş ilk kez hafta ortasında
  -- çalışırsa (ör. canlıya ilk uygulandığı gün) puanı hafta ortasında yarıya indirmesin. Sezon sürüyorsa sponsor hedefleri ve sezon haftası.
  if su < hb + interval '1 day' and kulube.bir_kez(p_team, 'pazartesi', an) then
    perform kulube.meydan_yariya(p_team);
    y := y || '{"pazartesi":true}';
  end if;
  if s.id is not null then
    h := least(8, greatest(1, (hbd - s.baslangic) / (7 / kulube.gun_kat()) + 1));   -- hızlı modda her gün bir oyun haftası
    if s.hafta <> h then update kulube.sezon set hafta = h where id = s.id; s.hafta := h; end if;
    if kulube.bir_kez(p_team, 'sponsor', an) then perform kulube.sponsor_sec(p_team); end if;
    -- Salı 12.00: kart günü
    if su >= kulube.sezon_an(hbd, 1, 1, time '12:00') and kulube.bir_kez(p_team, 'kart_gunu', s.id || ':' || s.hafta) then
      perform kulube.vitrin_kur(s.id);
      perform kulube.sistem_ayarla(s.id);
      select player_id into p from kulube.hafta_oyuncu where sezon_id = s.id and hafta = s.hafta;
      if p is not null then
        perform kulube.artirma_ac(s.id, p, kulube.sezon_an(hbd, 1, 1, time '12:00'), kulube.sezon_an(hbd, 1, 2, time '21:00'));
      end if;
      y := y || '{"kart_gunu":true}';
    end if;
    perform kulube.kupa_ilerle(s.id);
    if kulube.saha_tara(p_team) > 0 then y := y || '{"saha":true}'; end if;
  end if;
  -- Pazar 21.00: Meydan kademe ödülü ve haftalık özet (yalnız sezon sürerken: sezon arasında Ter birikmesin, herkes yeni sezona sıfır Ter'le başlar)
  if s.id is not null and su >= kulube.sezon_an(hbd, 1, 6, time '21:00') and kulube.bir_kez(p_team, 'pazar', an) then
    perform kulube.meydan_kademe_ode(p_team);
    perform kulube.haftalik_ozet(p_team);
    y := y || '{"pazar":true}';
  end if;
  return y;
end $f$;

-- dakikada bir: süresi dolan açık artırma ve Haftanın oyuncusu kartı, sonra her takımın işleri (bir takımın hatası diğerini durdurmaz)
create or replace function kulube.tik() returns jsonb language plpgsql security definer set search_path to '' as $f$
declare t integer; y jsonb := '{}'::jsonb; r jsonb;
begin
  perform kulube.artirma_kapat();
  perform kulube.hafta_karti_sure();
  for t in select distinct team_id from kulube.kulup where not sistem union select distinct team_id from kulube.sezon where durum in ('kurulum', 'suruyor') loop
    begin
      r := kulube.tik_takim(t);
      if r <> '{}'::jsonb then y := y || jsonb_build_object(t::text, r); end if;
    exception when others then
      insert into kulube.is_hata (team_id, zaman, hata) values (t, kulube.simdi(), sqlerrm);
    end;
  end loop;
  return y;
end $f$;

-- ---------- yönetici: sezon açma ve iptal ----------
-- Başlangıç bir Pazartesi olmalı, bugünden önce olamaz; açık ya da süren sezon varken yenisi açılmaz.
-- Sezona, başlangıç anında kulübü olan onaylı üyeler girer (sonradan gelen bir sonraki sezonu bekler).
create or replace function public.kb_sezon_ac(p_baslangic date) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare t integer := private.cur_team(); yeni bigint; no integer; m integer;
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_admin() then return kulube.hata('yetki'); end if;
  if p_baslangic is null or extract(isodow from p_baslangic) <> 1 then return kulube.hata('pazartesi_degil'); end if;
  if p_baslangic < kulube.bugun() then return kulube.hata('gecmis'); end if;
  perform pg_advisory_xact_lock(hashtext('kulube_sezon:' || t));
  if exists (select 1 from kulube.sezon where team_id = t and durum in ('kurulum', 'suruyor')) then return kulube.hata('sezon_var'); end if;
  if exists (select 1 from kulube.sezon where team_id = t and baslangic + 56 > p_baslangic) then return kulube.hata('cakisma'); end if;
  select coalesce(max(s.no), 0) + 1 into no from kulube.sezon s where s.team_id = t;
  insert into kulube.sezon (team_id, no, baslangic, hafta, durum, acan, acilis) values (t, no, p_baslangic, 1, 'kurulum', auth.uid(), kulube.simdi())
    returning sezon.id into yeni;
  select count(*) into m from kulube.menajerler(t);
  return jsonb_build_object('ok', true, 'sezon', yeni, 'no', no, 'baslangic', p_baslangic, 'menajer', m,
                            'uyari', case when kulube.grup_sayisi(m) is null then 'menajer_sayisi' end);
end $f$;

-- başlamamış sezonu iptal (yalnız yönetici)
create or replace function public.kb_sezon_iptal() returns jsonb language plpgsql security definer set search_path to '' as $f$
declare t integer := private.cur_team(); n integer;
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_admin() then return kulube.hata('yetki'); end if;
  delete from kulube.sezon where team_id = t and durum = 'kurulum';
  get diagnostics n = row_count;
  if n = 0 then return kulube.hata('yok'); end if;
  return jsonb_build_object('ok', true);
end $f$;

-- sezonun durumu (herkes): numara, başlangıç, hafta, durum; menajer sayısı ve başlayamadıysa nedeni
create or replace function public.kb_sezon() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare t integer := private.cur_team(); s kulube.sezon;
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_member() then return kulube.hata('auth'); end if;
  select * into s from kulube.sezon where team_id = t order by no desc limit 1;
  return jsonb_build_object('ok', true, 'sezon', case when s.id is not null then
    jsonb_build_object('id', s.id, 'no', s.no, 'baslangic', s.baslangic, 'bitis', s.baslangic + 55, 'hafta', s.hafta, 'durum', s.durum, 'hata', s.hata) end,
    'menajer', (select count(*) from kulube.menajerler(t)), 'yonetici', private.is_admin());
end $f$;

-- ---------- okumaların güncellenmesi ----------
-- lig tablosu: aynı sıralama kuralı (aralarındaki maçlar ve kura dahil), sistem takımı sıra numarası almaz
create or replace function public.kb_tablo(p_sezon bigint default null) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare t integer := private.cur_team(); sz bigint;
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_member() then return kulube.hata('auth'); end if;
  sz := coalesce(p_sezon, kulube.son_sezon(t));
  if not exists (select 1 from kulube.sezon s where s.id = sz and s.team_id = t) then return kulube.hata('yok'); end if;
  return jsonb_build_object('ok', true, 'sezon', sz, 'tablo', coalesce((
    select jsonb_agg(jsonb_build_object('kulup', x.kulup, 'ad', k.ad, 'sistem', x.sistem, 'sira', x.sira, 'o', x.o, 'g', x.g, 'b', x.b, 'm', x.m,
             'a', x.a, 'y', x.y, 'p', x.p))
    from kulube.lig_sira(sz) x join kulube.kulup k on k.id = x.kulup), '[]'::jsonb),
    'gruplar', coalesce((
    select jsonb_agg(jsonb_build_object('grup', x.grup, 'kulup', x.kulup, 'ad', k.ad, 'sistem', x.sistem, 'derece', x.derece, 'p', x.p, 'av', x.av, 'a', x.a)
             order by x.grup, x.derece nulls last)
    from kulube.grup_sira(sz) x join kulube.kulup k on k.id = x.kulup), '[]'::jsonb));
end $f$;

-- fikstür: tur, grup ve ağaçtaki yer de dönüyor
create or replace function public.kb_fikstur(p_sezon bigint default null) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare t integer := private.cur_team(); sz bigint;
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_member() then return kulube.hata('auth'); end if;
  sz := coalesce(p_sezon, kulube.son_sezon(t));
  if not exists (select 1 from kulube.sezon s where s.id = sz and s.team_id = t) then return kulube.hata('yok'); end if;
  return jsonb_build_object('ok', true, 'sezon', sz, 'maclar', coalesce((
    select jsonb_agg(jsonb_build_object('id', f.id, 'tur', f.tur, 'asama', f.asama, 'hafta', f.hafta, 'zaman', f.zaman, 'tur_no', f.tur_no,
             'grup', f.grup, 'sira', f.sira, 'ev', f.ev, 'dep', f.dep, 'mac', f.mac_id, 'durum', m.durum,
             'skor', case when m.durum = 'bitti' then m.sonuc->'skor' end,
             'penalti', case when m.durum = 'bitti' then m.sonuc->'penalti' end) order by f.zaman, f.id)
    from kulube.fikstur f left join kulube.mac m on m.id = f.mac_id where f.sezon_id = sz), '[]'::jsonb));
end $f$;

-- kb_ben: sezonun kura tohumu telefona gitmez
create or replace function public.kb_ben() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare me bigint; k kulube.kulup; sz bigint;
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_member() then return kulube.hata('auth'); end if;
  me := kulube.benim();
  if me is null then return jsonb_build_object('ok', true, 'kulup', null); end if;
  select * into k from kulube.kulup where id = me;
  sz := kulube.son_sezon(k.team_id);
  return jsonb_build_object('ok', true, 'now', kulube.simdi(),
    'kulup', (to_jsonb(k) - 'user_id' - 'kondisyon' - 'meydan_hak') || jsonb_build_object('kondisyon', kulube.kond_simdi(me), 'meydan_hak', kulube.meydan_hak(k)),
    'kartlar', coalesce((select jsonb_agg(kulube.motor_kart(c.id) || jsonb_build_object('kaynak', c.kaynak, 'bitis', c.bitis,
                           'deger', kulube.deger(c.player_id, least(c.kademe, 2)), 'satilir', c.kaynak <> 'baslangic' and c.kademe < 3) order by c.id)
                         from kulube.kart c where c.kulup_id = me and c.sezon_id = sz), '[]'::jsonb),
    'kadro', (select to_jsonb(d) - 'kulup_id' from kulube.kadro d where d.kulup_id = me),
    'gelen', (select to_jsonb(g) - 'kulup_id' from kulube.gelen g where g.kulup_id = me),
    'sezon', (select to_jsonb(s) - 'team_id' - 'tohum' - 'acan' from kulube.sezon s where s.id = sz));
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

-- ---------- dakikada bir (pg_cron varsa; yerel testte yok) ----------
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'kulube-tik';
    perform cron.schedule('kulube-tik', '* * * * *', 'select kulube.tik()');
  end if;
end $$;
