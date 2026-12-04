-- Kulübe 7. adım, 2. kısım: manşetler (kurallar ve 15 tür). Canlıya bağlanmaz; kendi işleminde, sonunda geri alınır.
\set ON_ERROR_STOP 1
\set QUIET 1
\pset tuples_only on
\pset format unaligned
begin;

create function pg_temp.ok(c boolean, m text) returns void language plpgsql as $$
begin if c is not true then raise exception 'BAŞARISIZ: %', m; end if; raise notice 'tamam  %', m; end $$;
create function pg_temp.saat(t text) returns void language sql as $$ select set_config('kulube.test_saat', t, true) $$;

-- ---------- veri: 4 kulüp (bot), sistem takımı, sezon dışı kulüp; süren sezon (normal takvim) ----------
select pg_temp.saat('2026-12-14 09:00+03');
update kulube.test set acik = true;
insert into public.players (name, pos, attrs, team_id) values ('Selim', 'Forvet', '{"sut":70}', 1), ('Kaan', 'Defans', '{"def":70}', 1), ('Emre', 'Orta saha', '{"pas":70}', 1);
insert into kulube.kulup (team_id, user_id, ad, bot, bot_profil, sistem, meydan_hak_gun, kond_zaman) values
  (1, null, 'Fırtına', true, 'az', false, '2026-12-14', kulube.simdi()), (1, null, 'Kartallar', true, 'az', false, '2026-12-14', kulube.simdi()),
  (1, null, 'Demirspor', true, 'az', false, '2026-12-14', kulube.simdi()), (1, null, 'Ankara 06', true, 'az', false, '2026-12-14', kulube.simdi()),
  (1, null, 'Dışarıda', true, 'az', false, '2026-12-14', kulube.simdi());
insert into kulube.kulup (team_id, user_id, ad, sistem, meydan_hak_gun, kond_zaman) values (1, null, 'Sistem', true, '2026-12-14', kulube.simdi());
insert into kulube.sezon (team_id, no, baslangic, ilk_baslangic, hafta, durum) values (1, 3, '2026-12-14', '2026-12-14', 1, 'suruyor');
create temp table k as select (select id from kulube.sezon) s,
  (select id from kulube.kulup where ad = 'Fırtına') a, (select id from kulube.kulup where ad = 'Kartallar') b,
  (select id from kulube.kulup where ad = 'Demirspor') c, (select id from kulube.kulup where ad = 'Ankara 06') d,
  (select id from kulube.kulup where ad = 'Dışarıda') e, (select id from kulube.kulup where ad = 'Sistem') x;
insert into kulube.sezon_kulup (sezon_id, kulup_id) select (select s from k), id from kulube.kulup where ad in ('Fırtına', 'Kartallar', 'Demirspor', 'Ankara 06');
select pg_temp.ok(kulube.disarida((select e from k)), 'Dışarıda sezon dolu kulüp (deneme)');

-- ---------- 1. kurallar ----------
select pg_temp.ok(kulube.manset_yaz(1, 'kupa_gruplar_bitti', 'd:1', 3, '{}') is not null and kulube.manset_yaz(1, 'kupa_gruplar_bitti', 'd:1', 3, '{}') is null,
  'tekil anahtar: aynı anahtarla ikinci manşet yok');
select pg_temp.ok(kulube.manset_yaz(1, 'kupa_gruplar_bitti', 'd:2', 3, '{}') is null, 'aynı türden günde en çok 1');
select kulube.manset_yaz(1, 'seri', 'd:3', 2, jsonb_build_object('kulup', (select a from k), 'n', 5));
select kulube.manset_yaz(1, 'farkli_galibiyet', 'd:4', 3, jsonb_build_object('kulup', (select b from k), 'skor', '5-1'));
select pg_temp.ok((select count(*) from kulube.manset where oncelik > 1) = 3 and kulube.manset_yaz(1, 'elmas_ilk', 'd:5', 3, jsonb_build_object('kulup', (select c from k))) is null,
  'günde en çok 3: dördüncü (eşit ya da düşük öncelik) yazılmaz');
select kulube.manset_yaz(1, 'geri_donus', 'd:6', 2, jsonb_build_object('kulup', (select c from k), 'skor', '3-2', 'fark', 2));
select pg_temp.ok(exists (select 1 from kulube.manset where anahtar = 'd:6')
  and not exists (select 1 from kulube.manset where anahtar = 'd:4') and (select count(*) from kulube.manset where oncelik > 1) = 3,
  'gün doluyken daha önemli manşet en önemsizin (son yazılan) yerine geçer');
select pg_temp.ok(kulube.manset_yaz(1, 'lig_sampiyon', 'd:7', 1, jsonb_build_object('kulup', (select d from k), 'sezon', 3)) is not null,
  'öncelik 1 sınıra sayılmaz');
select pg_temp.ok((select metin from kulube.manset where anahtar = 'd:7') ~ '^(ŞAMPİYON ANKARA 06!|LİGİN SAHİBİ BELLİ: ANKARA 06|ANKARA 06 ŞAMPİYONLUĞU İLAN ETTİ|3\. SEZONUN ŞAMPİYONU ANKARA 06)$',
  'kalıptan büyük harf metin: ' || (select metin from kulube.manset where anahtar = 'd:7'));
select pg_temp.ok(kulube.manset_yaz(1, 'lig_zirve', 'd:8', 2, jsonb_build_object('kulup', (select x from k))) is null
  and kulube.manset_yaz(1, 'lig_zirve', 'd:9', 2, jsonb_build_object('kulup', (select e from k))) is null, 'sistem takımı ve sezon dışı kulüp kazanan olamaz');
select pg_temp.ok((select (veri->>'bot')::boolean and veri->>'kulup' = 'Demirspor' from kulube.manset where anahtar = 'd:6'), 'manşette bot alanı ve kulüp adı');
-- Türkçe ekler ve kalıp sırası (ertesi gün aynı tür, bir önceki kalıp tekrarlanmaz)
select pg_temp.saat('2026-12-15 09:00+03');
select kulube.manset_yaz(1, 'kupa_sampiyon', 'd:10', 1, jsonb_build_object('kulup', (select a from k), 'skor', '3-1', 'sezon', 3));
select pg_temp.saat('2026-12-16 09:00+03');
select kulube.manset_yaz(1, 'kupa_sampiyon', 'd:11', 1, jsonb_build_object('kulup', (select a from k), 'skor', '3-1', 'sezon', 3));
select pg_temp.ok((select kalip from kulube.manset where anahtar = 'd:10') <> (select kalip from kulube.manset where anahtar = 'd:11'), 'aynı türden art arda aynı kalıp yok');
select pg_temp.ok((select bool_and(metin in ('KUPA FIRTINA''NIN!', 'FİNALDE 3-1: KUPA FIRTINA''YA GİTTİ', 'FIRTINA KUPAYI MÜZEYE GÖTÜRÜYOR', '3. SEZONUN KUPASI FIRTINA''NIN'))
                   from kulube.manset where anahtar in ('d:10', 'd:11')), 'Türkçe ek ve büyük harf (FIRTINA''NIN, FIRTINA''YA)');
select kulube.manset_yaz(1, 'seri', 'd:12', 2, jsonb_build_object('kulup', (select b from k), 'n', 8));
select pg_temp.ok((select metin from kulube.manset where anahtar = 'd:12') in ('KARTALLAR DURMUYOR: ÜST ÜSTE 8 GALİBİYET', '8''DE 8: KARTALLAR SERİYİ SÜRDÜRÜYOR', 'KARTALLAR''DA SERİ 8''E ÇIKTI'),
  'seri metni: ' || (select metin from kulube.manset where anahtar = 'd:12'));
-- sezon dışında yalnız sezon açılışı
update kulube.sezon set durum = 'bitti' where id = (select s from k);
select pg_temp.ok(kulube.manset_yaz(1, 'lig_zirve', 'd:13', 2, jsonb_build_object('kulup', (select a from k))) is null, 'sezon dışında sezon açılışından başka manşet yok');
insert into kulube.sezon (team_id, no, baslangic, ilk_baslangic, hafta, durum) values (1, 4, '2027-03-08', '2027-03-08', 1, 'kurulum');
select pg_temp.ok((select metin from kulube.manset where tur = 'sezon_acildi') in ('4. SEZON 8 MART''TA BAŞLIYOR', 'KULÜBE''DE YENİ SEZON: İLK DÜDÜK 8 MART', '4. SEZONUN TAKVİMİ BELLİ: BAŞLANGIÇ 8 MART'),
  'sezon açılınca manşet (sezon arasında da): ' || (select metin from kulube.manset where tur = 'sezon_acildi'));
delete from kulube.sezon where no = 4;
update kulube.sezon set durum = 'suruyor' where id = (select s from k);
delete from kulube.manset;

-- ---------- 2. olaylardan manşet (dakikalık tarama) ----------
-- lig maçı (bitti) ya da gelecek fikstür
create function pg_temp.lig(t timestamptz, ev bigint, dep bigint, a integer, y integer, ol jsonb default '[]') returns void language plpgsql as $$
declare m bigint;
begin
  if a is not null then
    insert into kulube.mac (team_id, sezon_id, tur, ev, dep, zaman, tohum, mv, durum, sonuc, olaylar, bitis)
      values (1, (select s from k), 'lig', ev, dep, t, 'x', 1, 'bitti', jsonb_build_object('galip', case when a > y then 0 when a < y then 1 else -1 end, 'skor', jsonb_build_array(a, y)), ol, t)
      returning id into m;
  end if;
  insert into kulube.fikstur (sezon_id, tur, hafta, zaman, ev, dep, mac_id) values ((select s from k), 'lig', 1, t, ev, dep, m);
end $$;
-- gelecek 6 tur (şampiyon erken kesinleşmesin)
select pg_temp.lig('2027-01-10 21:30+03'::timestamptz + i * interval '1 day', (select a from k), (select c from k), null, null) from generate_series(0, 5) i \g /dev/null
-- 1. akşam: Fırtına 5-1 Kartallar (farklı), Demirspor 0-2'den 3-2 Ankara 06 (geri dönüş) → akşamda yalnız geri dönüş
select pg_temp.saat('2026-12-14 21:45+03');
select pg_temp.lig('2026-12-14 21:30+03', (select a from k), (select b from k), 5, 1);
select pg_temp.lig('2026-12-14 21:30+03', (select c from k), (select d from k), 3, 2,
  '[{"tur":"gol","taraf":1},{"tur":"gol","taraf":1},{"tur":"gol","taraf":0},{"tur":"gol","taraf":0},{"tur":"gol","taraf":0}]');
select kulube.manset_tara(1);
select pg_temp.ok((select metin from kulube.manset where tur = 'geri_donus') in ('DEMİRSPOR''DAN BÜYÜK DÖNÜŞ: 3-2', '2 GOL GERİDEN GELDİ, KAZANDI: DEMİRSPOR', 'PES ETMEK YOK: DEMİRSPOR MAÇI ÇEVİRDİ')
  and not exists (select 1 from kulube.manset where tur = 'farkli_galibiyet'),
  'geri dönüş (2 gol geriden); aynı akşam farklı galibiyet yazılmaz: ' || coalesce((select metin from kulube.manset where tur = 'geri_donus'), '-'));
select pg_temp.ok(not exists (select 1 from kulube.manset where tur = 'lig_zirve') and (select lider from kulube.manset_durum) = (select a from k),
  'ilk akşamdan sonra lider kaydedildi (ilk liderlik manşet değil)');
select pg_temp.ok(kulube.manset_tara(1) = 0, 'aynı akşam ikinci kez işlenmez');
-- 2. akşam: Demirspor 2-0 Fırtına, Kartallar 1-0 Ankara 06 → lider Demirspor
select pg_temp.saat('2026-12-15 21:45+03');
select pg_temp.lig('2026-12-15 21:30+03', (select c from k), (select a from k), 2, 0);
select pg_temp.lig('2026-12-15 21:30+03', (select b from k), (select d from k), 1, 0);
select kulube.manset_tara(1);
select pg_temp.ok((select veri->>'kulup' from kulube.manset where tur = 'lig_zirve') = 'Demirspor', 'lider değişince zirve manşeti');
-- 3. – 5. akşam: Demirspor kazanmaya devam → üst üste 5
select pg_temp.saat(('2026-12-' || (15 + i) || ' 21:45+03')), pg_temp.lig(('2026-12-' || (15 + i) || ' 21:30+03')::timestamptz, (select c from k), (select b from k), 1, 0),
       kulube.manset_tara(1)
  from generate_series(1, 3) i \g /dev/null
select pg_temp.ok((select veri->>'n' from kulube.manset where tur = 'seri') = '5' and (select veri->>'kulup' from kulube.manset where tur = 'seri') = 'Demirspor',
  'üst üste 5. lig galibiyetinde seri manşeti');
select pg_temp.ok((select count(*) from kulube.manset where tur = 'lig_zirve') = 1, 'aynı kulüp üst üste liderken yeni zirve manşeti yok');
-- Haftanın oyuncusu, kart uçtu, ilk Elmas (19 Aralık)
select pg_temp.saat('2026-12-19 12:00+03');
insert into kulube.artirma (sezon_id, hafta, player_id, baslangic_fiyat, acilis, kapanis, kapanis_ilk, durum, kazanan, fiyat)
  values ((select s from k), 1, (select id from public.players where name = 'Selim'), 400, '2026-12-19 11:00+03', '2026-12-20 21:00+03', '2026-12-20 21:00+03', 'acik', null, null);
insert into kulube.deger_gecmis (team_id, player_id, sezon_id, match_id, mac_tarih, nt, ort, degisim, sinir, once, sonra, taban, zaman)
  values (1, (select id from public.players where name = 'Kaan'), (select s from k), gen_random_uuid(), '2026-12-14', 9.1, 6.5, 10, true, 100, 110, 50, kulube.simdi());
update kulube.kulup set meydan_puan = 270 where id = (select d from k);
select kulube.manset_tara(1);
select pg_temp.ok((select metin from kulube.manset where tur = 'haftanin_oyuncusu') ~ 'SELİM' and (select veri->>'bitis' from kulube.manset where tur = 'haftanin_oyuncusu') = 'PAZAR 21.00',
  'Haftanın oyuncusu (artırma açılınca): ' || coalesce((select metin from kulube.manset where tur = 'haftanin_oyuncusu'), '-'));
select pg_temp.ok((select metin from kulube.manset where tur = 'kart_ucdu') in ('SAHADA PARLADI, KARTI UÇTU: KAAN +%10', 'KAAN''IN KARTI YÜKSELİŞTE', 'HAFTANIN YÜKSELENİ: KAAN'),
  'kartı uçtu (haftalık sınıra değen): ' || coalesce((select metin from kulube.manset where tur = 'kart_ucdu'), '-'));
select pg_temp.ok((select veri->>'kulup' from kulube.manset where tur = 'elmas_ilk') = 'Ankara 06', 'Meydan''da ilk Elmas');
-- rekor transfer (20 Aralık): ilk artırma rekor sayılmaz, daha yükseği sayılır
select pg_temp.saat('2026-12-20 21:01+03');
update kulube.artirma set durum = 'kapandi', kazanan = (select a from k), fiyat = 500 where hafta = 1;
insert into kulube.artirma (sezon_id, hafta, player_id, baslangic_fiyat, acilis, kapanis, kapanis_ilk, durum, kazanan, fiyat)
  values ((select s from k), 2, (select id from public.players where name = 'Emre'), 400, '2026-12-20 12:00+03', '2026-12-20 21:00:30+03', '2026-12-20 21:00+03', 'kapandi', (select b from k), 650);
select kulube.manset_tara(1);
select pg_temp.ok((select count(*) from kulube.manset where tur = 'rekor_transfer') = 1 and (select veri->>'ter' from kulube.manset where tur = 'rekor_transfer') = '650'
  and (select veri->>'kulup' from kulube.manset where tur = 'rekor_transfer') = 'Kartallar', 'rekor transfer (önceki en yüksekten fazla; ilk artırma sayılmaz)');
-- kupa grupları bitti, finalistler (21 Aralık)
select pg_temp.saat('2026-12-21 22:00+03');
insert into kulube.mac (team_id, sezon_id, tur, ev, dep, zaman, tohum, mv, durum, sonuc, bitis)
  values (1, (select s from k), 'kupa', (select a from k), (select b from k), '2026-12-21 21:30+03', 'x', 1, 'bitti', '{"galip":0,"skor":[1,0]}', kulube.simdi());
insert into kulube.fikstur (sezon_id, tur, asama, hafta, zaman, ev, dep, mac_id, grup) values ((select s from k), 'kupa', 'grup', 3, '2026-12-21 21:30+03', (select a from k), (select b from k), (select max(id) from kulube.mac), 1);
insert into kulube.fikstur (sezon_id, tur, asama, hafta, zaman, ev, dep) values ((select s from k), 'kupa', 'final', 7, '2027-01-02 21:30+03', (select a from k), (select c from k));
select kulube.manset_tara(1);
select pg_temp.ok(exists (select 1 from kulube.manset where tur = 'kupa_gruplar_bitti'), 'kupa grupları bitince manşet');
select pg_temp.ok((select metin from kulube.manset where tur = 'kupa_finalistler') in ('KUPADA FİNAL BELLİ: FIRTINA – DEMİRSPOR, CUMARTESİ 21.30', 'FİNALİN ADI KONDU: FIRTINA İLE DEMİRSPOR', 'KUPA FİNALİ: FIRTINA – DEMİRSPOR'),
  'kupa finalistleri (gün ve saat fikstürden): ' || coalesce((select metin from kulube.manset where tur = 'kupa_finalistler'), '-'));
-- eleme kaynağının okunur metni (Ekranlar isteği 10)
insert into kulube.fikstur (sezon_id, tur, asama, hafta, zaman, ev_kaynak, dep_kaynak, sira)
  values ((select s from k), 'kupa', 'ucunculuk', 7, '2027-01-02 19:30+03', 'm:' || (select id from kulube.fikstur where asama = 'final' and sezon_id = (select s from k)),
          'k:' || (select b from k), 1);
select pg_temp.ok(kulube.kaynak_metin('m:' || (select id from kulube.fikstur where asama = 'final' and sezon_id = (select s from k))) = 'Final kaybedeni'
  and kulube.kaynak_metin('k:' || (select b from k)) = 'Kartallar',
  'eleme kaynağı okunur: "Final kaybedeni", takım adı: ' || coalesce(kulube.kaynak_metin('m:' || (select id from kulube.fikstur where asama = 'final' and sezon_id = (select s from k))), '-'));
-- lig şampiyonu kesinleşince (kalan maçlarla yakalanamaz)
select pg_temp.saat('2026-12-22 22:00+03');
select kulube.manset_tara(1);
select pg_temp.ok(not exists (select 1 from kulube.manset where tur = 'lig_sampiyon'), 'kalan maçlar varken şampiyon yazılmaz');
delete from kulube.fikstur where mac_id is null and tur = 'lig';
select kulube.manset_tara(1);
select pg_temp.ok((select veri->>'kulup' from kulube.manset where tur = 'lig_sampiyon') = 'Demirspor', 'şampiyon kesinleşince manşet');
-- lig bitince puan eşitliğinde de şampiyon manşeti (lider, eşitlik bozmayla); önce yalnız "yakalanamaz" durumunda yazılıyordu
delete from kulube.manset where tur = 'lig_sampiyon';
create temp table ls as select l.kulup, l.p from kulube.lig_sira((select s from k)) l join kulube.kulup kk on kk.id = l.kulup where not kk.sistem order by l.sira limit 2;
select pg_temp.lig('2026-12-22 21:30+03'::timestamptz - i * interval '1 minute', (select kulup from ls order by p desc, kulup limit 1 offset 1), (select d from k), 0, 0)
  from generate_series(1, (select max(p) - min(p) from ls)) i \g /dev/null
select pg_temp.ok((select count(distinct l.p) from (select l.p from kulube.lig_sira((select s from k)) l join kulube.kulup kk on kk.id = l.kulup where not kk.sistem order by l.sira limit 2) l) = 1,
  'ilk iki eşit puanda, lig bitti');
select kulube.manset_tara(1);
select pg_temp.ok(exists (select 1 from kulube.manset where tur = 'lig_sampiyon'), 'lig bitince eşit puanda da şampiyon manşeti');
-- geri dönüş yalnız skorla kazanana (Kontrol merkezi, 7. gün): 0-2'den 2-2 biten, penaltıyla geçilen kupa maçında çıkmaz;
-- aynı akşam 1-3'ten 4-3 kazanan çıkar
select pg_temp.saat('2026-12-23 22:00+03');
insert into kulube.mac (team_id, sezon_id, tur, ev, dep, zaman, tohum, mv, durum, sonuc, olaylar, bitis)
  values (1, (select s from k), 'kupa', (select d from k), (select a from k), '2026-12-23 21:30+03', 'x', 1, 'bitti', '{"galip":0,"skor":[2,2],"penalti":[4,3]}',
          '[{"tur":"gol","taraf":1},{"tur":"gol","taraf":1},{"tur":"gol","taraf":0},{"tur":"gol","taraf":0}]', kulube.simdi());
insert into kulube.mac (team_id, sezon_id, tur, ev, dep, zaman, tohum, mv, durum, sonuc, olaylar, bitis)
  values (1, (select s from k), 'kupa', (select b from k), (select c from k), '2026-12-23 21:30+03', 'x', 1, 'bitti', '{"galip":0,"skor":[4,3]}',
          '[{"tur":"gol","taraf":1},{"tur":"gol","taraf":0},{"tur":"gol","taraf":1},{"tur":"gol","taraf":1},{"tur":"gol","taraf":0},{"tur":"gol","taraf":0},{"tur":"gol","taraf":0}]', kulube.simdi());
select kulube.manset_tara(1);
select pg_temp.ok((select count(*) from kulube.manset where tur = 'geri_donus') = 2
  and (select veri->>'kulup' from kulube.manset where tur = 'geri_donus' order by id desc limit 1) = 'Kartallar'
  and (select veri->>'skor' from kulube.manset where tur = 'geri_donus' order by id desc limit 1) = '4-3',
  'berabere biten (penaltıyla geçilen) maçta geri dönüş yok; skorla geriden gelip kazanan yazılır: ' ||
  coalesce((select metin from kulube.manset where tur = 'geri_donus' order by id desc limit 1), '-'));
select pg_temp.ok(not exists (select 1 from kulube.manset where tur = 'geri_donus' and veri->>'skor' in ('2-2')), 'hiçbir manşette berabere skor yok');
-- okuma
update kulube.test set acik = false;
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-4000-8000-0000000000a1')::text, true), set_config('request.headers', '{"x-team":"1"}', true);
insert into private.members (user_id, role, status, team_id) values ('00000000-0000-4000-8000-0000000000a1', 'uye', 'onayli', 1);
set local role authenticated;
select pg_temp.ok((select bool_and(e ? 'oncelik' and e ? 'bot' and e ? 'kulup') and count(*) >= 5 from jsonb_array_elements(public.kb_mansetler()->'mansetler') e),
  'kb_mansetler (son 7 gün): öncelik, kulüp ve bot alanı');
reset role;

rollback;
\echo 'Tamam: Kulübe manşet testleri geçti.'
