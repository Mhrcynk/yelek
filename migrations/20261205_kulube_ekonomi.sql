-- Kulübe · 3. adım: ekonomi işlevleri. CANLIYA UYGULANMADI (kullanıcı onayı gerekir). 20261204_kulube_tablolar.sql'den sonra.
-- Her public.kb_* işlevi önce kulube.kapi() çağırır: test bayrağı açıkken izin listesinde olmayana nötr "bulunamadı" (20261209_kulube_test.sql).
-- Sonuç: Kulübe projesi, kulube-adim3-sonuc.md.
--
-- Sayılar kulube/ayar.json'dan (kulube.ayar(); node tools/kulube-ayar.js işler, tests/kulube-ayar.js denetler).
-- Ter'i değiştiren her işlem kulüp kaydını kilitler (aynı anda gelen istekler sırayla işlenir) ve bir istek numarası alır:
-- aynı numara ikinci kez gelirse işlem yapılmaz, ilk sonuç döner (kulube.istek).
-- Saate bağlanacak işler (vitrin kurma, açık artırma açma/kapama, Meydan haftalık) burada yazılır; zamanlanması 4. adımda.
-- Meydan maçının kendisi 5. adımda oynatılır; burada hak, günlük çift sayacı, maç kaydı ve sonuç puanı var.

-- ---------- sayılar ----------
create or replace function kulube.ayar() returns jsonb language sql immutable set search_path to '' as $f$
-- AYAR BAŞI
  select '{"kart":{"oran":[6500,2700,800],"deger_taban":40,"deger_ref":60,"deger_adim":6,"deger_en_az":10,"kademe_carpan_yuzde":[100,250,600],"satis_yuzde":50,"deger_oynama_haftalik_yuzde":10,"deger_oynama_toplam_yuzde":30,"deger_not_yuzde":5},"baslangic":{"K":1,"D":3,"O":3,"F":2},"paket":{"taban":350,"artis_yuzde":125,"yuvarla":10,"kart":3},"vitrin":{"kademeler":[1,1,2],"fiyat_yuzde":125,"haftalik":1},"tesis":{"maliyet":[400,800,1400,2200],"en_cok":5,"etki_yuzde":10},"artirma":{"acilis":400,"adim":25,"uzama_dk":5,"kart_gun":14},"antrenman":{"artis":5,"tavan":300},"motor":{"mv":1},"kondisyon":{"gunluk":1200,"meydan_yuzde":0},"meydan":{"gunluk_hak":3,"en_cok_hak":5,"cift":3,"galibiyet":20,"maglubiyet":10,"savunan":5,"ter":10,"k_bolen":8,"k_en_az_yuzde":50,"k_en_cok_yuzde":150,"kademe":[[50,40],[120,80],[180,140],[260,220]]},"sponsor":{"odul":70,"hedefler":[{"kod":"gol3","zorluk":"kolay","metin":"Lig maçlarından birinde en az 3 gol at","tip":"lig_gol_at","esik":3},{"kod":"yenilme","zorluk":"kolay","metin":"Lig maçlarından en az birini kaybetme","tip":"lig_yenilmeme","esik":1},{"kod":"az_gol","zorluk":"orta","metin":"İki lig maçında toplam en çok 4 gol ye","tip":"lig_toplam_ye","esik":4,"mac_sayisi":2},{"kod":"top","zorluk":"orta","metin":"Bir lig maçında topa %57''den fazla sahip ol","tip":"lig_sahiplik","esik":570},{"kod":"meydan4","zorluk":"katilim","metin":"Haftada 4 Meydan galibiyeti","tip":"meydan_gal","esik":4},{"kod":"antrenman5","zorluk":"katilim","metin":"Haftada 5 gün antrenman seç","tip":"antrenman","esik":5}]},"gelir":{"lig":50,"lig_gal":40,"lig_ber":15,"kupa":60,"kupa_gal":50},"odul":{"kupa":[800,500,300],"kupa2":[400,250,150],"lig_indirim":[100,50,25]},"mac":{"bolum_sn":25,"meydan_canli_sn":10,"hazirlik_sn":5,"davet_sn":60,"burada_sn":40,"oyunda_sn":60}}'::jsonb
-- AYAR SONU
$f$;
create or replace function kulube.ai(p text[]) returns integer language sql immutable set search_path to '' as
$f$ select (kulube.ayar() #>> p)::int $f$;

-- ---------- saat (yalnız testlerde kulube.test_saat ayarıyla değişir; telefon ayarlayamaz) ----------
create or replace function kulube.simdi() returns timestamptz language sql stable set search_path to '' as
$f$ select coalesce(nullif(current_setting('kulube.test_saat', true), '')::timestamptz, now()) $f$;
create or replace function kulube.bugun() returns date language sql stable set search_path to '' as
$f$ select (kulube.simdi() at time zone 'Europe/Istanbul')::date $f$;
-- takvim haftasının başı: Pazartesi 00.00 (TSİ)
create or replace function kulube.hafta_bas() returns timestamptz language sql stable set search_path to '' as
$f$ select (date_trunc('week', kulube.simdi() at time zone 'Europe/Istanbul')) at time zone 'Europe/Istanbul' $f$;
-- hızlı test modu yardımcıları (kurallar 20261211_kulube_hizli.sql'de; burada önce tanımlanır ki öbür işlevler kullanabilsin).
-- Hızlı mod yalnız test bayrağı açıkken ve hızlı işaretli bir sezon kurulum ya da sürüyorken açık; kapalıyken hepsi bugünkü değeri verir.
create or replace function kulube.hizli() returns boolean language plpgsql stable security definer set search_path to '' as $f$
begin
  return coalesce((select t.acik from kulube.test t), false)
     and exists (select 1 from kulube.sezon s where s.hizli and s.durum in ('kurulum', 'suruyor'));
end $f$;
-- gün sayaçlarının kaç kat hızlı aktığı: hızlı modda 7 (bir oyun günü ≈ 3 sa 25 dk), değilse 1
create or replace function kulube.gun_kat() returns integer language plpgsql stable security definer set search_path to '' as $f$
begin return case when kulube.hizli() then 7 else 1 end; end $f$;
-- oyun günü: antrenman, Meydan hakkı ve birikimi, aynı çift sayacı bunu kullanır. Hızlı modda gerçek gün 7 oyun gününe bölünür.
create or replace function kulube.oyun_gunu() returns date language plpgsql stable security definer set search_path to '' as $f$
begin
  if not kulube.hizli() then return kulube.bugun(); end if;
  return date '2000-01-01' + floor(extract(epoch from (kulube.simdi() at time zone 'Europe/Istanbul') - timestamp '2000-01-01') * 7 / 86400)::int;
end $f$;
-- n oyun günü süren aralık (Haftanın oyuncusu kartının 14 günü: hızlı modda 2 gerçek gün)
create or replace function kulube.oyun_sure(p_gun integer) returns interval language plpgsql stable security definer set search_path to '' as $f$
begin return make_interval(secs => p_gun * 86400.0 / kulube.gun_kat()); end $f$;

-- ---------- yeni sütunlar ve tablolar ----------
alter table kulube.kulup
  add column antrenman jsonb not null default '{"sut":0,"pas":0,"savunma":0}'::jsonb,
  add column antrenman_gun date,
  add column kond_zaman timestamptz;
alter table kulube.artirma
  add column kapanis_ilk timestamptz,
  add column lider bigint references kulube.kulup,
  add column lider_miktar integer;
alter table kulube.mac add column meydan_islendi boolean not null default false;

-- aynı istek ikinci kez gelirse ilk sonuç döner
create table kulube.istek (
  kulup_id bigint not null references kulube.kulup on delete cascade,
  istek uuid not null,
  islem text not null,
  sonuc jsonb not null,
  zaman timestamptz not null default now(),
  primary key (kulup_id, istek)
);
-- oyuncunun kart değeri çarpanı (gerçek maç performansıyla oynar: haftada ±%10, toplam ±%30; güncellemesi 4. adımda kart gününde)
create table kulube.deger_carpan (
  team_id integer not null,
  player_id uuid not null,
  yuzde smallint not null default 100 check (yuzde between 70 and 130),
  guncelleme timestamptz not null default now(),
  primary key (team_id, player_id)
);
-- kulübün bu haftaki sponsor hedefleri ve ilerlemesi (hedef listesi ayar.json sponsor.hedefler; 6 hedef, Mantık kararı)
create table kulube.sponsor (
  kulup_id bigint not null references kulube.kulup on delete cascade,
  hafta date not null,                            -- takvim haftasının Pazartesi'si
  hedefler jsonb not null,                        -- [{kod, metin, hedef, ilerleme, odendi}]
  primary key (kulup_id, hafta)
);
-- haftanın sponsor hedefleri: takımda herkese aynı 3 hedef (Kolay, Orta, Katılım birer tane), Pazartesi 00.00 seçilir
create table kulube.sponsor_secim (
  team_id integer not null,
  hafta date not null,
  kodlar text[] not null,
  primary key (team_id, hafta)
);
-- zamanlanmış işlerin tek seferlik kaydı (aynı iş aynı dönem için iki kez çalışmaz)
create table kulube.is_kaydi (
  team_id integer not null,
  ad text not null,
  anahtar text not null,
  zaman timestamptz not null default now(),
  primary key (team_id, ad, anahtar)
);
do $$ declare t text;
begin
  foreach t in array array['istek','deger_carpan','sponsor','sponsor_secim','is_kaydi'] loop
    execute format('alter table kulube.%I enable row level security', t);
    execute format('revoke all on kulube.%I from public, anon, authenticated', t);
  end loop;
end $$;

-- ---------- yardımcılar ----------
create or replace function kulube.aktif_sezon(p_team integer) returns kulube.sezon language sql stable security definer set search_path to '' as
$f$ select s from kulube.sezon s where s.team_id = p_team and s.durum = 'suruyor' order by s.no desc limit 1 $f$;

-- oyuncu havuzu: takımın etkin, misafir olmayan oyuncuları
create or replace function kulube.havuz(p_team integer) returns setof public.players language sql stable security definer set search_path to '' as
$f$ select * from public.players p where p.team_id = p_team and not coalesce(p.archived, false) and not coalesce(p.guest, false) $f$;

-- kart değeri (Ter): (40 + (reyting − 60) × 6, en az 10) × kademe çarpanı × oyuncunun değer çarpanı
create or replace function kulube.deger(p_player uuid, p_kademe integer) returns integer language plpgsql stable security definer set search_path to '' as $f$
declare p public.players; r integer; c integer; d integer;
begin
  select * into p from public.players where id = p_player;
  if p.id is null or p_kademe not between 0 and 2 then return 0; end if;
  r := kulube.reyting(coalesce(p.attrs, '{}'::jsonb), p.pos, p.epos) / 100;
  select coalesce((select dc.yuzde from kulube.deger_carpan dc where dc.team_id = p.team_id and dc.player_id = p.id), 100) into c;
  d := greatest(kulube.ai('{kart,deger_en_az}'), kulube.ai('{kart,deger_taban}') + (r - kulube.ai('{kart,deger_ref}')) * kulube.ai('{kart,deger_adim}'));
  return round(d * (kulube.ayar() #>> array['kart','kademe_carpan_yuzde',p_kademe::text])::int / 100.0 * c / 100.0)::int;
end $f$;

-- Ter hareketi: bakiye ve defter birlikte değişir; eksiye düşerse hata (çağıran önceden denetler)
create or replace function kulube.ter(p_kulup bigint, p_miktar integer, p_neden text, p_ref text, p_istek uuid) returns integer
language plpgsql security definer set search_path to '' as $f$
declare b integer;
begin
  update kulube.kulup set ter = ter + p_miktar where id = p_kulup returning ter into b;
  insert into kulube.ter_hareket (kulup_id, miktar, neden, ref, istek, zaman) values (p_kulup, p_miktar, p_neden, p_ref, p_istek, kulube.simdi());
  return b;
end $f$;

-- kendi kulübünü kilitle ve istek tekrarını yakala; dönen null değilse istek daha önce işlenmiş demektir
create or replace function kulube.basla(p_istek uuid, out me bigint, out onceki jsonb) language plpgsql security definer set search_path to '' as $f$
begin
  me := kulube.benim();
  if me is null then return; end if;
  perform 1 from kulube.kulup where id = me for update;
  if p_istek is not null then
    select i.sonuc || '{"tekrar":true}'::jsonb into onceki from kulube.istek i where i.kulup_id = me and i.istek = p_istek;
  end if;
end $f$;
create or replace function kulube.bitir(p_kulup bigint, p_istek uuid, p_islem text, p_sonuc jsonb) returns jsonb
language plpgsql security definer set search_path to '' as $f$
begin
  if p_istek is not null then insert into kulube.istek (kulup_id, istek, islem, sonuc, zaman) values (p_kulup, p_istek, p_islem, p_sonuc, kulube.simdi()); end if;
  return p_sonuc;
end $f$;
create or replace function kulube.giris_hatasi(me bigint) returns jsonb language sql stable security definer set search_path to '' as
$f$ select case when auth.uid() is null or not private.is_member() then kulube.hata('auth') when me is null then kulube.hata('kulup_yok') end $f$;

-- kartı kadrodan çıkar (satış, süre dolması)
create or replace function kulube.kadrodan_cikar(p_kulup bigint, p_kart bigint) returns void language sql security definer set search_path to '' as $f$
  update kulube.kadro set sahada = array_remove(sahada, p_kart), yedek = array_remove(yedek, p_kart), guncelleme = kulube.simdi() where kulup_id = p_kulup;
  update kulube.kulup set kondisyon = kondisyon - p_kart::text where id = p_kulup;
$f$;

-- normal kart ver: yoksa ekle; varsa ve daha düşükse yükselt; aynı ya da daha iyiyse 'var'
create or replace function kulube.kart_ver(p_kulup bigint, p_sezon bigint, p_player uuid, p_kademe integer, p_kaynak text) returns text
language plpgsql security definer set search_path to '' as $f$
declare k kulube.kart;
begin
  select * into k from kulube.kart where kulup_id = p_kulup and sezon_id = p_sezon and player_id = p_player and kademe < 3;
  if k.id is null then
    insert into kulube.kart (kulup_id, sezon_id, player_id, kademe, kaynak, alinma) values (p_kulup, p_sezon, p_player, p_kademe, p_kaynak, kulube.simdi());
    return 'yeni';
  elsif k.kademe < p_kademe then
    update kulube.kart set kademe = p_kademe, kaynak = p_kaynak, alinma = kulube.simdi() where id = k.id;
    return 'yukseldi';
  end if;
  return 'var';
end $f$;

-- kademe olasılığa göre (onbinde)
create or replace function kulube.kademe_cek() returns integer language plpgsql volatile set search_path to '' as $f$
declare u integer := floor(random() * 10000)::int; o jsonb := kulube.ayar() #> '{kart,oran}';
begin
  if u < (o->>0)::int then return 0; elsif u < (o->>0)::int + (o->>1)::int then return 1; end if; return 2;
end $f$;

-- ---------- başlangıç paketi: 9 Bronz (1 K, 3 D, 3 O, 2 F) ----------
-- Kulüp açılınca (sezon sürüyorsa) ve her sezon başında (4. adım). Başlangıç kartları satılamaz (kullanıcı kararı, 3 Aralık).
create or replace function kulube.baslangic(p_kulup bigint, p_sezon bigint) returns integer language plpgsql security definer set search_path to '' as $f$
declare t integer; m text; n integer := 0; p uuid;
begin
  select team_id into t from kulube.kulup where id = p_kulup;
  if exists (select 1 from kulube.kart where kulup_id = p_kulup and sezon_id = p_sezon and kaynak = 'baslangic') then return 0; end if;
  foreach m in array array['K','D','O','F'] loop
    for p in select h.id from kulube.havuz(t) h where kulube.mevki(h.pos, h.epos) = m
               and not exists (select 1 from kulube.kart c where c.kulup_id = p_kulup and c.sezon_id = p_sezon and c.player_id = h.id)
             order by random() limit kulube.ai(array['baslangic', m]) loop
      insert into kulube.kart (kulup_id, sezon_id, player_id, kademe, kaynak, alinma) values (p_kulup, p_sezon, p, 0, 'baslangic', kulube.simdi());
      n := n + 1;
    end loop;
  end loop;
  return n;
end $f$;

-- kulüp açma: 2. adımdaki işleve başlangıç paketi eklendi
create or replace function public.kb_kulup_ac(p_ad text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare t integer := private.cur_team(); ad text := btrim(regexp_replace(coalesce(p_ad, ''), '[<>&"''`]', '', 'g')); yeni bigint; s kulube.sezon; n integer := 0;
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_member() then return kulube.hata('auth'); end if;
  if char_length(ad) < 2 or char_length(ad) > 24 then return kulube.hata('ad'); end if;
  if kulube.benim() is not null then return kulube.hata('var'); end if;
  insert into kulube.kulup (team_id, user_id, ad, meydan_hak_gun, kond_zaman) values (t, auth.uid(), ad, kulube.oyun_gunu(), kulube.simdi()) returning kulup.id into yeni;
  insert into kulube.kadro (kulup_id) values (yeni);
  insert into kulube.gelen (kulup_id) values (yeni);
  s := kulube.aktif_sezon(t);
  if s.id is not null then n := kulube.baslangic(yeni, s.id); end if;
  return jsonb_build_object('ok', true, 'id', yeni, 'baslangic', n);
end $f$;

-- ---------- paket ----------
-- bu haftaki n. paketin fiyatı (n = 0'dan): 350 × 1,25ⁿ, onlara yuvarlanır; her fiyat doğrudan formülden (yuvarlama birikmez). Sınır yok.
create or replace function kulube.paket_fiyat(n integer) returns integer language sql immutable set search_path to '' as $f$
  select (round(kulube.ai('{paket,taban}') * power(kulube.ai('{paket,artis_yuzde}') / 100.0, greatest(n, 0)) / kulube.ai('{paket,yuvarla}'))
          * kulube.ai('{paket,yuvarla}'))::int
$f$;
create or replace function kulube.paket_sayisi(p_kulup bigint) returns integer language sql stable security definer set search_path to '' as
$f$ select count(*)::int from kulube.paket where kulup_id = p_kulup and zaman >= kulube.hafta_bas() $f$;

create or replace function public.kb_paket_ac(p_istek uuid) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare b record; k kulube.kulup; s kulube.sezon; fiyat integer; iade integer := 0; i integer; p uuid; kd integer; durum text; d integer;
        kartlar jsonb := '[]'::jsonb; r jsonb;
begin
  perform kulube.kapi();
  b := kulube.basla(p_istek);
  if kulube.giris_hatasi(b.me) is not null then return kulube.giris_hatasi(b.me); end if;
  if b.onceki is not null then return b.onceki; end if;
  if p_istek is null then return kulube.hata('istek'); end if;
  select * into k from kulube.kulup where id = b.me;
  s := kulube.aktif_sezon(k.team_id);
  if s.id is null then return kulube.hata('sezon'); end if;
  fiyat := kulube.paket_fiyat(kulube.paket_sayisi(k.id));
  if k.ter < fiyat then return kulube.hata('ter') || jsonb_build_object('fiyat', fiyat); end if;
  for i in 1 .. kulube.ai('{paket,kart}') loop
    select h.id into p from kulube.havuz(k.team_id) h order by random() limit 1;
    if p is null then return kulube.hata('havuz'); end if;
    kd := kulube.kademe_cek();
    durum := kulube.kart_ver(k.id, s.id, p, kd, 'paket');
    d := 0;
    if durum = 'var' then d := kulube.deger(p, kd) * kulube.ai('{kart,satis_yuzde}') / 100; iade := iade + d; end if;
    kartlar := kartlar || jsonb_build_object('player_id', p, 'kademe', kd, 'sonuc', durum, 'iade', d);
  end loop;
  insert into kulube.paket (kulup_id, sezon_id, fiyat, kartlar, zaman) values (k.id, s.id, fiyat, kartlar, kulube.simdi());
  perform kulube.ter(k.id, iade - fiyat, 'paket', null, p_istek);
  r := jsonb_build_object('ok', true, 'fiyat', fiyat, 'iade', iade, 'kartlar', kartlar,
         'ter', (select ter from kulube.kulup where id = k.id), 'sonraki_fiyat', kulube.paket_fiyat(kulube.paket_sayisi(k.id)));
  return kulube.bitir(k.id, p_istek, 'paket', r);
end $f$;

-- ---------- sisteme sat (değerin yarısı; başlangıç ve Haftanın oyuncusu kartı satılmaz) ----------
create or replace function public.kb_sat(p_kart bigint, p_istek uuid) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare b record; c kulube.kart; s kulube.sezon; f integer; r jsonb;
begin
  perform kulube.kapi();
  b := kulube.basla(p_istek);
  if kulube.giris_hatasi(b.me) is not null then return kulube.giris_hatasi(b.me); end if;
  if b.onceki is not null then return b.onceki; end if;
  if p_istek is null then return kulube.hata('istek'); end if;
  select * into c from kulube.kart where id = p_kart and kulup_id = b.me;
  if c.id is null then return kulube.hata('kart'); end if;
  s := kulube.aktif_sezon((select team_id from kulube.kulup where id = b.me));
  if s.id is null or c.sezon_id <> s.id then return kulube.hata('sezon'); end if;
  if c.kaynak = 'baslangic' then return kulube.hata('baslangic'); end if;
  if c.kademe = 3 then return kulube.hata('hafta_oyuncusu'); end if;
  f := kulube.deger(c.player_id, c.kademe) * kulube.ai('{kart,satis_yuzde}') / 100;
  perform kulube.kadrodan_cikar(b.me, c.id);
  delete from kulube.kart where id = c.id;
  perform kulube.ter(b.me, f, 'satis', c.player_id::text, p_istek);
  r := jsonb_build_object('ok', true, 'fiyat', f, 'ter', (select ter from kulube.kulup where id = b.me));
  return kulube.bitir(b.me, p_istek, 'satis', r);
end $f$;

-- ---------- vitrin ----------
-- haftanın vitrini: 2 Gümüş + 1 Altın, farklı oyuncular, herkese aynı; fiyat kurulduğu andaki değerin 1,25 katı
create or replace function kulube.vitrin_kur(p_sezon bigint) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare s kulube.sezon; l jsonb := '[]'::jsonb; kd jsonb; i integer := 0; p uuid;
begin
  select * into s from kulube.sezon where id = p_sezon;
  if exists (select 1 from kulube.vitrin where sezon_id = s.id and hafta = s.hafta) then
    return (select kartlar from kulube.vitrin where sezon_id = s.id and hafta = s.hafta);
  end if;
  for kd in select * from jsonb_array_elements(kulube.ayar() #> '{vitrin,kademeler}') loop
    select h.id into p from kulube.havuz(s.team_id) h
      where not exists (select 1 from jsonb_array_elements(l) x where (x->>'player_id')::uuid = h.id) order by random() limit 1;
    exit when p is null;
    l := l || jsonb_build_object('player_id', p, 'kademe', kd::int,
                                 'fiyat', round(kulube.deger(p, kd::int) * kulube.ai('{vitrin,fiyat_yuzde}') / 100.0)::int);
  end loop;
  insert into kulube.vitrin (sezon_id, hafta, kartlar, acilis) values (s.id, s.hafta, l, kulube.simdi());
  return l;
end $f$;

create or replace function public.kb_vitrin_al(p_player uuid, p_istek uuid) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare b record; k kulube.kulup; s kulube.sezon; v kulube.vitrin; x jsonb; r jsonb;
begin
  perform kulube.kapi();
  b := kulube.basla(p_istek);
  if kulube.giris_hatasi(b.me) is not null then return kulube.giris_hatasi(b.me); end if;
  if b.onceki is not null then return b.onceki; end if;
  if p_istek is null then return kulube.hata('istek'); end if;
  select * into k from kulube.kulup where id = b.me;
  s := kulube.aktif_sezon(k.team_id);
  if s.id is null then return kulube.hata('sezon'); end if;
  select * into v from kulube.vitrin where sezon_id = s.id and hafta = s.hafta;
  if v.sezon_id is null or v.acilis > kulube.simdi() then return kulube.hata('vitrin_yok'); end if;
  select e into x from jsonb_array_elements(v.kartlar) e where (e->>'player_id')::uuid = p_player;
  if x is null then return kulube.hata('vitrinde_yok'); end if;
  if exists (select 1 from kulube.vitrin_alim where kulup_id = k.id and sezon_id = s.id and hafta = s.hafta) then return kulube.hata('haftalik_hak'); end if;
  if exists (select 1 from kulube.kart where kulup_id = k.id and sezon_id = s.id and player_id = p_player and kademe < 3 and kademe >= (x->>'kademe')::int) then
    return kulube.hata('kadronda_var');
  end if;
  if k.ter < (x->>'fiyat')::int then return kulube.hata('ter'); end if;
  perform kulube.kart_ver(k.id, s.id, p_player, (x->>'kademe')::int, 'vitrin');
  insert into kulube.vitrin_alim (kulup_id, sezon_id, hafta, player_id, kademe, fiyat, zaman) values (k.id, s.id, s.hafta, p_player, (x->>'kademe')::int, (x->>'fiyat')::int, kulube.simdi());
  perform kulube.ter(k.id, -(x->>'fiyat')::int, 'vitrin', p_player::text, p_istek);
  r := jsonb_build_object('ok', true, 'fiyat', (x->>'fiyat')::int, 'kademe', (x->>'kademe')::int, 'ter', (select ter from kulube.kulup where id = k.id));
  return kulube.bitir(k.id, p_istek, 'vitrin', r);
end $f$;

-- ---------- tesis ----------
create or replace function public.kb_tesis(p_tesis text, p_istek uuid) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare b record; k kulube.kulup; sv integer; mal integer; r jsonb;
begin
  perform kulube.kapi();
  b := kulube.basla(p_istek);
  if kulube.giris_hatasi(b.me) is not null then return kulube.giris_hatasi(b.me); end if;
  if b.onceki is not null then return b.onceki; end if;
  if p_istek is null then return kulube.hata('istek'); end if;
  if p_tesis not in ('std', 'ant', 'sag') then return kulube.hata('tesis'); end if;
  select * into k from kulube.kulup where id = b.me;
  sv := case p_tesis when 'std' then k.tes_std when 'ant' then k.tes_ant else k.tes_sag end;
  if sv >= kulube.ai('{tesis,en_cok}') then return kulube.hata('en_ust'); end if;
  mal := (kulube.ayar() #>> array['tesis','maliyet',(sv - 1)::text])::int * (100 - k.indirim) / 100;
  if k.ter < mal then return kulube.hata('ter') || jsonb_build_object('maliyet', mal); end if;
  execute format('update kulube.kulup set %I = %I + 1, indirim = 0 where id = $1', 'tes_' || p_tesis, 'tes_' || p_tesis) using k.id;
  if mal > 0 then perform kulube.ter(k.id, -mal, 'tesis', p_tesis, p_istek); end if;
  r := jsonb_build_object('ok', true, 'tesis', p_tesis, 'seviye', sv + 1, 'maliyet', mal, 'indirim', k.indirim, 'ter', (select ter from kulube.kulup where id = k.id));
  return kulube.bitir(k.id, p_istek, 'tesis', r);
end $f$;

-- ---------- açık artırma (Haftanın oyuncusu) ----------
-- açılış: kart gününde (Salı 12.00), kapanış Çarşamba 21.00; saati 4. adım verir
create or replace function kulube.artirma_ac(p_sezon bigint, p_player uuid, p_acilis timestamptz, p_kapanis timestamptz) returns bigint
language plpgsql security definer set search_path to '' as $f$
declare s kulube.sezon; yeni bigint;
begin
  select * into s from kulube.sezon x where x.id = p_sezon;
  insert into kulube.artirma (sezon_id, hafta, player_id, baslangic_fiyat, acilis, kapanis, kapanis_ilk)
    values (s.id, s.hafta, p_player, kulube.ai('{artirma,acilis}'), p_acilis, p_kapanis, p_kapanis)
    on conflict (sezon_id, hafta) do nothing returning artirma.id into yeni;
  return yeni;
end $f$;

-- teklif: Ter ayrılır; geçilen menajerin Ter'i hemen döner. Son 5 dakikadaki teklif bitişi uzatır, toplamda en çok 5 dakika.
create or replace function public.kb_teklif(p_artirma bigint, p_miktar integer, p_istek uuid) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare b record; k kulube.kulup; a kulube.artirma; en_az integer; uz interval := make_interval(mins => kulube.ai('{artirma,uzama_dk}')); r jsonb;
begin
  perform kulube.kapi();
  b := kulube.basla(p_istek);
  if kulube.giris_hatasi(b.me) is not null then return kulube.giris_hatasi(b.me); end if;
  if b.onceki is not null then return b.onceki; end if;
  if p_istek is null then return kulube.hata('istek'); end if;
  select * into k from kulube.kulup where id = b.me;
  select a2.* into a from kulube.artirma a2 join kulube.sezon s on s.id = a2.sezon_id where a2.id = p_artirma and s.team_id = k.team_id for update of a2;
  if a.id is null then return kulube.hata('yok'); end if;
  if a.durum <> 'acik' or kulube.simdi() < a.acilis or kulube.simdi() >= a.kapanis then return kulube.hata('kapali'); end if;
  if a.lider = k.id then return kulube.hata('zaten_sende'); end if;
  en_az := coalesce(a.lider_miktar + kulube.ai('{artirma,adim}'), a.baslangic_fiyat);
  if p_miktar is null or p_miktar < en_az or p_miktar > 1000000 then return kulube.hata('dusuk') || jsonb_build_object('en_az', en_az); end if;
  if k.ter < p_miktar then return kulube.hata('ter'); end if;
  -- geçilenin Ter'i döner (kilidi sırayla al: önce kendi kulübüm alındı, şimdi önceki lider)
  if a.lider is not null then
    perform 1 from kulube.kulup where id = a.lider for update;
    perform kulube.ter(a.lider, a.lider_miktar, 'artirma_iade', a.id::text, gen_random_uuid());
  end if;
  perform kulube.ter(k.id, -p_miktar, 'artirma_teklif', a.id::text, p_istek);
  insert into kulube.teklif (artirma_id, kulup_id, miktar, zaman) values (a.id, k.id, p_miktar, kulube.simdi())
    on conflict (artirma_id, kulup_id) do update set miktar = excluded.miktar, zaman = excluded.zaman;
  update kulube.artirma set lider = k.id, lider_miktar = p_miktar,
    kapanis = case when kapanis - kulube.simdi() < uz then least(kulube.simdi() + uz, kapanis_ilk + uz) else kapanis end
    where id = a.id returning * into a;
  r := jsonb_build_object('ok', true, 'miktar', p_miktar, 'kapanis', a.kapanis, 'ter', (select ter from kulube.kulup where id = k.id));
  return kulube.bitir(k.id, p_istek, 'teklif', r);
end $f$;

-- kapanış: kazanana Haftanın oyuncusu kartı (+8, 14 gün); Ter teklifte zaten ayrıldı
create or replace function kulube.artirma_kapat() returns integer language plpgsql security definer set search_path to '' as $f$
declare a kulube.artirma; n integer := 0;
begin
  for a in select * from kulube.artirma where durum = 'acik' and kapanis <= kulube.simdi() for update skip locked loop
    if a.lider is not null then
      insert into kulube.kart (kulup_id, sezon_id, player_id, kademe, kaynak, alinma, bitis)
        values (a.lider, a.sezon_id, a.player_id, 3, 'hafta', kulube.simdi(), kulube.simdi() + kulube.oyun_sure(kulube.ai('{artirma,kart_gun}')));
    end if;
    update kulube.artirma set durum = 'kapandi', kazanan = a.lider, fiyat = a.lider_miktar where id = a.id;
    n := n + 1;
  end loop;
  return n;
end $f$;

-- süresi dolan Haftanın oyuncusu kartı müzeye geçer
create or replace function kulube.hafta_karti_sure() returns integer language plpgsql security definer set search_path to '' as $f$
declare c kulube.kart; n integer := 0;
begin
  for c in select * from kulube.kart where kademe = 3 and bitis <= kulube.simdi() for update skip locked loop
    insert into kulube.muze (kulup_id, player_id, kademe, sezon_no, neden, zaman)
      values (c.kulup_id, c.player_id, 3, (select no from kulube.sezon where id = c.sezon_id), 'hafta_oyuncusu', kulube.simdi());
    perform kulube.kadrodan_cikar(c.kulup_id, c.id);
    delete from kulube.kart where id = c.id;
    n := n + 1;
  end loop;
  return n;
end $f$;

-- ---------- kadro ve plan ----------
-- yedek talimatlarının dakikası sabit (deneme sayfası ve motor: kulube/motor.js)
create or replace function kulube.talimat_dakika(t text) returns integer language sql immutable set search_path to '' as $f$
  select case t when 'yorgunu_degistir' then 40 when 'geride_tempo_yuksek' then 50 when 'onde_tempo_dusuk' then 50 when 'rakibe_gore_tarz' then 30 end
$f$;
create or replace function public.kb_kadro(p_sahada bigint[], p_yedek bigint[], p_plan jsonb) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare b record; k kulube.kulup; s kulube.sezon; hepsi bigint[] := coalesce(p_sahada, '{}') || coalesce(p_yedek, '{}'); tl jsonb := '[]'::jsonb; x jsonb; yplan jsonb;
begin
  perform kulube.kapi();
  b := kulube.basla(null);
  if kulube.giris_hatasi(b.me) is not null then return kulube.giris_hatasi(b.me); end if;
  select * into k from kulube.kulup where id = b.me;
  s := kulube.aktif_sezon(k.team_id);
  if s.id is null then return kulube.hata('sezon'); end if;
  if cardinality(coalesce(p_sahada, '{}')) > 7 or cardinality(coalesce(p_yedek, '{}')) > 4 then return kulube.hata('sayi'); end if;
  if (select count(distinct u.v) from unnest(hepsi) u(v)) <> cardinality(hepsi) then return kulube.hata('tekrar'); end if;
  if (select count(*) from kulube.kart c where c.id = any(hepsi) and c.kulup_id = k.id and c.sezon_id = s.id
        and (c.bitis is null or c.bitis > kulube.simdi())) <> cardinality(hepsi) then return kulube.hata('kart'); end if;
  if (select count(distinct c.player_id) from kulube.kart c where c.id = any(hepsi)) <> cardinality(hepsi) then return kulube.hata('ayni_oyuncu'); end if;
  if p_plan->>'dizilis' not in ('4-1-1','3-2-1','3-1-2','2-3-1','2-2-2','1-4-1','2-1-3','1-3-2','1-2-3')
     or p_plan->>'tarz' not in ('baski','pas','kontra') or p_plan->>'tempo' not in ('dusuk','normal','yuksek') then return kulube.hata('plan'); end if;
  for x in select * from jsonb_array_elements(coalesce(p_plan->'talimatlar', '[]'::jsonb)) loop
    if kulube.talimat_dakika(x->>'tur') is null or tl @> jsonb_build_array(jsonb_build_object('tur', x->>'tur')) then return kulube.hata('talimat'); end if;
    tl := tl || jsonb_build_object('tur', x->>'tur', 'dakika', kulube.talimat_dakika(x->>'tur'));
  end loop;
  if jsonb_array_length(tl) > 2 then return kulube.hata('talimat'); end if;
  yplan := jsonb_build_object('dizilis', p_plan->>'dizilis', 'tarz', p_plan->>'tarz', 'tempo', p_plan->>'tempo', 'talimatlar', tl);
  update kulube.kadro set sahada = coalesce(p_sahada, '{}'), yedek = coalesce(p_yedek, '{}'), plan = yplan, guncelleme = kulube.simdi() where kulup_id = k.id;
  return jsonb_build_object('ok', true, 'plan', yplan);
end $f$;

-- ---------- antrenman: günde bir çalışma; sezonda toplam en çok +3 güç ----------
create or replace function public.kb_antrenman(p_ozellik text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare b record; k kulube.kulup; art integer; top integer;
begin
  perform kulube.kapi();
  b := kulube.basla(null);
  if kulube.giris_hatasi(b.me) is not null then return kulube.giris_hatasi(b.me); end if;
  if p_ozellik not in ('sut', 'pas', 'savunma') then return kulube.hata('ozellik'); end if;
  select * into k from kulube.kulup where id = b.me;
  if k.antrenman_gun = kulube.oyun_gunu() then return kulube.hata('bugun_yapildi'); end if;
  top := (k.antrenman->>'sut')::int + (k.antrenman->>'pas')::int + (k.antrenman->>'savunma')::int;
  art := least(kulube.ai('{antrenman,tavan}') - top,
               kulube.ai('{antrenman,artis}') * (100 + kulube.ai('{tesis,etki_yuzde}') * (k.tes_ant - 1)) / 100);
  if art <= 0 then return kulube.hata('tavan'); end if;
  update kulube.kulup set antrenman = jsonb_set(antrenman, array[p_ozellik], to_jsonb((antrenman->>p_ozellik)::int + art)), antrenman_gun = kulube.oyun_gunu()
    where id = k.id returning * into k;
  perform kulube.sponsor_olay(k.id, '{"tur":"antrenman"}');
  return jsonb_build_object('ok', true, 'artis', art, 'antrenman', k.antrenman);
end $f$;

-- ---------- kondisyon: okunduğu anda geçen süreye göre toparlanır (Sağlık merkezi her seviyede +%10) ----------
create or replace function kulube.kond_simdi(p_kulup bigint) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare k kulube.kulup; gun numeric; art integer; o jsonb := '{}'::jsonb; e record;
begin
  select * into k from kulube.kulup where id = p_kulup;
  gun := greatest(0, extract(epoch from (kulube.simdi() - coalesce(k.kond_zaman, kulube.simdi()))) * kulube.gun_kat() / 86400.0);   -- hızlı modda 7 kat
  art := floor(kulube.ai('{kondisyon,gunluk}') * (100 + kulube.ai('{tesis,etki_yuzde}') * (k.tes_sag - 1)) / 100.0 * gun);
  for e in select * from jsonb_each_text(k.kondisyon) loop o := o || jsonb_build_object(e.key, least(10000, e.value::int + art)); end loop;
  return o;
end $f$;
-- maç kadrosu kilitlenirken (5. adım) ve maç sonrası: toparlanmış değeri yazar, saati sıfırlar
create or replace function kulube.kond_yaz(p_kulup bigint, p_yeni jsonb) returns void language sql security definer set search_path to '' as $f$
  update kulube.kulup set kondisyon = kulube.kond_simdi(p_kulup) || coalesce(p_yeni, '{}'::jsonb), kond_zaman = kulube.simdi() where id = p_kulup
$f$;

-- ---------- Meydan ----------
-- günlük hak: her gün 3 eklenir, en çok 5 birikir (okunduğu anda hesaplanır)
create or replace function kulube.meydan_hak(k kulube.kulup) returns integer language sql stable set search_path to '' as $f$
  select case when k.meydan_hak_gun is null or k.meydan_hak_gun >= kulube.oyun_gunu() then k.meydan_hak
    else least(kulube.ai('{meydan,en_cok_hak}'), k.meydan_hak + kulube.ai('{meydan,gunluk_hak}') * (kulube.oyun_gunu() - k.meydan_hak_gun)) end
$f$;
create or replace function kulube.cift_n(p_a bigint, p_b bigint) returns integer language sql stable security definer set search_path to '' as $f$
  select coalesce((select n from kulube.meydan_cift where gun = kulube.oyun_gunu() and a = least(p_a, p_b) and b = greatest(p_a, p_b)), 0)
$f$;

-- meydan okuma: hak düşer, aynı çift için günlük sayaç işler, maç kaydı açılır (maç 5. adımda oynatılır)
create or replace function public.kb_meydan_oku(p_rakip bigint, p_istek uuid) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare bs record; k kulube.kulup; rk kulube.kulup; hak integer; s kulube.sezon; mid bigint; r jsonb;
begin
  perform kulube.kapi();
  bs := kulube.basla(p_istek);
  if kulube.giris_hatasi(bs.me) is not null then return kulube.giris_hatasi(bs.me); end if;
  if bs.onceki is not null then return bs.onceki; end if;
  if p_istek is null then return kulube.hata('istek'); end if;
  select * into k from kulube.kulup where id = bs.me;
  select * into rk from kulube.kulup where id = p_rakip and team_id = k.team_id and not sistem;
  if rk.id is null or rk.id = k.id then return kulube.hata('rakip'); end if;
  hak := kulube.meydan_hak(k);
  if hak <= 0 then return kulube.hata('hak'); end if;
  if kulube.cift_n(k.id, rk.id) >= kulube.ai('{meydan,cift}') then return kulube.hata('cift_sinir'); end if;
  insert into kulube.meydan_cift (gun, a, b, n) values (kulube.oyun_gunu(), least(k.id, rk.id), greatest(k.id, rk.id), 1)
    on conflict (gun, a, b) do update set n = kulube.meydan_cift.n + 1;
  update kulube.kulup set meydan_hak = hak - 1, meydan_hak_gun = kulube.oyun_gunu() where id = k.id;
  s := kulube.aktif_sezon(k.team_id);
  insert into kulube.mac (team_id, sezon_id, tur, ev, dep, zaman, tohum, mv, durum)
    values (k.team_id, s.id, 'meydan', k.id, rk.id, kulube.simdi(), md5(random()::text || clock_timestamp()::text || k.id || rk.id), 1, 'bekliyor')
    returning mac.id into mid;
  r := jsonb_build_object('ok', true, 'mac', mid, 'hak', hak - 1, 'cift', kulube.cift_n(k.id, rk.id));
  return kulube.bitir(k.id, p_istek, 'meydan', r);
end $f$;

-- Meydan sonucu: okuyan (ev) kazanırsa +20 × k ve 10 Ter; kaybederse −10 × (2 − k) (0'ın altına inmez); savunan kazanırsa +5.
-- k = 1 − güç farkı / 8 (okuyan − savunan, güç), %50 – %150 arası. Güçler maç kaydındaki kilitli takımlardan (ev_takim/dep_takim 'guc', yüzde bir güç).
create or replace function kulube.meydan_sonuc(p_mac bigint) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare m kulube.mac; d numeric; k numeric; puan integer; galip integer;
begin
  select * into m from kulube.mac where id = p_mac for update;
  if m.id is null or m.tur <> 'meydan' or m.durum <> 'bitti' or m.meydan_islendi then return null; end if;
  galip := (m.sonuc->>'galip')::int;
  d := (coalesce((m.ev_takim->>'guc')::int, 0) - coalesce((m.dep_takim->>'guc')::int, 0)) / 100.0;
  k := greatest(kulube.ai('{meydan,k_en_az_yuzde}') / 100.0, least(kulube.ai('{meydan,k_en_cok_yuzde}') / 100.0, 1 - d / kulube.ai('{meydan,k_bolen}')));
  perform 1 from kulube.kulup where id in (m.ev, m.dep) order by id for update;
  if galip = 0 then
    puan := round(kulube.ai('{meydan,galibiyet}') * k);
    update kulube.kulup set meydan_puan = meydan_puan + puan where id = m.ev;
    perform kulube.ter(m.ev, kulube.ai('{meydan,ter}'), 'meydan', m.id::text, md5('meydan' || m.id)::uuid);
    perform kulube.sponsor_olay(m.ev, '{"tur":"meydan_gal"}');   -- yalnız menajerin kendi başlattığı Meydan maçı
  else
    puan := -round(kulube.ai('{meydan,maglubiyet}') * (2 - k));
    update kulube.kulup set meydan_puan = greatest(0, meydan_puan + puan) where id = m.ev;
    update kulube.kulup set meydan_puan = meydan_puan + kulube.ai('{meydan,savunan}') where id = m.dep;
  end if;
  update kulube.mac set meydan_islendi = true where id = m.id;
  return jsonb_build_object('puan', puan, 'k', round(k, 2));
end $f$;

-- Pazar akşamı: kademe ödülü (bir kez); Pazartesi 00.00: puan yarıya iner (bir kez). Saate bağlanması 4. adımda.
create or replace function kulube.meydan_kademe_ode(p_team integer) returns integer language plpgsql security definer set search_path to '' as $f$
declare k kulube.kulup; od integer; e jsonb; n integer := 0; an text := to_char(kulube.hafta_bas() at time zone 'Europe/Istanbul', 'YYYY-MM-DD');
begin
  insert into kulube.is_kaydi (team_id, ad, anahtar, zaman) values (p_team, 'meydan_kademe', an, kulube.simdi()) on conflict do nothing;
  if not found then return 0; end if;
  for k in select * from kulube.kulup where id in (select kulube.menajerler(p_team)) order by id for update loop   -- sezon dolu kulübe kademe ödülü yok
    od := 0;
    for e in select * from jsonb_array_elements(kulube.ayar() #> '{meydan,kademe}') loop
      if k.meydan_puan >= (e->>0)::int then od := (e->>1)::int; end if;
    end loop;
    if od > 0 then perform kulube.ter(k.id, od, 'meydan_kademe', an, md5('kademe' || k.id || an)::uuid); n := n + 1; end if;
  end loop;
  return n;
end $f$;
create or replace function kulube.meydan_yariya(p_team integer) returns integer language plpgsql security definer set search_path to '' as $f$
declare an text := to_char(kulube.hafta_bas() at time zone 'Europe/Istanbul', 'YYYY-MM-DD'); n integer;
begin
  insert into kulube.is_kaydi (team_id, ad, anahtar, zaman) values (p_team, 'meydan_yariya', an, kulube.simdi()) on conflict do nothing;
  if not found then return 0; end if;
  update kulube.kulup set meydan_puan = meydan_puan / 2 where team_id = p_team;
  get diagnostics n = row_count;
  return n;
end $f$;

-- ---------- gelen kutusu: tek kayıt (İş ya da Bilgi) ----------
create or replace function kulube.gelen_ekle(p_kulup bigint, p_tur text, p_metin text, p_veri jsonb) returns void language sql security definer set search_path to '' as $f$
  update kulube.gelen set kayitlar = kayitlar || jsonb_build_array(jsonb_build_object('tur', p_tur, 'zaman', kulube.simdi(), 'metin', p_metin, 'veri', p_veri))
  where kulup_id = p_kulup
$f$;

-- ---------- sponsor hedefleri ----------
-- Haftada herkese aynı 3 hedef: her zorluktan (kolay, orta, katilim) bir tane, rastgele; aynı hedef iki hafta üst üste gelmez.
-- Pazartesi 00.00 işi (4. adım) çağırır; ilk olayda da gerekirse kurulur.
create or replace function kulube.sponsor_sec(p_team integer) returns text[] language plpgsql security definer set search_path to '' as $f$
declare hb date := (kulube.hafta_bas() at time zone 'Europe/Istanbul')::date; onceki text[]; secim text[] := '{}'; z text; kod text;
begin
  select kodlar into secim from kulube.sponsor_secim where team_id = p_team and hafta = hb;
  if secim is not null then return secim; end if;
  secim := '{}';
  select kodlar into onceki from kulube.sponsor_secim where team_id = p_team and hafta < hb order by hafta desc limit 1;
  foreach z in array array['kolay', 'orta', 'katilim'] loop
    select e->>'kod' into kod from jsonb_array_elements(kulube.ayar() #> '{sponsor,hedefler}') e
      where e->>'zorluk' = z order by (e->>'kod') = any(coalesce(onceki, '{}')), random() limit 1;
    if kod is not null then secim := secim || kod; end if;
  end loop;
  insert into kulube.sponsor_secim (team_id, hafta, kodlar) values (p_team, hb, secim) on conflict do nothing;
  return (select kodlar from kulube.sponsor_secim where team_id = p_team and hafta = hb);
end $f$;

-- kulübün bu haftaki hedef kaydı (yoksa takımın seçiminden kurulur)
create or replace function kulube.sponsor_kur(p_kulup bigint) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare hb date := (kulube.hafta_bas() at time zone 'Europe/Istanbul')::date; t integer; l jsonb;
begin
  select hedefler into l from kulube.sponsor where kulup_id = p_kulup and hafta = hb;
  if l is not null then return l; end if;
  select team_id into t from kulube.kulup where id = p_kulup;
  select coalesce(jsonb_agg(e || '{"ilerleme":0,"mac":0,"durum":"suruyor"}'::jsonb order by array_position(kodlar, e->>'kod')), '[]'::jsonb) into l
    from jsonb_array_elements(kulube.ayar() #> '{sponsor,hedefler}') e, (select kulube.sponsor_sec(t) kodlar) s
    where e->>'kod' = any(s.kodlar);
  insert into kulube.sponsor (kulup_id, hafta, hedefler) values (p_kulup, hb, l) on conflict do nothing;
  return (select hedefler from kulube.sponsor where kulup_id = p_kulup and hafta = hb);
end $f$;

-- olay: {"tur":"lig","at":n,"ye":n,"sahiplik":binde} (yalnız lig maçı; 5. adım çağırır) · {"tur":"meydan_gal"} (menajerin kendi
-- başlattığı Meydan galibiyeti) · {"tur":"antrenman"}. Tutan hedef için anında 70 Ter ve gelen kutusuna Bilgi; telefona bildirim yok.
create or replace function kulube.sponsor_olay(p_kulup bigint, p_olay jsonb) returns integer language plpgsql security definer set search_path to '' as $f$
declare hb date := (kulube.hafta_bas() at time zone 'Europe/Istanbul')::date; h jsonb; i integer; yeni jsonb := '[]'::jsonb; odeme integer := 0; e jsonb;
        tutt boolean; t text := p_olay->>'tur'; at_ integer := (p_olay->>'at')::int; ye integer := (p_olay->>'ye')::int;
begin
  perform kulube.sponsor_kur(p_kulup);
  select hedefler into h from kulube.sponsor where kulup_id = p_kulup and hafta = hb for update;
  for i in 0 .. jsonb_array_length(h) - 1 loop
    e := h->i; tutt := false;
    if e->>'durum' = 'suruyor' then
      case e->>'tip'
        when 'lig_gol_at' then tutt := t = 'lig' and at_ >= (e->>'esik')::int;
        when 'lig_yenilmeme' then tutt := t = 'lig' and at_ >= ye;
        when 'lig_sahiplik' then tutt := t = 'lig' and (p_olay->>'sahiplik')::int > (e->>'esik')::int;
        when 'lig_toplam_ye' then
          if t = 'lig' then
            e := e || jsonb_build_object('mac', (e->>'mac')::int + 1, 'ilerleme', (e->>'ilerleme')::int + ye);
            if (e->>'mac')::int >= coalesce((e->>'mac_sayisi')::int, 2) then
              if (e->>'ilerleme')::int <= (e->>'esik')::int then tutt := true; else e := jsonb_set(e, '{durum}', '"tutmadi"'); end if;
            end if;
          end if;
        when 'meydan_gal' then
          if t = 'meydan_gal' then e := jsonb_set(e, '{ilerleme}', to_jsonb((e->>'ilerleme')::int + 1)); tutt := (e->>'ilerleme')::int >= (e->>'esik')::int; end if;
        when 'antrenman' then
          if t = 'antrenman' then e := jsonb_set(e, '{ilerleme}', to_jsonb((e->>'ilerleme')::int + 1)); tutt := (e->>'ilerleme')::int >= (e->>'esik')::int; end if;
        else null;
      end case;
      if tutt then
        e := jsonb_set(e, '{durum}', '"tuttu"');
        perform kulube.ter(p_kulup, kulube.ai('{sponsor,odul}'), 'sponsor', e->>'kod', md5('sponsor' || p_kulup || hb || (e->>'kod'))::uuid);
        perform kulube.gelen_ekle(p_kulup, 'bilgi', '+' || kulube.ai('{sponsor,odul}') || ' Ter — Sponsor hedefi tamam: ' || (e->>'metin'),
                                  jsonb_build_object('kod', e->>'kod'));
        odeme := odeme + kulube.ai('{sponsor,odul}');
      end if;
    end if;
    yeni := yeni || e;
  end loop;
  update kulube.sponsor set hedefler = yeni where kulup_id = p_kulup and hafta = hb;
  return odeme;
end $f$;

-- ---------- okuma: pazar ekranı ----------
create or replace function public.kb_pazar() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare me bigint := kulube.benim(); k kulube.kulup; s kulube.sezon; v kulube.vitrin; a kulube.artirma;
begin
  perform kulube.kapi();
  if kulube.giris_hatasi(me) is not null then return kulube.giris_hatasi(me); end if;
  select * into k from kulube.kulup where id = me;
  s := kulube.aktif_sezon(k.team_id);
  if s.id is not null then select * into v from kulube.vitrin where sezon_id = s.id and hafta = s.hafta and acilis <= kulube.simdi(); end if;
  if s.id is not null then select * into a from kulube.artirma where sezon_id = s.id order by hafta desc limit 1; end if;
  return jsonb_build_object('ok', true, 'now', kulube.simdi(), 'ter', k.ter, 'sezon', case when s.id is null then null else jsonb_build_object('id', s.id, 'hafta', s.hafta) end,
    'paket_fiyat', kulube.paket_fiyat(kulube.paket_sayisi(me)), 'paket_bu_hafta', kulube.paket_sayisi(me),
    'vitrin', case when v.sezon_id is null then null else jsonb_build_object('hafta', v.hafta, 'son_hafta', v.hafta = 8,
      'alindi', exists (select 1 from kulube.vitrin_alim va where va.kulup_id = me and va.sezon_id = v.sezon_id and va.hafta = v.hafta),
      'kartlar', (select jsonb_agg(e || jsonb_build_object('kadronda_var', exists (select 1 from kulube.kart c where c.kulup_id = me and c.sezon_id = s.id
                    and c.player_id = (e->>'player_id')::uuid and c.kademe < 3 and c.kademe >= (e->>'kademe')::int))) from jsonb_array_elements(v.kartlar) e)) end,
    'artirma', case when a.id is null then null else jsonb_build_object('id', a.id, 'player_id', a.player_id, 'durum', a.durum, 'acilis', a.acilis,
      'kapanis', a.kapanis, 'en_yuksek', a.lider_miktar, 'bende', a.lider = me,
      'en_az', coalesce(a.lider_miktar + kulube.ai('{artirma,adim}'), a.baslangic_fiyat), 'kazanan_benim', a.kazanan = me) end,
    'meydan', jsonb_build_object('hak', kulube.meydan_hak(k), 'puan', k.meydan_puan,
      'bugun', coalesce((select jsonb_object_agg(case when c.a = me then c.b else c.a end, c.n) from kulube.meydan_cift c
                         where c.gun = kulube.oyun_gunu() and me in (c.a, c.b)), '{}'::jsonb)),
    'sponsor', coalesce((select hedefler from kulube.sponsor sp where sp.kulup_id = me and sp.hafta = (kulube.hafta_bas() at time zone 'Europe/Istanbul')::date),
      (select jsonb_agg(e || '{"ilerleme":0,"durum":"suruyor"}'::jsonb) from kulube.sponsor_secim ss, jsonb_array_elements(kulube.ayar() #> '{sponsor,hedefler}') e
       where ss.team_id = k.team_id and ss.hafta = (kulube.hafta_bas() at time zone 'Europe/Istanbul')::date and e->>'kod' = any(ss.kodlar))));
end $f$;

-- kb_ben: kondisyon toparlanmış haliyle, antrenman ve Meydan hakkı ile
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
    'sezon', (select to_jsonb(s) - 'team_id' from kulube.sezon s where s.id = sz));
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
