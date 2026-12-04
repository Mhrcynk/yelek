-- Kulübe sezon ve takvim testleri (4. adım). Canlıya bağlanmaz. Çalıştır: sh tools/kulube-sunucu-test.sh
-- 13'ten 24'e her menajer sayısıyla hızlandırılmış saatte bir sezon baştan sona döner; maçların sonucunu test yazar (maç 5. adımda).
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
grant execute on function pg_temp.ok(boolean, text), pg_temp.kim(text), pg_temp.saat(timestamptz), pg_temp.uye(integer) to authenticated, anon;
create temp table rr (ad text primary key, r jsonb);
grant all on rr to authenticated;

-- oyuncular: Yelek dağılımıyla 26 kişi (2 K, 11 D, 8 O, 5 F)
insert into public.players (name, pos, attrs, team_id)
select 'S' || i, p, jsonb_build_object('sut', 58 + i % 17, 'pas', 60 + i % 15, 'def', 59 + i % 16, 'hiz', 61 + i % 14, 'dri', 64, 'fiz', 66,
                                       'ref', 70, 'dal', 69, 'ell', 68, 'ayk', 60, 'poz', 70), 1
from generate_series(1, 26) i,
     lateral (select case when i <= 2 then 'Kaleci' when i <= 13 then 'Defans' when i <= 21 then 'Orta saha' else 'Forvet' end p) x;

-- m menajerli temiz takım: yönetici (uye 0, kulübü yok) + m üye, her birinin kulübü
create function pg_temp.kur(m integer) returns void language plpgsql as $$
declare i integer; yeni bigint;
begin
  truncate kulube.kulup, kulube.sezon, kulube.is_kaydi, kulube.sponsor_secim, kulube.deger_carpan, kulube.saha_mac, kulube.is_hata cascade;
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

-- zamanı gelen lig ve kupa maçlarını bitir: rastgele skor; elemede berabere biterse penaltıyla galip
create function pg_temp.oyna() returns integer language plpgsql as $$
declare mc kulube.mac; e integer; d integer; el boolean; g integer; n integer := 0;
begin
  for mc in select * from kulube.mac where tur in ('lig', 'kupa') and durum = 'bekliyor' and zaman <= kulube.simdi() order by id loop
    e := floor(random() * 5)::int; d := floor(random() * 5)::int;
    select coalesce(f.asama, 'lig') not in ('lig', 'grup') into el from kulube.fikstur f where f.mac_id = mc.id;
    g := case when e > d then 0 when d > e then 1 when el then floor(random() * 2)::int else -1 end;
    update kulube.mac set durum = 'bitti', bolum = 12, bitis = kulube.simdi(),
      sonuc = jsonb_build_object('skor', jsonb_build_array(e, d), 'galip', g,
                                 'penalti', case when el and e = d then jsonb_build_array(case when g = 0 then 4 else 3 end, case when g = 1 then 4 else 3 end) end)
    where id = mc.id;
    n := n + 1;
  end loop;
  return n;
end $$;

-- bir sezonu hızlandırılmış saatle döndür ve denetle
create function pg_temp.sezon_dene(m integer) returns void language plpgsql as $$
declare r jsonb; t timestamptz; gun integer; sa text; s kulube.sezon; sk bigint; hedef integer; g integer;
begin
  perform setseed(m / 100.0);
  perform pg_temp.kur(m);
  perform pg_temp.saat('2027-01-06 10:00+03');   -- Çarşamba
  perform pg_temp.kim(pg_temp.uye(0)::text);
  r := public.kb_sezon_ac('2027-01-11');
  perform pg_temp.ok((r->>'ok')::boolean and (r->>'menajer')::int = m and r->>'uyari' is null, m || ' menajer: yönetici sezonu açtı');
  for gun in 0 .. 57 loop
    foreach sa in array array['00:00:30', '12:00:30', '21:00:30', '21:45'] loop
      t := (('2027-01-11'::date + gun) + sa::time) at time zone 'Europe/Istanbul';
      perform pg_temp.saat(t);
      if sa = '21:45' then perform pg_temp.oyna(); end if;
      perform kulube.tik();
      if gun = 0 and sa = '00:00:30' then
        select * into s from kulube.sezon where team_id = 1;
        perform pg_temp.ok(s.durum = 'suruyor' and s.hafta = 1, m || ': sezon başlangıç Pazartesisi 00.00''da başladı');
        sk := kulube.sistem_kulup(1);
        select round(avg(kulube.kaba_guc(k, s.id)))::int into hedef from kulube.menajerler(1) k;
        g := kulube.kaba_guc(sk, s.id);
        perform pg_temp.ok(abs(g - hedef) <= 50
                           or (g < hedef and not exists (select 1 from kulube.kart where kulup_id = sk and sezon_id = s.id and kademe < 2))
                           or (g > hedef and not exists (select 1 from kulube.kart where kulup_id = sk and sezon_id = s.id and kademe > 0)),
                           m || ': sistem takımının gücü ligin ortalamasında (' || g || ' / ' || hedef || ')');
        perform pg_temp.ok((select count(*) from kulube.kart c where c.sezon_id = s.id and c.kaynak = 'baslangic'
                              and c.kulup_id in (select kulube.menajerler(1))) = 9 * m, m || ': herkese 9 başlangıç kartı');
      end if;
      if gun = 22 and sa = '00:00:30' then   -- 4. haftanın Salısı: gruplar bitti, ağaç kuruldu
        perform pg_temp.ok((select count(*) from kulube.fikstur where sezon_id = s.id and tur = 'kupa' and asama = 'ceyrek') = 4,
                           m || ': gruplar bitince ana kupa çeyrek finali kuruldu (8 takım)');
      end if;
    end loop;
  end loop;
  select * into s from kulube.sezon where team_id = 1;
  perform pg_temp.ok(s.durum = 'bitti', m || ': sezon 8 haftanın sonunda bitti');
  -- lig
  perform pg_temp.ok((select bool_and(c = 16) from (select x.k, count(*) c from kulube.fikstur f cross join lateral (values (f.ev), (f.dep)) x(k)
                       where f.sezon_id = s.id and f.tur = 'lig' and x.k in (select kulube.menajerler(1)) group by x.k) z)
                     and (select count(distinct x.k) from kulube.fikstur f cross join lateral (values (f.ev), (f.dep)) x(k)
                          where f.sezon_id = s.id and f.tur = 'lig' and x.k in (select kulube.menajerler(1))) = m,
                     m || ': her menajer 16 lig maçı aldı');
  perform pg_temp.ok((select bool_and(c between 7 and 9) from (select f.ev, count(*) c from kulube.fikstur f
                       where f.sezon_id = s.id and f.tur = 'lig' group by f.ev) z), m || ': ev maçı 7 – 9');
  perform pg_temp.ok((select bool_and(c = 1) from (select f.tur_no, x.k, count(*) c from kulube.fikstur f cross join lateral (values (f.ev), (f.dep)) x(k)
                       where f.sezon_id = s.id and f.tur = 'lig' group by f.tur_no, x.k) z), m || ': her turda herkesin tek maçı var');
  perform pg_temp.ok(exists (select 1 from kulube.fikstur f join kulube.kulup k on k.id in (f.ev, f.dep) where f.sezon_id = s.id and f.tur = 'lig' and k.sistem)
                     = (m % 2 = 1), m || ': sistem takımı ligde yalnız menajer sayısı tekse var');
  perform pg_temp.ok(not exists (select 1 from kulube.fikstur f left join kulube.mac mc on mc.id = f.mac_id
                       where f.sezon_id = s.id and coalesce(mc.durum, '') <> 'bitti'), m || ': bütün maçlar (lig, grup, eleme) oynandı');
  perform pg_temp.ok((select bool_and(extract(isodow from f.zaman at time zone 'Europe/Istanbul') = case when f.tur = 'lig' then
                         case when f.tur_no % 2 = 1 then 2 else 4 end else 6 end
                       and (f.zaman at time zone 'Europe/Istanbul')::time = '21:30') from kulube.fikstur f where f.sezon_id = s.id),
                     m || ': lig Salı ve Perşembe, kupa Cumartesi, hepsi 21.30');
  -- kupa
  perform pg_temp.ok((select count(distinct grup) from kulube.kupa_grup where sezon_id = s.id) = kulube.grup_sayisi(m)
                     and (select bool_and(c = 4) from (select grup, count(*) c from kulube.kupa_grup where sezon_id = s.id group by grup) z)
                     and coalesce((select bool_and(c <= 1) from (select kg.grup, count(*) c from kulube.kupa_grup kg join kulube.kulup k on k.id = kg.kulup_id
                                                          where kg.sezon_id = s.id and k.sistem group by kg.grup) z), true),
                     m || ': ' || kulube.grup_sayisi(m) || ' grup, 4''er takım, bir grupta en çok bir sistem takımı');
  perform pg_temp.ok((select count(*) from kulube.menajerler(1) k where not exists (
                        select 1 from kulube.fikstur f where f.sezon_id = s.id and f.tur in ('kupa', 'kupa2') and f.asama <> 'grup'
                          and (k in (f.ev, f.dep) or 'k:' || k in (f.ev_kaynak, f.dep_kaynak)))) = 0,
                     m || ': grup sonrası hiçbir menajer kupa dışında kalmadı');
  perform pg_temp.ok(not exists (select 1 from kulube.fikstur f join kulube.kulup k on k.id in (f.ev, f.dep)
                       where f.sezon_id = s.id and f.asama <> 'grup' and f.tur <> 'lig' and k.sistem), m || ': sistem takımı elemeye çıkmadı');
  perform pg_temp.ok((select count(distinct x.k) from kulube.fikstur f cross join lateral (values (f.ev), (f.dep)) x(k)
                       where f.sezon_id = s.id and f.tur = 'kupa' and f.asama = 'ceyrek') = 8, m || ': ana kupada 8 farklı takım');
  perform pg_temp.ok((select count(*) from kulube.fikstur where sezon_id = s.id and asama = 'on_eleme') = greatest(m - 16, 0),
                     m || ': İkinci kupada ön eleme maçı ' || greatest(m - 16, 0) || ' (24 menajerde 16 takım, herkes oynar)');
  if m >= 21 then
    perform pg_temp.ok((select count(*) from kulube.fikstur f join kulube.grup_sira(s.id) g on 'k:' || g.kulup in (f.ev_kaynak, f.dep_kaynak)
                          where f.sezon_id = s.id and f.tur = 'kupa' and f.asama = 'ceyrek' and g.derece = 1) = 6
                       and (select count(*) from kulube.fikstur f join kulube.grup_sira(s.id) g on 'k:' || g.kulup in (f.ev_kaynak, f.dep_kaynak)
                          where f.sezon_id = s.id and f.tur = 'kupa' and f.asama = 'ceyrek' and g.derece = 2) = 2,
                       m || ': 6 grupta ana kupaya 6 birinci + en iyi 2 ikinci');
    perform pg_temp.ok(not exists (select 1 from kulube.fikstur f join kulube.grup_sira(s.id) a on 'k:' || a.kulup = f.ev_kaynak
                          join kulube.grup_sira(s.id) b on 'k:' || b.kulup = f.dep_kaynak
                          where f.sezon_id = s.id and f.tur = 'kupa' and f.asama = 'ceyrek' and a.grup = b.grup),
                       m || ': çeyrekte aynı gruptan iki takım karşılaşmıyor');
  end if;
  perform pg_temp.ok(exists (select 1 from kulube.fikstur where sezon_id = s.id and asama = 'on_eleme') = (m >= 17)
                     and coalesce((select bool_and(hafta = 4) from kulube.fikstur where sezon_id = s.id and asama = 'on_eleme'), true),
                     m || ': İkinci kupada ön eleme yalnız 8''den kalabalıksa (4. hafta)');
  perform pg_temp.ok((select count(*) from kulube.fikstur where sezon_id = s.id and asama in ('final', 'ucunculuk') and hafta = 7) = 4,
                     m || ': iki kupada final ve 3.''lük 7. haftada');
  perform pg_temp.ok((select count(*) from kulube.ter_hareket where neden = 'kupa_odul') = 6
                     and (select sum(miktar) from kulube.ter_hareket where neden = 'kupa_odul') = 800 + 500 + 300 + 400 + 250 + 150,
                     m || ': kupa ödülleri bir kez ödendi (800 / 500 / 300, 400 / 250 / 150)');
  perform pg_temp.ok((select count(*) from kulube.muze where neden in ('kupa', 'kupa2', 'sampiyon')) = 3, m || ': şampiyon ve iki kupa müzede');
  -- sezon sonu
  perform pg_temp.ok((select count(*) from kulube.kulup where indirim > 0) = 3
                     and (select array_agg(k.indirim order by x.sira) from kulube.lig_sira(s.id) x join kulube.kulup k on k.id = x.kulup where x.sira <= 3) = '{100,50,25}',
                     m || ': lig ödülü ilk üçe (ücretsiz, yarı fiyat, %25)');
  perform pg_temp.ok(not exists (select 1 from kulube.kulup where ter <> 0)
                     and not exists (select 1 from kulube.kulup k where k.ter <> (select coalesce(sum(miktar), 0) from kulube.ter_hareket h where h.kulup_id = k.id)),
                     m || ': sezon sonunda Ter sıfır, defterle tutarlı');
  perform pg_temp.ok(not exists (select 1 from kulube.kadro where cardinality(sahada) + cardinality(yedek) > 0)
                     and not exists (select 1 from kulube.kulup where kondisyon <> '{}' or antrenman <> '{"sut":0,"pas":0,"savunma":0}'),
                     m || ': kadro, kondisyon ve antrenman sıfırlandı');
  -- haftalık işler
  perform pg_temp.ok((select count(*) from kulube.vitrin where sezon_id = s.id) = 8
                     and (select count(*) from kulube.is_kaydi where ad = 'kart_gunu') = 8
                     and (select count(*) from kulube.is_kaydi where ad = 'pazar') = 8
                     and (select count(*) from kulube.sponsor_secim) = 8,
                     m || ': 8 kart günü, 8 Pazar, 8 haftanın sponsor seçimi; her biri bir kez');
  perform pg_temp.ok((select bool_and(n = 8) from (select (select count(*) from kulube.gelen_kayit e where e.kulup_id = k.id and e.veri->>'tur' = 'haftalik_ozet') n
                       from kulube.kulup k where not k.sistem) z), m || ': herkese 8 haftalık özet');
  perform pg_temp.ok(not exists (select 1 from kulube.is_hata), m || ': zamanlanmış işte hata yok');
end $$;

select pg_temp.sezon_dene(m) from generate_series(13, 24) m \g /dev/null

-- ---------- 24'ü aşınca: sezon dolu ve sonraki sezonda öncelik ----------
select from pg_temp.kur(26);
select pg_temp.saat('2027-01-06 10:00+03');
select pg_temp.kim(pg_temp.uye(0)::text);
insert into rr values ('ac26', public.kb_sezon_ac('2027-01-11'));
select pg_temp.ok((select r->>'uyari' = 'sezon_dolu' and (r->>'menajer')::int = 26 and (r->>'bekleyecek')::int = 2 from rr where ad = 'ac26'),
                  '26 menajerle açılınca "sezon_dolu" uyarısı ve bekleyecek sayısı (2); açmayı engellemez');
select pg_temp.kim(pg_temp.uye(25)::text);
select pg_temp.ok((select r->>'yer' = 'aday' and (r->>'sira')::int = 25 and not (r->>'sigiyor')::boolean and (r->>'dolu')::int = 2
                     from (select public.kb_sezon() r) z), 'başlamadan önce 25. kulüp sırasını ve sığmadığını görüyor');
select pg_temp.saat('2027-01-11 00:00:30+03');
select from kulube.tik();
select pg_temp.ok((select count(*) from kulube.sezon_kulup) = 24 and (select count(*) from kulube.sezon_dolu) = 2
                  and (select array_agg(k.ad order by d.sira) from kulube.sezon_dolu d join kulube.kulup k on k.id = d.kulup_id) = '{"Kulüp 25","Kulüp 26"}',
                  'kuruluş sırasına göre ilk 24 sezonda; 25. ve 26. kulüp sezon dolu');
select pg_temp.ok((select count(distinct x.k) from kulube.fikstur f cross join lateral (values (f.ev), (f.dep)) x(k) join kulube.kulup k on k.id = x.k
                     where f.tur = 'lig' and not k.sistem) = 24
                  and not exists (select 1 from kulube.fikstur f join kulube.kulup k on k.id in (f.ev, f.dep) where k.ad in ('Kulüp 25', 'Kulüp 26'))
                  and not exists (select 1 from kulube.kupa_grup g join kulube.kulup k on k.id = g.kulup_id where k.ad in ('Kulüp 25', 'Kulüp 26')),
                  'bekleyen kulüpler ligde ve kupada yok; 24 takımlık lig, sistem takımı yok');
select pg_temp.ok((select count(distinct grup) from kulube.kupa_grup) = 6, '24 menajerle 6 kupa grubu');
-- 5. gün: başlangıç paketi hazırlık haftasında verilir; sezon dolu kalan kulüp onu tutar (hazırlık maçları için), yenisi verilmez
select pg_temp.ok((select count(*) from kulube.kart c join kulube.kulup k on k.id = c.kulup_id where k.ad in ('Kulüp 25', 'Kulüp 26')) = 18
                  and not exists (select 1 from kulube.kart c join kulube.kulup k on k.id = c.kulup_id where k.ad in ('Kulüp 25', 'Kulüp 26') and c.kaynak <> 'baslangic'),
                  'bekleyen kulüp hazırlıkta aldığı 9 başlangıç kartını tutuyor; başka kart verilmedi');
select pg_temp.ok((select count(*) from kulube.gelen_kayit e join kulube.kulup k on k.id = e.kulup_id where k.ad in ('Kulüp 25', 'Kulüp 26')
                     and e.veri->>'tur' = 'sezon_dolu'
                     and e.metin = 'Hocam, sezon dolu (24/24); bu sezon dışarıda kaldık. Hazırlık maçlarıyla takımı hazırlarız, sonraki sezonda öncelik bizde.') = 2
                  and not exists (select 1 from kulube.gelen_kayit e join kulube.kulup k on k.id = e.kulup_id where k.ad in ('Kulüp 25', 'Kulüp 26')
                     and e.veri->>'tur' = 'sezon_basladi'),
                  'bekleyene tek "sezon dolu" Bilgisi; "sezon başladı" yok');
select pg_temp.ok((select r->>'yer' = 'sezon_dolu' and (r->>'menajer')::int = 24 and (r->>'dolu')::int = 2 and r->'sezon'->>'durum' = 'suruyor'
                     from (select public.kb_sezon() r) z), 'kb_sezon bekleyene yer: sezon_dolu, 24/24');
select pg_temp.kim(pg_temp.uye(1)::text);
select pg_temp.ok((select r->>'yer' = 'sezonda' from (select public.kb_sezon() r) z), 'kb_sezon sezondakine yer: sezonda');
select pg_temp.ok(kulube.disarida((select id from kulube.kulup where ad = 'Kulüp 25')) and not kulube.disarida((select id from kulube.kulup where ad = 'Kulüp 1')),
                  'disarida yalnız bekleyen için doğru');
select from kulube.ter((select id from kulube.kulup where ad = 'Kulüp 25'), 5000, 'deneme', null, gen_random_uuid());
select pg_temp.ok(kulube.paket_ac((select id from kulube.kulup where ad = 'Kulüp 25'), gen_random_uuid())->>'error' = 'sezon_dolu'
                  and kulube.antrenman_sec((select id from kulube.kulup where ad = 'Kulüp 25'), 'pas')->>'error' = 'sezon_dolu'
                  and kulube.tesis_yukselt((select id from kulube.kulup where ad = 'Kulüp 25'), 'std', gen_random_uuid())->>'error' = 'sezon_dolu',
                  'bekleyende Pazar, antrenman ve tesis kapalı');
-- Pazar: bekleyene özet ve kademe ödülü yok
update kulube.kulup set meydan_puan = 300 where ad = 'Kulüp 25';
select pg_temp.saat('2027-01-17 21:00:30+03');
select from kulube.tik();
select pg_temp.ok((select count(*) from kulube.gelen_kayit e join kulube.kulup k on k.id = e.kulup_id where e.veri->>'tur' = 'haftalik_ozet' and k.ad = 'Kulüp 25') = 0
                  and (select count(*) from kulube.gelen_kayit e where e.veri->>'tur' = 'haftalik_ozet') = 24
                  and not exists (select 1 from kulube.ter_hareket h join kulube.kulup k on k.id = h.kulup_id where k.ad = 'Kulüp 25' and h.neden <> 'deneme'),
                  'Pazar: 24 kulübe haftalık özet; bekleyene özet ve kademe ödülü yok');
-- sonraki sezon: önce bekleyenler girer
update kulube.sezon set durum = 'bitti';
select pg_temp.saat('2027-03-10 10:00+03');
select pg_temp.kim(pg_temp.uye(0)::text);
select from public.kb_sezon_ac('2027-03-15');
select pg_temp.ok((select array_agg(k.ad order by o) from (select a, row_number() over () o from kulube.adaylar(1) a) z join kulube.kulup k on k.id = z.a where o <= 3)
                    = '{"Kulüp 25","Kulüp 26","Kulüp 1"}', 'yeni sezonda adayların başında önceki sezonu bekleyenler');
select pg_temp.kim(pg_temp.uye(25)::text);
select pg_temp.ok((select r->>'yer' = 'aday' and (r->>'sira')::int = 1 and (r->>'sigiyor')::boolean from (select public.kb_sezon() r) z),
                  'bekleyen yeni sezonda 1. sırada ve sığıyor');
select pg_temp.saat('2027-03-15 00:00:30+03');
select from kulube.tik();
select pg_temp.ok((select array_agg(k.ad order by k.id) from kulube.sezon_dolu d join kulube.kulup k on k.id = d.kulup_id
                     join kulube.sezon s on s.id = d.sezon_id where s.no = 2) = '{"Kulüp 23","Kulüp 24"}'
                  and exists (select 1 from kulube.sezon_kulup sk join kulube.sezon s on s.id = sk.sezon_id join kulube.kulup k on k.id = sk.kulup_id
                              where s.no = 2 and k.ad = 'Kulüp 25'),
                  '2. sezonda bekleyenler girdi; bu kez kuruluş sırasındaki son ikisi bekliyor');

-- ---------- tek tek kurallar ----------
select from pg_temp.kur(12);
-- sezon yokken Pazar kademe ödülü ödenmez (yeni sezona herkes sıfır Ter'le başlar); Meydan puanı Pazartesi yine yarıya iner
update kulube.kulup set meydan_puan = 100 where ad = 'Kulüp 1';
select pg_temp.saat('2027-01-03 21:00:30+03');
select from kulube.tik();
select pg_temp.ok(not exists (select 1 from kulube.ter_hareket), 'sezon yokken Meydan kademe ödülü ödenmiyor');
select pg_temp.saat('2027-01-04 00:00:30+03');
select from kulube.tik();
select pg_temp.ok((select meydan_puan from kulube.kulup where ad = 'Kulüp 1') = 50, 'sezon yokken de Meydan puanı Pazartesi yarıya iniyor');
select pg_temp.saat('2027-01-06 10:00+03');
select pg_temp.kim(pg_temp.uye(3)::text);
select pg_temp.ok(public.kb_sezon_ac('2027-01-11')->>'error' = 'yetki', 'sezonu yalnız yönetici açar');
select pg_temp.kim(pg_temp.uye(0)::text);
select pg_temp.ok(public.kb_sezon_ac('2027-01-12')->>'error' = 'pazartesi_degil', 'başlangıç Pazartesi olmalı');
select pg_temp.ok(public.kb_sezon_ac('2027-01-04')->>'error' = 'gecmis', 'geçmiş bir Pazartesi seçilemez');
insert into rr values ('ac', public.kb_sezon_ac('2027-01-11'));
select pg_temp.ok((select r->>'uyari' from rr where ad = 'ac') = 'menajer_sayisi', '12 menajerle açılınca uyarı döner');
select pg_temp.ok(public.kb_sezon_ac('2027-01-18')->>'error' = 'sezon_var', 'açık sezon varken yenisi açılmaz');
select pg_temp.saat('2027-01-11 00:00:30+03');
select from kulube.tik();
select pg_temp.ok((select durum = 'kurulum' and hata = 'menajer_sayisi:12' from kulube.sezon), '12 menajerle sezon başlamaz, neden yazılır');
select pg_temp.ok((public.kb_sezon()->'sezon'->>'hata') = 'menajer_sayisi:12' and not (public.kb_sezon()->'sezon' ? 'tohum'), 'yönetici nedeni görür; kura tohumu görünmez');
select pg_temp.ok((select r->'sezon'->>'durum' = 'bekliyor' and (r->>'menajer')::int = 12 and (r->>'en_az')::int = 13 and (r->>'en_cok')::int = 24
                     and r->>'yer' = 'kulup_yok' from (select public.kb_sezon() r) z), 'kb_sezon: durum bekliyor, 12/13; kulübü olmayana yer kulup_yok');
-- 13. menajer gelince bir sonraki dakikada başlar
insert into private.members (user_id, role, status, team_id) values (pg_temp.uye(13), 'uye', 'onayli', 1);
select pg_temp.kim(pg_temp.uye(13)::text);
select from public.kb_kulup_ac('Geç Gelen');
select pg_temp.saat('2027-01-11 00:01:30+03');
select from kulube.tik();
select pg_temp.ok((select durum = 'suruyor' and hata is null from kulube.sezon), '13. menajer gelince sezon başladı');
select pg_temp.ok(not (public.kb_ben()->'sezon' ? 'tohum'), 'kb_ben kura tohumunu vermiyor');
-- aynı dakikada iki kez çalışmak bir şey değiştirmez
select pg_temp.saat('2027-01-12 12:00:30+03');
select from kulube.tik();
select from kulube.tik();
select pg_temp.ok((select count(*) from kulube.vitrin) = 1 and (select count(*) from kulube.is_kaydi where ad = 'kart_gunu') = 1, 'kart günü işi iki kez çalışmıyor');
select pg_temp.ok(not exists (select 1 from kulube.artirma), 'Haftanın oyuncusu belli değilse açık artırma açılmıyor');
-- ---------- gerçek maç: sahadan kartlar ve Haftanın oyuncusu ----------
-- 18 Ocak Pazartesi maçı: S1 notu 8, S2 ve S3 7,5 (S3'ün gol + asisti fazla), S4 7, misafir 9 (aday olamaz). Boş, eski, bitmemiş ve dış maç işlenmez.
create temp table pid as select name, id from public.players;
insert into public.players (name, pos, attrs, team_id, guest) values ('Misafir2', 'Forvet', '{"sut":80}', 1, true);
insert into public.matches (date, state, kind, stats, notes, motm, finished_at, team_id) values
  ('2027-01-18', 'bitti', 'ic', jsonb_build_object((select id from pid where name = 'S2'), '{"g":1}'::jsonb, (select id from pid where name = 'S3'), '{"g":1,"a":2}'::jsonb),
   jsonb_build_object((select id from pid where name = 'S1'), '{"n":8}'::jsonb, (select id from pid where name = 'S2'), '{"n":7.5}'::jsonb,
                      (select id from pid where name = 'S3'), '{"n":7.5}'::jsonb, (select id from pid where name = 'S4'), '{"n":7}'::jsonb,
                      (select id from public.players where name = 'Misafir2'), '{"n":9}'::jsonb),
   null, '2027-01-18 22:10+03', 1),
  ('2027-01-18', 'bitti', 'ic', '{}', '{}', null, '2027-01-18 22:10+03', 1),
  ('2027-01-04', 'bitti', 'ic', '{}', jsonb_build_object((select id from pid where name = 'S9'), '{"n":7.5}'::jsonb), null, '2027-01-04 22:10+03', 1),   -- 6. gün: defansın geçmişi 7,5
  ('2027-01-18', 'bitti', 'dis', '{}', jsonb_build_object((select id from pid where name = 'S9'), '{"n":9}'::jsonb), null, '2027-01-18 22:10+03', 1),
  ('2027-01-18', 'takim', 'ic', '{}', jsonb_build_object((select id from pid where name = 'S9'), '{"n":9}'::jsonb), null, null, 1);
select pg_temp.saat('2027-01-19 12:00:30+03');
select from kulube.tik();
select from kulube.tik();
select pg_temp.ok((select count(*) from kulube.saha_mac) = 1, 'gerçek maç notları yazılınca bir kez işleniyor (boş, eski, dış ve bitmemiş maç işlenmiyor)');
select pg_temp.ok((select bool_and(adaylar = array[(select id from pid where name = 'S1'), (select id from pid where name = 'S3'), (select id from pid where name = 'S2')])
                     and count(*) = 13 and bool_and(durum = 'bekliyor') from kulube.saha_secim),
                  'her menajere aynı 3 aday mevki içi nota göre (K ort. 7,75 bu maçtan, D ort. 7,5 geçmişten): S1 +0,25, S3 0, S2 −0,25; misafir aday değil');
select pg_temp.ok((select count(*) from kulube.gelen_kayit e where e.tur = 'is' and e.veri->>'tur' = 'sahadan_kart') = 13,
                  'gelen kutusunda İş: Sahadan kart seç');
select pg_temp.ok((select count(*) = 1 and bool_and(player_id = (select id from pid where name = 'S1'))
                          and bool_and((kapanis at time zone 'Europe/Istanbul') = '2027-01-20 21:00') from kulube.artirma),
                  'Haftanın oyuncusu (en yüksek not) açık artırmada, Çarşamba 21.00''de bitiyor');
-- seçim
select pg_temp.kim(pg_temp.uye(1)::text);
select pg_temp.ok(public.kb_saha_sec((select match_id from kulube.saha_secim limit 1), (select id from pid where name = 'S4'), gen_random_uuid())->>'error' = 'aday',
                  'aday olmayan oyuncu seçilemez');
insert into rr values ('sec1', public.kb_saha_sec((select match_id from kulube.saha_secim limit 1), (select id from pid where name = 'S3'), '00000000-0000-4000-8000-00000000aa01'));
select pg_temp.ok((select r->>'kart' = 'yeni' from rr where ad = 'sec1')
                  and exists (select 1 from kulube.kart c join kulube.kulup k on k.id = c.kulup_id
                              where k.ad = 'Kulüp 1' and c.player_id = (select id from pid where name = 'S3') and c.kademe = 0 and c.kaynak = 'sahadan'),
                  'seçilen sahadan kart Bronz geliyor');
select pg_temp.ok((public.kb_saha_sec((select match_id from kulube.saha_secim limit 1), (select id from pid where name = 'S3'), '00000000-0000-4000-8000-00000000aa01')->>'tekrar')::boolean,
                  'aynı istek ikinci kez gelince ilk sonuç dönüyor');
select pg_temp.ok(public.kb_saha_sec((select match_id from kulube.saha_secim limit 1), (select id from pid where name = 'S2'), gen_random_uuid())->>'error' = 'yok',
                  'bir maçtan bir kart seçilir');
-- elde daha iyisi varsa Ter döner
select pg_temp.kim(pg_temp.uye(2)::text);
insert into kulube.kart (kulup_id, sezon_id, player_id, kademe, kaynak) select k.id, s.id, (select id from pid where name = 'S2'), 1, 'paket'
  from kulube.kulup k, kulube.sezon s where k.ad = 'Kulüp 2' on conflict do nothing;
select pg_temp.ok((select bool_or((a->>'kadronda')::boolean and (a->>'ter')::int = round(kulube.deger((select id from pid where name = 'S2'), 0) / 2.0))
                   from jsonb_array_elements(public.kb_saha()->'secimler'->0->'adaylar') a), 'seçim ekranı "Kadronda var · +X Ter" bilgisini veriyor');
insert into rr values ('sec2', public.kb_saha_sec((select match_id from kulube.saha_secim limit 1), (select id from pid where name = 'S2'), gen_random_uuid()));
select pg_temp.ok((select r->>'kart' = 'var' and (r->>'ter')::int > 0 from rr where ad = 'sec2')
                  and (select ter from kulube.kulup where ad = 'Kulüp 2') = (select (r->>'ter')::int from rr where ad = 'sec2'),
                  'elde daha iyisi varsa kartın değerinin yarısı Ter olarak dönüyor');
-- bir sonraki gerçek maç: seçmeyenlere adayların birincisi verilir; veri Çarşamba 21.00'den sonra işlendiyse o hafta artırma yok
insert into public.matches (date, state, kind, stats, notes, finished_at, team_id) values
  ('2027-01-25', 'bitti', 'ic', '{}', jsonb_build_object((select id from pid where name = 'S7'), '{"n":8}'::jsonb, (select id from pid where name = 'S8'), '{"n":6}'::jsonb), '2027-01-25 22:10+03', 1);
select pg_temp.saat('2027-01-28 10:00+03');
select from kulube.tik();
select pg_temp.ok((select count(*) from kulube.saha_secim where durum = 'otomatik' and secilen = (select id from pid where name = 'S1')) = 11
                  and (select count(*) from kulube.saha_secim where durum = 'secti') = 2,
                  'bir sonraki gerçek maçta seçmeyen 11 menajere adayların birincisi verildi');
select pg_temp.ok((select count(*) from kulube.saha_secim where durum = 'bekliyor' and cardinality(adaylar) = 2) = 13, 'yeni maçın seçimi açıldı (notu olan 2 oyuncu)');
select pg_temp.ok((select count(*) from kulube.artirma) = 1 and exists (select 1 from kulube.hafta_oyuncu where hafta = 3),
                  'veri Çarşamba 21.00''den sonra işlenince o hafta açık artırma açılmıyor');
-- kart değeri çarpanı: haftada en çok ±%10, toplamda %70 – %130
select pg_temp.ok(kulube.carpan_uygula(1, (select id from public.players where name = 'S6'), 25) = 110, 'çarpan değişimi en çok +%10');
select pg_temp.ok(kulube.carpan_uygula(1, (select id from public.players where name = 'S6'), -40) = 99, 'değişim en çok −%10, çarpılarak (110 × 0,90 = 99)');
select pg_temp.ok(kulube.carpan_uygula(1, (select id from public.players where name = 'S6'), 10) = 109
                  and kulube.carpan_uygula(1, (select id from public.players where name = 'S6'), 10) = 110, 'aynı hafta haftanın başına göre en çok +%10');
select pg_temp.saat('2027-01-26 12:00+03');
select from kulube.carpan_uygula(1, (select id from public.players where name = 'S6'), -10);
select pg_temp.saat('2027-02-02 12:00+03');
select from kulube.carpan_uygula(1, (select id from public.players where name = 'S6'), -10);
select pg_temp.saat('2027-02-09 12:00+03');
select from kulube.carpan_uygula(1, (select id from public.players where name = 'S6'), -10);
select pg_temp.saat('2027-02-16 12:00+03');
select from kulube.carpan_uygula(1, (select id from public.players where name = 'S6'), -10);
select pg_temp.saat('2027-02-23 12:00+03');
select pg_temp.ok(kulube.carpan_uygula(1, (select id from public.players where name = 'S6'), -10) = 70, 'çarpan toplamda %70''in altına inmiyor');
-- telefon zamanlanmış işleri çağıramaz
select pg_temp.kim(pg_temp.uye(1)::text);
set local role authenticated;
do $$ begin perform kulube.tik(); raise exception 'BAŞARISIZ: telefon tik çağırabildi'; exception when insufficient_privilege then raise notice 'tamam  telefon zamanlanmış işi çağıramıyor'; end $$;
reset role;
-- iptal
truncate kulube.sezon cascade;
select pg_temp.kim(pg_temp.uye(0)::text);
select pg_temp.saat('2027-03-01 10:00+03');
select from public.kb_sezon_ac('2027-03-08');
insert into rr values ('iptal', public.kb_sezon_iptal());
select pg_temp.ok((select (r->>'ok')::boolean from rr where ad = 'iptal') and not exists (select 1 from kulube.sezon), 'başlamamış sezon iptal edilebiliyor');

-- ---------- hızlı test modu: 1 oyun haftası = 1 gerçek gün (yalnız test bayrağı açıkken) ----------
create function pg_temp.hizli_dene() returns void language plpgsql as $$
declare gun integer; sa text; t timestamptz; s kulube.sezon; k1 bigint; c bigint; g0 date; r jsonb;
begin
  perform setseed(0.42);
  perform pg_temp.kur(17);
  update kulube.test set acik = true, izin = array[pg_temp.uye(0)];
  perform pg_temp.kim(pg_temp.uye(0)::text);
  insert into kulube.sezon (team_id, no, baslangic, ilk_baslangic, hafta, durum, hizli) values (1, 1, '2026-12-14', '2026-12-14', 1, 'kurulum', true);
  perform pg_temp.ok(kulube.hizli(), 'hızlı: bayrak açık ve hızlı sezon kurulumdayken hızlı mod açık');
  select id into k1 from kulube.kulup where ad = 'Kulüp 1';
  for gun in 0 .. 8 loop
    foreach sa in array array['00:00:30', '00:30', '01:00', '04:00', '09:00:30', '10:00', '12:31', '17:00:30', '19:31', '21:31', '22:30:30'] loop
      t := (('2026-12-14'::date + gun) + sa::time) at time zone 'Europe/Istanbul';
      perform pg_temp.saat(t);
      if sa in ('12:31', '19:31', '21:31') then perform pg_temp.oyna(); end if;
      perform kulube.tik();
      exit when gun = 8;
      if gun = 0 and sa = '00:00:30' then
        select * into s from kulube.sezon where team_id = 1;
        perform pg_temp.ok(s.durum = 'suruyor' and s.hafta = 1, 'hızlı: sezon 14 Aralık 00.00''da başladı');
        perform pg_temp.ok((select bool_and((f.zaman at time zone 'Europe/Istanbul')::time = case when f.tur_no % 2 = 1 then time '12:30' else time '19:30' end
                                            and (f.zaman at time zone 'Europe/Istanbul')::date = '2026-12-14'::date + (f.tur_no - 1) / 2)
                              from kulube.fikstur f where f.sezon_id = s.id and f.tur = 'lig'),
                           'hızlı: her gün iki lig turu, 12.30 ve 19.30; 16 tur 8 günde');
        perform pg_temp.ok((select bool_and((f.zaman at time zone 'Europe/Istanbul')::time = time '21:30'
                                            and (f.zaman at time zone 'Europe/Istanbul')::date = '2026-12-14'::date + f.hafta - 1)
                              from kulube.fikstur f where f.sezon_id = s.id and f.tur <> 'lig'),
                           'hızlı: kupa maçları o günün 21.30''unda (grup 1. – 3. gün)');
        r := public.kb_sezon();
        perform pg_temp.ok(r->'sezon'->>'bitis' = '2026-12-21' and (r->'sezon'->>'hizli')::boolean, 'hızlı: kb_sezon bitişi 21 Aralık, hızlı işaretli');
        perform kulube.ter(k1, 5000, 'deneme', null, gen_random_uuid());
      end if;
      if gun = 0 and sa = '00:30' then
        g0 := kulube.oyun_gunu();
        perform pg_temp.ok((kulube.antrenman_sec(k1, 'pas')->>'ok')::boolean, 'hızlı: 00.30 antrenman');
        update kulube.kulup set meydan_hak = 0, meydan_hak_gun = g0 where id = k1;
        select min(x.id) into c from kulube.kart x where x.kulup_id = k1;
        update kulube.kulup set kondisyon = jsonb_build_object(c::text, 5000), kond_zaman = kulube.simdi() where id = k1;
      end if;
      if gun = 0 and sa = '01:00' then
        perform pg_temp.ok(kulube.oyun_gunu() = g0 and kulube.antrenman_sec(k1, 'sut')->>'error' = 'bugun_yapildi', 'hızlı: aynı oyun gününde ikinci antrenman yok');
      end if;
      if gun = 0 and sa = '04:00' then
        perform pg_temp.ok(kulube.oyun_gunu() = g0 + 1 and (kulube.antrenman_sec(k1, 'sut')->>'ok')::boolean,
                           'hızlı: ≈ 3 sa 25 dk sonra yeni oyun günü; antrenman yeniden açık');
        perform pg_temp.ok(kulube.meydan_hak((select k from kulube.kulup k where k.id = k1)) = 3, 'hızlı: yeni oyun gününde Meydan hakkı 3');
        perform pg_temp.ok(((kulube.kond_simdi(k1))->>c::text)::int between 6150 and 6300,
                           'hızlı: kondisyon 3,5 saatte ≈ 1 oyun günü toparlandı (' || ((kulube.kond_simdi(k1))->>c::text) || ')');
      end if;
      if sa = '10:00' and gun in (0, 1) then
        perform pg_temp.ok((kulube.paket_ac(k1, gen_random_uuid())->>'fiyat')::int = 350 and (kulube.paket_ac(k1, gen_random_uuid())->>'fiyat')::int = 440,
                           'hızlı: ' || (gun + 1) || '. gün paket 350, sonra 440 (fiyat her gerçek gün başa döner)');
      end if;
      if gun = 0 and sa = '09:00:30' then
        perform pg_temp.ok((select count(*) from kulube.vitrin where sezon_id = s.id) = 1, 'hızlı: kart günü 09.00''da (vitrin kuruldu)');
      end if;
      if gun = 3 and sa = '00:00:30' then
        perform pg_temp.ok((select hafta from kulube.sezon where id = s.id) = 4 and (select count(*) from kulube.fikstur where sezon_id = s.id and asama = 'ceyrek') >= 4,
                           'hızlı: 4. gün 4. oyun haftası; gruplar bitti, ağaç kuruldu');
      end if;
    end loop;
  end loop;
  select * into s from kulube.sezon where team_id = 1;
  perform pg_temp.ok(s.durum = 'bitti' and not kulube.hizli(), 'hızlı: sezon 22 Aralık 00.00''da bitti; hızlı mod kapandı');
  perform pg_temp.ok(not exists (select 1 from kulube.fikstur f left join kulube.mac mc on mc.id = f.mac_id where f.sezon_id = s.id and coalesce(mc.durum, '') <> 'bitti'),
                     'hızlı: bütün maçlar (lig, grup, eleme) 8 günde oynandı');
  perform pg_temp.ok((select count(*) from kulube.is_kaydi where ad = 'kart_gunu') = 8 and (select count(*) from kulube.is_kaydi where ad = 'pazar') = 8
                     and (select count(*) from kulube.vitrin where sezon_id = s.id) = 8,
                     'hızlı: 8 kart günü (09.00) ve 8 Pazar işi (22.30), her biri bir kez');
  perform pg_temp.ok((select bool_and(n = 8) from (select (select count(*) from kulube.gelen_kayit e where e.kulup_id = k.id and e.veri->>'tur' = 'haftalik_ozet') n
                       from kulube.kulup k where not k.sistem) z), 'hızlı: herkese 8 haftalık özet');
  perform pg_temp.ok((select count(*) from kulube.ter_hareket where neden = 'kupa_odul') = 6, 'hızlı: kupa ödülleri bir kez ödendi');
  perform pg_temp.ok(not exists (select 1 from kulube.is_hata), 'hızlı: zamanlanmış işte hata yok');
  -- bayrak kapalıyken hızlı işaret hiçbir şey yapmaz
  update kulube.test set acik = false;
  update kulube.sezon set durum = 'kurulum' where id = s.id;
  perform pg_temp.ok(not kulube.hizli() and kulube.gun_kat() = 1
                     and kulube.sezon_an('2026-12-14', 1, 1, time '21:30') = '2026-12-15 21:30+03'
                     and kulube.hafta_bas() = date_trunc('week', kulube.simdi() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul',
                     'hızlı: bayrak kapalıyken takvim ve sayaçlar gerçek hafta');
  update kulube.sezon set durum = 'bitti' where id = s.id;
end $$;
select pg_temp.hizli_dene();

rollback;
\echo Tamam: Kulübe sezon testleri geçti.
