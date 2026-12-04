-- Kulübe gizli test hazırlığı, 5. gün (takvimde 10 Aralık): hazırlık haftası, ödülsüz Meydan, yönetici test paneli (durum, durdur, sil),
-- Ekranlar'ın Pazar istekleri (kartlarda reyting / mevki / değer, sıradaki vitrin, sahadan kart adaylarında not / gol / asist).
-- Çalıştır: sh tools/kulube-sunucu-test.sh (bayrağı kendi işlemi içinde açar; sonunda her şey geri alınır). Canlıya bağlanmaz.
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
create function pg_temp.kapida(q text) returns text language plpgsql as $$
declare m text; d text;
begin
  execute q;
  return null;
exception when sqlstate 'PGRST' then
  get stacked diagnostics m = message_text, d = pg_exception_detail;
  return m;
end $$;
grant execute on function pg_temp.ok(boolean, text), pg_temp.kim(text), pg_temp.saat(text), pg_temp.kapida(text) to authenticated, anon;
create temp table rr (ad text primary key, r jsonb);
grant all on rr to authenticated;
-- denetim sorguları rol değiştirmeden okuyabilsin (işlem sonunda geri alınır; kb_* işlevleri zaten tanımlayanın yetkisiyle çalışır)
grant usage on schema kulube to authenticated;
grant select on all tables in schema kulube to authenticated;
grant usage on schema private to authenticated;
grant select on public.players, public.matches, private.members to authenticated;
alter role authenticated bypassrls;

-- ---------- veri: a1 yönetici (izin listesinde), b2 üye; 26 oyuncu; bayrak açık ----------
select pg_temp.saat('2026-12-09 10:00+03');   -- Çarşamba
insert into private.members (user_id, role, status, team_id, name) values
  ('00000000-0000-4000-8000-0000000000a1', 'yonetici', 'onayli', 1, 'Yönetici A'),
  ('00000000-0000-4000-8000-0000000000b2', 'uye', 'onayli', 1, 'Üye B');
insert into public.players (name, pos, epos, attrs, team_id)
select 'O' || i, p, null, jsonb_build_object('sut', 60 + i % 15, 'pas', 62 + i % 13, 'def', 61 + i % 14, 'hiz', 63 + i % 12, 'dri', 64, 'fiz', 66,
                                       'ref', 70, 'dal', 69, 'ell', 68, 'ayk', 60, 'poz', 70), 1
from generate_series(1, 26) i,
     lateral (select case when i <= 2 then 'Kaleci' when i <= 13 then 'Defans' when i <= 21 then 'Orta saha' else 'Forvet' end p) x;
update kulube.test set acik = true, izin = array['00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000b2']::uuid[];
create temp table say as select (select count(*) from public.players) oyuncu, (select count(*) from private.members) uye, (select count(*) from public.matches) mac;
grant select on say to authenticated;

set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
insert into rr values ('a_kur', public.kb_kulup_ac('Alfa'));
select pg_temp.ok((select (r->>'baslangic')::int from rr where ad = 'a_kur') = 0, 'sezon yokken kulüp kurulunca başlangıç kartı yok');

-- ---------- 1. sezon iptali: hazırlıkta verilen kartlar ve kadro temizlenir ----------
insert into rr values ('s0', public.kb_sezon_ac('2026-12-14'));
select pg_temp.ok((select (r->>'ok')::boolean from rr where ad = 's0'), 'sezon açıldı (kurulum, 14 Aralık)');
select pg_temp.ok((select count(*) from kulube.kart c join kulube.kulup k on k.id = c.kulup_id where k.ad = 'Alfa' and c.kaynak = 'baslangic') = 9,
  'hazırlık haftası: sezon açılınca var olan kulübe başlangıç paketi hemen (9 kart)');
insert into rr values ('kd0', public.kb_kadro((select array_agg(c.id order by c.id) from kulube.kart c join kulube.kulup k on k.id = c.kulup_id where k.ad = 'Alfa' and c.player_id in
  (select id from public.players p where p.pos = 'Kaleci' or p.name in ('O3','O4','O14','O15','O22','O23')) limit 7), '{}', null));
select pg_temp.ok((select (r->>'ok')::boolean from rr where ad = 'kd0'), 'hazırlık haftasında kadro kaydediliyor: ' || (select r::text from rr where ad = 'kd0'));
select pg_temp.ok((public.kb_sezon_iptal()->>'ok')::boolean, 'sezon iptal');
select pg_temp.ok((select count(*) from kulube.kart c join kulube.kulup k on k.id = c.kulup_id where k.ad = 'Alfa') = 0
  and (select cardinality(d.sahada) from kulube.kadro d join kulube.kulup k on k.id = d.kulup_id where k.ad = 'Alfa') = 0,
  'iptalde hazırlık kartları silinir, kadro boşalır');

-- ---------- 2. hazırlık haftası ----------
insert into rr values ('s1', public.kb_test_sezon('2026-12-14', false));
select pg_temp.ok((select (r->>'ok')::boolean from rr where ad = 's1'), 'test sezonu açıldı (normal takvim, 14 Aralık)');
select pg_temp.ok((public.kb_test_bot(12)->>'ok')::boolean, '12 bot');
reset role;
create temp table k as select (select id from kulube.kulup where ad = 'Alfa') a, (select id from kulube.sezon where team_id = 1 and durum = 'kurulum') s;
grant select on k to authenticated;
select pg_temp.ok((select count(*) from kulube.kulup x where x.bot and (select count(*) from kulube.kart c where c.kulup_id = x.id and c.sezon_id = (select s from k)) = 9) = 12,
  'hazırlıkta eklenen botlar da başlangıç paketini hemen alıyor');
select from kulube.ter((select a from k), 3000, 'deneme', null, gen_random_uuid());
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000b2');
insert into rr values ('b_kur', public.kb_kulup_ac('Beta'));
select pg_temp.ok((select (r->>'baslangic')::int from rr where ad = 'b_kur') = 9, 'hazırlıkta kurulan kulüp başlangıç paketini hemen alıyor (9)');
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
insert into rr values ('kd1', public.kb_kadro((select array_agg(x order by x) from (select c.id x from kulube.kart c where c.kulup_id = (select a from k) order by c.id limit 7) z), '{}', null));
select pg_temp.ok((select (r->>'ok')::boolean from rr where ad = 'kd1'), 'hazırlıkta kadro ve plan açık');
select pg_temp.ok(public.kb_paket_ac(gen_random_uuid())->>'error' = 'hazirlik', 'hazırlıkta paket kapalı');
select pg_temp.ok(public.kb_tesis('std', gen_random_uuid())->>'error' = 'hazirlik', 'hazırlıkta tesis kapalı');
select pg_temp.ok(public.kb_antrenman('sut')->>'error' = 'hazirlik', 'hazırlıkta antrenman kapalı');
select pg_temp.ok(public.kb_sat((select min(id) from kulube.kart where kulup_id = (select a from k)), gen_random_uuid())->>'error' = 'hazirlik', 'hazırlıkta satış kapalı');
select pg_temp.ok(public.kb_vitrin_al((select id from public.players order by name limit 1), gen_random_uuid())->>'error' = 'hazirlik', 'hazırlıkta vitrin kapalı');
select pg_temp.ok(public.kb_teklif(1, 500, gen_random_uuid())->>'error' = 'hazirlik', 'hazırlıkta açık artırma kapalı');
select pg_temp.ok((public.kb_pazar()->>'vitrin_sonraki')::timestamptz = '2026-12-15 12:00+03', 'hazırlıkta sıradaki vitrin: 1. haftanın kart günü');

-- hazırlık Meydan'ı ödülsüz
insert into rr values ('m1', public.kb_meydan_oku((select id from kulube.kulup where ad = 'Beta'), gen_random_uuid(), false));
select pg_temp.ok((select (r->>'ok')::boolean from rr where ad = 'm1'), 'hazırlıkta Meydan açık: ' || (select r::text from rr where ad = 'm1'));
reset role;
create temp table once as select (select ter from kulube.kulup where id = (select a from k)) ter, (select meydan_puan from kulube.kulup where id = (select a from k)) puan,
  (select meydan_puan from kulube.kulup where ad = 'Beta') bpuan;
update kulube.mac set durum = 'bitti', sonuc = '{"galip":0}', bitis = kulube.simdi() where id = (select (r->>'mac')::bigint from rr where ad = 'm1');
select kulube.meydan_sonuc((select (r->>'mac')::bigint from rr where ad = 'm1'));
select pg_temp.ok((select ter from kulube.kulup where id = (select a from k)) = (select ter from once)
  and (select meydan_puan from kulube.kulup where id = (select a from k)) = (select puan from once)
  and (select meydan_puan from kulube.kulup where ad = 'Beta') = (select bpuan from once)
  and not exists (select 1 from kulube.ter_hareket where neden = 'meydan'),
  'hazırlık Meydan''ı ödülsüz: puan, Ter yok; savunana da puan yok');
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
select pg_temp.ok((select r->'meydan_ozet' from (select public.kb_mac((select (r->>'mac')::bigint from rr where ad = 'm1'), 0) r) z)
  @> '{"odulsuz":true,"puan":0,"ter":0,"galip":true}', 'Meydan özeti: odulsuz true, sıfır puan ve Ter');

-- ---------- 3. sezon başlar: hazırlıktaki kadro korunur ----------
reset role;
select pg_temp.saat('2026-12-14 00:05+03');
select pg_temp.ok(kulube.sezon_baslat((select s from k)), 'sezon başladı (14 menajer)');
select pg_temp.ok((select d.sahada from kulube.kadro d where d.kulup_id = (select a from k))
  = (select array_agg(x order by x) from (select c.id x from kulube.kart c where c.kulup_id = (select a from k) order by c.id limit 7) z),
  'hazırlıkta kurulan kadro sezon başında bozulmadı');
select pg_temp.ok((select count(*) from kulube.kart where kulup_id = (select a from k) and kaynak = 'baslangic') = 9, 'başlangıç kartları aynı (9; yeniden verilmedi)');

-- sezonda Meydan ödüllü, sezon dolu kulübün Meydan'ı ödülsüz
delete from kulube.sezon_kulup where sezon_id = (select s from k) and kulup_id = (select id from kulube.kulup where ad = 'Beta');   -- Beta sezon dolu sayılır
select pg_temp.ok(kulube.disarida((select id from kulube.kulup where ad = 'Beta')), 'Beta sezon dolu (deneme)');
create temp table mm as select id, ev from kulube.mac where false;
insert into kulube.mac (team_id, tur, ev, dep, zaman, tohum, mv, durum, sonuc, bitis)
  select 1, 'meydan', x.ev, x.dep, kulube.simdi(), 1, 1, 'bitti', '{"galip":0}', kulube.simdi()
  from (values ((select a from k), (select id from kulube.kulup where ad = 'Beta' )), ((select id from kulube.kulup where ad = 'Beta'), (select a from k))) x(ev, dep);
insert into mm select id, ev from kulube.mac where tur = 'meydan' and not meydan_islendi;
select kulube.meydan_sonuc(id) from mm order by id;
select pg_temp.ok((select meydan_ozet->>'odulsuz' from kulube.mac where id = (select min(id) from mm)) = 'false'
  and (select (meydan_ozet->>'ter')::int from kulube.mac where id = (select min(id) from mm)) > 0, 'sezondaki kulübün Meydan''ı ödüllü');
select pg_temp.ok((select meydan_ozet @> '{"odulsuz":true,"puan":0,"ter":0}' from kulube.mac where id = (select max(id) from mm)), 'sezon dolu kulübün Meydan''ı ödülsüz');
insert into kulube.sezon_kulup (sezon_id, kulup_id) values ((select s from k), (select id from kulube.kulup where ad = 'Beta'));

-- ---------- 4. Ekranlar istekleri: Pazar kartları, sıradaki vitrin, sahadan kart adayları ----------
select pg_temp.saat('2026-12-15 13:00+03');
select kulube.vitrin_kur((select s from k));
select kulube.artirma_ac((select s from k), (select id from public.players where name = 'O25'), kulube.simdi() - interval '1 hour', kulube.simdi() + interval '8 hours');
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
insert into rr values ('pz', public.kb_pazar());
select pg_temp.ok((select bool_and(e ? 'reyting' and e ? 'mevki' and e ? 'deger' and e ? 'fiyat' and (e->>'reyting')::int > 1000) from rr, jsonb_array_elements(r #> '{vitrin,kartlar}') e where ad = 'pz')
  and (select jsonb_array_length(r #> '{vitrin,kartlar}') from rr where ad = 'pz') = 3, 'vitrin kartlarında reyting, mevki, değer (ve fiyat)');
select pg_temp.ok((select r #> '{artirma,kart}' ? 'reyting' and r #> '{artirma,kart}' ? 'mevki' and r #> '{artirma,kart}' ? 'deger' and (r #>> '{artirma,kart,kademe}')::int = 3 from rr where ad = 'pz'),
  'açık artırma kartında reyting, mevki, değer');
select pg_temp.ok((select (r->>'vitrin_sonraki')::timestamptz = '2026-12-22 12:00+03' from rr where ad = 'pz'), 'kart gününden sonra sıradaki vitrin: gelecek haftanın kart günü');
insert into rr values ('pk', public.kb_paket_ac(gen_random_uuid()));
select pg_temp.ok((select bool_and(e ? 'reyting' and e ? 'mevki' and e ? 'deger' and e ? 'sonuc') from rr, jsonb_array_elements(r->'kartlar') e where ad = 'pk'),
  'paketten çıkan kartlarda reyting, mevki, değer: ' || (select left(r::text, 200) from rr where ad = 'pk'));
reset role;
insert into public.matches (id, date, state, kind, stats, notes, motm, finished_at, team_id)
  select '11111111-1111-4111-8111-111111111111', '2026-12-14', 'bitti', 'ic',
         jsonb_build_object((select id from public.players where name = 'O22'), '{"g":2,"a":1}'::jsonb),
         jsonb_build_object((select id from public.players where name = 'O22'), '{"n":8.4}'::jsonb, (select id from public.players where name = 'O5'), '{"n":7.1}'::jsonb),
         (select id from public.players where name = 'O22'), '2026-12-14 23:00+03', 1;
insert into kulube.saha_secim (kulup_id, match_id, sezon_id, adaylar, durum, zaman)
  values ((select a from k), '11111111-1111-4111-8111-111111111111', (select s from k),
          array[(select id from public.players where name = 'O22'), (select id from public.players where name = 'O5')], 'bekliyor', kulube.simdi());
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
insert into rr values ('sh', public.kb_saha());
select pg_temp.ok((select r #> '{secimler,0,adaylar,0}' @> '{"not":8.4,"gol":2,"asist":1,"mac_adami":true}' and r #> '{secimler,0,adaylar,1}' @> '{"not":7.1,"gol":0,"asist":0}' from rr where ad = 'sh'),
  'sahadan kart adaylarında maç notu, gol, asist');
reset role;
insert into kulube.eski_mac (sezon_id, hafta, kaynak, olay, zaman) values ((select s from k), 2, '11111111-1111-4111-8111-111111111111', md5('olay')::uuid, kulube.simdi());
insert into kulube.saha_secim (kulup_id, match_id, sezon_id, adaylar, durum, zaman)
  values ((select a from k), md5('olay')::uuid, (select s from k), array[(select id from public.players where name = 'O22')], 'bekliyor', kulube.simdi() + interval '1 minute');
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
select pg_temp.ok((select r #> '{secimler,1,adaylar,0}' @> '{"not":8.4,"gol":2}' from (select public.kb_saha() r) z), 'eski maçla açılan seçimde not ve gol kaynak maçtan');

-- ---------- 4b. 6. gün: reyting birimi, kademe kapanışı, günlük Meydan özetinde son maç, grup tablosu ----------
select pg_temp.ok((select (r #>> '{secimler,0,adaylar,0,reyting}')::int > 1000 from (select public.kb_saha() r) z), 'sahadan kart adayında reyting ×100 (Kartlarım ve Pazar ile aynı birim)');
select pg_temp.ok((public.kb_meydan_rakipler()->>'kademe_kapanis')::timestamptz = '2026-12-20 21:00+03'
  and (public.kb_pazar() #>> '{meydan,kademe_kapanis}')::timestamptz = '2026-12-20 21:00+03', 'kademenin kapanış anı: bu haftanın Pazar 21.00''ı');
reset role;
select pg_temp.ok(kulube.kademe_kapanis((select id from kulube.kulup where ad = 'Beta')) is not null
  and (select kulube.kademe_kapanis(x.id) from kulube.kulup x where x.ad = 'Alfa') = '2026-12-20 21:00+03', 'kademe kapanışı sezondaki kulübe');
select kulube.meydan_gun((select a from k), true, 4242);
select kulube.meydan_gun((select a from k), false);
select pg_temp.ok((select veri @> '{"n":2,"g":1,"son_mac":4242}' from kulube.gelen_kayit where kulup_id = (select a from k) and anahtar like 'meydan_gun:%' order by id desc limit 1),
  'günlük Meydan özetinde son maçın kimliği (son_mac)');
select pg_temp.ok((select count(*) from kulube.grup_tablo((select s from k))) = (select count(*) from kulube.kupa_grup where sezon_id = (select s from k))
  and (select bool_and(o = 0 and g = 0) from kulube.grup_tablo((select s from k)))
  and (select bool_and(ana_kupa = (derece <= 2)) from kulube.grup_tablo((select s from k)) where not sistem),
  'grup tablosu: her kulüp bir satır; 4 grupta ilk iki ana kupaya (sunucunun derecesi)');
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
select pg_temp.ok((select bool_and(e ? 'derece' and e ? 'o' and e ? 'ana_kupa' and e ? 'ikinci_sira') from jsonb_array_elements(public.kb_tablo()->'gruplar') e),
  'kb_tablo grup satırlarında derece, oynanan, ana kupa ve ikinciler sırası');

-- ---------- 5. test paneli: durum ----------
select pg_temp.kim('00000000-0000-4000-8000-0000000000b2');
select pg_temp.ok(pg_temp.kapida('select public.kb_test_durum()') ~ 'Bulunamadı', 'listedeki üye (yönetici değil) test durumunu göremiyor (nötr)');
select pg_temp.ok(pg_temp.kapida('select public.kb_test_durdur()') ~ 'Bulunamadı' and pg_temp.kapida($q$select public.kb_test_sil('Kulübe test verisini sil')$q$) ~ 'Bulunamadı',
  'üye durduramıyor, silemiyor (nötr)');
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
insert into rr values ('td', public.kb_test_durum());
select pg_temp.ok((select r @> '{"ok":true,"acik":true,"bot":12,"izin_sayi":2,"hizli":false,"hata":0}' and r @> '{"profil":{"cok":4,"orta":4,"az":4}}'
  and r #>> '{sezon,durum}' = 'suruyor' and r->'izin' @> '[{"ad":"Yönetici A"}]' from rr where ad = 'td'), 'test durumu: ' || (select r::text from rr where ad = 'td'));
select pg_temp.ok(public.kb_test_sil('Kulübe test verisini sil')->>'error' = 'sezon_suruyor', 'sezon sürerken silme yok (önce durdur)');

-- ---------- 6. durdur ----------
select pg_temp.ok((public.kb_teklif((select id from kulube.artirma where durum = 'acik'), 400, gen_random_uuid())->>'ok')::boolean, 'açık artırmaya teklif (400)');
reset role;
insert into kulube.kart (kulup_id, sezon_id, player_id, kademe, kaynak, alinma) values ((select a from k), (select s from k), (select id from public.players where name = 'O9'), 3, 'hafta', kulube.simdi());
create temp table once2 as select (select count(*) from kulube.mac where sezon_id = (select s from k) and tur in ('lig','kupa') and durum <> 'bitti') acik_mac;
select pg_temp.ok((select acik_mac from once2) > 0, 'oynanmamış lig ve kupa maçları var');
grant select on once2 to authenticated;
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
insert into rr values ('dr', public.kb_test_durdur());
select pg_temp.ok((select (r->>'ok')::boolean and (r->>'silinen_mac')::int = (select acik_mac from once2) from rr where ad = 'dr'), 'test sezonu durduruldu: ' || (select r::text from rr where ad = 'dr'));
reset role;
select pg_temp.ok((select durum = 'bitti' and durduruldu from kulube.sezon where id = (select s from k)), 'sezon bitti, durduruldu işaretli');
select pg_temp.ok(not exists (select 1 from kulube.mac where sezon_id = (select s from k) and tur in ('lig','kupa') and durum <> 'bitti'), 'oynanmamış maç kalmadı');
select pg_temp.ok(exists (select 1 from kulube.ter_hareket where kulup_id = (select a from k) and neden = 'artirma_iade' and miktar = 400), 'açık artırma teklifi iade edildi');
select pg_temp.ok((select ter from kulube.kulup where id = (select a from k)) = 0
  and not exists (select 1 from kulube.kulup x where x.ter <> (select coalesce(sum(miktar), 0) from kulube.ter_hareket h where h.kulup_id = x.id)),
  'Ter sıfırlandı; defter tutarlı');
select pg_temp.ok(not exists (select 1 from kulube.kart where sezon_id = (select s from k) and kademe = 3) and not exists (select 1 from kulube.muze), 'Haftanın oyuncusu kartı kalktı; müzeye bir şey girmedi (ödülsüz)');
select pg_temp.ok(not exists (select 1 from kulube.kulup where indirim > 0), 'lig ödülü (tesis indirimi) yok');
select pg_temp.ok(exists (select 1 from kulube.gelen_kayit g where g.kulup_id = (select a from k) and g.veri->>'tur' = 'test_durdu')
  and not exists (select 1 from kulube.gelen_kayit g join kulube.kulup x on x.id = g.kulup_id where x.bot and g.veri->>'tur' = 'test_durdu'), 'gelen kutusunda bilgi (botlara değil)');
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
select pg_temp.ok(public.kb_test_durdur()->>'error' = 'yok', 'süren sezon yokken durdur "yok"');

-- ---------- 7. açılış silmesi ----------
select pg_temp.ok(public.kb_test_sil('sil')->>'error' = 'onay', 'onay metni yanlışsa silmez');
reset role;
create temp table once3 as select (select count(*) from kulube.kulup) kulup, (select count(*) from kulube.kart) kart, (select count(*) from kulube.ter_hareket) ter,
  (select count(*) from kulube.mac) mac;
grant select on once3 to authenticated;
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
insert into rr values ('sil1', public.kb_test_sil('Kulübe test verisini sil'));
reset role;
select pg_temp.ok((select (r->>'ok')::boolean from rr where ad = 'sil1'), 'açılış silmesi: ' || (select r::text from rr where ad = 'sil1'));
create temp table bos as select c.relname, (xpath('//n/text()', query_to_xml(format('select count(*) n from kulube.%I', c.relname), false, false, '')))[1]::text::int n
  from pg_class c where c.relnamespace = 'kulube'::regnamespace and c.relkind = 'r';
select pg_temp.ok((select bool_and(n = 0) from bos where relname not in ('test', 'duyuru')) and (select n from bos where relname = 'test') = 1
  and coalesce((select n from bos where relname = 'duyuru'), 1) = 1,
  'Kulübe tabloları boş (' || (select count(*) from bos) || ' tablo; test kaydı ve açılış duyurusu kaydı kaldı)');
select pg_temp.ok(not (select acik from kulube.test), 'bayrak kapandı');
select pg_temp.ok((select oyuncu = (select count(*) from public.players) and uye = (select count(*) from private.members) and mac + 1 = (select count(*) from public.matches) from say),   -- testin eklediği bir iç maç
  'Yelek tablolarına dokunulmadı');
select pg_temp.ok(
  (select count(*) from pg_namespace where nspname = (select r->>'yedek' from rr where ad = 'sil1')) = 1
  and (xpath('//n/text()', query_to_xml(format('select count(*) n from %I.kulup', (select r->>'yedek' from rr where ad = 'sil1')), false, false, '')))[1]::text::int = (select kulup from once3)
  and (xpath('//n/text()', query_to_xml(format('select count(*) n from %I.kart', (select r->>'yedek' from rr where ad = 'sil1')), false, false, '')))[1]::text::int = (select kart from once3)
  and (xpath('//n/text()', query_to_xml(format('select count(*) n from %I.ter_hareket', (select r->>'yedek' from rr where ad = 'sil1')), false, false, '')))[1]::text::int = (select ter from once3),
  'yedek şemasında kulüp, kart ve Ter defteri tam');
select pg_temp.ok(not has_schema_privilege('authenticated', (select r->>'yedek' from rr where ad = 'sil1'), 'usage'), 'yedek şeması telefona kapalı');
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000b2');
select pg_temp.ok((public.kb_kapi()->>'ok')::boolean and public.kb_ben()->'kulup' = 'null'::jsonb, 'bayrak kapalı: herkes giriyor, kulüp yok');
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
select pg_temp.ok(public.kb_test_sil('Kulübe test verisini sil')->>'error' = 'test_kapali' and public.kb_test_durum()->>'error' = 'test_kapali',
  'bayrak kapalıyken silme ve test durumu yok (panel görünmez)');
-- ikinci prova: bayrak yeniden açılır, bir kulüp kurulur, yine silinir
reset role;
update kulube.test set acik = true;
select pg_temp.saat('2026-12-15 13:05+03');
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
select public.kb_kulup_ac('Alfa 2');
insert into rr values ('sil2', public.kb_test_sil('Kulübe test verisini sil'));
reset role;
select pg_temp.ok((select (r->>'ok')::boolean from rr where ad = 'sil2') and not exists (select 1 from kulube.kulup)
  and (select count(*) from pg_namespace where nspname like 'kulube\_yedek\_%') = 2, 'ikinci silme provası: boş, iki yedek şeması');

-- ---------- 8. 30 gün sonra yedekler silinir ----------
select pg_temp.saat('2027-01-10 12:00+03');
select pg_temp.ok(kulube.yedek_temizle() = 0, '26 gün sonra yedekler duruyor');
select pg_temp.saat('2027-01-15 12:00+03');
select pg_temp.ok(kulube.yedek_temizle() = 2, '30 günden eski iki yedek şeması silindi');
select pg_temp.ok(not exists (select 1 from pg_namespace where nspname like 'kulube\_yedek\_%'), 'yedek şeması kalmadı');

rollback;
\echo 'Tamam: Kulübe hazırlık haftası, test paneli ve Pazar istekleri testleri geçti.'
