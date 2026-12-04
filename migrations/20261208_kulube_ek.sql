-- Kulübe · 5. adımdan sonra: mevki içi not, kart değeri çarpanı, geç başlayan sezon, Ekranlar'ın istediği sunucu işleri.
-- Her public.kb_* işlevi önce kulube.kapi() çağırır: test bayrağı açıkken izin listesinde olmayana nötr "bulunamadı" (20261209_kulube_test.sql).
-- Canlıya uygulanmadı; uygulama ana dala birleştirmeyle birlikte, kullanıcının onayıyla.
-- Mantık kararları (kulube-sayilar-taslak.md, "Kart değeri çarpanı", "Yapım'a not"); kullanıcı kararı (4 Aralık): geç başlayan sezon.

-- =====================================================================================================
-- 1. Gelen kutusu: kayıt başına satır (İş / Bilgi, okundu, İş bitti, 7 gün sonra arşiv)
-- =====================================================================================================
create table kulube.gelen_kayit (
  id bigserial primary key,
  kulup_id bigint not null references kulube.kulup on delete cascade,
  tur text not null check (tur in ('is', 'bilgi')),
  zaman timestamptz not null,
  metin text not null,
  veri jsonb,
  anahtar text,                                   -- aynı olay tek kayıt (ör. meydan_gun:2027-01-13, deger:<maç>); güncellenir
  okundu timestamptz,
  bitti timestamptz                               -- İş yapıldı (ya da kendiliğinden kapandı)
);
create index gelen_kayit_kulup on kulube.gelen_kayit (kulup_id, zaman desc);
create unique index gelen_kayit_anahtar on kulube.gelen_kayit (kulup_id, anahtar) where anahtar is not null;
alter table kulube.gelen_kayit enable row level security;
revoke all on kulube.gelen_kayit from public, anon, authenticated;
-- eski dizideki kayıtlar taşınır (canlıda henüz kayıt yok; yerel testler için)
insert into kulube.gelen_kayit (kulup_id, tur, zaman, metin, veri)
select g.kulup_id, coalesce(e->>'tur', 'bilgi'), coalesce((e->>'zaman')::timestamptz, now()), coalesce(e->>'metin', ''), e->'veri'
from kulube.gelen g cross join lateral jsonb_array_elements(g.kayitlar) with ordinality x(e, o) order by g.kulup_id, x.o;
alter table kulube.gelen drop column kayitlar, drop column okundu;

create or replace function kulube.gelen_ekle(p_kulup bigint, p_tur text, p_metin text, p_veri jsonb) returns void language sql security definer set search_path to '' as $f$
  insert into kulube.gelen_kayit (kulup_id, tur, zaman, metin, veri) values (p_kulup, p_tur, kulube.simdi(), p_metin, p_veri)
$f$;
-- aynı anahtarlı kayıt varsa günceller (okunmadı sayılır), yoksa ekler
create or replace function kulube.gelen_yaz(p_kulup bigint, p_tur text, p_anahtar text, p_metin text, p_veri jsonb) returns void language sql security definer set search_path to '' as $f$
  insert into kulube.gelen_kayit (kulup_id, tur, zaman, metin, veri, anahtar) values (p_kulup, p_tur, kulube.simdi(), p_metin, p_veri, p_anahtar)
  on conflict (kulup_id, anahtar) where anahtar is not null do update set metin = excluded.metin, veri = excluded.veri, zaman = excluded.zaman, okundu = null
$f$;
-- İş kapanır (veri.tur ve veri.match ile bulunur)
create or replace function kulube.is_bitir(p_kulup bigint, p_tur text, p_ref text) returns void language sql security definer set search_path to '' as $f$
  update kulube.gelen_kayit set bitti = kulube.simdi()
  where kulup_id = p_kulup and tur = 'is' and bitti is null and veri->>'tur' = p_tur and (p_ref is null or veri->>'match' = p_ref)
$f$;
-- savunanın günlük toplu kaydı (5. adım) yeni tabloyla
create or replace function kulube.meydan_gun(p_kulup bigint, p_kazandi boolean) returns void language plpgsql security definer set search_path to '' as $f$
declare gun text := kulube.oyun_gunu()::text; v jsonb; n integer; gl integer; yn integer;
begin
  select veri into v from kulube.gelen_kayit where kulup_id = p_kulup and anahtar = 'meydan_gun:' || gun;
  n := coalesce((v->>'n')::int, 0) + 1; gl := coalesce((v->>'g')::int, 0) + case when p_kazandi then 1 else 0 end; yn := n - gl;
  perform kulube.gelen_yaz(p_kulup, 'bilgi', 'meydan_gun:' || gun,
    'Hocam, bugün ' || n || ' meydan okuma geldi: ' || gl || ' galibiyet, ' || yn || ' yenilgi.',
    jsonb_build_object('tur', 'meydan_gun', 'gun', gun, 'n', n, 'g', gl, 'y', yn));
end $f$;

-- gelen kutusu: açık İşler (yapılana kadar), son 7 günün Bilgileri; isteğe göre arşiv (daha eski Bilgiler ve kapanmış İşler, son 100)
create or replace function public.kb_gelen(p_arsiv boolean default false) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare me bigint := kulube.benim(); sinir timestamptz := kulube.simdi() - interval '7 days';
begin
  perform kulube.kapi();
  if kulube.giris_hatasi(me) is not null then return kulube.giris_hatasi(me); end if;
  return jsonb_build_object('ok', true, 'now', kulube.simdi(),
    'isler', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'zaman', g.zaman, 'metin', g.metin, 'veri', g.veri, 'okundu', g.okundu) order by g.zaman desc, g.id desc)
                       from kulube.gelen_kayit g where g.kulup_id = me and g.tur = 'is' and g.bitti is null), '[]'::jsonb),
    'bilgiler', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'zaman', g.zaman, 'metin', g.metin, 'veri', g.veri, 'okundu', g.okundu) order by g.zaman desc, g.id desc)
                          from kulube.gelen_kayit g where g.kulup_id = me and g.tur = 'bilgi' and g.zaman >= sinir), '[]'::jsonb),
    'arsiv', case when p_arsiv then coalesce((select jsonb_agg(x.o order by x.z desc) from (
               select jsonb_build_object('id', g.id, 'tur', g.tur, 'zaman', g.zaman, 'metin', g.metin, 'veri', g.veri, 'bitti', g.bitti) o, g.zaman z
               from kulube.gelen_kayit g where g.kulup_id = me and ((g.tur = 'bilgi' and g.zaman < sinir) or (g.tur = 'is' and g.bitti is not null))
               order by g.zaman desc limit 100) x), '[]'::jsonb) end);
end $f$;
-- okundu işareti: verilen kayıtlar; boşsa bütün okunmamış Bilgiler
create or replace function public.kb_gelen_okundu(p_ids bigint[] default null) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare me bigint := kulube.benim(); n integer;
begin
  perform kulube.kapi();
  if kulube.giris_hatasi(me) is not null then return kulube.giris_hatasi(me); end if;
  update kulube.gelen_kayit set okundu = kulube.simdi()
  where kulup_id = me and okundu is null and (case when p_ids is null then tur = 'bilgi' else id = any(p_ids) end);
  get diagnostics n = row_count;
  return jsonb_build_object('ok', true, 'n', n);
end $f$;

-- =====================================================================================================
-- 2. Bildirim ayarları (4 başlık; gönderim 7. adımda)
-- =====================================================================================================
alter table kulube.kulup add column bildirim jsonb not null
  default '{"maclarim":true,"transfer":true,"haftalik_ozet":true,"buyuk_manset":"sezon"}'::jsonb;
-- p: değişen başlıklar. maclarim, transfer, haftalik_ozet: true/false; buyuk_manset: kapali | sezon (yalnız sezon açılışı ve töreni) | hepsi
create or replace function public.kb_bildirim_ayar(p jsonb) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare me bigint := kulube.benim(); b jsonb; k text;
begin
  perform kulube.kapi();
  if kulube.giris_hatasi(me) is not null then return kulube.giris_hatasi(me); end if;
  select bildirim into b from kulube.kulup where id = me for update;
  for k in select jsonb_object_keys(coalesce(p, '{}'::jsonb)) loop
    if k in ('maclarim', 'transfer', 'haftalik_ozet') and jsonb_typeof(p->k) = 'boolean' then b := b || jsonb_build_object(k, p->k);
    elsif k = 'buyuk_manset' and p->>k in ('kapali', 'sezon', 'hepsi') then b := b || jsonb_build_object(k, p->>k);
    else return kulube.hata('ayar');
    end if;
  end loop;
  update kulube.kulup set bildirim = b where id = me;
  return jsonb_build_object('ok', true, 'bildirim', b);
end $f$;

-- =====================================================================================================
-- 3. Manşetler: son 7 gün (üretim kuralları İletişim / Mantık'tan gelince manset_ekle ile)
-- =====================================================================================================
create or replace function kulube.manset_ekle(p_team integer, p_tur text, p_metin text, p_veri jsonb) returns bigint language plpgsql security definer set search_path to '' as $f$
declare sz bigint := coalesce((kulube.aktif_sezon(p_team)).id, kulube.son_sezon(p_team)); yeni bigint;
begin
  if sz is null then return null; end if;
  insert into kulube.manset (sezon_id, zaman, tur, metin, veri) values (sz, kulube.simdi(), p_tur, p_metin, p_veri) returning id into yeni;
  return yeni;
end $f$;
create or replace function public.kb_mansetler() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_member() then return kulube.hata('auth'); end if;
  return jsonb_build_object('ok', true, 'mansetler', coalesce((
    select jsonb_agg(jsonb_build_object('id', m.id, 'zaman', m.zaman, 'tur', m.tur, 'metin', m.metin, 'veri', m.veri) order by m.zaman desc, m.id desc)
    from kulube.manset m join kulube.sezon s on s.id = m.sezon_id
    where s.team_id = private.cur_team() and m.zaman >= kulube.simdi() - interval '7 days' and m.zaman <= kulube.simdi()), '[]'::jsonb));
end $f$;

-- =====================================================================================================
-- 4. Meydan rakip listesi: kademe, oyunda, bugünkü sayı, aradaki galibiyet / yenilgi (takım gücü yok)
-- =====================================================================================================
create or replace function kulube.kademe_adi(p_puan integer) returns text language sql immutable set search_path to '' as $f$
  select case when p_puan >= (kulube.ayar() #>> '{meydan,kademe,3,0}')::int then 'elmas'
              when p_puan >= (kulube.ayar() #>> '{meydan,kademe,2,0}')::int then 'altin'
              when p_puan >= (kulube.ayar() #>> '{meydan,kademe,1,0}')::int then 'gumus'
              when p_puan >= (kulube.ayar() #>> '{meydan,kademe,0,0}')::int then 'bronz' end
$f$;
create or replace function public.kb_meydan_rakipler() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare me bigint := kulube.benim(); k kulube.kulup;
begin
  perform kulube.kapi();
  if kulube.giris_hatasi(me) is not null then return kulube.giris_hatasi(me); end if;
  select * into k from kulube.kulup where id = me;
  return jsonb_build_object('ok', true, 'hak', kulube.meydan_hak(k), 'cift_sinir', kulube.ai('{meydan,cift}'),
    'kademe', kulube.kademe_adi(k.meydan_puan), 'puan', k.meydan_puan,
    'rakipler', coalesce((select jsonb_agg(jsonb_build_object('kulup', r.id, 'ad', r.ad, 'kademe', kulube.kademe_adi(r.meydan_puan),
        'oyunda', coalesce(r.son_gorulme > kulube.simdi() - make_interval(secs => kulube.ai('{mac,oyunda_sn}')), false),
        'bugun', kulube.cift_n(me, r.id),
        'galibiyet', (select count(*) from kulube.mac m where m.tur = 'meydan' and m.durum = 'bitti'
                        and ((m.ev = me and m.dep = r.id and (m.sonuc->>'galip')::int = 0) or (m.dep = me and m.ev = r.id and (m.sonuc->>'galip')::int = 1))),
        'yenilgi', (select count(*) from kulube.mac m where m.tur = 'meydan' and m.durum = 'bitti'
                      and ((m.ev = me and m.dep = r.id and (m.sonuc->>'galip')::int = 1) or (m.dep = me and m.ev = r.id and (m.sonuc->>'galip')::int = 0))))
      order by r.ad, r.id)
      from kulube.kulup r where r.team_id = k.team_id and r.id <> me and not r.sistem), '[]'::jsonb));
end $f$;

-- =====================================================================================================
-- 5. Mevki içi not ve kart değeri çarpanı
-- =====================================================================================================
-- gerçek maçın sırası (bitiş anı, yoksa tarih)
create or replace function kulube.mac_an(m public.matches) returns timestamptz language sql immutable set search_path to '' as $f$
  select coalesce(m.finished_at, (m.date::timestamp + time '23:00') at time zone 'Europe/Istanbul')
$f$;
-- işlenen maçtan önceki 8 gerçek maçta mevki ortalamaları: {"K": …, "D": …, "O": …, "F": …, "hepsi": …, "say": {…}}.
-- O mevkide 10'dan az kayıt varsa takımın ortalaması (bütün mevkiler), hiç kayıt yoksa 7,0. Misafir sayılmaz.
create or replace function kulube.mevki_ort(p_match uuid) returns jsonb language sql stable security definer set search_path to '' as $f$
  with m0 as (select * from public.matches where id = p_match),
  onceki as (
    select m.* from public.matches m, m0
    where m.team_id = m0.team_id and m.id <> m0.id and m.state = 'bitti' and coalesce(m.kind, 'ic') = 'ic'
      and coalesce(m.notes, '{}'::jsonb) not in ('{}'::jsonb, '[]'::jsonb, 'null'::jsonb)
      and (kulube.mac_an(m), m.id::text) < (kulube.mac_an(m0), m0.id::text)
    order by kulube.mac_an(m) desc, m.id desc limit 8),
  k as (
    select kulube.mevki(p.pos, p.epos) mv, (n.value->>'n')::numeric nt
    from onceki o cross join lateral jsonb_each(o.notes) n join public.players p on p.id::text = n.key
    where p.team_id = o.team_id and not coalesce(p.guest, false) and nullif(n.value->>'n', '') is not null),
  h as (select avg(nt) a, count(*) c from k)
  select jsonb_build_object('hepsi', round(coalesce(h.a, 7.0), 3), 'say', coalesce((select jsonb_object_agg(mv, c) from (select mv, count(*) c from k group by mv) z), '{}'::jsonb))
      || coalesce((select jsonb_object_agg(x.mv, round(case when x.c >= 10 then x.a when h.c > 0 then h.a else 7.0 end, 3))
                   from (select v.mv, avg(k.nt) a, count(k.nt) c from (values ('K'), ('D'), ('O'), ('F')) v(mv) left join k on k.mv = v.mv group by v.mv) x), '{}'::jsonb)
  from h
$f$;

-- gerçek maçta oynayanlar (misafir hariç): maç notu, mevki içi not, gol + asist, Maçın Adamı, reyting
create or replace function kulube.saha_notlar(p_match uuid) returns table (player_id uuid, ad text, mevki text, nt numeric, ort numeric, fark numeric,
  ga numeric, mo boolean, ry integer) language sql stable security definer set search_path to '' as $f$
  select p.id, p.name, kulube.mevki(p.pos, p.epos), (n.value->>'n')::numeric, (o.v->>kulube.mevki(p.pos, p.epos))::numeric,
         (n.value->>'n')::numeric - (o.v->>kulube.mevki(p.pos, p.epos))::numeric,
         coalesce(nullif(m.stats->(p.id::text)->>'g', '')::numeric, 0) + coalesce(nullif(m.stats->(p.id::text)->>'a', '')::numeric, 0),
         coalesce(m.motm = p.id, false), kulube.reyting(coalesce(p.attrs, '{}'::jsonb), p.pos, p.epos)
  from public.matches m cross join lateral jsonb_each(coalesce(m.notes, '{}'::jsonb)) n
  join public.players p on p.id::text = n.key
  cross join lateral (select kulube.mevki_ort(m.id) v) o
  where m.id = p_match and p.team_id = m.team_id and not coalesce(p.guest, false) and nullif(n.value->>'n', '') is not null
$f$;

-- adaylar: mevki içi notu en yüksek 3; eşitlikte gol + asist, Maçın Adamı, reyting
create or replace function kulube.saha_adaylar(p_match uuid) returns uuid[] language sql stable security definer set search_path to '' as $f$
  select coalesce(array_agg(z.player_id order by z.fark desc, z.ga desc, z.mo desc, z.ry desc, z.player_id), '{}') from (
    select * from kulube.saha_notlar(p_match) order by fark desc, ga desc, mo desc, ry desc, player_id limit 3) z
$f$;

-- değer geçmişi (kart ayrıntısı için; oynadığı her gerçek maç bir satır)
create table kulube.deger_gecmis (
  id bigserial primary key,
  team_id integer not null,
  player_id uuid not null,
  sezon_id bigint references kulube.sezon on delete cascade,
  match_id uuid not null,
  mac_tarih date,
  nt numeric not null,                            -- maç notu
  ort numeric not null,                           -- mevki ortalaması
  degisim integer not null,                       -- uygulanan değişim (yüzde puanı, ±10)
  sinir boolean not null,                         -- haftalık ya da toplam sınıra takıldı
  once smallint not null, sonra smallint not null,-- çarpan (yüzde)
  taban integer not null,                         -- çarpansız Bronz değer (o anki reytingle)
  zaman timestamptz not null default now(),
  unique (player_id, match_id)
);
create index deger_gecmis_oyuncu on kulube.deger_gecmis (team_id, player_id, zaman);
alter table kulube.deger_gecmis enable row level security;
revoke all on kulube.deger_gecmis from public, anon, authenticated;

-- çarpansız Bronz değer
create or replace function kulube.deger_taban(p_player uuid) returns integer language sql stable security definer set search_path to '' as $f$
  select greatest(kulube.ai('{kart,deger_en_az}'), kulube.ai('{kart,deger_taban}') + (kulube.reyting(coalesce(p.attrs, '{}'::jsonb), p.pos, p.epos) / 100
                  - kulube.ai('{kart,deger_ref}')) * kulube.ai('{kart,deger_adim}'))
  from public.players p where p.id = p_player
$f$;

-- çarpan: yeni = eski × (1 + değişim / 100); değişim en çok ±%10; aynı hafta (ikinci maç olursa) haftanın başındaki çarpana göre en çok ±%10;
-- toplam %70 – %130. Mantık kararı (3 Aralık gece). Dönüş: yeni çarpan.
create or replace function kulube.carpan_uygula(p_team integer, p_player uuid, p_degisim integer) returns integer
language plpgsql security definer set search_path to '' as $f$
declare hb date := (kulube.hafta_bas() at time zone 'Europe/Istanbul')::date; d kulube.deger_carpan; w integer := kulube.ai('{kart,deger_oynama_haftalik_yuzde}');
        t integer := kulube.ai('{kart,deger_oynama_toplam_yuzde}'); yeni integer; ds integer := greatest(-w, least(w, coalesce(p_degisim, 0)));
begin
  insert into kulube.deger_carpan (team_id, player_id, yuzde, guncelleme, hafta, hafta_bas) values (p_team, p_player, 100, kulube.simdi(), hb, 100)
    on conflict (team_id, player_id) do nothing;
  select * into d from kulube.deger_carpan where team_id = p_team and player_id = p_player for update;
  if d.hafta is distinct from hb then d.hafta := hb; d.hafta_bas := d.yuzde; end if;
  yeni := round(d.yuzde * (100 + ds) / 100.0)::int;
  yeni := greatest(round(d.hafta_bas * (100 - w) / 100.0)::int, least(round(d.hafta_bas * (100 + w) / 100.0)::int, yeni));
  yeni := greatest(100 - t, least(100 + t, yeni));
  update kulube.deger_carpan set yuzde = yeni, hafta = d.hafta, hafta_bas = d.hafta_bas, guncelleme = kulube.simdi()
    where team_id = p_team and player_id = p_player;
  return yeni;
end $f$;

-- gerçek maç işlenince: oynayan her oyuncunun çarpanı (maç notu − mevki ortalaması) × 5, tam sayıya yuvarlı; oynamayan değişmez.
-- Kartı değişen menajere maç başına tek Bilgi ("Kartlarının değeri güncellendi"); hiçbir kartı değişmediyse kayıt düşmez. Telefona bildirim yok.
create or replace function kulube.carpan_isle(p_team integer, p_match uuid, p_sezon bigint) returns integer language plpgsql security definer set search_path to '' as $f$
declare r record; once integer; sonra integer; ham integer; n integer := 0; k record; tarih date;
begin
  select date into tarih from public.matches where id = p_match;
  for r in select * from kulube.saha_notlar(p_match) order by player_id loop
    if exists (select 1 from kulube.deger_gecmis g where g.player_id = r.player_id and g.match_id = p_match) then continue; end if;
    select coalesce((select yuzde from kulube.deger_carpan where team_id = p_team and player_id = r.player_id), 100) into once;
    ham := round((r.nt - r.ort) * kulube.ai('{kart,deger_not_yuzde}'))::int;
    sonra := kulube.carpan_uygula(p_team, r.player_id, ham);
    insert into kulube.deger_gecmis (team_id, player_id, sezon_id, match_id, mac_tarih, nt, ort, degisim, sinir, once, sonra, taban, zaman)
      values (p_team, r.player_id, p_sezon, p_match, tarih, r.nt, r.ort, greatest(-10, least(10, ham)),
              abs(ham) > kulube.ai('{kart,deger_oynama_haftalik_yuzde}') or sonra <> round(once * (100 + greatest(-10, least(10, ham))) / 100.0)::int,
              once, sonra, kulube.deger_taban(r.player_id), kulube.simdi());
    n := n + 1;
  end loop;
  -- kartı olan menajere tek Bilgi (bu sezonun kartları; Haftanın oyuncusu kartı dahil değil)
  for k in
    select c.kulup_id, count(*) filter (where g.sonra > g.once) yuk, count(*) filter (where g.sonra < g.once) dus,
           (array_agg(p.name order by abs(g.sonra - g.once) desc, g.sonra desc, p.name))[1] en_ad,
           (array_agg(round((g.sonra - g.once) * 100.0 / g.once)::int order by abs(g.sonra - g.once) desc, g.sonra desc, p.name))[1] en_yuzde
    from kulube.deger_gecmis g join kulube.kart c on c.player_id = g.player_id and c.sezon_id = p_sezon and c.kademe < 3
    join kulube.kulup kl on kl.id = c.kulup_id and kl.team_id = p_team and not kl.sistem
    join public.players p on p.id = g.player_id
    where g.match_id = p_match and g.sonra <> g.once
    group by c.kulup_id
  loop
    perform kulube.gelen_yaz(k.kulup_id, 'bilgi', 'deger:' || p_match,
      'Hocam, kartlarının değeri güncellendi: ' ||
      concat_ws(', ', case when k.yuk > 0 then k.yuk || ' kart yükseldi' end, case when k.dus > 0 then k.dus || ' kart düştü' end) ||
      '. En çok ' || k.en_ad || ': ' || case when k.en_yuzde >= 0 then '+' else '−' end || '%' || abs(k.en_yuzde) || '.',
      jsonb_build_object('tur', 'deger', 'match', p_match, 'yukseldi', k.yuk, 'dustu', k.dus));
  end loop;
  return n;
end $f$;

-- kart ayrıntısı: hafta hafta değer (bu sezon). Satır: maç tarihi, maç notu, mevki ortalaması, değişim, sınır, çarpan, değer (kartın kademesinde)
create or replace function public.kb_kart_gecmis(p_kart bigint) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare me bigint := kulube.benim(); c kulube.kart; t integer; kc integer;
begin
  perform kulube.kapi();
  if kulube.giris_hatasi(me) is not null then return kulube.giris_hatasi(me); end if;
  select * into c from kulube.kart where id = p_kart and kulup_id = me;
  if c.id is null then return kulube.hata('yok'); end if;
  select team_id into t from kulube.kulup where id = me;
  kc := (kulube.ayar() #>> array['kart', 'kademe_carpan_yuzde', least(c.kademe, 2)::text])::int;
  return jsonb_build_object('ok', true, 'kart', c.id, 'kademe', c.kademe, 'deger', kulube.deger(c.player_id, least(c.kademe, 2)),
    'carpan', coalesce((select yuzde from kulube.deger_carpan where team_id = t and player_id = c.player_id), 100),
    'baslangic', round(coalesce((select g.taban from kulube.deger_gecmis g where g.team_id = t and g.player_id = c.player_id and g.sezon_id = c.sezon_id
                                 order by g.zaman, g.id limit 1), kulube.deger_taban(c.player_id)) * kc / 100.0)::int,
    'haftalar', coalesce((select jsonb_agg(jsonb_build_object('mac_tarih', g.mac_tarih, 'not', g.nt, 'ort', g.ort, 'degisim', g.degisim, 'sinir', g.sinir,
                            'carpan', g.sonra, 'deger', round(g.taban * kc / 100.0 * g.sonra / 100.0)::int) order by g.zaman, g.id)
                          from kulube.deger_gecmis g where g.team_id = t and g.player_id = c.player_id and g.sezon_id = c.sezon_id), '[]'::jsonb));
end $f$;

-- =====================================================================================================
-- 6. Gerçek maç taraması (4. adım) yeni kurallarla: mevki içi sıralama, çarpan, gelen kutusu metinleri
-- =====================================================================================================
create or replace function kulube.oyuncu_adlari(p_ids uuid[]) returns text language sql stable security definer set search_path to '' as $f$
  select string_agg(p.name, ', ' order by u.o) from unnest(p_ids) with ordinality u(id, o) join public.players p on p.id = u.id
$f$;

create or replace function kulube.saha_kapat(p_sezon bigint, p_ver boolean) returns integer language plpgsql security definer set search_path to '' as $f$
declare x kulube.saha_secim; r jsonb; n integer := 0; ad text;
begin
  for x in select * from kulube.saha_secim where sezon_id = p_sezon and durum = 'bekliyor' for update loop
    perform kulube.is_bitir(x.kulup_id, 'sahadan_kart', x.match_id::text);
    if p_ver then
      r := kulube.saha_ver(x.kulup_id, x.sezon_id, x.adaylar[1], x.match_id);
      update kulube.saha_secim set durum = 'otomatik', secilen = x.adaylar[1], sonuc = r, secim_zaman = kulube.simdi()
        where kulup_id = x.kulup_id and match_id = x.match_id;
      ad := kulube.oyuncu_adlari(array[x.adaylar[1]]);
      perform kulube.gelen_ekle(x.kulup_id, 'bilgi',
        case when r->>'kart' = 'var' then 'Hocam, sahadan kart seçmediğin için ilk aday ' || ad || ' geldi; kadronda vardı, +' || (r->>'ter') || ' Ter kasaya girdi.'
             else 'Hocam, sahadan kart seçmediğin için ilk aday ' || ad || ' geldi (Bronz).' end,
        jsonb_build_object('tur', 'sahadan_kart_otomatik', 'match', x.match_id, 'player_id', x.adaylar[1]));
    else
      update kulube.saha_secim set durum = 'kapandi', secim_zaman = kulube.simdi() where kulup_id = x.kulup_id and match_id = x.match_id;
    end if;
    n := n + 1;
  end loop;
  return n;
end $f$;

create or replace function kulube.saha_tara(p_team integer) returns integer language plpgsql security definer set search_path to '' as $f$
declare s kulube.sezon; mt record; n integer := 0; ad uuid[]; k bigint; hbd date; sali timestamptz; carsamba timestamptz; ac boolean; adlar text;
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
      adlar := kulube.oyuncu_adlari(ad);
      for k in select x from kulube.menajerler(p_team) x loop
        insert into kulube.saha_secim (kulup_id, match_id, sezon_id, adaylar, zaman) values (k, mt.id, s.id, ad, kulube.simdi());
        perform kulube.gelen_ekle(k, 'is',
          'Hocam, sahadan ' || cardinality(ad) || ' aday geldi: ' || adlar || '. Mevkisine göre en iyiler. Birini seç, kart Bronz gelir.',
          jsonb_build_object('tur', 'sahadan_kart', 'match', mt.id, 'adaylar', to_jsonb(ad),
                             'alt', 'Bir sonraki maç işlenene kadar seçmezsen ' || kulube.oyuncu_adlari(array[ad[1]]) || ' gelir.'));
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
    perform kulube.carpan_isle(p_team, mt.id, s.id);
    insert into kulube.saha_mac (match_id, team_id, sezon_id, islenme, sonuc)
      values (mt.id, p_team, s.id, kulube.simdi(), jsonb_build_object('adaylar', to_jsonb(ad), 'artirma', ac));
    n := n + 1;
  end loop;
  return n;
end $f$;

-- seçim yapılınca İş kapanır (gövde 4. adımdakiyle aynı)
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
  perform kulube.is_bitir(bs.me, 'sahadan_kart', p_match::text);
  return kulube.bitir(bs.me, p_istek, 'saha_sec', jsonb_build_object('ok', true) || r);
end $f$;

-- =====================================================================================================
-- 7. Sezon başı: geç başlayan sezon, çarpanların sıfırlanması, gelen kutusu kayıtları
-- =====================================================================================================
-- Başlangıç Pazartesisi menajer sayısı yetmezse sezon bekler. Sayı o Pazartesi (gün bitmeden) tamamlanırsa hemen başlar;
-- daha sonra tamamlanırsa bir sonraki Pazartesi 00.00'a ertelenir, 8 hafta oradan sayılır (kullanıcı kararı, 4 Aralık).
create or replace function kulube.gun_adi(d date) returns text language sql immutable set search_path to '' as $f$
  select (array['Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi','Pazar'])[extract(isodow from d)::int]
$f$;
create or replace function kulube.tarih_yaz(d date) returns text language sql immutable set search_path to '' as $f$
  select extract(day from d)::int || ' ' || (array['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'])[extract(month from d)::int]
$f$;

create or replace function kulube.sezon_baslat(p_sezon bigint) returns boolean language plpgsql security definer set search_path to '' as $f$
declare s kulube.sezon; m integer; k bigint; f bigint; gerek integer := 13; yeni date; ilk record; ad text;
begin
  select * into s from kulube.sezon where id = p_sezon for update;
  if s.durum <> 'kurulum' then return false; end if;
  select count(*) into m from kulube.menajerler(s.team_id);
  if kulube.grup_sayisi(m) is null then
    update kulube.sezon set hata = 'menajer_sayisi:' || m where id = s.id;
    if m < gerek then
      for k in select x from kulube.menajerler(s.team_id) x loop
        perform kulube.gelen_yaz(k, 'bilgi', 'sezon_bekliyor:' || s.id,
          'Hocam, sezon ' || gerek || '. menajeri bekliyor (' || m || '/' || gerek || '). Sayı tamamlanınca bir sonraki Pazartesi başlar.',
          jsonb_build_object('tur', 'sezon_bekliyor', 'sezon', s.no, 'menajer', m, 'gerek', gerek));
      end loop;
    end if;
    return false;
  end if;
  -- başlangıç Pazartesisi geçtiyse bir sonraki Pazartesi 00.00'a ertelenir
  if kulube.bugun() > s.baslangic then
    yeni := (kulube.hafta_bas() at time zone 'Europe/Istanbul')::date + 7;
    update kulube.sezon set baslangic = yeni, hata = null where id = s.id;
    for k in select x from kulube.menajerler(s.team_id) x loop
      perform kulube.gelen_yaz(k, 'bilgi', 'sezon_bekliyor:' || s.id,
        'Hocam, menajer sayısı tamam (' || m || '). ' || s.no || '. sezon ' || kulube.tarih_yaz(yeni) || ' ' || kulube.gun_adi(yeni) || ' 00.00''da başlıyor.',
        jsonb_build_object('tur', 'sezon_ertelendi', 'sezon', s.no, 'baslangic', yeni, 'menajer', m));
    end loop;
    return false;
  end if;
  delete from kulube.deger_carpan where team_id = s.team_id;   -- sezon başında herkesin çarpanı %100 (Mantık kararı)
  perform kulube.lig_kur(s.id);
  perform kulube.kupa_kur(s.id);
  for k in select x from kulube.menajerler(s.team_id) x loop
    perform kulube.baslangic(k, s.id);
    update kulube.kadro set sahada = '{}', yedek = '{}', guncelleme = kulube.simdi() where kulup_id = k;
  end loop;
  update kulube.sezon set durum = 'suruyor', hafta = 1, hata = null where id = s.id;
  perform kulube.sistem_ayarla(s.id);
  for f in select id from kulube.fikstur where sezon_id = s.id and ev is not null and dep is not null loop perform kulube.mac_ac(f); end loop;
  -- "Sezon başladı" (yalnız gelen kutusu); bekliyor kaydı kapanır
  for k in select x from kulube.menajerler(s.team_id) x loop
    select f2.zaman, case when f2.ev = k then f2.dep else f2.ev end rk into ilk from kulube.fikstur f2
      where f2.sezon_id = s.id and f2.tur = 'lig' and k in (f2.ev, f2.dep) order by f2.zaman, f2.id limit 1;
    select kl.ad into ad from kulube.kulup kl where kl.id = ilk.rk;
    perform kulube.gelen_ekle(k, 'bilgi',
      'Hocam, ' || s.no || '. sezon başladı. ' || (select count(*) from kulube.kart c where c.kulup_id = k and c.sezon_id = s.id) || ' kartın hazır, ilk maç ' ||
      kulube.gun_adi((ilk.zaman at time zone 'Europe/Istanbul')::date) || ' ' || to_char(ilk.zaman at time zone 'Europe/Istanbul', 'HH24.MI') || ' ' || ad || '''la.',
      jsonb_build_object('tur', 'sezon_basladi', 'sezon', s.no, 'ilk_mac', ilk.zaman, 'rakip', ilk.rk));
    update kulube.gelen_kayit set okundu = coalesce(okundu, kulube.simdi()) where kulup_id = k and anahtar = 'sezon_bekliyor:' || s.id;
  end loop;
  return true;
end $f$;

-- =====================================================================================================
-- 8. kb_ben: gelen kutusunun tamamı yerine açık İşler ve bildirim ayarları
-- =====================================================================================================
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
    'kulup', (to_jsonb(k) - 'user_id' - 'kondisyon' - 'meydan_hak' - 'bildirim') || jsonb_build_object('kondisyon', kulube.kond_simdi(me), 'meydan_hak', kulube.meydan_hak(k)),
    'bildirim', k.bildirim,
    'kartlar', coalesce((select jsonb_agg(kulube.motor_kart(c.id) || jsonb_build_object('kaynak', c.kaynak, 'bitis', c.bitis,
                           'deger', kulube.deger(c.player_id, least(c.kademe, 2)), 'satilir', c.kaynak <> 'baslangic' and c.kademe < 3) order by c.id)
                         from kulube.kart c where c.kulup_id = me and c.sezon_id = sz), '[]'::jsonb),
    'kadro', (select to_jsonb(d) - 'kulup_id' from kulube.kadro d where d.kulup_id = me),
    'isler', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'metin', g.metin, 'veri', g.veri) order by g.zaman desc, g.id desc)
                       from kulube.gelen_kayit g where g.kulup_id = me and g.tur = 'is' and g.bitti is null), '[]'::jsonb),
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
