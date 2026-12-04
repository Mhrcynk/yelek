-- Kulübe: gerçek maç (mevki içi not, kart değeri çarpanı), geç başlayan sezon, Ekranlar'ın sunucu işleri. Canlıya bağlanmaz.
-- Çalıştır: sh tools/kulube-sunucu-test.sh
\set ON_ERROR_STOP 1
\set QUIET 1
\pset tuples_only on
\pset format unaligned
begin;

create function pg_temp.ok(c boolean, m text) returns void language plpgsql as $$
begin if c is not true then raise exception 'BAŞARISIZ: %', m; end if; raise notice 'tamam  %', m; end $$;
create function pg_temp.kim(u text) returns void language sql as $$
  select set_config('request.jwt.claims', case when u is null then '' else json_build_object('sub', u)::text end, true),
         set_config('request.headers', '{"x-team":"1"}', true) $$;
create function pg_temp.saat(t timestamptz) returns void language sql as $$ select set_config('kulube.test_saat', t::text, true) $$;
create function pg_temp.uye(i integer) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-' || lpad(i::text, 12, '0'))::uuid $$;
create temp table rr (ad text primary key, r jsonb);

-- oyuncular: 26 kişi (2 K, 11 D, 8 O, 5 F) + 1 misafir
insert into public.players (name, pos, attrs, team_id)
select 'G' || i, p, jsonb_build_object('sut', 58 + i % 17, 'pas', 60 + i % 15, 'def', 59 + i % 16, 'hiz', 61 + i % 14, 'dri', 64, 'fiz', 66,
                                       'ref', 70, 'dal', 69, 'ell', 68, 'ayk', 60, 'poz', 70), 1
from generate_series(1, 26) i,
     lateral (select case when i <= 2 then 'Kaleci' when i <= 13 then 'Defans' when i <= 21 then 'Orta saha' else 'Forvet' end p) x;
insert into public.players (name, pos, attrs, team_id, guest) values ('Misafir', 'Forvet', '{"sut":80}', 1, true);

create function pg_temp.kur(m integer) returns void language plpgsql as $$
declare i integer; yeni bigint;
begin
  truncate kulube.kulup, kulube.sezon, kulube.is_kaydi, kulube.sponsor_secim, kulube.deger_carpan, kulube.saha_mac, kulube.is_hata, kulube.deger_gecmis cascade;
  delete from public.matches;
  delete from private.members;
  insert into private.members (user_id, role, status, team_id) values (pg_temp.uye(0), 'yonetici', 'onayli', 1);
  for i in 1 .. m loop
    insert into private.members (user_id, role, status, team_id) values (pg_temp.uye(i), 'uye', 'onayli', 1);
    insert into kulube.kulup (team_id, user_id, ad, meydan_hak_gun, kond_zaman) values (1, pg_temp.uye(i), 'Kulüp ' || i, '2027-01-01', '2027-01-01')
      returning id into yeni;
    insert into kulube.kadro (kulup_id) values (yeni);
    insert into kulube.gelen (kulup_id) values (yeni);
  end loop;
end $$;

-- gerçek maç: 14 oyuncu (G10 hiç oynamaz), mevkiye göre kayık not (K −0,3, D −0,4, O +0,3, F +0,5; Yelek verisindeki yön) + gürültü (sapma ≈ 1,4); misafir de not alır
create function pg_temp.mac(gun date) returns uuid language plpgsql as $$
declare n jsonb := '{}'::jsonb; st jsonb := '{}'::jsonb; p record; yeni uuid;
begin
  for p in select pl.id, pl.pos from public.players pl where pl.team_id = 1 and not pl.guest and pl.name <> 'G10' order by random() limit 14 loop
    n := n || jsonb_build_object(p.id, jsonb_build_object('n', round((7.0 + case p.pos when 'Kaleci' then -0.3 when 'Defans' then -0.4 when 'Orta saha' then 0.3 else 0.5 end
                                                                     + (random() + random() + random() - 1.5) * 2.8)::numeric, 1)));
    st := st || jsonb_build_object(p.id, jsonb_build_object('g', floor(random() * 2)::int, 'a', floor(random() * 2)::int));
  end loop;
  n := n || jsonb_build_object((select id from public.players where name = 'Misafir'), '{"n":9.9}'::jsonb);
  insert into public.matches (date, state, kind, stats, notes, finished_at, team_id)
    values (gun, 'bitti', 'ic', st, n, (gun + time '22:10') at time zone 'Europe/Istanbul', 1) returning id into yeni;
  return yeni;
end $$;

-- ================= 1. Mevki ortalaması ve mevki içi sıralama (2. takımda elle kurulan veri) =================
insert into public.players (name, pos, attrs, team_id) values
  ('T2K', 'Kaleci', '{"ref":70}', 2), ('T2D', 'Defans', '{"def":70}', 2), ('T2O', 'Orta saha', '{"pas":70}', 2), ('T2F', 'Forvet', '{"sut":70}', 2),
  ('T2K2', 'Kaleci', '{"ref":60}', 2), ('T2D2', 'Defans', '{"def":60}', 2), ('T2O2', 'Orta saha', '{"pas":60}', 2), ('T2F2', 'Forvet', '{"sut":60}', 2);
-- ikinci oyuncular yalnız ara maçlarda (her mevkide maç başı 2 kayıt; 8 maçta 16)
create function pg_temp.t2b(gun date, k numeric, d numeric, o numeric, f numeric) returns uuid language sql as $$
  insert into public.matches (date, state, kind, stats, notes, finished_at, team_id) values (gun, 'bitti', 'ic', '{}',
    (select jsonb_object_agg(p.id, jsonb_build_object('n', case kulube.mevki(p.pos, p.epos) when 'K' then k when 'D' then d when 'O' then o else f end))
       from public.players p where p.team_id = 2),
    (gun + time '22:10') at time zone 'Europe/Istanbul', 2) returning id $$;
create function pg_temp.t2(gun date, k numeric, d numeric, o numeric, f numeric) returns uuid language sql as $$
  insert into public.matches (date, state, kind, stats, notes, finished_at, team_id) values (gun, 'bitti', 'ic', '{}',
    jsonb_build_object((select id from public.players where name = 'T2K'), jsonb_build_object('n', k), (select id from public.players where name = 'T2D'), jsonb_build_object('n', d),
                       (select id from public.players where name = 'T2O'), jsonb_build_object('n', o), (select id from public.players where name = 'T2F'), jsonb_build_object('n', f)),
    (gun + time '22:10') at time zone 'Europe/Istanbul', 2) returning id $$;
insert into rr select 'ilk', to_jsonb(pg_temp.t2('2026-01-05', 6, 7, 8, 9));
insert into rr select 'iki', to_jsonb(pg_temp.t2('2026-01-12', 6, 7, 8, 9));
-- 6. gün: Mantık'ın yeni kuralı (kulube-sayilar-taslak.md, "Yapım 2'ye not"): 6 kayda kadar mevkinin geçmiş ortalamasıyla tamamlanır;
-- geçmiş yoksa bu maçta aynı mevkide oynayanların ortalaması; takım ortalamasına ve 7,0'a geri düşme yok.
select pg_temp.ok((select kulube.mevki_ort((r#>>'{}')::uuid) from rr where ad = 'ilk') @> '{"K":6.0,"D":7.0,"O":8.0,"F":9.0}',
                  'önceki maç yoksa mevki ortalaması bu maçta o mevkide oynayanların ortalaması (7,0 değil)');
select pg_temp.ok((select bool_and(x.fark = 0) from rr, kulube.saha_notlar((r#>>'{}')::uuid) x where rr.ad = 'ilk'),
                  'geçmiş yokken tek kişilik mevkide mevki içi not 0');
select pg_temp.ok((select kulube.mevki_ort((r#>>'{}')::uuid) from rr where ad = 'iki') @> '{"K":6.0,"D":7.0,"O":8.0,"F":9.0}',
                  'pencerede 1 kayıt: eksik 5 yer mevkinin geçmiş ortalamasıyla dolar (takım ortalaması 7,5 kullanılmıyor)');
-- Mantık testi 1: geçmişi olmayan maçta aynı mevkideki iki oyuncunun değişimleri birbirinin tersi
insert into public.players (name, pos, attrs, team_id) values ('T3K', 'Kaleci', '{"ref":70}', 3), ('T3K2', 'Kaleci', '{"ref":65}', 3), ('T3D', 'Defans', '{"def":70}', 3);
create function pg_temp.t3(gun date, k1 numeric, k2 numeric, d numeric) returns uuid language sql as $$
  insert into public.matches (date, state, kind, stats, notes, finished_at, team_id) values (gun, 'bitti', 'ic', '{}',
    jsonb_strip_nulls(jsonb_build_object((select id from public.players where name = 'T3K'), case when k1 is not null then jsonb_build_object('n', k1) end,
                       (select id from public.players where name = 'T3K2'), case when k2 is not null then jsonb_build_object('n', k2) end,
                       (select id from public.players where name = 'T3D'), jsonb_build_object('n', d))),
    (gun + time '22:10') at time zone 'Europe/Istanbul', 3) returning id $$;
insert into rr select 't3ilk', to_jsonb(pg_temp.t3('2026-01-05', 6, 8, 7));
select pg_temp.ok((select sum(x.fark) = 0 and min(x.fark) = -1 and max(x.fark) = 1 from rr, kulube.saha_notlar((r#>>'{}')::uuid) x where rr.ad = 't3ilk' and x.mevki = 'K'),
                  'geçmiş yokken aynı mevkideki iki kalecinin mevki içi notları birbirinin tersi (−1 / +1, toplam 0)');
-- Mantık testi 2: kalecinin pencerede 2 kaydı var; ortalama kalecinin geçmiş ortalamasıyla tamamlanır
-- 9 eski maç: kaleci 6 (pencere dışında kalacak); son 8 maçta kaleci yalnız 2 maçta (8)
select pg_temp.t3(('2026-01-12'::date + 7 * i), 6, null, 7) from generate_series(0, 8) i \g /dev/null
select pg_temp.t3(('2026-03-30'::date + 7 * i), case when i < 2 then 8 end, null, 7) from generate_series(0, 7) i \g /dev/null
insert into rr select 't3son', to_jsonb(pg_temp.t3('2026-06-01', 7, null, 7));
select pg_temp.ok((select (kulube.mevki_ort((r#>>'{}')::uuid)->>'K')::numeric from rr where ad = 't3son') = round((16 + 4 * (9 * 6 + 2 * 8 + 6 + 8) / 13.0) / 6, 3)
                  and (select (kulube.mevki_ort((r#>>'{}')::uuid)->'say'->>'K')::int from rr where ad = 't3son') = 2,
                  'kalecinin pencerede 2 kaydı: (8 + 8 + 4 × geçmiş ortalaması 6,46) / 6 = 6,974; takım ortalaması (7,2) kullanılmıyor');
select pg_temp.ok((select (kulube.mevki_ort((r#>>'{}')::uuid)->>'D')::numeric from rr where ad = 't3son') = 7.0, 'pencerede 8 defans kaydı: kendi ortalaması');
delete from public.matches where team_id = 3;
-- 12 maç daha (mevki başı 2 oyuncu): F hep 9, D hep 5, O ve K 7 → son 8 maçta her mevkide 16 kayıt
select pg_temp.t2b(('2026-01-19'::date + 7 * i), 7, 5, 7, 9) from generate_series(0, 11) i \g /dev/null
insert into rr select 'sira', to_jsonb(pg_temp.t2('2026-06-01', 7.4, 6.5, 8, 9.5));
select pg_temp.ok((select kulube.mevki_ort((r#>>'{}')::uuid) from rr where ad = 'sira') @> '{"K":7.0,"D":5.0,"O":7.0,"F":9.0}',
                  'mevki ortalaması: önceki 8 maçta o mevkinin ortalaması (6 kayıt ve üstünde kendi kayıtları; Mantık testi 3)');
select pg_temp.ok((select kulube.saha_adaylar((r#>>'{}')::uuid) from rr where ad = 'sira')
                    = array[(select id from public.players where name = 'T2D'), (select id from public.players where name = 'T2O'), (select id from public.players where name = 'T2F')],
                  'adaylar mevki içi nota göre: D 6,5 (+1,5), O 8 (+1), F 9,5 (+0,5); ham nota göre olsaydı F, O, K');
delete from public.matches where team_id = 2;

-- ================= 2. Geç başlayan sezon =================
select from pg_temp.kur(12);
select pg_temp.saat('2027-01-06 10:00+03');
select pg_temp.kim(pg_temp.uye(0)::text);
select from public.kb_sezon_ac('2027-01-11');
select pg_temp.saat('2027-01-11 00:00:30+03');
select from kulube.tik();
select pg_temp.ok((select durum = 'kurulum' and hata = 'menajer_sayisi:12' from kulube.sezon), 'başlangıç Pazartesisi 12 menajerle sezon bekliyor');
select pg_temp.ok((select count(*) from kulube.gelen_kayit where anahtar like 'sezon_bekliyor:%'
                     and metin = 'Hocam, sezon 13. menajeri bekliyor (12/13). Sayı tamamlanınca bir sonraki Pazartesi başlar.') = 12,
                  'menajerlere "sezon bekliyor" Bilgisi');
-- 13. menajer Çarşamba geliyor: sezon bir sonraki Pazartesi 00.00'a ertelenir
insert into private.members (user_id, role, status, team_id) values (pg_temp.uye(13), 'uye', 'onayli', 1);
select pg_temp.kim(pg_temp.uye(13)::text);
select from public.kb_kulup_ac('Geç Gelen');
select pg_temp.saat('2027-01-13 10:00:30+03');
select from kulube.tik();
select pg_temp.ok((select durum = 'kurulum' and baslangic = '2027-01-18' and hata is null from kulube.sezon), 'sayı Çarşamba tamamlanınca sezon bir sonraki Pazartesiye ertelendi');
select pg_temp.ok((select count(*) from kulube.gelen_kayit where anahtar like 'sezon_bekliyor:%'
                     and metin = 'Hocam, menajer sayısı tamam (13). 1. sezon 18 Ocak Pazartesi 00.00''da başlıyor.') = 13,
                  'herkese tek Bilgi: "1. sezon 18 Ocak Pazartesi 00.00''da başlıyor" (bekliyor kaydı güncellendi)');
select pg_temp.ok((public.kb_sezon()->'sezon'->>'baslangic') = '2027-01-18' and (public.kb_sezon()->'sezon'->>'bitis') = '2027-03-14',
                  'sezon kaydı yeni başlangıcı ve bitişi (8 hafta) gösteriyor');
select pg_temp.ok((select r->'sezon'->>'durum' = 'ertelendi' and r->'sezon'->>'ilk_baslangic' = '2027-01-11' and r->>'yer' = 'aday'
                     from (select public.kb_sezon() r) z), 'kb_sezon: durum ertelendi, ilk başlangıç 11 Ocak (kampüs: "Sezon 18 Ocak''ta başlıyor")');
select pg_temp.saat('2027-01-16 12:00:30+03');
select from kulube.tik();
select pg_temp.ok((select durum = 'kurulum' from kulube.sezon), 'Pazartesiden önce başlamıyor');
select pg_temp.saat('2027-01-18 00:00:30+03');
select from kulube.tik();
select pg_temp.ok((select durum = 'suruyor' and hafta = 1 from kulube.sezon), 'ertelenen Pazartesi 00.00''da başladı');
select pg_temp.ok((select min(zaman) at time zone 'Europe/Istanbul' from kulube.fikstur where tur = 'lig') = '2027-01-19 21:30', 'ilk lig maçı ertelenen haftanın Salısı 21.30');
select pg_temp.ok((select count(*) from kulube.gelen_kayit where veri->>'tur' = 'sezon_basladi' and metin like 'Hocam, 1. sezon başladı. 9 kartın hazır, ilk maç Salı 21.30 %''la.') = 13,
                  '"Sezon başladı" Bilgisi: kart sayısı, ilk maçın günü, saati ve rakibi kayıttan');
select pg_temp.ok((select bool_and(okundu is not null) from kulube.gelen_kayit where anahtar like 'sezon_bekliyor:%'), '"bekliyor" kaydı başlayınca kapandı');

-- ================= 3. Çarpan: sezon boyu (16 menajer, 8 gerçek maç; öncesinde 8 eski maç) =================
select setseed(0.42);
select from pg_temp.kur(16);
select pg_temp.mac(('2026-11-16'::date + 7 * i)) from generate_series(0, 7) i \g /dev/null   -- sezon öncesi 8 maç (yalnız ortalama için)
select pg_temp.saat('2027-01-06 10:00+03');
select pg_temp.kim(pg_temp.uye(0)::text);
select from public.kb_sezon_ac('2027-01-11');
create function pg_temp.dondur() returns void language plpgsql as $$
declare gun integer; sa text; t timestamptz; mid uuid;
begin
  for gun in 0 .. 55 loop
    foreach sa in array array['00:00:30', '12:00:30', '23:00'] loop
      t := (('2027-01-11'::date + gun) + sa::time) at time zone 'Europe/Istanbul';
      perform pg_temp.saat(t);
      if sa = '23:00' and extract(isodow from '2027-01-11'::date + gun) = 1 then   -- her Pazartesi gerçek maç
        mid := pg_temp.mac('2027-01-11'::date + gun);
        insert into rr values ('m' || gun, to_jsonb(mid));
      end if;
      perform kulube.tik();
      if sa = '23:00' and gun = 7 then   -- ikinci maç işlendi: ilk maçta oynayıp ikincide oynamayanın çarpanı değişmedi
        insert into rr select 'oynamayan', coalesce(jsonb_agg(jsonb_build_object('p', g.player_id, 'y', g.sonra,
                                 'c', (select dc.yuzde from kulube.deger_carpan dc where dc.player_id = g.player_id))), '[]'::jsonb)
          from kulube.deger_gecmis g where g.match_id = (select (r#>>'{}')::uuid from rr where ad = 'm0')
            and not exists (select 1 from kulube.deger_gecmis h where h.player_id = g.player_id and h.match_id = mid);
      end if;
    end loop;
  end loop;
end $$;
select from pg_temp.dondur();
select pg_temp.ok((select count(distinct match_id) from kulube.deger_gecmis) = 8 and (select count(*) from kulube.saha_mac) = 8, 'sezonda 8 gerçek maç işlendi');
select pg_temp.ok((select bool_and(e->>'y' = e->>'c') and count(*) > 0 from rr, jsonb_array_elements(r) e where ad = 'oynamayan')
                  and (select bool_and(dc.yuzde = g.sonra) from kulube.deger_carpan dc join lateral (
                         select h.sonra from kulube.deger_gecmis h where h.player_id = dc.player_id order by h.zaman desc, h.id desc limit 1) g on true),
                  'oynamayan oyuncunun çarpanı değişmiyor (son değer, oynadığı son maçtaki değer)');
select pg_temp.ok(not exists (select 1 from kulube.deger_carpan dc join public.players p on p.id = dc.player_id where p.name = 'G10' or p.guest)
                  and not exists (select 1 from kulube.deger_gecmis g join public.players p on p.id = g.player_id where p.guest),
                  'hiç oynamayanın çarpanı yok (%100); misafir sayılmıyor');
select pg_temp.ok((select bool_and(yuzde between 70 and 130) from kulube.deger_carpan)
                  and (select bool_and(degisim between -10 and 10) from kulube.deger_gecmis)
                  and (select bool_and(sinir) from kulube.deger_gecmis where abs(nt - ort) * 5 > 10.5),
                  'sınırlar tutuyor: değişim ±%10, çarpan %70 – %130; sınıra takılan işaretli');
select pg_temp.ok((select count(*) from kulube.gelen_kayit where anahtar like 'deger:%') > 0
                  and (select bool_and(metin like 'Hocam, kartlarının değeri güncellendi: %. En çok %: %\%%.') from kulube.gelen_kayit where anahtar like 'deger:%')
                  and (select count(*) = count(distinct (kulup_id, anahtar)) from kulube.gelen_kayit where anahtar like 'deger:%'),
                  'kartı değişen menajere maç başına tek Bilgi');
select pg_temp.ok(not exists (select 1 from kulube.gelen_kayit gk where gk.anahtar = 'deger:' || (select r#>>'{}' from rr where ad = 'm0')
                                and not exists (select 1 from kulube.kart c join kulube.deger_gecmis g on g.player_id = c.player_id
                                                where c.kulup_id = gk.kulup_id and g.match_id = (select (r#>>'{}')::uuid from rr where ad = 'm0') and g.sonra <> g.once and c.kademe < 3)),
                  'kartı değişmeyen menajere kayıt düşmüyor');
-- kart ayrıntısı: hafta hafta değer
select pg_temp.kim(pg_temp.uye(1)::text);
insert into rr select 'kg', public.kb_kart_gecmis((select c.id from kulube.kart c join kulube.kulup k on k.id = c.kulup_id
  where k.user_id = pg_temp.uye(1) and exists (select 1 from kulube.deger_gecmis g where g.player_id = c.player_id) order by c.id limit 1));
select pg_temp.ok((select (r->>'ok')::boolean and jsonb_array_length(r->'haftalar') >= 1
                     and (r->'haftalar'->-1->>'deger')::int = (r->>'deger')::int and r->'haftalar'->0 ?& array['mac_tarih','not','ort','degisim','sinir','deger'] from rr where ad = 'kg'),
                  'kart ayrıntısı: hafta hafta not, mevki ortalaması, değişim, sınır ve değer; son değer bugünkü değer');
select pg_temp.ok(public.kb_kart_gecmis(-1)->>'error' = 'yok', 'başkasının ya da olmayan kartın geçmişi okunamıyor');
-- yeni sezon başında çarpanlar %100
select pg_temp.saat('2027-03-08 00:00:30+03');
select from kulube.tik();
select pg_temp.saat('2027-03-09 10:00+03');
select pg_temp.kim(pg_temp.uye(0)::text);
select from public.kb_sezon_ac('2027-03-15');
select pg_temp.saat('2027-03-15 00:00:30+03');
select from kulube.tik();
select pg_temp.ok((select count(*) from kulube.sezon where durum = 'suruyor') = 1 and not exists (select 1 from kulube.deger_carpan),
                  'yeni sezon başında herkesin çarpanı %100');

-- ================= 4. Gelen kutusu =================
select pg_temp.saat('2027-03-16 10:00+03');
insert into rr select 'mx', to_jsonb(pg_temp.mac('2027-03-15'));
select from kulube.tik();
select pg_temp.kim(pg_temp.uye(2)::text);
insert into rr values ('g1', public.kb_gelen());
select pg_temp.ok((select jsonb_array_length(r->'isler') = 1 and r->'isler'->0->'veri'->>'tur' = 'sahadan_kart'
                          and r->'isler'->0->>'metin' like 'Hocam, sahadan 3 aday geldi: %, %, %. Mevkisine göre en iyiler. Birini seç, kart Bronz gelir.'
                          and r->'isler'->0->'veri'->>'alt' like 'Bir sonraki maç işlenene kadar seçmezsen % gelir.' from rr where ad = 'g1'),
                  'İş: "Hocam, sahadan 3 aday geldi: …" ve alt satır');
select pg_temp.ok((select jsonb_array_length(r->'bilgiler') > 0 and not (r ? 'arsiv' and r->'arsiv' <> 'null'::jsonb) from rr where ad = 'g1'), 'Bilgiler son 7 gün; arşiv istenmeden gelmiyor');
select pg_temp.ok(jsonb_array_length(public.kb_ben()->'isler') = 1, 'kb_ben açık İşleri veriyor (gelen kutusunun tamamını değil)');
insert into rr values ('ok1', public.kb_gelen_okundu());
select pg_temp.ok((select bool_and(e->>'okundu' is not null) from jsonb_array_elements(public.kb_gelen()->'bilgiler') e)
                  and (public.kb_gelen()->'isler'->0->>'okundu') is null, 'okundu: boş çağrı bütün Bilgileri işaretler, İşe dokunmaz');
select from public.kb_saha_sec((select (r#>>'{}')::uuid from rr where ad = 'mx'), (select adaylar[1] from kulube.saha_secim where kulup_id = kulube.benim() and match_id = (select (r#>>'{}')::uuid from rr where ad = 'mx')), gen_random_uuid());
select pg_temp.ok(jsonb_array_length(public.kb_gelen()->'isler') = 0, 'seçim yapılınca İş kapanıyor');
select pg_temp.saat('2027-03-24 10:00+03');
insert into rr values ('g2', public.kb_gelen(true));
select pg_temp.ok((select jsonb_array_length(r->'bilgiler') = 0 and jsonb_array_length(r->'arsiv') > 0
                     and exists (select 1 from jsonb_array_elements(r->'arsiv') e where e->>'tur' = 'is') from rr where ad = 'g2'),
                  '7 günden eski Bilgiler ve kapanan İş arşivde');
-- ================= 5. Bildirim ayarları =================
select pg_temp.ok(public.kb_ben()->'bildirim' = '{"maclarim":true,"transfer":true,"haftalik_ozet":true,"buyuk_manset":"sezon"}'::jsonb,
                  'varsayılan: üçü açık, Büyük manşetler "yalnız sezon açılışı ve töreni"');
select pg_temp.ok(public.kb_bildirim_ayar('{"maclarim":false,"buyuk_manset":"hepsi"}')->'bildirim' = '{"maclarim":false,"transfer":true,"haftalik_ozet":true,"buyuk_manset":"hepsi"}'::jsonb,
                  'ayar kaydı: yalnız değişen başlıklar');
select pg_temp.ok(public.kb_bildirim_ayar('{"buyuk_manset":"bazen"}')->>'error' = 'ayar' and public.kb_bildirim_ayar('{"yeni":true}')->>'error' = 'ayar',
                  'geçersiz ayar reddediliyor');
-- ================= 6. Manşetler =================
select from kulube.manset_ekle(1, 'deneme', 'Eski manşet', null);
select pg_temp.saat('2027-04-02 10:00+03');
select from kulube.manset_ekle(1, 'deneme', 'Yeni manşet', '{"x":1}');
select pg_temp.ok((select jsonb_array_length(public.kb_mansetler()->'mansetler')) = 1 and public.kb_mansetler()->'mansetler'->0->>'metin' = 'Yeni manşet',
                  'manşet şeridi: son 7 gün');
-- ================= 7. Meydan rakip listesi =================
reset role;
insert into kulube.mac (team_id, sezon_id, tur, ev, dep, zaman, tohum, mv, durum, bolum, sonuc)
select 1, (select id from kulube.sezon where durum = 'suruyor'), 'meydan', x.a, x.b, kulube.simdi(), 'x', 1, 'bitti', 12, jsonb_build_object('galip', x.g)
from (values (2, 3, 0), (3, 2, 0), (2, 3, 0)) v(ai, bi, g),
     lateral (select (select id from kulube.kulup where user_id = pg_temp.uye(v.ai)) a, (select id from kulube.kulup where user_id = pg_temp.uye(v.bi)) b, v.g g) x;
update kulube.kulup set meydan_puan = 190, son_gorulme = kulube.simdi() - interval '20 seconds' where user_id = pg_temp.uye(3);
select pg_temp.kim(pg_temp.uye(2)::text);
insert into rr values ('rk', public.kb_meydan_rakipler());
select pg_temp.ok((select jsonb_array_length(r->'rakipler') = 15 from rr where ad = 'rk'), 'rakip listesi: kendisi ve sistem takımı hariç herkes');
select pg_temp.ok((select e @> '{"kademe":"altin","oyunda":true,"galibiyet":2,"yenilgi":1}' and not (e ? 'guc') from rr, jsonb_array_elements(r->'rakipler') e
                   where ad = 'rk' and (e->>'kulup')::bigint = (select id from kulube.kulup where user_id = pg_temp.uye(3))),
                  'rakip satırı: kademe, oyunda (son 60 sn), aradaki galibiyet / yenilgi; takım gücü yok');
select pg_temp.ok((select bool_and(not (e->>'oyunda')::boolean) from rr, jsonb_array_elements(r->'rakipler') e
                   where ad = 'rk' and (e->>'kulup')::bigint <> (select id from kulube.kulup where user_id = pg_temp.uye(3))), 'görülmeyen rakip oyunda değil');

-- ================= 8. Çarpanın beklenen değeri: 10 tohumlu sezon (her biri 8 eski + 8 sezon maçı) =================
-- Tek sezon küçük örnektir (bir mevkinin notları şans eseri düşük gelebilir); "her mevki %100 civarında" beklenen değer iddiasıdır.
reset role;
create temp table cs (sezon integer, mv text, yuzde numeric, degisim numeric, ham numeric);
create function pg_temp.carpan_sezonlari(n integer) returns void language plpgsql as $$
declare sz integer; i integer; mid uuid; gun date;
begin
  for sz in 1 .. n loop
    perform setseed(sz / 100.0);
    delete from kulube.deger_carpan; delete from kulube.deger_gecmis; delete from public.matches where team_id = 1;
    for i in 0 .. 7 loop perform pg_temp.mac('2026-11-16'::date + 7 * i); end loop;
    for i in 0 .. 7 loop
      gun := '2027-01-11'::date + 7 * i;
      mid := pg_temp.mac(gun);
      perform pg_temp.saat((gun + time '23:00') at time zone 'Europe/Istanbul');
      -- karşılaştırma: ham not (takım ortalamasına göre) kullanılsaydı değişim
      insert into cs (sezon, mv, ham) select sz, x.mevki, greatest(-10, least(10, round((x.nt - (kulube.mevki_ort(mid)->>'hepsi')::numeric) * 5)))
        from kulube.saha_notlar(mid) x;
      perform kulube.carpan_isle(1, mid, null);
    end loop;
    insert into cs (sezon, mv, yuzde) select sz, kulube.mevki(p.pos, p.epos), dc.yuzde from kulube.deger_carpan dc join public.players p on p.id = dc.player_id;
    insert into cs (sezon, mv, degisim) select sz, kulube.mevki(p.pos, p.epos), g.degisim from kulube.deger_gecmis g join public.players p on p.id = g.player_id;
  end loop;
end $$;
select from pg_temp.carpan_sezonlari(10);
insert into rr select 'ist', jsonb_object_agg(mv, o) from (select mv, jsonb_build_object('carpan', round(avg(yuzde), 1), 'degisim', round(avg(degisim), 2), 'ham', round(avg(ham), 2)) o from cs group by mv) z;
\echo
select 'ÖLÇÜM (10 sezon, mevki: ortalama çarpan · maç başı ortalama değişim · ham notla değişim): ' ||
       string_agg(k || ' ' || (v->>'carpan') || ' · ' || (v->>'degisim') || ' · ' || (v->>'ham'), ' | ' order by k) from rr, jsonb_each(r) x(k, v) where ad = 'ist';
select pg_temp.ok((select bool_and(abs((v->>'carpan')::numeric - 100) <= case k when 'K' then 8 else 5 end) from rr, jsonb_each(r) x(k, v) where ad = 'ist'),
                  'sezon sonunda her mevkinin ortalama çarpanı %100 civarında (10 sezon; K ±8, diğerleri ±5)');
select pg_temp.ok((select bool_and(abs((v->>'degisim')::numeric) <= 1) from rr, jsonb_each(r) x(k, v) where ad = 'ist')
                  and (select (r->'F'->>'ham')::numeric >= 1.2 and (r->'D'->>'ham')::numeric <= -1.2 from rr where ad = 'ist'),
                  'hiçbir mevki sistemli kaymıyor: maç başı ortalama değişim her mevkide ±1 içinde (ham notla forvet yükselir, defans düşerdi)');

rollback;
\echo Tamam: Kulübe gerçek maç ve Ekranlar sunucu testleri geçti.
