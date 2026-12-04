-- Kulübe gizli test hazırlığı, 1. gün: test bayrağı, izin listesi, nötr kapı, iç işlevler. Canlıya bağlanmaz.
-- Çalıştır: sh tools/kulube-sunucu-test.sh (bu dosya bayrağı kendi işlemi içinde açar; sonunda her şey geri alınır)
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
-- bir kb_* çağrısı nötr kapıya takılırsa kapının cevabı (mesaj | ayrıntı), takılmazsa null
create function pg_temp.kapida(q text) returns text language plpgsql as $$
declare m text; d text;
begin
  execute q;
  return null;
exception when sqlstate 'PGRST' then
  get stacked diagnostics m = message_text, d = pg_exception_detail;
  return m || ' | ' || d;
end $$;
grant execute on function pg_temp.ok(boolean, text), pg_temp.kim(text), pg_temp.saat(text), pg_temp.kapida(text) to authenticated, anon;
create temp table rr (ad text primary key, r jsonb);
grant all on rr to authenticated;

-- ---------- veri: a1 yönetici, b2 ve c3 üye, d4 ikinci yönetici; 26 oyuncu; süren sezon ----------
select pg_temp.saat('2026-12-09 10:00+03');   -- Çarşamba
insert into private.members (user_id, role, status, team_id) values
  ('00000000-0000-4000-8000-0000000000a1', 'yonetici', 'onayli', 1),
  ('00000000-0000-4000-8000-0000000000b2', 'uye', 'onayli', 1),
  ('00000000-0000-4000-8000-0000000000c3', 'uye', 'onayli', 1),
  ('00000000-0000-4000-8000-0000000000d4', 'yonetici', 'onayli', 1);
insert into public.players (name, pos, epos, attrs, team_id)
select 'O' || i, p, null, jsonb_build_object('sut', 60 + i % 15, 'pas', 62 + i % 13, 'def', 61 + i % 14, 'hiz', 63 + i % 12, 'dri', 64, 'fiz', 66,
                                       'ref', 70, 'dal', 69, 'ell', 68, 'ayk', 60, 'poz', 70), 1
from generate_series(1, 26) i,
     lateral (select case when i <= 2 then 'Kaleci' when i <= 13 then 'Defans' when i <= 21 then 'Orta saha' else 'Forvet' end p) x;
insert into kulube.sezon (team_id, no, baslangic, hafta, durum) values (1, 1, '2026-12-07', 1, 'suruyor');
-- bayrak kapalıyken (açılıştan sonraki hal) üç kulüp kurulur
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
select pg_temp.ok((public.kb_kulup_ac('Alfa')->>'ok')::boolean, 'bayrak kapalıyken kulüp kuruluyor (bugünkü davranış)');
select pg_temp.kim('00000000-0000-4000-8000-0000000000b2');
select pg_temp.ok((public.kb_kulup_ac('Beta')->>'ok')::boolean, 'bayrak kapalıyken liste dışındaki üye de giriyor');
select pg_temp.kim('00000000-0000-4000-8000-0000000000c3');
select pg_temp.ok((public.kb_kulup_ac('Gama')->>'ok')::boolean, 'üçüncü kulüp');
select pg_temp.ok((public.kb_kapi()->>'ok')::boolean, 'bayrak kapalıyken kb_kapi herkese açık');
reset role;
create temp table k as select (select id from kulube.kulup where ad = 'Alfa') a, (select id from kulube.kulup where ad = 'Beta') b,
  (select id from kulube.kulup where ad = 'Gama') c, (select id from kulube.sezon where team_id = 1) s;
grant select on k to authenticated;
select from kulube.ter((select a from k), 5000, 'deneme', null, gen_random_uuid()) x1, kulube.ter((select c from k), 5000, 'deneme', null, gen_random_uuid()) x2;

-- ---------- 1. bayrak göçle açık kurulur ----------
select pg_temp.ok((select column_default from information_schema.columns where table_schema = 'kulube' and table_name = 'test' and column_name = 'acik') = 'true'
  and (select count(*) from kulube.test) = 1, 'test bayrağı tek kayıt; göç onu açık kurar (canlıya yüklendiği an kapı kapalı)');
select pg_temp.ok((select izin from kulube.test) = array['d8bac3ce-40c8-4ef7-babe-0732872cd273']::uuid[],
  'kurulumda izin listesinde kullanıcının Yelek kaydı var (liste boş kurulmuyor)');
update kulube.test set acik = true, izin = '{}';

-- ---------- 2. her kb_* işlevinin ilk işi kapı ----------
select pg_temp.ok(count(*) = 0, 'her public.kb_* işlevinin ilk satırı kulube.kapi() (' || (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname like 'kb\_%') || ' işlev; kb_kapi ve kb_test_izin kendi kuralıyla)')
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname like 'kb\_%' and p.proname not in ('kb_kapi', 'kb_test_izin')
  and p.prosrc !~ '^\s*(declare\s.*?)?\mbegin\s+perform kulube\.kapi\(\);';
select pg_temp.ok(not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname like 'kb\_%' and p.prosecdef is not true), 'bütün kb_* işlevleri sunucu yetkisiyle (security definer) çalışıyor');

-- ---------- 3. liste boşken: hiçbir üye giremez; cevap tek ve nötr ----------
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000b2');
create temp table kapi_cevap (f text, c text);
grant all on kapi_cevap to authenticated;
do $$ declare f record; q text;
begin
  for f in select p.oid, p.proname, p.pronargs, p.proargtypes from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'kb\_%' and p.proname <> 'kb_kapi' order by 2 loop
    q := format('select public.%I(%s)', f.proname,
           coalesce((select string_agg('null::' || format_type(t, null), ', ' order by o) from unnest(f.proargtypes::oid[]) with ordinality u(t, o)), ''));
    insert into kapi_cevap values (f.proname, pg_temp.kapida(q));
  end loop;
end $$;
select pg_temp.ok(count(*) = 0, 'liste boşken liste dışındaki üye hiçbir kb_* işlevinden geçemiyor (' || (select count(*) from kapi_cevap) || ' işlev)')
from kapi_cevap where c is null;
select pg_temp.ok(count(distinct c) = 1 and min(c) = '{"code":"404","message":"Bulunamadı"} | {"status":404,"headers":{}}', 'bütün işlevler aynı cevabı veriyor: HTTP 404, "Bulunamadı"')
from kapi_cevap;
select pg_temp.ok(min(c) !~* '(kul[uü]be|kb_|ter\M|kulüp|sezon)', 'cevapta Kulübe adı, işlev adı ya da oyun sözcüğü yok') from kapi_cevap;
select pg_temp.ok(public.kb_kapi() = '{"ok": false}', 'kb_kapi liste dışındakine yalnız {ok: false} diyor');
select pg_temp.kim(null);
select pg_temp.ok(public.kb_kapi() = '{"ok": false}', 'oturumsuz çağrıya da {ok: false}');
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
select pg_temp.ok(pg_temp.kapida('select public.kb_ben()') is not null, 'yönetici de listede değilken giremiyor');
reset role;

-- ---------- 4. izin listesi: liste boşken kimse kendini ekleyemez; yalnız listedeki yönetici ya da sunucu değiştirir ----------
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000b2');
select pg_temp.ok(pg_temp.kapida($q$select public.kb_test_izin('ekle')$q$) like '{"code":"404"%', 'yönetici olmayan üye kendini ekleyemiyor (nötr cevap)');
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
select pg_temp.ok(pg_temp.kapida($q$select public.kb_test_izin('ekle')$q$) like '{"code":"404"%', 'liste boşken yönetici de kendini ekleyemiyor (eski "ilk yönetici" yolu yok)');
reset role;
select pg_temp.ok((select cardinality(izin) from kulube.test) = 0, 'liste boş kaldı');
set local role authenticated;
-- kurulum: sunucu (service_role) kullanıcıyı listeye yazar
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
insert into rr values ('ekle', public.kb_test_izin('ekle', '00000000-0000-4000-8000-0000000000a1'));
select pg_temp.ok((select r from rr where ad = 'ekle') = '{"ok": true, "izin": 1}', 'sunucu (kurulum) listeye yazabiliyor; cevapta yalnız sayı');
select pg_temp.ok(public.kb_test_izin('ekle', '00000000-0000-4000-8000-0000000000ff')->>'error' = 'uye', 'sunucu da üye olmayanı ekleyemiyor');
select pg_temp.ok(public.kb_test_izin('ekle')->>'error' = 'uye', 'sunucu kimlik vermeden ekleyemiyor');
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
select pg_temp.ok(public.kb_kapi() = '{"ok": true}', 'listedeki kullanıcıya kb_kapi {ok: true}');
select pg_temp.ok(public.kb_ben()->'kulup'->>'ad' = 'Alfa', 'listedeki kullanıcı kendi kulübünü görüyor');
select pg_temp.ok(public.kb_test_izin('ekle')->>'izin' = '1', 'aynı kişi iki kez eklenmiyor');
select pg_temp.ok(public.kb_test_izin('ekle', '00000000-0000-4000-8000-0000000000ff')->>'error' = 'uye', 'takımın onaylı üyesi olmayan eklenemiyor');
select pg_temp.ok(public.kb_test_izin('sil')->>'error' = 'islem', 'bilinmeyen işlem reddediliyor');
select pg_temp.ok(public.kb_test_izin('ekle', '00000000-0000-4000-8000-0000000000c3')->>'izin' = '2', 'listedeki yönetici başka üyeyi ekleyebiliyor');
select pg_temp.kim('00000000-0000-4000-8000-0000000000c3');
select pg_temp.ok(pg_temp.kapida($q$select public.kb_test_izin('cikar', '00000000-0000-4000-8000-0000000000a1')$q$) like '{"code":"404"%',
  'listede olan ama yönetici olmayan listeyi değiştiremiyor');
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
select pg_temp.ok(public.kb_test_izin('cikar', '00000000-0000-4000-8000-0000000000c3')->>'izin' = '1', 'listedeki yönetici üyeyi çıkarabiliyor');
select pg_temp.kim('00000000-0000-4000-8000-0000000000d4');
select pg_temp.ok(pg_temp.kapida($q$select public.kb_test_izin('ekle')$q$) like '{"code":"404"%', 'listede olmayan ikinci yönetici kendini ekleyemiyor');
select pg_temp.ok(pg_temp.kapida($q$select public.kb_test_izin('cikar', '00000000-0000-4000-8000-0000000000a1')$q$) like '{"code":"404"%',
  'listede olmayan ikinci yönetici listedekini çıkaramıyor');
select pg_temp.ok(pg_temp.kapida('select public.kb_ben()') is not null and public.kb_kapi() = '{"ok": false}', 'ikinci yönetici de nötr kapıyı görüyor');
select pg_temp.kim('00000000-0000-4000-8000-0000000000b2');
select pg_temp.ok(pg_temp.kapida('select public.kb_tablo()') is not null and pg_temp.kapida('select public.kb_mansetler()') is not null
  and pg_temp.kapida('select public.kb_nabiz()') is not null, 'liste dışındaki üye tabloyu, manşeti, nabzı göremiyor');
reset role;

-- ---------- 5. listedeki kullanıcı için davranış bayrak kapalıyken olanla aynı ----------
select pg_temp.saat('2026-12-09 10:00+03');
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
insert into rr select 'acik_' || ad, r from (values
  ('ben', public.kb_ben()), ('pazar', public.kb_pazar()), ('sezon', public.kb_sezon()), ('tablo', public.kb_tablo()), ('fikstur', public.kb_fikstur()),
  ('gelen', public.kb_gelen(false)), ('manset', public.kb_mansetler()), ('rakip', public.kb_meydan_rakipler()), ('saha', public.kb_saha()),
  ('kulup', public.kb_kulup((select b from k)))) x(ad, r);
reset role;
update kulube.test set acik = false;
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
insert into rr select 'kapali_' || ad, r from (values
  ('ben', public.kb_ben()), ('pazar', public.kb_pazar()), ('sezon', public.kb_sezon()), ('tablo', public.kb_tablo()), ('fikstur', public.kb_fikstur()),
  ('gelen', public.kb_gelen(false)), ('manset', public.kb_mansetler()), ('rakip', public.kb_meydan_rakipler()), ('saha', public.kb_saha()),
  ('kulup', public.kb_kulup((select b from k)))) x(ad, r);
reset role;
update kulube.test set acik = true;
select pg_temp.ok(count(*) = 10 and bool_and(a.r = c.r), 'listedeki kullanıcının 10 okuması bayrak açıkken ve kapalıyken aynı' || coalesce(' (farklı: ' || string_agg(a.ad, ', ') filter (where a.r <> c.r) || ')', ''))
from rr a join rr c on c.ad = 'kapali_' || substr(a.ad, 6) where a.ad like 'acik\_%';
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
select pg_temp.ok((public.kb_paket_ac('40000000-0000-4000-8000-000000000001')->>'fiyat')::int = 350, 'listedeki kullanıcı bayrak açıkken paket açıyor');
select pg_temp.ok((public.kb_antrenman('pas')->>'ok')::boolean, 'listedeki kullanıcı antrenman seçiyor');
reset role;

-- ---------- 6. sunucunun kendisi kapıdan geçer; telefon iç işlevleri çağıramaz ----------
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
select pg_temp.ok(kulube.izinli(), 'sunucu işlevi (service_role) bayrak açıkken de geçiyor');
select set_config('request.jwt.claims', '', true);
select pg_temp.ok(not kulube.izinli(), 'kimliksiz çağrı izinli sayılmıyor (zamanlanmış işler kb_* kullanmaz, iç işlevlerle çalışır)');
select pg_temp.ok((kulube.tik()) is not null or true, 'bayrak açıkken dakikalık iş hatasız çalışıyor');
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
do $$ declare q text; n int := 0;
begin
  foreach q in array array[
    'select kulube.paket_ac(1, gen_random_uuid())', 'select kulube.sat(1, 1, gen_random_uuid())', 'select kulube.vitrin_al(1, gen_random_uuid(), gen_random_uuid())',
    'select kulube.tesis_yukselt(1, ''std'', gen_random_uuid())', 'select kulube.teklif_ver(1, 1, 500, gen_random_uuid())',
    'select kulube.kadro_kaydet(1, null, null, null)', 'select kulube.antrenman_sec(1, ''sut'')', 'select kulube.meydan_oku(1, 2, gen_random_uuid(), false)',
    'select kulube.meydan_kabul(1, 1, true)', 'select kulube.saha_sec(1, gen_random_uuid(), gen_random_uuid(), gen_random_uuid())',
    'select kulube.basla_k(1, null)', 'select kulube.kapi()', 'select kulube.izinli()'] loop
    begin execute q; raise exception 'BAŞARISIZ: telefon çağırabildi: %', q;
    exception when insufficient_privilege then n := n + 1; end;
  end loop;
  perform pg_temp.ok(n = 13, 'telefon kulüp kimliği alan iç işlevlerin hiçbirini çağıramıyor (başkası adına işlem yok)');
end $$;
reset role;

-- ---------- 7. iç işlevler: kulüp kimliğiyle aynı kurallar (botlar böyle çağıracak) ----------
-- Gama (c3) liste dışında; telefondan giremez, ama sunucu onun adına işlem yapabilir (botların yolu)
select pg_temp.ok(kulube.paket_ac(null, gen_random_uuid())->>'error' = 'kulup_yok' and kulube.antrenman_sec(-1, 'sut')->>'error' = 'kulup_yok',
  'iç işlev olmayan kulübü reddediyor');
insert into rr values ('ip1', kulube.paket_ac((select c from k), '40000000-0000-4000-8000-0000000000c1'));
select pg_temp.ok((select (r->>'fiyat')::int = 350 and (r->>'ter')::int = 5000 - 350 + (r->>'iade')::int from rr where ad = 'ip1'), 'iç işlevle paket: 350 Ter, defter tutuyor');
select pg_temp.ok(kulube.paket_ac((select c from k), '40000000-0000-4000-8000-0000000000c1') ? 'tekrar'
  and (select ter from kulube.kulup where id = (select c from k)) = (select (r->>'ter')::int from rr where ad = 'ip1'), 'iç işlevde de aynı istek ikinci kez para almıyor');
select pg_temp.ok((kulube.paket_ac((select c from k), gen_random_uuid())->>'fiyat')::int = 440, 'iç işlevle ikinci paket 440');
select pg_temp.ok((kulube.antrenman_sec((select c from k), 'sut')->>'artis')::int = 5 and kulube.antrenman_sec((select c from k), 'pas')->>'error' = 'bugun_yapildi',
  'iç işlevle antrenman: günde bir');
select pg_temp.ok((kulube.tesis_yukselt((select c from k), 'sag', gen_random_uuid())->>'maliyet')::int = 400, 'iç işlevle tesis yükseltme 400 Ter');
insert into rr values ('vit', kulube.vitrin_kur((select s from k)));
-- vitrindeki oyunculardan Gama'nın kadrosunda olmayanı seç (rastgele havuz; hepsi kadrodaysa birinin kartını kaldır)
insert into rr select 'vit1', to_jsonb(coalesce(
  (select e->>'player_id' from jsonb_array_elements((select r from rr where ad = 'vit')) e
    where not exists (select 1 from kulube.kart x where x.kulup_id = (select c from k) and x.player_id = (e->>'player_id')::uuid) limit 1),
  (select r->0->>'player_id' from rr where ad = 'vit')));
delete from kulube.kart x where x.kulup_id = (select c from k) and x.player_id = (select (r#>>'{}')::uuid from rr where ad = 'vit1');
select pg_temp.ok((kulube.vitrin_al((select c from k), (select (r#>>'{}')::uuid from rr where ad = 'vit1'), gen_random_uuid())->>'ok')::boolean
  and kulube.vitrin_al((select c from k), ((select r from rr where ad = 'vit')->1->>'player_id')::uuid, gen_random_uuid())->>'error' = 'haftalik_hak',
  'iç işlevle vitrin: haftada bir kart');
select pg_temp.ok((select (kulube.sat((select c from k), x.id, gen_random_uuid())->>'ok')::boolean from kulube.kart x
    where x.kulup_id = (select c from k) and x.kaynak = 'vitrin')
  and (select kulube.sat((select c from k), x.id, gen_random_uuid())->>'error' = 'baslangic' from kulube.kart x
    where x.kulup_id = (select c from k) and x.kaynak = 'baslangic' limit 1), 'iç işlevle satış; başlangıç kartı satılmıyor');
insert into rr select 'kd9', kulube.kadro_kaydet((select c from k), array_fill((select min(x.id) from kulube.kart x where x.kulup_id = (select c from k)), array[8]), '{}',
    '{"dizilis":"2-2-2","tarz":"kontra","tempo":"normal","talimatlar":[]}');
select pg_temp.ok((select r->>'error' = 'sayi' from rr where ad = 'kd9'), 'iç işlevle kadro: 8 kart sahaya sığmıyor (en çok 7)');
select pg_temp.ok((select (kulube.kadro_kaydet((select c from k), (array_agg(x.id order by x.id))[1:7], '{}',
    '{"dizilis":"2-2-2","tarz":"kontra","tempo":"normal","talimatlar":[]}')->>'ok')::boolean
  from kulube.kart x where x.kulup_id = (select c from k) and x.kaynak = 'baslangic'), 'iç işlevle kadro ve plan kaydı');
select kulube.artirma_ac((select s from k), (select id from public.players where name = 'O5'), kulube.simdi(), kulube.simdi() + interval '1 day');
select pg_temp.ok((kulube.teklif_ver((select c from k), (select max(id) from kulube.artirma), 400, gen_random_uuid())->>'ok')::boolean
  and kulube.teklif_ver((select c from k), (select max(id) from kulube.artirma), 500, gen_random_uuid())->>'error' = 'zaten_sende', 'iç işlevle açık artırma teklifi');
insert into rr values ('md', kulube.meydan_oku((select c from k), (select a from k), gen_random_uuid(), false));
select pg_temp.ok((select (r->>'ok')::boolean and (r->>'hak')::int = 2 and not (r->>'canli')::boolean from rr where ad = 'md'), 'iç işlevle meydan okuma (canlı değil)');
select pg_temp.ok(kulube.meydan_kabul((select a from k), (select (r->>'mac')::bigint from rr where ad = 'md'), true)->>'error' = 'yok',
  'canlı olmayan Meydan kabul edilemiyor');
select pg_temp.ok(kulube.saha_sec((select c from k), gen_random_uuid(), gen_random_uuid(), gen_random_uuid())->>'error' = 'yok', 'iç işlevle sahadan kart: seçim yoksa reddediyor');
select pg_temp.ok((select sum(miktar) from kulube.ter_hareket where kulup_id = (select c from k)) = (select ter from kulube.kulup where id = (select c from k)),
  'iç işlevlerden sonra Gama''nın Ter''i defterle tutarlı');

-- ---------- 8. son kişi çıkarılamaz; liste hiç boşalmaz ----------
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
select pg_temp.ok(public.kb_test_izin('cikar')->>'error' = 'son_kisi', 'yönetici listedeki son kişi olarak kendini çıkaramıyor');
select pg_temp.ok(public.kb_kapi() = '{"ok": true}', 'kullanıcı içeride kaldı');
reset role;
select pg_temp.ok((select cardinality(izin) from kulube.test) = 1, 'liste boşalmadı');
set local role authenticated;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
select pg_temp.ok(public.kb_test_izin('cikar', '00000000-0000-4000-8000-0000000000a1')->>'error' = 'son_kisi', 'sunucu da son kişiyi çıkaramıyor');
select pg_temp.kim('00000000-0000-4000-8000-0000000000b2');
select pg_temp.ok(pg_temp.kapida($q$select public.kb_test_izin('ekle')$q$) is not null, 'yönetici olmayan yine ekleyemiyor');
reset role;

-- ---------- 9. bayrak kapalıyken liste işlemez ----------
update kulube.test set acik = false;
set local role authenticated;
select pg_temp.kim('00000000-0000-4000-8000-0000000000a1');
select pg_temp.ok(public.kb_test_izin('ekle')->>'error' = 'test_kapali', 'bayrak kapalıyken izin listesi değiştirilemiyor');
select pg_temp.kim('00000000-0000-4000-8000-0000000000b2');
select pg_temp.ok(public.kb_ben()->'kulup'->>'ad' = 'Beta' and public.kb_kapi() = '{"ok": true}', 'bayrak kapalıyken liste dışındaki üye de giriyor (açılıştan sonraki hal)');
reset role;

rollback;
\echo 'Tamam: Kulübe test bayrağı ve kapı testleri geçti.'
