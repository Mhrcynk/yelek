-- Kulübe ekonomi testleri (3. adım). Canlıya bağlanmaz. Çalıştır: sh tools/kulube-sunucu-test.sh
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
grant execute on function pg_temp.ok(boolean, text), pg_temp.kim(text), pg_temp.saat(text) to authenticated, anon;
-- bir işlevin sonucunu saklamak için (yazma ve denetimi ayrı sorgulara bölmek: okuma işlevi sorgunun başındaki durumu görür)
create temp table rr (ad text primary key, r jsonb);
grant all on rr to authenticated;

-- ---------- veri: 3 menajer, Yelek dağılımıyla 26 oyuncu (2 K, 11 D, 8 O, 5 F), süren sezon ----------
select pg_temp.saat('2026-12-09 10:00+03');   -- Çarşamba
insert into private.members (user_id, role, status, team_id) values
  ('00000000-0000-4000-8000-0000000000a1', 'uye', 'onayli', 1),
  ('00000000-0000-4000-8000-0000000000b2', 'uye', 'onayli', 1),
  ('00000000-0000-4000-8000-0000000000c3', 'uye', 'onayli', 1);
insert into public.players (name, pos, epos, attrs, team_id)
select 'O' || i, p, null, jsonb_build_object('sut', 60 + i % 15, 'pas', 62 + i % 13, 'def', 61 + i % 14, 'hiz', 63 + i % 12, 'dri', 64, 'fiz', 66,
                                       'ref', 70, 'dal', 69, 'ell', 68, 'ayk', 60, 'poz', 70), 1
from generate_series(1, 26) i,
     lateral (select case when i <= 2 then 'Kaleci' when i <= 13 then 'Defans' when i <= 21 then 'Orta saha' else 'Forvet' end p) x;
insert into public.players (name, pos, attrs, team_id, guest) values ('Misafir', 'Forvet', '{"sut":90}', 1, true);
insert into kulube.sezon (team_id, no, baslangic, hafta, durum) values (1, 1, '2026-12-07', 1, 'suruyor');

set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
select pg_temp.ok((public.kb_kulup_ac('Alfa')->>'baslangic')::int = 9, 'kulüp açılınca 9 başlangıç kartı geliyor');
select pg_temp.kim('00000000-0000-4000-8000-0000000000b2');
select pg_temp.ok((public.kb_kulup_ac('Beta')->>'ok')::boolean, 'ikinci kulüp açıldı');
select pg_temp.kim('00000000-0000-4000-8000-0000000000c3');
select pg_temp.ok((public.kb_kulup_ac('Gama')->>'ok')::boolean, 'üçüncü kulüp açıldı');
reset role;
create temp table k as select (select id from kulube.kulup where ad = 'Alfa') a, (select id from kulube.kulup where ad = 'Beta') b,
  (select id from kulube.kulup where ad = 'Gama') c, (select id from kulube.sezon where team_id = 1) s;
grant select on k to authenticated;

-- ---------- 1. başlangıç paketi ----------
select pg_temp.ok((select string_agg(m || n, ',' order by m) from (select kulube.mevki(p.pos, p.epos) m, count(*) n from kulube.kart c join public.players p on p.id = c.player_id
  where c.kulup_id = (select a from k) group by 1) x) = 'D3,F2,K1,O3', 'başlangıç paketi: 1 kaleci, 3 defans, 3 orta saha, 2 forvet');
select pg_temp.ok((select bool_and(kademe = 0 and kaynak = 'baslangic') from kulube.kart where kulup_id = (select a from k)), 'başlangıç kartlarının hepsi Bronz');
select pg_temp.ok(not exists (select 1 from kulube.kart c join public.players p on p.id = c.player_id where p.guest), 'misafir oyuncudan kart çıkmıyor');
select pg_temp.ok(kulube.baslangic((select a from k), (select s from k)) = 0, 'başlangıç paketi aynı sezonda ikinci kez verilmiyor');

-- Ter ver (yönetici olarak; sınamak için)
select from kulube.ter((select a from k), 20000, 'deneme', null, gen_random_uuid()) x1, kulube.ter((select b from k), 3000, 'deneme', null, gen_random_uuid()) x2;

-- ---------- 2. paket ----------
select pg_temp.ok(kulube.paket_fiyat(0) = 350 and kulube.paket_fiyat(1) = 440 and kulube.paket_fiyat(2) = 550 and kulube.paket_fiyat(3) = 680
  and kulube.paket_fiyat(4) = 850 and kulube.paket_fiyat(5) = 1070 and kulube.paket_fiyat(6) = 1340 and kulube.paket_fiyat(12) > 5000,
  'paket fiyatı 350 × 1,25ⁿ, onlara yuvarlı: 350, 440, 550, 680, 850, 1.070, 1.340 … (sınır yok)');
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
create temp table pk (n int, r jsonb, once int);
grant all on pk to authenticated;
insert into pk select 1, null, (public.kb_ben()->'kulup'->>'ter')::int;
update pk set r = public.kb_paket_ac('30000000-0000-4000-8000-000000000001') where n = 1;
select pg_temp.ok((select (r->>'fiyat')::int = 350 and jsonb_array_length(r->'kartlar') = 3 and (r->>'ter')::int = once - 350 + (r->>'iade')::int from pk),
  'ilk paket 350 Ter, 3 kart; tekrar çıkan kartın satış fiyatı kasaya dönüyor');
select pg_temp.ok((select public.kb_paket_ac('30000000-0000-4000-8000-000000000001') ? 'tekrar'
  and (public.kb_paket_ac('30000000-0000-4000-8000-000000000001')->'kartlar') = (r->'kartlar') from pk)
  and (public.kb_ben()->'kulup'->>'ter')::int = (select (r->>'ter')::int from pk), 'aynı istek ikinci kez gelince para alınmıyor, aynı kartlar dönüyor');
select pg_temp.ok((public.kb_paket_ac('30000000-0000-4000-8000-000000000002')->>'fiyat')::int = 440
  and (public.kb_paket_ac('30000000-0000-4000-8000-000000000003')->>'fiyat')::int = 550
  and (public.kb_paket_ac('30000000-0000-4000-8000-000000000004')->>'fiyat')::int = 680
  and (public.kb_paket_ac('30000000-0000-4000-8000-000000000005')->>'fiyat')::int = 850, 'aynı hafta her pakette fiyat artıyor, 4. paketten sonra da');
select pg_temp.ok(public.kb_paket_ac(null)->>'error' = 'istek', 'istek numarası olmadan paket açılmıyor');
reset role;
select pg_temp.saat('2026-12-14 00:01+03');   -- Pazartesi
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
select pg_temp.ok((public.kb_pazar()->>'paket_fiyat')::int = 350, 'Pazartesi 00.00''da paket fiyatı başa dönüyor');
select pg_temp.kim('00000000-0000-4000-8000-0000000000c3');
select pg_temp.ok(public.kb_paket_ac(gen_random_uuid())->>'error' = 'ter', 'Ter yetmeyince paket açılmıyor');
reset role;

-- ---------- 3. satış ----------
create temp table kc as select id, kaynak, kademe, player_id from kulube.kart where kulup_id = (select a from k);
grant select on kc to authenticated;
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
select pg_temp.ok(public.kb_sat((select min(id) from kc where kaynak = 'baslangic'), gen_random_uuid())->>'error' = 'baslangic', 'başlangıç kartı satılamıyor');
reset role;
create temp table sat as select c.id, kulube.deger(c.player_id, c.kademe) / 2 beklenen, (select ter from kulube.kulup where id = (select a from k)) once
  from kulube.kart c where c.kulup_id = (select a from k) and c.kaynak = 'paket' order by c.id limit 1;
grant select on sat to authenticated;
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
insert into rr values ('sat', public.kb_sat((select id from sat), '30000000-0000-4000-8000-000000000010'));
select pg_temp.ok((select (r->>'fiyat')::int from rr where ad = 'sat') = (select beklenen from sat)
  and (public.kb_ben()->'kulup'->>'ter')::int = (select once + beklenen from sat), 'paketten gelen kart değerinin yarısına satılıyor');
insert into rr values ('sat2', public.kb_sat((select id from sat), '30000000-0000-4000-8000-000000000010'));
select pg_temp.ok((select r ? 'tekrar' from rr where ad = 'sat2') and (public.kb_ben()->'kulup'->>'ter')::int = (select once + beklenen from sat),
  'satış isteği tekrarlanınca iki kez ödenmiyor');
reset role;

-- ---------- 4. vitrin ----------
select from (select kulube.vitrin_kur((select s from k)) v) x;
select pg_temp.ok((select jsonb_array_length(kartlar) = 3 and (select array_agg((e->>'kademe')::int order by (e->>'kademe')::int) from jsonb_array_elements(kartlar) e) = '{1,1,2}'
  and (select bool_and((e->>'fiyat')::int = round(kulube.deger((e->>'player_id')::uuid, (e->>'kademe')::int) * 1.25)) from jsonb_array_elements(kartlar) e)
  from kulube.vitrin where sezon_id = (select s from k)), 'vitrin: 2 Gümüş + 1 Altın, fiyat değerin 1,25 katı');
select pg_temp.ok(kulube.vitrin_kur((select s from k)) = (select kartlar from kulube.vitrin where sezon_id = (select s from k)), 'vitrin aynı hafta ikinci kez kurulmuyor');
create temp table vt as select (e->>'player_id')::uuid p, (e->>'kademe')::int kd, (e->>'fiyat')::int f, row_number() over () i
  from kulube.vitrin, jsonb_array_elements(kartlar) e where sezon_id = (select s from k);
grant select on vt to authenticated;
-- Beta'ya vitrindeki Altın oyuncunun Altın kartını ver: "Kadronda var"
select from kulube.kart_ver((select b from k), (select s from k), (select p from vt where kd = 2), 2, 'paket');
-- Alfa'nın paketten gelmiş vitrin oyuncusu kartlarını kaldır (rastgelelikten bağımsız olsun diye)
delete from kulube.kart where kulup_id = (select a from k) and kaynak <> 'baslangic' and player_id in (select p from vt);
create temp table vs as select (select ter from kulube.kulup where id = (select a from k)) once;
grant select on vs to authenticated;
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000b2');
select pg_temp.ok(public.kb_vitrin_al((select p from vt where kd = 2), gen_random_uuid())->>'error' = 'kadronda_var', '"Kadronda var": aynı ya da daha iyi kademesi olan kart alınamıyor');
select pg_temp.ok((public.kb_pazar()->'vitrin'->'kartlar') @> jsonb_build_array(jsonb_build_object('player_id', (select p from vt where kd = 2), 'kadronda_var', true)),
  'pazar ekranı "Kadronda var" durumunu gösteriyor');
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
select pg_temp.ok((public.kb_vitrin_al((select p from vt where kd = 1 order by i limit 1), '30000000-0000-4000-8000-000000000020')->>'ok')::boolean, 'vitrinden kart alınıyor');
select pg_temp.ok(public.kb_vitrin_al((select p from vt where kd = 2), gen_random_uuid())->>'error' = 'haftalik_hak', 'vitrinden haftada ikinci kart alınamıyor');
select pg_temp.ok(public.kb_vitrin_al((select p from vt where kd = 1 order by i limit 1), '30000000-0000-4000-8000-000000000020') ? 'tekrar'
  and (public.kb_ben()->'kulup'->>'ter')::int = (select once from vs) - (select f from vt where kd = 1 order by i limit 1), 'vitrin isteği tekrarlanınca iki kez ödenmiyor');
reset role;
-- al-sat: vitrinden alınan kartı geri satmak Ter kazandırmıyor
create temp table vk as select c.id from kulube.kart c where c.kulup_id = (select a from k) and c.kaynak = 'vitrin';
grant select on vk to authenticated;
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
insert into rr values ('vsat', public.kb_sat((select id from vk), gen_random_uuid()));
select pg_temp.ok((select (r->>'ok')::boolean from rr where ad = 'vsat') and (public.kb_ben()->'kulup'->>'ter')::int < (select once from vs),
  'vitrinden alıp satınca Ter azalıyor (al-sat Ter üretmiyor)');
reset role;
update kulube.sezon set hafta = 8 where id = (select s from k);
select from (select kulube.vitrin_kur((select s from k)) v) x;
create temp table vt8 as select (e->>'player_id')::uuid p from kulube.vitrin, jsonb_array_elements(kartlar) e
  where sezon_id = (select s from k) and hafta = 8 and (e->>'kademe')::int = 1 limit 1;
delete from kulube.kart where kulup_id = (select a from k) and kaynak <> 'baslangic' and player_id in (select p from vt8);
grant select on vt8 to authenticated;
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
select pg_temp.ok((public.kb_pazar()->'vitrin'->>'son_hafta')::boolean and (public.kb_vitrin_al((select p from vt8), gen_random_uuid())->>'ok')::boolean,
  '8. haftada da vitrin açık');
reset role;
update kulube.sezon set hafta = 2 where id = (select s from k);

-- ---------- 5. tesis ----------
select from kulube.ter((select c from k), 4800, 'deneme', null, gen_random_uuid()) x;
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000c3');
select pg_temp.ok((public.kb_tesis('std', gen_random_uuid())->>'maliyet')::int = 400 and (public.kb_tesis('std', gen_random_uuid())->>'maliyet')::int = 800
  and (public.kb_tesis('std', gen_random_uuid())->>'maliyet')::int = 1400 and (public.kb_tesis('std', gen_random_uuid())->>'maliyet')::int = 2200,
  'tesis yükseltme 400, 800, 1.400, 2.200 Ter');
select pg_temp.ok(public.kb_tesis('std', gen_random_uuid())->>'error' = 'en_ust' and (public.kb_ben()->'kulup'->>'tes_std')::int = 5
  and (public.kb_ben()->'kulup'->>'ter')::int = 0, '5. seviyeden öte çıkılmıyor; Ter tam harcandı');
select pg_temp.ok(public.kb_tesis('ant', gen_random_uuid())->>'error' = 'ter', 'Ter yetmeyince tesis yükselmiyor');
reset role;
update kulube.kulup set indirim = 50 where id = (select b from k);
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000b2');
select pg_temp.ok((public.kb_tesis('sag', gen_random_uuid())->>'maliyet')::int = 200 and (public.kb_tesis('sag', gen_random_uuid())->>'maliyet')::int = 800,
  'lig ödülü indirimi ilk yükseltmede kullanılıp düşüyor');
reset role;
update kulube.kulup set indirim = 100 where id = (select b from k);
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000b2');
select pg_temp.ok((public.kb_tesis('ant', gen_random_uuid())->>'maliyet')::int = 0, 'şampiyonun ücretsiz tesis seviyesi');
reset role;

-- ---------- 6. açık artırma ----------
select pg_temp.saat('2026-12-15 12:00+03');   -- Salı 12.00
select from kulube.ter((select b from k), 2000, 'deneme', null, gen_random_uuid()) x1, kulube.ter((select c from k), 2000, 'deneme', null, gen_random_uuid()) x2;
create temp table ar as select kulube.artirma_ac((select s from k), (select id from public.players where name = 'O25'), '2026-12-15 12:00+03', '2026-12-16 21:00+03') id,
  (select ter from kulube.kulup where id = (select b from k)) b0, (select ter from kulube.kulup where id = (select c from k)) c0;
grant select on ar to authenticated;
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000b2');
select pg_temp.ok(public.kb_teklif((select id from ar), 350, gen_random_uuid())->>'error' = 'dusuk', 'açılış fiyatının (400) altında teklif verilemiyor');
insert into rr values ('t1', public.kb_teklif((select id from ar), 400, gen_random_uuid()));
select pg_temp.ok((select (r->>'ok')::boolean from rr where ad = 't1') and (public.kb_ben()->'kulup'->>'ter')::int = (select b0 - 400 from ar), 'teklif verince Ter ayrılıyor');
select pg_temp.ok(public.kb_teklif((select id from ar), 500, gen_random_uuid())->>'error' = 'zaten_sende', 'en yüksek teklif sendeyken yeniden teklif verilemiyor');
select pg_temp.kim('00000000-0000-4000-8000-0000000000c3');
select pg_temp.ok(public.kb_teklif((select id from ar), 410, gen_random_uuid())->>'error' = 'dusuk', 'en az 25 Ter artırmak gerekiyor');
select pg_temp.ok((public.kb_teklif((select id from ar), 425, gen_random_uuid())->>'ok')::boolean, 'daha yüksek teklif veriliyor');
select pg_temp.kim('00000000-0000-4000-8000-0000000000b2');
select pg_temp.ok((public.kb_ben()->'kulup'->>'ter')::int = (select b0 from ar), 'geçilen menajerin Ter''i hemen dönüyor');
reset role;
select pg_temp.saat('2026-12-16 20:58+03');
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000b2');
select pg_temp.ok((public.kb_teklif((select id from ar), 500, gen_random_uuid())->>'kapanis')::timestamptz = '2026-12-16 21:03+03', 'son dakikalardaki teklif bitişi 5 dakika sonraya uzatıyor');
reset role;
select pg_temp.saat('2026-12-16 21:02+03');
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000c3');
select pg_temp.ok((public.kb_teklif((select id from ar), 600, gen_random_uuid())->>'kapanis')::timestamptz = '2026-12-16 21:05+03', 'uzama toplamda en çok 5 dakika');
reset role;
select pg_temp.saat('2026-12-16 21:05+03');
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000b2');
select pg_temp.ok(public.kb_teklif((select id from ar), 700, gen_random_uuid())->>'error' = 'kapali', 'süresi biten artırmaya teklif verilemiyor');
reset role;
insert into rr values ('ak1', to_jsonb(kulube.artirma_kapat()));
insert into rr values ('ak2', to_jsonb(kulube.artirma_kapat()));
select pg_temp.ok((select r::int from rr where ad = 'ak1') = 1 and (select r::int from rr where ad = 'ak2') = 0, 'artırma bir kez kapanıyor');
select pg_temp.ok((select kademe = 3 and kaynak = 'hafta' and bitis = '2026-12-30 21:05+03'::timestamptz from kulube.kart where kulup_id = (select c from k) and kademe = 3),
  'kazanana 14 gün geçerli Haftanın oyuncusu kartı');
select pg_temp.ok((select ter from kulube.kulup where id = (select c from k)) = (select c0 - 600 from ar)
  and (select ter from kulube.kulup where id = (select b from k)) = (select b0 from ar), 'kazanan teklifini ödedi, kaybedenin Ter''i tam döndü');
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000c3');
select pg_temp.ok(public.kb_sat((select (x->>'id')::bigint from jsonb_array_elements(public.kb_ben()->'kartlar') x where (x->>'kademe')::int = 3), gen_random_uuid())->>'error' = 'hafta_oyuncusu',
  'Haftanın oyuncusu kartı satılamıyor');
reset role;
select pg_temp.saat('2026-12-31 10:00+03');
insert into rr values ('sure', to_jsonb(kulube.hafta_karti_sure()));
select pg_temp.ok((select r from rr where ad = 'sure') = '1' and not exists (select 1 from kulube.kart where kademe = 3)
  and exists (select 1 from kulube.muze where kulup_id = (select c from k) and neden = 'hafta_oyuncusu'), 'süresi dolan Haftanın oyuncusu kartı müzeye geçiyor');

-- ---------- 7. kadro ve plan ----------
create temp table kd7 as select array_agg(id order by id) ids from kulube.kart where kulup_id = (select a from k);
create temp table kd7b as select min(id) id from kulube.kart where kulup_id = (select b from k);
grant select on kd7, kd7b to authenticated;
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
select pg_temp.ok((public.kb_kadro((select ids[1:7] from kd7), (select ids[8:9] from kd7), '{"dizilis":"3-2-1","tarz":"kontra","tempo":"yuksek","talimatlar":[{"tur":"rakibe_gore_tarz","dakika":5}]}')
  ->'plan'->'talimatlar') = '[{"tur":"rakibe_gore_tarz","dakika":30}]', 'kadro ve plan kaydediliyor; talimat dakikasını sunucu belirliyor');
select pg_temp.ok(public.kb_kadro((select ids[1:6] || (select id from kd7b) from kd7), '{}', '{"dizilis":"3-2-1","tarz":"pas","tempo":"normal"}')->>'error' = 'kart',
  'başkasının kartıyla kadro kurulamıyor');
select pg_temp.ok(public.kb_kadro((select ids[1:8] from kd7), '{}', '{"dizilis":"3-2-1","tarz":"pas","tempo":"normal"}')->>'error' = 'sayi', 'sahada 7''den fazla oyuncu olmuyor');
select pg_temp.ok(public.kb_kadro((select ids[1:2] || ids[1:1] from kd7), '{}', '{"dizilis":"3-2-1","tarz":"pas","tempo":"normal"}')->>'error' = 'tekrar', 'aynı kart iki kez konamıyor');
select pg_temp.ok(public.kb_kadro((select ids[1:7] from kd7), '{}', '{"dizilis":"5-0-1","tarz":"pas","tempo":"normal"}')->>'error' = 'plan', 'geçersiz diziliş reddediliyor');
select pg_temp.ok(public.kb_kadro((select ids[1:7] from kd7), '{}', '{"dizilis":"2-2-2","tarz":"pas","tempo":"normal","talimatlar":[{"tur":"yorgunu_degistir"},{"tur":"yorgunu_degistir"}]}')->>'error' = 'talimat'
  and public.kb_kadro((select ids[1:7] from kd7), '{}', '{"dizilis":"2-2-2","tarz":"pas","tempo":"normal","talimatlar":[{"tur":"yorgunu_degistir"},{"tur":"geride_tempo_yuksek"},{"tur":"onde_tempo_dusuk"}]}')->>'error' = 'talimat',
  'en çok 2 farklı yedek talimatı');
reset role;

-- ---------- 8. antrenman ----------
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
select pg_temp.ok((public.kb_antrenman('sut')->>'artis')::int = 5 and public.kb_antrenman('pas')->>'error' = 'bugun_yapildi', 'günde bir antrenman, her biri +0,05 güç');
reset role;
select pg_temp.saat('2027-01-01 10:00+03');
update kulube.kulup set tes_ant = 3 where id = (select a from k);
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
select pg_temp.ok((public.kb_antrenman('pas')->>'artis')::int = 6, 'Antrenman sahası seviyesi artışı büyütüyor (3. seviye: +%20)');
reset role;
update kulube.kulup set antrenman = '{"sut":100,"pas":100,"savunma":98}', antrenman_gun = null where id = (select a from k);
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
select pg_temp.ok((public.kb_antrenman('savunma')->>'artis')::int = 2, 'sezon tavanına (+3 güç) yaklaşınca artış tavanda duruyor');
reset role;
update kulube.kulup set antrenman_gun = null where id = (select a from k);
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
select pg_temp.ok(public.kb_antrenman('sut')->>'error' = 'tavan', 'tavana ulaşınca antrenman artış vermiyor');
reset role;
-- Antrenman sahası her seviyede gerçekten büyütür (onda bir birimde birikir): 4 çalışmanın toplamı 20, 22, 24, 26, 28
create temp table ant_sv (sv int, artislar int[]);
do $d$
declare sv int; i int; r jsonb; l int[];
begin
  for sv in 1..5 loop
    update kulube.kulup set tes_ant = sv, antrenman = '{"sut":0,"pas":0,"savunma":0}' where id = (select a from k);
    l := '{}';
    for i in 1..4 loop
      update kulube.kulup set antrenman_gun = null where id = (select a from k);
      r := kulube.antrenman_sec((select a from k), (array['sut','pas','savunma','sut'])[i]);
      l := l || (r->>'artis')::int;
    end loop;
    insert into ant_sv values (sv, l);
  end loop;
end $d$;
select pg_temp.ok((select array_agg((select sum(x) from unnest(artislar) x)::int order by sv) from ant_sv) = '{20,22,24,26,28}'
  and (select artislar from ant_sv where sv = 2) = '{5,6,5,6}' and (select artislar from ant_sv where sv = 4) = '{6,7,6,7}',
  'Antrenman sahası her seviyede büyütüyor (4 çalışma: 20, 22, 24, 26, 28; 2. seviye +5, +6, +5, +6): ' ||
  (select string_agg(sv || ':' || artislar::text, ' ') from ant_sv));
select pg_temp.ok((select (antrenman->>'sut')::int + (antrenman->>'pas')::int + (antrenman->>'savunma')::int from kulube.kulup where id = (select a from k)) = 28
  and (select antrenman->>'kesir' from kulube.kulup where id = (select a from k)) = '0', 'kesir kayıtta tutuluyor; güç toplamı tam kısımlar');
update kulube.kulup set tes_ant = 3 where id = (select a from k);

-- ---------- 9. kondisyon ----------
update kulube.kulup set kondisyon = '{"1":5000,"2":9900}', kond_zaman = '2026-12-31 10:00+03', tes_sag = 3 where id = (select c from k);
select pg_temp.ok(kulube.kond_simdi((select c from k)) = '{"1":6440,"2":10000}', 'kondisyon her gün toparlanıyor (Sağlık merkezi 3. seviye: günde 14,4); 100''ü geçmiyor');

-- ---------- 10. Meydan ----------
select pg_temp.saat('2027-01-04 10:00+03');   -- Pazartesi
update kulube.kulup set meydan_hak = 5, meydan_hak_gun = '2027-01-04' where id = (select a from k);
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
select pg_temp.ok((public.kb_meydan_oku((select b from k), gen_random_uuid())->>'ok')::boolean and (public.kb_meydan_oku((select b from k), gen_random_uuid())->>'ok')::boolean
  and (public.kb_meydan_oku((select b from k), gen_random_uuid())->>'cift')::int = 3, 'aynı rakibe günde 3 meydan okuma');
select pg_temp.ok(public.kb_meydan_oku((select b from k), gen_random_uuid())->>'error' = 'cift_sinir', 'aynı rakibe günde 4. meydan okuma reddediliyor');
select pg_temp.ok((public.kb_meydan_oku((select c from k), '30000000-0000-4000-8000-000000000030')->>'hak')::int = 1, 'başka rakibe meydan okunabiliyor; hak düşüyor');
select pg_temp.ok(public.kb_meydan_oku((select c from k), '30000000-0000-4000-8000-000000000030') ? 'tekrar' and (public.kb_pazar()->'meydan'->>'hak')::int = 1,
  'meydan okuma isteği tekrarlanınca hak iki kez düşmüyor');
select pg_temp.ok((public.kb_meydan_oku((select c from k), gen_random_uuid())->>'hak')::int = 0 and public.kb_meydan_oku((select c from k), gen_random_uuid())->>'error' = 'hak',
  'hak bitince meydan okunamıyor');
select pg_temp.ok(public.kb_meydan_oku((select a from k), gen_random_uuid())->>'error' = 'rakip', 'kendine meydan okunamıyor');
reset role;
select pg_temp.ok((select count(*) from kulube.mac where tur = 'meydan' and ev = (select a from k) and durum = 'bekliyor') = 5, 'her meydan okuma bir maç kaydı açıyor (maç 5. adımda oynatılır)');
select pg_temp.saat('2027-01-05 10:00+03');
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
select pg_temp.ok((public.kb_pazar()->'meydan'->>'hak')::int = 3 and (public.kb_meydan_oku((select b from k), gen_random_uuid())->>'cift')::int = 1,
  'ertesi gün 3 hak geliyor, çift sayacı sıfırlanıyor');
reset role;
update kulube.kulup set meydan_hak = 4, meydan_hak_gun = '2027-01-03' where id = (select b from k);
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000b2');
select pg_temp.ok((public.kb_pazar()->'meydan'->>'hak')::int = 5, 'kullanılmayan hak birikiyor, en çok 5');
reset role;
-- sonuç puanı: okuyan 2 güç zayıfken kazanırsa k = 1,25 → +25 puan, +10 Ter
create temp table mm as select min(id) id, (select ter from kulube.kulup where id = (select a from k)) t0 from kulube.mac where tur = 'meydan' and ev = (select a from k);
update kulube.mac set durum = 'bitti', ev_takim = '{"guc":7300}', dep_takim = '{"guc":7500}', sonuc = '{"skor":[2,1],"galip":0}' where id = (select id from mm);
update kulube.kulup set meydan_puan = 0 where id in ((select a from k), (select b from k));
insert into rr values ('ms1', kulube.meydan_sonuc((select id from mm)));
select pg_temp.ok((select (r->>'puan')::int from rr where ad = 'ms1') = 25 and (select meydan_puan from kulube.kulup where id = (select a from k)) = 25
  and (select ter from kulube.kulup where id = (select a from k)) = (select t0 + 10 from mm), 'Meydan galibiyeti: 20 × k (güçsüz kazanınca k > 1) ve 10 Ter');
select pg_temp.ok(kulube.meydan_sonuc((select id from mm)) is null, 'Meydan sonucu iki kez işlenmiyor');
update kulube.mac set durum = 'bitti', ev_takim = '{"guc":7500}', dep_takim = '{"guc":7300}', sonuc = '{"skor":[0,1],"galip":1}'
  where id = (select min(id) from kulube.mac where tur = 'meydan' and ev = (select a from k) and durum = 'bekliyor');
insert into rr values ('ms2', kulube.meydan_sonuc((select max(id) from kulube.mac where tur = 'meydan' and durum = 'bitti')));
select pg_temp.ok((select (r->>'puan')::int from rr where ad = 'ms2') = -13
  and (select meydan_puan from kulube.kulup where id = (select a from k)) = 12 and (select meydan_puan from kulube.kulup where id = (select b from k)) = 5,
  'Meydan yenilgisi: −10 × (2 − k); savunan +5');
-- haftalık: Pazar kademe ödülü bir kez, Pazartesi puan yarıya bir kez
update kulube.kulup set meydan_puan = 190 where id = (select a from k);
update kulube.kulup set meydan_puan = 49 where id = (select b from k);
create temp table mk as select (select ter from kulube.kulup where id = (select a from k)) a0, (select ter from kulube.kulup where id = (select b from k)) b0;
insert into rr values ('ko1', to_jsonb(kulube.meydan_kademe_ode(1)));
insert into rr values ('ko2', to_jsonb(kulube.meydan_kademe_ode(1)));
select pg_temp.ok((select r::int from rr where ad = 'ko1') >= 1 and (select r::int from rr where ad = 'ko2') = 0
  and (select ter from kulube.kulup where id = (select a from k)) = (select a0 + 140 from mk) and (select ter from kulube.kulup where id = (select b from k)) = (select b0 from mk),
  'Meydan kademe ödülü: 190 puan Altın (140 Ter), 49 puan kademesiz; bir kez ödeniyor');
insert into rr values ('y1', to_jsonb(kulube.meydan_yariya(1)));
insert into rr values ('y2', to_jsonb(kulube.meydan_yariya(1)));
select pg_temp.ok((select r::int from rr where ad = 'y1') = 3 and (select r::int from rr where ad = 'y2') = 0 and (select meydan_puan from kulube.kulup where id = (select a from k)) = 95,
  'Meydan puanı haftada bir kez yarıya iniyor');

-- ---------- 11. sponsor hedefleri ----------
select pg_temp.saat('2027-01-11 00:05+03');   -- Pazartesi
create temp table ss as select kulube.sponsor_sec(1) k1;
select pg_temp.ok((select cardinality(k1) = 3 from ss) and (select array_agg(e->>'zorluk' order by e->>'zorluk') from jsonb_array_elements(kulube.ayar() #> '{sponsor,hedefler}') e, ss
  where e->>'kod' = any(ss.k1)) = '{katilim,kolay,orta}' and kulube.sponsor_sec(1) = (select k1 from ss), 'haftada herkese aynı 3 hedef: Kolay, Orta, Katılım birer tane');
select pg_temp.saat('2027-01-18 00:05+03');
select pg_temp.ok(not (kulube.sponsor_sec(1) && (select k1 from ss)), 'aynı hedef iki hafta üst üste gelmiyor');
-- Alfa: gol3 + az_gol + antrenman5; Beta: yenilme + top + meydan4 (sınamak için elle kuruldu)
insert into kulube.sponsor (kulup_id, hafta, hedefler)
select x.kid, '2027-01-18', (select jsonb_agg(e || '{"ilerleme":0,"mac":0,"durum":"suruyor"}'::jsonb) from jsonb_array_elements(kulube.ayar() #> '{sponsor,hedefler}') e where e->>'kod' = any(x.kodlar))
from (values ((select a from k), '{gol3,az_gol,antrenman5}'::text[]), ((select b from k), '{yenilme,top,meydan4}'::text[])) x(kid, kodlar);
create temp table sp as select (select ter from kulube.kulup where id = (select a from k)) a0, (select ter from kulube.kulup where id = (select b from k)) b0,
  (select count(*) from kulube.gelen_kayit where kulup_id = (select a from k)) g0;
insert into rr values ('so1', to_jsonb(kulube.sponsor_olay((select a from k), '{"tur":"lig","at":2,"ye":3,"sahiplik":500}')));
insert into rr values ('so2', to_jsonb(kulube.sponsor_olay((select a from k), '{"tur":"lig","at":3,"ye":2,"sahiplik":480}')));
select pg_temp.ok((select r::int from rr where ad = 'so1') = 0 and (select r::int from rr where ad = 'so2') = 70,
  '"Bir lig maçında en az 3 gol at" 3 gol atılınca tutuyor (70 Ter)');
select pg_temp.ok((select e->>'durum' from kulube.sponsor, jsonb_array_elements(hedefler) e where kulup_id = (select a from k) and hafta = '2027-01-18' and e->>'kod' = 'az_gol') = 'tutmadi',
  '"İki lig maçında en çok 4 gol ye": 5 gol yenince tutmuyor');
select from kulube.sponsor_olay((select a from k), '{"tur":"antrenman"}') a1, kulube.sponsor_olay((select a from k), '{"tur":"antrenman"}') a2,
  kulube.sponsor_olay((select a from k), '{"tur":"antrenman"}') a3, kulube.sponsor_olay((select a from k), '{"tur":"antrenman"}') a4;
insert into rr values ('so3', to_jsonb(kulube.sponsor_olay((select a from k), '{"tur":"antrenman"}')));
insert into rr values ('so4', to_jsonb(kulube.sponsor_olay((select a from k), '{"tur":"antrenman"}')));
select pg_temp.ok((select r::int from rr where ad = 'so3') = 70 and (select r::int from rr where ad = 'so4') = 0
  and (select ter from kulube.kulup where id = (select a from k)) = (select a0 + 140 from sp), '"5 gün antrenman" 5. günde tutuyor; hedef bir kez ödeniyor');
select pg_temp.ok((select count(*) from kulube.gelen_kayit where kulup_id = (select a from k)) = (select g0 + 2 from sp)
  and (select metin from kulube.gelen_kayit where kulup_id = (select a from k) order by id desc limit 1) = '+70 Ter — Sponsor hedefi tamam: Haftada 5 gün antrenman seç'
  and (select tur from kulube.gelen_kayit where kulup_id = (select a from k) order by id desc limit 1) = 'bilgi', 'tutan hedef gelen kutusuna Bilgi olarak düşüyor');
insert into rr values ('so5', to_jsonb(kulube.sponsor_olay((select b from k), '{"tur":"lig","at":1,"ye":1,"sahiplik":580}')));
select pg_temp.ok((select r::int from rr where ad = 'so5') = 140, 'beraberlik "kaybetme" hedefini, %58 topa sahip olma "%57''den fazla" hedefini tutturuyor');
select from kulube.sponsor_olay((select b from k), '{"tur":"meydan_gal"}') a1, kulube.sponsor_olay((select b from k), '{"tur":"meydan_gal"}') a2,
  kulube.sponsor_olay((select b from k), '{"tur":"meydan_gal"}') a3;
insert into rr values ('so6', to_jsonb(kulube.sponsor_olay((select b from k), '{"tur":"meydan_gal"}')));
select pg_temp.ok((select r::int from rr where ad = 'so6') = 70 and (select ter from kulube.kulup where id = (select b from k)) = (select b0 + 210 from sp),
  '"4 Meydan galibiyeti" 4. galibiyette tutuyor; haftada en çok 210 Ter');
-- Meydan sonucu yalnız okuyanın galibiyetini sayar
insert into kulube.mac (team_id, tur, ev, dep, zaman, tohum, mv, durum, ev_takim, dep_takim, sonuc)
  values (1, 'meydan', (select c from k), (select b from k), kulube.simdi(), 'x', 1, 'bitti', '{"guc":7400}', '{"guc":7400}', '{"galip":1}');
select from kulube.meydan_sonuc((select max(id) from kulube.mac)) x;
select pg_temp.ok((select (e->>'ilerleme')::int from kulube.sponsor, jsonb_array_elements(hedefler) e where kulup_id = (select b from k) and hafta = '2027-01-18' and e->>'kod' = 'meydan4') = 4,
  'savunurken kazanılan Meydan maçı sponsor hedefine sayılmıyor');

-- ---------- 12. al-sat: paketin beklenen geri dönüşü fiyatın altında ----------
select pg_temp.ok((select avg(geri) from (select sum(kulube.deger(p, kd) / 2) geri from generate_series(1, 2000) g,
    lateral (select (select h.id from kulube.havuz(1) h where g > 0 order by random() limit 1) p, kulube.kademe_cek() kd from generate_series(1, 3)) x group by g) y) < 350,
  'paketteki kartların hepsi satılsa ortalama geri dönüş 350 Ter''in altında (2.000 paket)');

-- ---------- 13. Ter defteri ve izinler ----------
select pg_temp.ok(not exists (select 1 from kulube.kulup k2 where k2.ter <> coalesce((select sum(miktar) from kulube.ter_hareket h where h.kulup_id = k2.id), 0)),
  'bütün işlemlerden sonra her kulübün Ter''i, Ter hareketlerinin toplamına eşit');
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
do $$ declare f text; n int := 0;
begin
  foreach f in array array['select kulube.ter(1, 1000, ''x'', null, gen_random_uuid())', 'select kulube.vitrin_kur(1)', 'select kulube.artirma_kapat()',
                           'select kulube.meydan_kademe_ode(1)', 'select kulube.sponsor_ilerle(1, ''x'', 1)', 'select kulube.baslangic(1, 1)'] loop
    begin execute f; raise exception 'BAŞARISIZ: % çağrılabildi', f; exception when insufficient_privilege then n := n + 1; end;
  end loop;
  perform pg_temp.ok(n = 6, 'Ter veren ve zamanlanmış işler telefondan çağrılamıyor (6 işlev)');
end $$;
reset role;
set local role anon;
do $$ begin
  begin perform public.kb_paket_ac(gen_random_uuid()); raise exception 'BAŞARISIZ: anon paket açtı';
  exception when insufficient_privilege then perform pg_temp.ok(true, 'giriş yapmamış (anon) ekonomi işlevlerini çağıramıyor'); end;
end $$;
reset role;

rollback;
\echo 'Tamam: Kulübe ekonomi testleri geçti.'
