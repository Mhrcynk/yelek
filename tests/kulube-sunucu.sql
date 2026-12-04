-- Kulübe sunucu testleri (2. adım: tablolar ve okuma kuralları). Canlıya bağlanmaz.
-- Çalıştır: sh tools/kulube-sunucu-test.sh   (yerel Postgres: ortam taklidi + göç + bu dosya; her şey geri alınır)
\set ON_ERROR_STOP 1
\set QUIET 1
\pset tuples_only on
\pset format unaligned
\set ornek `cat tests/kulube-reyting-ornek.json`
begin;

create function pg_temp.ok(c boolean, m text) returns void language plpgsql as $$
begin if c is not true then raise exception 'BAŞARISIZ: %', m; end if; raise notice 'tamam  %', m; end $$;
-- kim olarak çağrılıyor: kullanıcı (sub) ve takım başlığı (x-team)
create function pg_temp.kim(u text, t int default 1) returns void language sql as $$
  select set_config('request.jwt.claims', case when u is null then '' else json_build_object('sub', u)::text end, true),
         set_config('request.headers', json_build_object('x-team', t::text)::text, true) $$;
grant execute on function pg_temp.ok(boolean, text), pg_temp.kim(text, int) to authenticated, anon;

-- ---------- veri (yönetici olarak) ----------
-- u1, u2, u5: 1. takımın onaylı üyeleri; u3: reddedilmiş; u4: 2. takımın onaylı üyesi
insert into private.members (user_id, role, status, team_id) values
  ('00000000-0000-4000-8000-000000000001', 'uye', 'onayli', 1),
  ('00000000-0000-4000-8000-000000000002', 'uye', 'onayli', 1),
  ('00000000-0000-4000-8000-000000000003', 'uye', 'reddedildi', 1),
  ('00000000-0000-4000-8000-000000000004', 'uye', 'onayli', 2),
  ('00000000-0000-4000-8000-000000000005', 'yonetici', 'onayli', 1);
insert into public.players (id, name, pos, epos, attrs, team_id) values
  ('10000000-0000-4000-8000-000000000001', 'K', 'Kaleci', 'KL', '{"dal":70,"ref":72,"ell":68,"ayk":60,"poz":70,"hiz":55,"hiz_acc":55,"hiz_cab":57}', 1),
  ('10000000-0000-4000-8000-000000000002', 'D', 'Defans', 'STP', '{"def":75,"def_kes":76,"def_bil":74,"def_mud":75,"pas":65,"hiz":66,"sut":55,"fiz":72,"dri":60}', 1),
  ('10000000-0000-4000-8000-000000000003', 'O', 'Orta saha', 'MO', '{"pas":78,"dri":72,"hiz":70,"sut":66,"def":62,"fiz":68}', 1),
  ('10000000-0000-4000-8000-000000000004', 'F', 'Forvet', 'SNT', '{"sut":80,"sut_bit":82,"hiz":77,"pas":68,"dri":74,"fiz":70,"def":45}', 1);

-- ---------- 1. reyting = uygulamadaki baseOf × 100 ----------
select pg_temp.ok(count(*) = 0, 'kart reytingi uygulamadaki hesapla aynı (' || (select count(*) from jsonb_array_elements(:'ornek'::jsonb)) || ' örnek)')
from jsonb_array_elements(:'ornek'::jsonb) o
where kulube.reyting(o->'attrs', o->>'pos', o->>'epos') <> (o->>'beklenen')::int;

-- ---------- 2. telefon tablolara ve iç işlevlere dokunamaz ----------
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-000000000001');
do $$ declare t text; n int := 0;
begin
  foreach t in array array['kulup','kart','kadro','mac','ter_hareket','gelen','sezon','fikstur','vitrin','artirma','teklif','meydan_cift','muze','manset','paket','vitrin_alim'] loop
    begin execute format('select count(*) from kulube.%I', t); raise exception 'BAŞARISIZ: kulube.% okunabildi', t;
    exception when insufficient_privilege then n := n + 1; end;
  end loop;
  perform pg_temp.ok(n = 16, 'authenticated hiçbir Kulübe tablosunu okuyamıyor (16 tablo)');
  begin perform kulube.motor_kart(1); raise exception 'BAŞARISIZ: iç işlev çağrılabildi';
  exception when insufficient_privilege then perform pg_temp.ok(true, 'iç işlevler (kulube.*) telefondan çağrılamıyor'); end;
end $$;
reset role;
set local role anon;
do $$ begin
  begin perform public.kb_ben(); raise exception 'BAŞARISIZ: anon kb_ben çağırdı';
  exception when insufficient_privilege then perform pg_temp.ok(true, 'giriş yapmamış (anon) kb_* çağıramıyor'); end;
end $$;
reset role;

-- ---------- 3. kulüp açma: yalnız onaylı üye, takım başına tek kulüp ----------
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-000000000003');
select pg_temp.ok(public.kb_kulup_ac('Reddedilen')->>'error' = 'auth', 'onaylı olmayan üye kulüp açamıyor');
select pg_temp.kim(null);
select pg_temp.ok(public.kb_kulup_ac('Kimsesiz')->>'error' = 'auth', 'girişsiz kulüp açılamıyor');
select pg_temp.kim('00000000-0000-4000-8000-000000000001');
select pg_temp.ok((public.kb_ben()->'kulup') = 'null'::jsonb, 'kulübü olmayan üye için kb_ben boş kulüp döner');
select pg_temp.ok((public.kb_kulup_ac('<b>Kartal</b>')->>'ok')::boolean, 'onaylı üye kulüp açıyor');
select pg_temp.ok(public.kb_kulup_ac('İkinci')->>'error' = 'var', 'aynı takımda ikinci kulüp açılamıyor');
select pg_temp.ok(public.kb_ben()->'kulup'->>'ad' = 'bKartal/b', 'kulüp adından işaretler temizleniyor');
select pg_temp.ok(public.kb_kulup_ac('x')->>'error' is not null, 'çok kısa ad reddediliyor');
select pg_temp.kim('00000000-0000-4000-8000-000000000002');
select pg_temp.ok((public.kb_kulup_ac('Şahin')->>'ok')::boolean, 'ikinci menajer kulüp açıyor');
select pg_temp.kim('00000000-0000-4000-8000-000000000004', 2);
select pg_temp.ok((public.kb_kulup_ac('Öteki')->>'ok')::boolean, '2. takımın üyesi kendi takımında kulüp açıyor');
select pg_temp.kim('00000000-0000-4000-8000-000000000004', 1);
select pg_temp.ok(public.kb_ben()->>'error' = 'auth', '2. takımın üyesi 1. takımın Kulübe''sine giremiyor');
reset role;

-- ---------- veri: sezon, kartlar, kadro, Ter, son plan (yönetici olarak) ----------
create temp table k as select (select id from kulube.kulup where ad = 'bKartal/b') a, (select id from kulube.kulup where ad = 'Şahin') b,
  (select id from kulube.kulup where ad = 'Öteki') c;
grant select on k to authenticated;
insert into kulube.sezon (team_id, no, baslangic, durum) values (1, 1, '2026-12-07', 'suruyor');
insert into kulube.kart (kulup_id, sezon_id, player_id, kademe, kaynak)
  select x.id, s.id, p.id, 0, 'baslangic' from (select a id from k union all select b from k) x, kulube.sezon s, public.players p where s.team_id = 1;
update kulube.kulup set ter = 1234, meydan_hak = 2, kondisyon = '{"1":8000}', son_plan = '{"dizilis":"3-2-1","tarz":"kontra"}',
  son_ilk7 = '[{"player_id":"10000000-0000-4000-8000-000000000001","mevki":"K","kademe":0}]', son_guc = 7250 where id = (select a from k);
update kulube.kulup set ter = 99 where id = (select b from k);
update kulube.kadro set plan = '{"dizilis":"1-2-3","tarz":"baski","tempo":"yuksek","talimatlar":[]}' where kulup_id = (select a from k);

-- ---------- 4. başka kulüp: görülmesi gereken kadar ----------
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-000000000002');
select pg_temp.ok((public.kb_ben()->'kulup'->>'ter')::int = 99, 'menajer kendi Ter''ini görüyor');
select pg_temp.ok(jsonb_array_length(public.kb_ben()->'kartlar') = 4, 'menajer kendi kartlarını görüyor');
select pg_temp.ok(not (public.kb_ben()->'kulup' ? 'user_id'), 'kb_ben kullanıcı kimliğini döndürmüyor');
select pg_temp.ok(
  not ((public.kb_kulup((select a from k))->'kulup') ?| array['ter','kadro','plan','kartlar','kondisyon','meydan_hak','meydan_puan','gelen','user_id','indirim','son_guc']),
  'başka kulübün Ter''i, kayıtlı planı, kartları, kondisyonu ve gelen kutusu okunamıyor');
select pg_temp.ok(public.kb_kulup((select a from k))->'kulup'->'son_plan' = '{"dizilis":"3-2-1","tarz":"kontra"}', 'rakibin son maçtaki planı okunuyor');
select pg_temp.ok(jsonb_array_length(public.kb_kulup((select a from k))->'kulup'->'son_ilk7') = 1
  and not (public.kb_kulup((select a from k))->'kulup' ? 'son_guc'), 'rakibin son maçtaki ilk 7''si okunuyor; takım gücü okunmuyor (Arayüz kararı 13)');
select pg_temp.ok(public.kb_kulup((select c from k))->>'error' = 'yok', 'başka takımın kulübü okunamıyor');
reset role;

-- ---------- 5. motor kartı ----------
select pg_temp.ok((select count(*) from kulube.kart c where kulube.motor_kart(c.id)->>'mevki' = case
    (select pos from public.players p where p.id = c.player_id) when 'Kaleci' then 'K' when 'Defans' then 'D' when 'Orta saha' then 'O' else 'F' end) = 8,
  'motor kartının mevkisi oyuncunun mevkisi');
select pg_temp.ok((select (kulube.motor_kart(c.id)->>'kalecilik')::int = (kulube.motor_kart(c.id)->>'reyting')::int from kulube.kart c
  where c.player_id = '10000000-0000-4000-8000-000000000001' limit 1), 'kalecinin kaleciliği reytingi');
select pg_temp.ok((select (kulube.motor_kart(c.id)->>'sut')::int = 8066 from kulube.kart c
  where c.player_id = '10000000-0000-4000-8000-000000000004' limit 1), 'forvetin şutu alt özelliklerin ortalaması (82, 80, 80 → 80,66)');

-- ---------- 6. kurallar tabloda da ----------
do $$ begin
  begin insert into kulube.kart (kulup_id, sezon_id, player_id, kademe, kaynak)
    select (select a from k), id, '10000000-0000-4000-8000-000000000002', 1, 'paket' from kulube.sezon where team_id = 1;
    raise exception 'BAŞARISIZ: aynı oyuncudan ikinci kart';
  exception when unique_violation then perform pg_temp.ok(true, 'bir sezonda aynı oyuncudan ikinci normal kart olmuyor'); end;
  insert into kulube.kart (kulup_id, sezon_id, player_id, kademe, kaynak, bitis)
    select (select a from k), id, '10000000-0000-4000-8000-000000000002', 3, 'hafta', now() + interval '14 days' from kulube.sezon where team_id = 1;
  perform pg_temp.ok(true, 'Haftanın oyuncusu kartı normal kartın yanında durabiliyor');
  begin update kulube.kulup set ter = -1 where id = (select a from k); raise exception 'BAŞARISIZ: eksi Ter';
  exception when check_violation then perform pg_temp.ok(true, 'Ter eksiye düşemiyor'); end;
  insert into kulube.ter_hareket (kulup_id, miktar, neden, istek) values ((select a from k), 50, 'deneme', '20000000-0000-4000-8000-000000000001');
  begin insert into kulube.ter_hareket (kulup_id, miktar, neden, istek) values ((select a from k), 50, 'deneme', '20000000-0000-4000-8000-000000000001');
    raise exception 'BAŞARISIZ: aynı istek iki kez';
  exception when unique_violation then perform pg_temp.ok(true, 'aynı istek iki kez Ter hareketi yazamıyor'); end;
  begin insert into kulube.meydan_cift (gun, a, b, n) values (current_date, least((select a from k), (select b from k)), greatest((select a from k), (select b from k)), 4);
    raise exception 'BAŞARISIZ: 4. meydan okuma';
  exception when check_violation then perform pg_temp.ok(true, 'aynı çift için günde 4. meydan okuma tabloya giremiyor'); end;
  begin insert into kulube.vitrin_alim (kulup_id, sezon_id, hafta, player_id, kademe, fiyat) values ((select a from k), 1, 1, gen_random_uuid(), 1, 300), ((select a from k), 1, 1, gen_random_uuid(), 2, 900);
    raise exception 'BAŞARISIZ: haftada 2 vitrin';
  exception when unique_violation then perform pg_temp.ok(true, 'vitrinden haftada ikinci kart alınamıyor'); end;
  begin insert into kulube.kadro (kulup_id, sahada) values ((select b from k) + 1000, '{1,2,3,4,5,6,7,8}');
    raise exception 'BAŞARISIZ: 8 kişilik kadro';
  exception when check_violation or foreign_key_violation then perform pg_temp.ok(true, 'sahada 7''den fazla oyuncu olamıyor'); end;
end $$;

-- ---------- 7. maç: tohum ve girdiler ----------
insert into kulube.mac (team_id, sezon_id, tur, ev, dep, zaman, tohum, mv, ev_takim, dep_takim, girdiler, bolum, durum)
select 1, s.id, 'lig', k.a, k.b, now(), 'GIZLI-TOHUM', 1, '{"plan":{"tarz":"pas"}}', '{"plan":{"tarz":"baski"}}',
  '[{"b":2,"taraf":0,"tur":"ayar","ayar":"tarz","deger":"kontra"},{"b":6,"taraf":0,"tur":"ayar","ayar":"tempo","deger":"yuksek"},
    {"b":3,"taraf":1,"tur":"gel"},{"b":7,"taraf":1,"tur":"ayar","ayar":"tarz","deger":"pas"}]', 0, 'bekliyor'
from kulube.sezon s, k where s.team_id = 1;
create temp table mm as select max(id) id from kulube.mac;
grant select on mm to authenticated;
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-000000000002');
select pg_temp.ok(not (public.kb_mac((select id from mm)) ?| array['tohum','ev_takim','dep_takim','girdiler','sonuc']),
  'başlamamış maçta iki tarafın planı, girdileri ve tohumu gizli');
reset role;
update kulube.mac set durum = 'oynuyor', bolum = 4 where id = (select id from mm);
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-000000000002');   -- deplasman (taraf 1)
select pg_temp.ok((public.kb_mac((select id from mm))->>'taraf')::int = 1, 'menajer maçtaki tarafını görüyor');
select pg_temp.ok(not (public.kb_mac((select id from mm)) ? 'tohum'), 'oynanan maçta tohum gizli');
select pg_temp.ok((select array_agg((g->>'b')::int order by (g->>'b')::int) from jsonb_array_elements(public.kb_mac((select id from mm))->'girdiler') g) = '{2,3,7}',
  'rakibin henüz başlamamış bölümdeki girdisi görünmüyor, kendi girdilerinin hepsi görünüyor');
select pg_temp.kim('00000000-0000-4000-8000-000000000001');   -- ev (taraf 0)
select pg_temp.ok((select array_agg((g->>'b')::int order by (g->>'b')::int) from jsonb_array_elements(public.kb_mac((select id from mm))->'girdiler') g) = '{2,3,6}',
  'ev sahibi de rakibin 7. bölüm girdisini göremiyor');
select pg_temp.kim('00000000-0000-4000-8000-000000000005');   -- maçta olmayan üye
select pg_temp.ok((select array_agg((g->>'b')::int order by (g->>'b')::int) from jsonb_array_elements(public.kb_mac((select id from mm))->'girdiler') g) = '{2,3}'
  and (public.kb_mac((select id from mm))->>'taraf')::int = -1, 'izleyici yalnız başlamış bölümlerin girdilerini görüyor');
select pg_temp.kim('00000000-0000-4000-8000-000000000004', 2);
select pg_temp.ok(public.kb_mac((select id from mm))->>'error' = 'yok', 'başka takımın maçı okunamıyor');
reset role;
update kulube.mac set durum = 'bitti', bolum = 12, sonuc = '{"skor":[2,1],"penalti":null,"galip":0,"hash":123}', bitis = now() where id = (select id from mm);
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-000000000002');
select pg_temp.ok(public.kb_mac((select id from mm))->>'tohum' = 'GIZLI-TOHUM' and jsonb_array_length(public.kb_mac((select id from mm))->'girdiler') = 4,
  'biten maçta tohum ve bütün girdiler açılıyor (tekrar izleme)');
reset role;

-- ---------- 8. fikstür ve lig tablosu ----------
insert into kulube.fikstur (sezon_id, tur, hafta, zaman, ev, dep, mac_id)
  select s.id, 'lig', 1, now(), k.a, k.b, (select id from mm) from kulube.sezon s, k where s.team_id = 1;
insert into kulube.mac (team_id, sezon_id, tur, ev, dep, zaman, tohum, mv, durum, bolum, sonuc)
  select 1, s.id, 'lig', k.b, k.a, now(), 't2', 1, 'bitti', 12, '{"skor":[1,1]}' from kulube.sezon s, k where s.team_id = 1;
insert into kulube.fikstur (sezon_id, tur, hafta, zaman, ev, dep, mac_id)
  select s.id, 'lig', 2, now() + interval '2 days', k.b, k.a, (select max(id) from kulube.mac) from kulube.sezon s, k where s.team_id = 1;
insert into kulube.mac (team_id, sezon_id, tur, ev, dep, zaman, tohum, mv, durum)
  select 1, s.id, 'lig', k.a, k.b, now() + interval '4 days', 't3', 1, 'bekliyor' from kulube.sezon s, k where s.team_id = 1;
insert into kulube.fikstur (sezon_id, tur, hafta, zaman, ev, dep, mac_id)
  select s.id, 'lig', 3, now() + interval '4 days', k.a, k.b, (select max(id) from kulube.mac) from kulube.sezon s, k where s.team_id = 1;
create temp table sz as select id from kulube.sezon where team_id = 1;
grant select on sz to authenticated;
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-000000000005');
select pg_temp.ok((public.kb_tablo()->'tablo'->0->>'ad') = 'bKartal/b' and (public.kb_tablo()->'tablo'->0->>'p')::int = 4
  and (public.kb_tablo()->'tablo'->1->>'p')::int = 1 and (public.kb_tablo()->'tablo'->0->>'o')::int = 2, 'lig tablosu: galibiyet 3, beraberlik 1 puan; oynanmamış maç sayılmıyor');
select pg_temp.ok(jsonb_array_length(public.kb_fikstur()->'maclar') = 3
  and public.kb_fikstur()->'maclar'->2->'skor' = 'null'::jsonb and public.kb_fikstur()->'maclar'->0->'skor' = '[2,1]', 'fikstürde yalnız biten maçın skoru var');
select pg_temp.kim('00000000-0000-4000-8000-000000000004', 2);
select pg_temp.ok(public.kb_tablo((select id from sz))->>'error' = 'yok', 'başka takımın lig tablosu okunamıyor');
reset role;

rollback;
\echo 'Tamam: Kulübe sunucu testleri geçti.'
