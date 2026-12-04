-- Kulübe 7. adım, 1. kısım: telefon bildirimleri, bildirim kapısı (gizli test), sınırlar, sessiz saat, birleşme, açılış duyurusu.
-- Çalıştır: sh tools/kulube-sunucu-test.sh (kendi işleminde; sonunda her şey geri alınır). Canlıya bağlanmaz; gönderim yerelde private.push_kayit'a yazılır.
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
create function pg_temp.saat(t text) returns void language sql as $$ select set_config('kulube.test_saat', t, true) $$;
-- saati ilerletip dakikalık işleri koşar
create function pg_temp.git(t text) returns void language plpgsql as $$
begin perform pg_temp.saat(t); perform kulube.tik(); perform kulube.bildirim_tik(); end $$;
create function pg_temp.u(x text) returns uuid language sql as $$ select ('00000000-0000-4000-8000-0000000000' || x)::uuid $$;
grant execute on function pg_temp.ok(boolean, text), pg_temp.kim(text), pg_temp.saat(text), pg_temp.u(text) to authenticated;
create temp table rr (ad text primary key, r jsonb);
grant all on rr to authenticated;
grant usage on schema kulube, private to authenticated;
grant select on all tables in schema kulube to authenticated;
grant select on private.members, private.push_kayit, public.players to authenticated;
alter role authenticated bypassrls;

-- ---------- veri: a1 yönetici ve c3 üye izin listesinde; b2 üye listede değil; 12 bot; hızlı test sezonu 14 Aralık ----------
select pg_temp.saat('2026-12-09 10:00+03');
insert into private.members (user_id, role, status, team_id, name) values
  (pg_temp.u('a1'), 'yonetici', 'onayli', 1, 'Yönetici A'), (pg_temp.u('b2'), 'uye', 'onayli', 1, 'Üye B'), (pg_temp.u('c3'), 'uye', 'onayli', 1, 'Üye C');
insert into public.players (name, pos, epos, attrs, team_id)
select 'O' || i, p, null, jsonb_build_object('sut', 60 + i % 15, 'pas', 62 + i % 13, 'def', 61 + i % 14, 'hiz', 63 + i % 12, 'dri', 64, 'fiz', 66,
                                       'ref', 70, 'dal', 69, 'ell', 68, 'ayk', 60, 'poz', 70), 1
from generate_series(1, 26) i,
     lateral (select case when i <= 2 then 'Kaleci' when i <= 13 then 'Defans' when i <= 21 then 'Orta saha' else 'Forvet' end p) x;
update kulube.test set acik = false;
set local role authenticated;
select pg_temp.kim(pg_temp.u('a1')::text); select from public.kb_kulup_ac('Alfa');
select pg_temp.kim(pg_temp.u('b2')::text); select from public.kb_kulup_ac('Beta');
select pg_temp.kim(pg_temp.u('c3')::text); select from public.kb_kulup_ac('Gama');
reset role;
update kulube.test set acik = true, izin = array[pg_temp.u('a1'), pg_temp.u('c3')];
set local role authenticated;
select pg_temp.kim(pg_temp.u('a1')::text);
select from public.kb_test_bot(12);
select pg_temp.ok((public.kb_test_sezon('2026-12-14', true)->>'ok')::boolean, 'hızlı test sezonu açıldı (14 Aralık)');
reset role;
create temp table k as select (select id from kulube.kulup where ad = 'Alfa') a, (select id from kulube.kulup where ad = 'Beta') b,
  (select id from kulube.kulup where ad = 'Gama') c, (select id from kulube.sezon where team_id = 1) s;

-- ---------- 1. Sezon açıldı ve bildirim kapısı ----------
select pg_temp.git('2026-12-09 10:01+03');
select pg_temp.ok((select count(*) from private.push_kayit) = 2
  and (select bool_and(cardinality(users) = 1 and users[1] in (pg_temp.u('a1'), pg_temp.u('c3'))) from private.push_kayit),
  'Sezon açıldı yalnız izin listesindekilere gitti (a1, c3)');
select pg_temp.ok((select body from private.push_kayit where users[1] = pg_temp.u('a1')) = 'Hocam, 1. sezon 14 Aralık Pazartesi başlıyor. Kura o gün çekilecek.'
  and (select title from private.push_kayit where users[1] = pg_temp.u('a1')) = 'Kulübe'
  and (select tag from private.push_kayit where users[1] = pg_temp.u('a1')) ~ '^kulube-sezon_acildi-'
  and (select url from private.push_kayit where users[1] = pg_temp.u('a1')) ~ '^\./kulube/\?b=[0-9]+#/gelen$', 'Sezon açıldı metni, başlığı, etiketi, adresi');
select pg_temp.ok((select durum = 'dustu' and neden = 'kapi' from kulube.bildirim where kulup_id = (select b from k) and tur = 'sezon_acildi'),
  'liste dışındaki üyenin bildirimi kapıda düştü ve kaydedildi');
select pg_temp.ok((select bool_and(durum = 'dustu' and neden = 'bot') from kulube.bildirim b join kulube.kulup x on x.id = b.kulup_id where x.bot)
  and (select count(*) from kulube.bildirim b join kulube.kulup x on x.id = b.kulup_id where x.bot) = 12, 'botlara bildirim gitmedi (12 kayıt düştü)');
set local role authenticated;
select pg_temp.kim(pg_temp.u('a1')::text);
select pg_temp.ok((public.kb_test_durum()->>'dusen')::int = 1, 'test panelinde düşürülen bildirim sayısı (dusen = 1)');
reset role;

-- ---------- 2. sessiz saat ----------
select pg_temp.saat('2026-12-09 23:30+03');
select kulube.bildir((select a from k), 'haftalik_ozet', 'deneme:sessiz', '{"ter":10}');
select kulube.bildir((select a from k), 'sezon_acildi', 'deneme:sessiz_acildi', jsonb_build_object('no', 1, 'baslangic', '2026-12-14'));
select kulube.bildirim_tik();
select pg_temp.ok((select durum = 'dustu' and neden = 'sessiz' from kulube.bildirim where anahtar = 'deneme:sessiz'), 'sessiz saatte doğan bildirim gitmedi (gelen kutusunda kalır)');
select pg_temp.ok((select durum = 'bekliyor' and gonder_an = '2026-12-10 12:00+03' from kulube.bildirim where anahtar = 'deneme:sessiz_acildi'),
  'sessiz saatte "Sezon açıldı" ertesi gün 12.00''ye kaydı');
select pg_temp.git('2026-12-10 12:00:30+03');
select pg_temp.ok((select durum = 'gonderildi' from kulube.bildirim where anahtar = 'deneme:sessiz_acildi'), '"Sezon açıldı" 12.00''de gitti');

-- ---------- 3. maç: 15 dk, başladı, bitti ----------
select pg_temp.git('2026-12-14 00:00:30+03');
select pg_temp.ok((select durum = 'suruyor' from kulube.sezon where id = (select s from k)), 'sezon başladı');
create temp table mk as select (select id from kulube.mac where tur = 'lig' and (select a from k) in (ev, dep) order by zaman limit 1) a,
                               (select id from kulube.mac where tur = 'lig' and (select c from k) in (ev, dep) order by zaman limit 1) c;
grant select on mk, k to authenticated;
select pg_temp.ok((select zaman from kulube.mac where id = (select a from mk)) = '2026-12-14 12:30+03', 'ilk lig maçı 12.30');
delete from private.push_kayit;
select pg_temp.git('2026-12-14 12:15:30+03');
select pg_temp.ok((select count(*) from private.push_kayit where users[1] = pg_temp.u('a1') and tag ~ '^kulube-mac15-') = 1
  and (select count(*) from private.push_kayit where users[1] = pg_temp.u('c3') and tag ~ '^kulube-mac15-') = 1,
  'maça 15 dk: iki listedeki menajere');
select pg_temp.ok((select body from private.push_kayit where users[1] = pg_temp.u('a1') and tag ~ '^kulube-mac15-') =
  'Hocam, 15 dk sonra maç var ama plan yok. Girmezsen son planla çıkarız.', 'planı olmayana 15 dk metni eksiği söylüyor');
select pg_temp.ok(not exists (select 1 from private.push_kayit where users && array[pg_temp.u('b2')]), 'b2''ye (liste dışı) hiçbir şey gitmedi');
-- a1 bildirime dokunur (12.20); c3 dokunmaz
set local role authenticated;
select pg_temp.kim(pg_temp.u('a1')::text);
select pg_temp.saat('2026-12-14 12:20+03');
select from public.kb_bildirim_acildi((select id from kulube.bildirim where anahtar = 'mac15:' || (select a from mk) || ':' || (select a from k)));
reset role;
select pg_temp.git('2026-12-14 12:30:30+03');
select pg_temp.ok((select durum = 'gonderildi' from kulube.bildirim where anahtar = 'basladi:' || (select a from mk) || ':' || (select a from k))
  and (select body from private.push_kayit where tag ~ '^kulube-mac_basladi-' and users[1] = pg_temp.u('a1')) ~ '^Hocam, .+ maçı başladı\.$',
  'başladı: 15 dk bildirimine dokunan, şu an uygulamada olmayana gitti');
select pg_temp.ok((select durum = 'dustu' and neden = 'acilmadi' from kulube.bildirim where anahtar = 'basladi:' || (select c from mk) || ':' || (select c from k)),
  'başladı: 15 dk bildirimini açmayana gitmedi');
-- maç biter (a1 kazandı; c3 aynı maçta rakip ve maç ekranında izliyor)
update kulube.mac set burada = jsonb_build_object(case when ev = (select c from k) then '0' else '1' end, jsonb_build_object('var', true))
  where id = (select a from mk) and (select c from k) in (ev, dep);
update kulube.mac set durum = 'bitti', bitis = kulube.simdi(),
  sonuc = jsonb_build_object('galip', case when ev = (select a from k) then 0 else 1 end, 'skor', case when ev = (select a from k) then '[2,1]'::jsonb else '[1,2]'::jsonb end)
  where id = (select a from mk);
update kulube.mac set burada = jsonb_build_object(case when ev = (select c from k) then '0' else '1' end, jsonb_build_object('var', true)),
  durum = 'bitti', bitis = kulube.simdi(), sonuc = '{"galip":-1,"skor":[1,1]}' where id = (select c from mk) and id <> (select a from mk);   -- c3'ün maçı ayrıysa
select pg_temp.git('2026-12-14 12:42:30+03');
select pg_temp.ok((select body from private.push_kayit where tag ~ '^kulube-mac_bitti-' and users[1] = pg_temp.u('a1')) ~ '^Maç bitti: Biz 2-1 .+\. Ligde [0-9]+\. sıradayız\.$',
  'maç bitti: skor ve lig sırası: ' || coalesce((select body from private.push_kayit where tag ~ '^kulube-mac_bitti-' and users[1] = pg_temp.u('a1')), '-'));
select pg_temp.ok((select durum = 'dustu' and neden = 'izledi' from kulube.bildirim where tur = 'mac_bitti' and kulup_id = (select c from k)),
  'maç bitti: maçı canlı izleyene gitmedi');

-- ---------- 4. ayar, günlük sınır, birleşme ----------
set local role authenticated;
select pg_temp.kim(pg_temp.u('a1')::text);
select from public.kb_bildirim_ayar('{"haftalik_ozet":false}');
reset role;
select kulube.bildir((select a from k), 'haftalik_ozet', 'deneme:ayar', '{"ter":5}');
select pg_temp.git('2026-12-14 13:00:30+03');
select pg_temp.ok((select durum = 'dustu' and neden = 'ayar' from kulube.bildirim where anahtar = 'deneme:ayar'), 'ayar başlığı kapalıysa gitmedi');
update kulube.kulup set bildirim = bildirim || '{"haftalik_ozet":true}' where id = (select a from k);
-- aynı oyun gününde (12.40'tan sonra; bitti zaten 1 sayıldı) iki planlı daha gider, üçüncüsü düşer
select kulube.bildir((select a from k), 'haftalik_ozet', 'deneme:s1', '{"ter":1}');
select pg_temp.git('2026-12-14 13:01:30+03');
select kulube.bildir((select a from k), 'haftalik_ozet', 'deneme:s2', '{"ter":2}');
select pg_temp.git('2026-12-14 13:02:30+03');
select kulube.bildir((select a from k), 'haftalik_ozet', 'deneme:s3', '{"ter":3}');
select pg_temp.git('2026-12-14 13:03:30+03');
select pg_temp.ok((select durum from kulube.bildirim where anahtar = 'deneme:s1') = 'gonderildi' and (select durum from kulube.bildirim where anahtar = 'deneme:s2') = 'gonderildi'
  and (select durum = 'dustu' and neden = 'sinir' from kulube.bildirim where anahtar = 'deneme:s3'), 'oyun gününde en çok 3 planlı bildirim; dördüncüsü düştü');
set local role authenticated;
select pg_temp.kim(pg_temp.u('a1')::text);
select pg_temp.ok((public.kb_ben()->'bildirim_durum') @> '{"bugun":3,"gunluk_sinir":3,"oyun_gunu":true,"sessiz":{"bas":"23:00","bit":"08:00"}}',
  'kb_ben.bildirim_durum: bugün gönderilen 3/3, hızlı modda oyun günü, sessiz saat: ' || (public.kb_ben()->>'bildirim_durum'));
reset role;
-- yeni oyun günü (≈ 3 sa 25 dk sonra): sınır sıfırlanır; aynı anda doğan iki bildirim tek bildirimde birleşir, sınıra sayılmayan önde
delete from private.push_kayit;
select pg_temp.saat('2026-12-14 17:30+03');
select kulube.bildir((select a from k), 'haftalik_ozet', 'deneme:b1', '{"ter":7,"meydan":"Bronz"}');
select kulube.bildir((select a from k), 'mac15', 'deneme:b2', jsonb_build_object('mac', (select id from kulube.mac where tur = 'lig' and (select a from k) in (ev, dep) and durum <> 'bitti' order by zaman limit 1)));
select pg_temp.git('2026-12-14 17:30:30+03');
select pg_temp.ok((select count(*) from private.push_kayit where users[1] = pg_temp.u('a1')) = 1
  and (select body from private.push_kayit where users[1] = pg_temp.u('a1')) ~ '^Hocam, 15 dk sonra maç var.* · Haftanın özeti hazır: \+7 Ter, Meydan''da Bronz\.$'
  and (select durum = 'birlesti' from kulube.bildirim where anahtar = 'deneme:b1'),
  'aynı anda doğan iki bildirim tek bildirimde birleşti; sınıra sayılmayan önde: ' || coalesce((select body from private.push_kayit where users[1] = pg_temp.u('a1')), '-'));

-- ---------- 5. açık artırma: teklifin geçildi (30 dk'da en çok 1), kazandın ----------
select kulube.ter((select a from k), 3000, 'deneme', null, gen_random_uuid()), kulube.ter((select c from k), 3000, 'deneme', null, gen_random_uuid());
select kulube.artirma_ac((select s from k), (select id from public.players where name = 'O25'), kulube.simdi() - interval '1 minute', kulube.simdi() + interval '3 hours');
delete from private.push_kayit;
set local role authenticated;
select pg_temp.kim(pg_temp.u('a1')::text); select from public.kb_teklif((select max(id) from kulube.artirma), 400, gen_random_uuid());
select pg_temp.kim(pg_temp.u('c3')::text); select from public.kb_teklif((select max(id) from kulube.artirma), 425, gen_random_uuid());
select pg_temp.kim(pg_temp.u('a1')::text); select from public.kb_teklif((select max(id) from kulube.artirma), 450, gen_random_uuid());
select pg_temp.kim(pg_temp.u('c3')::text); select from public.kb_teklif((select max(id) from kulube.artirma), 475, gen_random_uuid());
select pg_temp.kim(pg_temp.u('a1')::text); select from public.kb_teklif((select max(id) from kulube.artirma), 500, gen_random_uuid());
select pg_temp.kim(pg_temp.u('c3')::text); select from public.kb_teklif((select max(id) from kulube.artirma), 525, gen_random_uuid());
reset role;
select pg_temp.git('2026-12-14 17:31:30+03');
select pg_temp.ok((select count(*) from kulube.bildirim where tur = 'teklif_gecildi' and kulup_id = (select a from k)) = 1
  and (select count(*) from kulube.bildirim where tur = 'teklif_gecildi' and kulup_id = (select c from k)) = 1,
  'teklifin geçildi: aynı artırmada 30 dk içinde kişi başı en çok 1');
select pg_temp.ok((select body from private.push_kayit where users[1] = pg_temp.u('a1')) ~ '^Hocam, O25 için teklifin geçildi: şimdi 525 Ter\. Bitişe [0-9]+ dk var\.$',
  'teklifin geçildi metni (gönderimdeki en yüksek teklif): ' || coalesce((select body from private.push_kayit where users[1] = pg_temp.u('a1')), '-'));
update kulube.artirma set kapanis = kulube.simdi() where id = (select max(id) from kulube.artirma);
select kulube.artirma_kapat();
select pg_temp.git('2026-12-14 17:32:30+03');
select pg_temp.ok((select body from private.push_kayit where users[1] = pg_temp.u('c3') and tag ~ '^kulube-artirma_kazandin-') =
  'Hocam, O25 artık bizde: 525 Ter. Kartı 2 hafta oynatabiliriz.', 'açık artırmayı kazandın');

-- ---------- 6. haftalık özet ve 8. hafta töreni (birleşik), kupa şampiyonu ("Hepsi") ----------
delete from private.push_kayit;
update kulube.sezon set hafta = 8 where id = (select s from k);
select pg_temp.saat('2026-12-14 22:30+03');
select kulube.haftalik_ozet(1);
select pg_temp.saat('2026-12-14 22:30:30+03');
select kulube.bildirim_tik();   -- (tik çağrılmaz: hafta sayısını tarihten yeniden hesaplar)
select pg_temp.ok((select count(*) from private.push_kayit where users[1] = pg_temp.u('c3')) = 1
  and (select body from private.push_kayit where users[1] = pg_temp.u('c3')) ~ '^Haftanın özeti hazır: .* · Hocam, sezon bitti: ligi [0-9]+\. bitirdik.*\. Ter ve kartlar Pazartesi sıfırlanır\.$',
  'son hafta: haftalık özet ve tören tek bildirim: ' || coalesce((select body from private.push_kayit where users[1] = pg_temp.u('c3')), '-'));
select pg_temp.ok((select url from private.push_kayit where users[1] = pg_temp.u('c3')) ~ '#/toren/sezon/[0-9]+$',
  'birleşik özet + tören bildirimi tören ekranına açılıyor: ' || coalesce((select url from private.push_kayit where users[1] = pg_temp.u('c3')), '-'));
update kulube.sezon set hafta = 1 where id = (select s from k);
delete from private.push_kayit;
update kulube.kulup set bildirim = bildirim || '{"buyuk_manset":"hepsi"}' where id = (select c from k);
-- kupa finali elle (maç bitti, fikstüre bağlı)
insert into kulube.mac (team_id, sezon_id, tur, ev, dep, zaman, tohum, mv, durum, sonuc, bitis)
  values (1, (select s from k), 'kupa', (select c from k), (select a from k), kulube.simdi(), 'x', 1, 'bitti', '{"galip":0,"skor":[3,1]}', kulube.simdi());
insert into kulube.fikstur (sezon_id, tur, asama, hafta, zaman, ev, dep, mac_id)
  values ((select s from k), 'kupa', 'final', 7, kulube.simdi(), (select c from k), (select a from k), (select max(id) from kulube.mac));
delete from kulube.bildirim where tur = 'mac_bitti' and dogus = kulube.simdi();
insert into kulube.muze (kulup_id, sezon_no, neden, zaman) values ((select c from k), 1, 'kupa', kulube.simdi());
select pg_temp.saat('2026-12-14 22:31:30+03');
select kulube.bildirim_tik();
select pg_temp.ok((select body from private.push_kayit where users[1] = pg_temp.u('c3')) = 'Kupa Gama''nın: finalde 3-1.',
  'kupa şampiyonu "Hepsi" seçene: ' || coalesce((select string_agg(body, ' | ') from private.push_kayit where users[1] = pg_temp.u('c3')), '-'));
select pg_temp.ok((select url from private.push_kayit where users[1] = pg_temp.u('c3')) ~ ('^\./kulube/\?b=[0-9]+#/toren/kupa/' || (select id from kulube.fikstur where asama = 'final' and sezon_id = (select s from k) order by id desc limit 1) || '$'),
  'kupa şampiyonu bildirimi tören ekranına açılıyor: ' || coalesce((select url from private.push_kayit where users[1] = pg_temp.u('c3')), '-'));
select pg_temp.ok((select kulube.bildirim_yol(b) from kulube.bildirim b where b.tur = 'sezon_toren' and b.kulup_id = (select c from k) limit 1)
  = '#/toren/sezon/' || (select veri->>'sira' from kulube.bildirim where tur = 'sezon_toren' and kulup_id = (select c from k) limit 1)
  and (select veri->>'sira' from kulube.bildirim where tur = 'sezon_toren' and kulup_id = (select c from k) limit 1) ~ '^[0-9]+$',
  'sezon töreni bildirimi tören ekranına (lig sırasıyla) açılıyor: ' || coalesce((select kulube.bildirim_yol(b) from kulube.bildirim b where b.tur = 'sezon_toren' and b.kulup_id = (select c from k) limit 1), '-'));
select pg_temp.ok((select durum = 'dustu' and neden = 'ayar' from kulube.bildirim where tur = 'kupa_sampiyon' and kulup_id = (select a from k)),
  'kupa şampiyonu varsayılan ayarda ("Yalnız sezon açılışı ve töreni") gitmedi');

-- ---------- 6b. haftada 10: yalnız planlı bildirimleri keser (Kontrol merkezi, 7. gün) ----------
-- a1 bu oyun haftasında 10 planlı bildirim almış sayılır (başka oyun günlerinde; günde 3 sınırı karışmasın)
delete from private.push_kayit;
select pg_temp.saat('2026-12-14 22:40+03');
insert into kulube.bildirim (team_id, kulup_id, tur, anahtar, veri, sinira, dogus, gonder_an, durum, user_id, oyun_gunu, oyun_hafta, gonderim)
select 1, (select a from k), 'haftalik_ozet', 'deneme:hafta' || i, '{}', true, kulube.simdi(), kulube.simdi(), 'gonderildi', pg_temp.u('a1'),
       date '2000-01-01', (kulube.hafta_bas() at time zone 'Europe/Istanbul')::date, kulube.simdi()
from generate_series(1, 10) i;
select kulube.bildir((select a from k), 'haftalik_ozet', 'deneme:h11', '{"ter":11}');
select kulube.bildir((select a from k), 'mac15', 'deneme:h-m15', jsonb_build_object('mac', (select id from kulube.mac where tur = 'lig' and (select a from k) in (ev, dep) and durum <> 'bitti' order by zaman limit 1)));
select pg_temp.git('2026-12-14 22:40:30+03');
select kulube.bildir((select a from k), 'mac_bitti', 'deneme:h-bitti', jsonb_build_object('mac', (select max(id) from kulube.mac where tur = 'kupa')));
select pg_temp.git('2026-12-14 22:56:30+03');
select pg_temp.ok((select durum = 'dustu' and neden = 'hafta_sinir' from kulube.bildirim where anahtar = 'deneme:h11'),
  'haftada 10 planlı bildirimden sonra 11. planlı (haftalık özet) düştü');
select pg_temp.ok((select durum = 'gonderildi' from kulube.bildirim where anahtar = 'deneme:h-m15'),
  'haftalık sınır dolu iken maça 15 dk gitti (maç bildirimleri haftalık sınırla kesilmez)');
select pg_temp.ok((select durum = 'gonderildi' from kulube.bildirim where anahtar = 'deneme:h-bitti'),
  'haftalık sınır dolu iken maç bitti gitti: ' || coalesce((select durum || ' ' || coalesce(neden, '') from kulube.bildirim where anahtar = 'deneme:h-bitti'), '-'));
select pg_temp.ok(not kulube.bildirim_haftalik('mac15') and not kulube.bildirim_haftalik('mac_basladi') and not kulube.bildirim_haftalik('mac_bitti')
  and not kulube.bildirim_haftalik('teklif_gecildi') and kulube.bildirim_haftalik('artirma_kazandin') and kulube.bildirim_haftalik('haftalik_ozet')
  and kulube.bildirim_haftalik('kupa_sampiyon'), 'haftalık sınıra sayılan türler: kazandın, özet, tören, sezon açıldı, büyük manşetler');
delete from kulube.bildirim where anahtar like 'deneme:h%';

-- ---------- 7. gelen kutusu türleri ----------
select kulube.gelen_ekle((select a from k), 'bilgi', 'Ligi 2. bitirdin · ödül: bir tesis yükseltmesi yarı fiyat', '{"sezon":1}');
select pg_temp.ok((select veri->>'tur' from kulube.gelen_kayit where kulup_id = (select a from k) order by id desc limit 1) = 'lig_odul', 'türü yazılmamış gelen kaydına tür (lig_odul)');
set local role authenticated;
select pg_temp.kim(pg_temp.u('a1')::text);
select pg_temp.ok((select count(*) filter (where (e->>'telefon')::boolean) = 10 and count(*) >= 20 from jsonb_array_elements(public.kb_bildirim_turleri()->'turler') e),
  'gelen kutusu türleri listesi: 10 tür telefona gidebilir');
select pg_temp.ok((public.kb_pazar()->>'sponsor_bitis')::timestamptz = '2026-12-15 00:00+03',
  'kb_pazar.sponsor_bitis: hızlı modda oyun haftasının sonu (ertesi gün 00.00): ' || coalesce(public.kb_pazar()->>'sponsor_bitis', '-'));

-- ---------- 8. gizli test: hiçbir gönderimde liste dışı alıcı yok ----------
reset role;
select pg_temp.ok(not exists (select 1 from private.push_kayit p, unnest(p.users) x where x not in (pg_temp.u('a1'), pg_temp.u('c3')))
  and not exists (select 1 from kulube.bildirim where durum = 'gonderildi' and user_id not in (pg_temp.u('a1'), pg_temp.u('c3'))),
  'bayrak açıkken bütün gönderimler yalnız izin listesindekilere');

-- ---------- 9. açılış duyurusu ----------
delete from private.push_kayit;
select pg_temp.saat('2026-12-28 12:00:30+03');
select kulube.duyuru_gonder();
select pg_temp.ok(not exists (select 1 from private.push_kayit where tag = 'kulube-duyuru'), 'bayrak açıkken açılış duyurusu gitmez');
update kulube.test set acik = false;
update kulube.sezon set durum = 'bitti' where id = (select s from k);
select pg_temp.saat('2026-12-28 09:00+03');
insert into kulube.sezon (team_id, no, baslangic, ilk_baslangic, hafta, durum) values (1, 2, '2027-01-04', '2027-01-04', 1, 'kurulum');
select kulube.duyuru_gonder();
select pg_temp.ok(not exists (select 1 from private.push_kayit where tag = 'kulube-duyuru'), 'duyuru saatinden önce gitmez');
select pg_temp.saat('2026-12-28 12:00:30+03');
select kulube.duyuru_gonder();
select kulube.duyuru_gonder();
select pg_temp.ok((select count(*) from private.push_kayit where tag = 'kulube-duyuru') = 1
  and (select users @> array[pg_temp.u('a1'), pg_temp.u('b2'), pg_temp.u('c3')] and cardinality(users) = 3 from private.push_kayit where tag = 'kulube-duyuru')
  and (select body from private.push_kayit where tag = 'kulube-duyuru') = 'Yeni: Kulübe. Kendi takımını kur, arkadaşlarınla yarış. 2. sezon 4 Ocak''ta başlıyor.',
  'açılış duyurusu bir kez, Yelek''in bütün onaylı üyelerine: ' || coalesce((select body from private.push_kayit where tag = 'kulube-duyuru'), '-'));
select pg_temp.ok(exists (select 1 from kulube.bildirim where tur = 'sezon_acildi' and veri->>'no' = '2'), 'bayrak kapalıyken 2. sezonun "Sezon açıldı"sı yazılıyor (1. sezonda yazılmaz)');

rollback;
\echo 'Tamam: Kulübe bildirim testleri geçti.'
