-- Kulübe · gizli test hazırlığı, 5. gün (takvimde 10 Aralık) + Ekranlar'ın üç Pazar isteği. Canlıya uygulanmadı.
-- 1. Hazırlık haftası (sezon "kurulum"da, süren sezon yokken; kulube-test-hazirlik-plan.md, 7. madde):
--    - Kulüp kurulunca ya da sezon açılınca başlangıç paketi hemen verilir (tetikleyiciler); aynı kartlar sezon boyunca kalır, kadro sezon
--      başında bozulmaz. Kadro ve plan açık.
--    - Pazar (paket, vitrin, satış, açık artırma), tesis, antrenman kapalı (hata "hazirlik"); sponsor zaten süren sezonda.
--    - Meydan ödülsüz (puan, Ter, sponsor sayılmaz; canlı Meydan dahil). Aynısı sezon dolu kulübün Meydan'ına. Özet: odulsuz: true, sıfırlar.
-- 2. Yönetici test paneli: kb_test_durum, kb_test_durdur (süren test sezonunu ödülsüz kapatır), kb_test_sil (açılış silmesi; önce aynı
--    veritabanında yedek şeması, 30 gün sonra silinir). Yelek tablolarına ve Ultimate'a dokunulmaz.
-- 3. Ekranlar istekleri 7 – 9: satın alınacak kartlarda (vitrin, paket, açık artırma) reyting, mevki ve değer; sıradaki vitrinin zamanı;
--    sahadan kart adaylarında maç notu, gol, asist. Rakip takımın gücü yine gitmez (karar 13).

alter table kulube.sezon add column if not exists durduruldu boolean not null default false;

-- ---------- hazırlık haftası ----------
-- takımın hazırlıktaki sezonu (kurulum; süren sezon yokken)
create or replace function kulube.hazirlik_sezon(p_team integer) returns kulube.sezon language sql stable security definer set search_path to '' as $f$
  select s from kulube.sezon s where s.team_id = p_team and s.durum = 'kurulum'
    and not exists (select 1 from kulube.sezon x where x.team_id = p_team and x.durum = 'suruyor') order by s.no desc limit 1
$f$;
create or replace function kulube.hazirlik(p_kulup bigint) returns boolean language sql stable security definer set search_path to '' as $f$
  select coalesce((select (kulube.hazirlik_sezon(k.team_id)).id is not null from kulube.kulup k where k.id = p_kulup), false)
$f$;
-- kartların bağlı olduğu sezon: süren sezon, yoksa hazırlıktaki sezon
create or replace function kulube.kart_sezonu(p_team integer) returns kulube.sezon language sql stable security definer set search_path to '' as $f$
  select coalesce(kulube.aktif_sezon(p_team), kulube.hazirlik_sezon(p_team))
$f$;
-- kadroda yalnız var olan (ve verilirse o sezonun) kartlar kalır
create or replace function kulube.kadro_suz(p_kulup bigint, p_sezon bigint) returns void language sql security definer set search_path to '' as $f$
  update kulube.kadro d set
    sahada = coalesce(array(select x from unnest(d.sahada) with ordinality u(x, o)
                            where exists (select 1 from kulube.kart c where c.id = x and (p_sezon is null or c.sezon_id = p_sezon)) order by o), '{}'),
    yedek = coalesce(array(select x from unnest(d.yedek) with ordinality u(x, o)
                           where exists (select 1 from kulube.kart c where c.id = x and (p_sezon is null or c.sezon_id = p_sezon)) order by o), '{}'),
    guncelleme = kulube.simdi()
  where d.kulup_id = p_kulup
$f$;

-- başlangıç paketi hazırlık haftasında: yeni kulübe hemen, sezon açılınca var olan menajerlere
create or replace function kulube.hazirlik_kulup_tg() returns trigger language plpgsql security definer set search_path to '' as $f$
declare s kulube.sezon;
begin
  s := kulube.hazirlik_sezon(new.team_id);
  if s.id is not null then perform kulube.baslangic(new.id, s.id); end if;
  return null;
end $f$;
drop trigger if exists kulup_hazirlik on kulube.kulup;
create trigger kulup_hazirlik after insert on kulube.kulup for each row when (not new.sistem) execute function kulube.hazirlik_kulup_tg();

create or replace function kulube.hazirlik_sezon_tg() returns trigger language plpgsql security definer set search_path to '' as $f$
declare k bigint;
begin
  -- (kararlı işlevler bu komutun eklediği satırı görmez; doğrudan sorulur)
  if exists (select 1 from kulube.sezon x where x.team_id = new.team_id and x.durum = 'suruyor') then return null; end if;
  for k in select x from kulube.adaylar(new.team_id) x loop perform kulube.baslangic(k, new.id); end loop;
  return null;
end $f$;
drop trigger if exists sezon_hazirlik on kulube.sezon;
create trigger sezon_hazirlik after insert on kulube.sezon for each row when (new.durum = 'kurulum') execute function kulube.hazirlik_sezon_tg();

-- ---------- Pazar okumaları (Ekranlar istekleri 7, 8) ----------
-- satın alınacak kartın görünüşü: motor kartı (reyting, mevki, özellikler; kart kaydı yok) ve değeri
create or replace function kulube.satis_karti(p_player uuid, p_kademe integer) returns jsonb language sql stable security definer set search_path to '' as $f$
  select (kulube.oyuncu_kart(p_player, p_kademe) - 'id') || jsonb_build_object('deger', kulube.deger(p_player, least(p_kademe, 2)))
$f$;
-- sıradaki vitrin yenilemesi: bu haftanın kart günü henüz gelmediyse o, yoksa sonraki haftanınki; son haftadan sonra ve sezon yokken null
create or replace function kulube.vitrin_sonraki(p_team integer) returns timestamptz language plpgsql stable security definer set search_path to '' as $f$
declare s kulube.sezon := kulube.kart_sezonu(p_team); an timestamptz;
begin
  if s.id is null then return null; end if;
  if s.durum = 'kurulum' then return kulube.sezon_an(s.baslangic, 1, 1, time '12:00'); end if;
  an := kulube.sezon_an(s.baslangic, s.hafta, 1, time '12:00');
  if kulube.simdi() < an then return an; end if;
  if s.hafta < 8 then return kulube.sezon_an(s.baslangic, s.hafta + 1, 1, time '12:00'); end if;
  return null;
end $f$;

-- kulube.paket_ac: hazırlık haftasında kapalı + açılan kartların reyting, mevki, değeri (Ekranlar isteği 7)
CREATE OR REPLACE FUNCTION kulube.paket_ac(p_kulup bigint, p_istek uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare b record; k kulube.kulup; s kulube.sezon; fiyat integer; iade integer := 0; i integer; p uuid; kd integer; durum text; d integer;
        kartlar jsonb := '[]'::jsonb; r jsonb;
begin
  b := kulube.basla_k(p_kulup, p_istek);
  if b.me is null then return kulube.hata('kulup_yok'); end if;
  if kulube.disarida(b.me) then return kulube.hata('sezon_dolu'); end if;   -- sezon dolu kulüp: Pazar, tesis, antrenman, sahadan kart kapalı
  if kulube.hazirlik(b.me) then return kulube.hata('hazirlik'); end if;   -- hazırlık haftası: Pazar, tesis, antrenman kapalı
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
    kartlar := kartlar || (kulube.satis_karti(p, kd) || jsonb_build_object('player_id', p, 'kademe', kd, 'sonuc', durum, 'iade', d));
  end loop;
  insert into kulube.paket (kulup_id, sezon_id, fiyat, kartlar, zaman) values (k.id, s.id, fiyat, kartlar, kulube.simdi());
  perform kulube.ter(k.id, iade - fiyat, 'paket', null, p_istek);
  r := jsonb_build_object('ok', true, 'fiyat', fiyat, 'iade', iade, 'kartlar', kartlar,
         'ter', (select ter from kulube.kulup where id = k.id), 'sonraki_fiyat', kulube.paket_fiyat(kulube.paket_sayisi(k.id)));
  return kulube.bitir(k.id, p_istek, 'paket', r);
end $function$;

-- kulube.sat: hazırlık haftasında kapalı
CREATE OR REPLACE FUNCTION kulube.sat(p_kulup bigint, p_kart bigint, p_istek uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare b record; c kulube.kart; s kulube.sezon; f integer; r jsonb;
begin
  b := kulube.basla_k(p_kulup, p_istek);
  if b.me is null then return kulube.hata('kulup_yok'); end if;
  if kulube.disarida(b.me) then return kulube.hata('sezon_dolu'); end if;   -- sezon dolu kulüp: Pazar, tesis, antrenman, sahadan kart kapalı
  if kulube.hazirlik(b.me) then return kulube.hata('hazirlik'); end if;   -- hazırlık haftası: Pazar, tesis, antrenman kapalı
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
end $function$;

-- kulube.vitrin_al: hazırlık haftasında kapalı
CREATE OR REPLACE FUNCTION kulube.vitrin_al(p_kulup bigint, p_player uuid, p_istek uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare b record; k kulube.kulup; s kulube.sezon; v kulube.vitrin; x jsonb; r jsonb;
begin
  b := kulube.basla_k(p_kulup, p_istek);
  if b.me is null then return kulube.hata('kulup_yok'); end if;
  if kulube.disarida(b.me) then return kulube.hata('sezon_dolu'); end if;   -- sezon dolu kulüp: Pazar, tesis, antrenman, sahadan kart kapalı
  if kulube.hazirlik(b.me) then return kulube.hata('hazirlik'); end if;   -- hazırlık haftası: Pazar, tesis, antrenman kapalı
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
end $function$;

-- kulube.tesis_yukselt: hazırlık haftasında kapalı
CREATE OR REPLACE FUNCTION kulube.tesis_yukselt(p_kulup bigint, p_tesis text, p_istek uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare b record; k kulube.kulup; sv integer; mal integer; r jsonb;
begin
  b := kulube.basla_k(p_kulup, p_istek);
  if b.me is null then return kulube.hata('kulup_yok'); end if;
  if kulube.disarida(b.me) then return kulube.hata('sezon_dolu'); end if;   -- sezon dolu kulüp: Pazar, tesis, antrenman, sahadan kart kapalı
  if kulube.hazirlik(b.me) then return kulube.hata('hazirlik'); end if;   -- hazırlık haftası: Pazar, tesis, antrenman kapalı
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
end $function$;

-- kulube.teklif_ver: hazırlık haftasında kapalı
CREATE OR REPLACE FUNCTION kulube.teklif_ver(p_kulup bigint, p_artirma bigint, p_miktar integer, p_istek uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare b record; k kulube.kulup; a kulube.artirma; en_az integer; uz interval := make_interval(mins => kulube.ai('{artirma,uzama_dk}')); r jsonb;
begin
  b := kulube.basla_k(p_kulup, p_istek);
  if b.me is null then return kulube.hata('kulup_yok'); end if;
  if kulube.disarida(b.me) then return kulube.hata('sezon_dolu'); end if;   -- sezon dolu kulüp: Pazar, tesis, antrenman, sahadan kart kapalı
  if kulube.hazirlik(b.me) then return kulube.hata('hazirlik'); end if;   -- hazırlık haftası: Pazar, tesis, antrenman kapalı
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
end $function$;

-- kulube.antrenman_sec: hazırlık haftasında kapalı
CREATE OR REPLACE FUNCTION kulube.antrenman_sec(p_kulup bigint, p_ozellik text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare b record; k kulube.kulup; art integer; top integer;
begin
  b := kulube.basla_k(p_kulup, null);
  if b.me is null then return kulube.hata('kulup_yok'); end if;
  if kulube.disarida(b.me) then return kulube.hata('sezon_dolu'); end if;   -- sezon dolu kulüp: Pazar, tesis, antrenman, sahadan kart kapalı
  if kulube.hazirlik(b.me) then return kulube.hata('hazirlik'); end if;   -- hazırlık haftası: Pazar, tesis, antrenman kapalı
  if p_ozellik is null or p_ozellik not in ('sut', 'pas', 'savunma') then return kulube.hata('ozellik'); end if;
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
end $function$;

-- kulube.kadro_kaydet: hazırlık haftasında da açık
CREATE OR REPLACE FUNCTION kulube.kadro_kaydet(p_kulup bigint, p_sahada bigint[], p_yedek bigint[], p_plan jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare b record; k kulube.kulup; s kulube.sezon; hepsi bigint[] := coalesce(p_sahada, '{}') || coalesce(p_yedek, '{}'); tl jsonb := '[]'::jsonb; x jsonb; yplan jsonb;
begin
  if p_kulup is not null and exists (select 1 from kulube.mac m where (m.ev = p_kulup or m.dep = p_kulup) and m.tur in ('lig', 'kupa')
                                       and m.durum in ('bekliyor', 'oynuyor') and coalesce(m.t0, m.zaman) <= kulube.simdi()) then
    return kulube.hata('mac_suruyor');
  end if;
  b := kulube.basla_k(p_kulup, null);
  if b.me is null then return kulube.hata('kulup_yok'); end if;
  select * into k from kulube.kulup where id = b.me;
  s := kulube.kart_sezonu(k.team_id);   -- süren sezon ya da hazırlık haftası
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
end $function$;

-- kulube.sezon_baslat: hazırlıktaki kadro korunur
CREATE OR REPLACE FUNCTION kulube.sezon_baslat(p_sezon bigint)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s kulube.sezon; m integer; k bigint; f bigint; gerek integer := kulube.sezon_en_az(); cok integer := kulube.sezon_en_cok();
        yeni date; ilk record; ad text; i integer := 0;
begin
  select * into s from kulube.sezon where id = p_sezon for update;
  if s.durum <> 'kurulum' then return false; end if;
  select count(*) into m from kulube.adaylar(s.team_id);
  if m < gerek then
    update kulube.sezon set hata = 'menajer_sayisi:' || m where id = s.id;
    for k in select x from kulube.adaylar(s.team_id) x loop
      perform kulube.gelen_yaz(k, 'bilgi', 'sezon_bekliyor:' || s.id,
        'Hocam, sezon ' || gerek || '. menajeri bekliyor (' || m || '/' || gerek || '). Sayı tamamlanınca bir sonraki Pazartesi başlar.',
        jsonb_build_object('tur', 'sezon_bekliyor', 'sezon', s.no, 'menajer', m, 'gerek', gerek));
    end loop;
    return false;
  end if;
  -- başlangıç Pazartesisi geçtiyse bir sonraki Pazartesi 00.00'a ertelenir
  if kulube.bugun() > s.baslangic then
    yeni := (kulube.hafta_bas() at time zone 'Europe/Istanbul')::date + 7 / kulube.gun_kat();   -- hızlı modda ertesi gün
    update kulube.sezon set ilk_baslangic = coalesce(ilk_baslangic, baslangic), baslangic = yeni, hata = null where id = s.id;
    for k in select x from kulube.adaylar(s.team_id) x loop
      perform kulube.gelen_yaz(k, 'bilgi', 'sezon_bekliyor:' || s.id,
        'Hocam, menajer sayısı tamam (' || least(m, cok) || '). ' || s.no || '. sezon ' || kulube.tarih_yaz(yeni) || ' ' || kulube.gun_adi(yeni) || ' 00.00''da başlıyor.',
        jsonb_build_object('tur', 'sezon_ertelendi', 'sezon', s.no, 'baslangic', yeni, 'menajer', least(m, cok)));
    end loop;
    return false;
  end if;
  -- katılımcılar: öncelik sırasıyla ilk 24; sonrakiler sezon dolu
  for k in select x from kulube.adaylar(s.team_id) x loop
    i := i + 1;
    if i <= cok then
      insert into kulube.sezon_kulup (sezon_id, kulup_id) values (s.id, k);
    else
      insert into kulube.sezon_dolu (sezon_id, kulup_id, sira) values (s.id, k, i);
      perform kulube.gelen_yaz(k, 'bilgi', 'sezon_dolu:' || s.id,
        'Hocam, sezon dolu (' || cok || '/' || cok || '); bu sezon dışarıda kaldık. Hazırlık maçlarıyla takımı hazırlarız, sonraki sezonda öncelik bizde.',
        jsonb_build_object('tur', 'sezon_dolu', 'sezon', s.no, 'sira', i, 'en_cok', cok));
      update kulube.gelen_kayit set okundu = coalesce(okundu, kulube.simdi()) where kulup_id = k and anahtar = 'sezon_bekliyor:' || s.id;
    end if;
  end loop;
  delete from kulube.deger_carpan where team_id = s.team_id;   -- sezon başında herkesin çarpanı %100 (Mantık kararı)
  perform kulube.lig_kur(s.id);
  perform kulube.kupa_kur(s.id);
  for k in select x from kulube.menajerler(s.team_id) x loop
    perform kulube.baslangic(k, s.id);
    perform kulube.kadro_suz(k, s.id);   -- hazırlık haftasında kurulan kadro kalır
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
end $function$;

-- public.kb_sezon_iptal: kadrodan silinen kartlar çıkar
CREATE OR REPLACE FUNCTION public.kb_sezon_iptal()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t integer := private.cur_team(); n integer;
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_admin() then return kulube.hata('yetki'); end if;
  delete from kulube.sezon where team_id = t and durum = 'kurulum';
  get diagnostics n = row_count;
  if n = 0 then return kulube.hata('yok'); end if;
  perform kulube.kadro_suz(k.id, null) from kulube.kulup k where k.team_id = t;
  return jsonb_build_object('ok', true);
end $function$;

-- public.kb_kulup_ac
CREATE OR REPLACE FUNCTION public.kb_kulup_ac(p_ad text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  if n = 0 then select count(*) into n from kulube.kart c where c.kulup_id = yeni; end if;   -- hazırlık haftasında tetikleyici verdi
  return jsonb_build_object('ok', true, 'id', yeni, 'baslangic', n);
end $function$;

-- kulube.meydan_sonuc: hazırlık ve sezon dolu kulüpte ödülsüz
CREATE OR REPLACE FUNCTION kulube.meydan_sonuc(p_mac bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare m kulube.mac; d numeric; k numeric; puan integer; galip integer; once integer; sonra integer; ter integer := 0;
begin
  select * into m from kulube.mac where id = p_mac for update;
  if m.id is null or m.tur <> 'meydan' or m.durum <> 'bitti' or m.meydan_islendi then return null; end if;
  galip := (m.sonuc->>'galip')::int;
  if kulube.hazirlik(m.ev) or kulube.disarida(m.ev) then   -- hazırlık maçı: puan, Ter, sponsor sayılmaz (iki taraf için de)
    select meydan_puan into once from kulube.kulup where id = m.ev;
    update kulube.mac set meydan_islendi = true,
      meydan_ozet = jsonb_build_object('galip', galip = 0, 'puan', 0, 'yeni_puan', once, 'kademe', kulube.kademe_adi(once), 'ter', 0, 'odulsuz', true)
    where id = m.id;
    return jsonb_build_object('puan', 0, 'odulsuz', true);
  end if;
  d := (coalesce((m.ev_takim->>'guc')::int, 0) - coalesce((m.dep_takim->>'guc')::int, 0)) / 100.0;
  k := greatest(kulube.ai('{meydan,k_en_az_yuzde}') / 100.0, least(kulube.ai('{meydan,k_en_cok_yuzde}') / 100.0, 1 - d / kulube.ai('{meydan,k_bolen}')));
  perform 1 from kulube.kulup where id in (m.ev, m.dep) order by id for update;
  select meydan_puan into once from kulube.kulup where id = m.ev;
  if galip = 0 then
    puan := round(kulube.ai('{meydan,galibiyet}') * k);
    update kulube.kulup set meydan_puan = meydan_puan + puan where id = m.ev;
    ter := kulube.ai('{meydan,ter}');
    perform kulube.ter(m.ev, ter, 'meydan', m.id::text, md5('meydan' || m.id)::uuid);
    perform kulube.sponsor_olay(m.ev, '{"tur":"meydan_gal"}');   -- yalnız menajerin kendi başlattığı Meydan maçı
  else
    puan := -round(kulube.ai('{meydan,maglubiyet}') * (2 - k));
    update kulube.kulup set meydan_puan = greatest(0, meydan_puan + puan) where id = m.ev;
    update kulube.kulup set meydan_puan = meydan_puan + kulube.ai('{meydan,savunan}') where id = m.dep;
  end if;
  select meydan_puan into sonra from kulube.kulup where id = m.ev;
  update kulube.mac set meydan_islendi = true,
    meydan_ozet = jsonb_build_object('galip', galip = 0, 'puan', sonra - once, 'yeni_puan', sonra, 'kademe', kulube.kademe_adi(sonra),
                                     'ter', ter, 'odulsuz', false)
  where id = m.id;
  return jsonb_build_object('puan', puan, 'k', round(k, 2));
end $function$;

-- public.kb_pazar: vitrin ve artırma kartında reyting, mevki, değer; sıradaki vitrinin zamanı (Ekranlar istekleri 7, 8)
CREATE OR REPLACE FUNCTION public.kb_pazar()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
      'kartlar', (select jsonb_agg(kulube.satis_karti((e->>'player_id')::uuid, (e->>'kademe')::int) || e || jsonb_build_object('kadronda_var', exists (select 1 from kulube.kart c where c.kulup_id = me and c.sezon_id = s.id
                    and c.player_id = (e->>'player_id')::uuid and c.kademe < 3 and c.kademe >= (e->>'kademe')::int))) from jsonb_array_elements(v.kartlar) e)) end,
    'vitrin_sonraki', kulube.vitrin_sonraki(k.team_id),
    'artirma', case when a.id is null then null else jsonb_build_object('kart', kulube.satis_karti(a.player_id, 3), 'id', a.id, 'player_id', a.player_id, 'durum', a.durum, 'acilis', a.acilis,
      'kapanis', a.kapanis, 'en_yuksek', a.lider_miktar, 'bende', a.lider = me,
      'en_az', coalesce(a.lider_miktar + kulube.ai('{artirma,adim}'), a.baslangic_fiyat), 'kazanan_benim', a.kazanan = me) end,
    'meydan', jsonb_build_object('hak', kulube.meydan_hak(k), 'puan', k.meydan_puan,
      'bugun', coalesce((select jsonb_object_agg(case when c.a = me then c.b else c.a end, c.n) from kulube.meydan_cift c
                         where c.gun = kulube.oyun_gunu() and me in (c.a, c.b)), '{}'::jsonb)),
    'sponsor', coalesce((select hedefler from kulube.sponsor sp where sp.kulup_id = me and sp.hafta = (kulube.hafta_bas() at time zone 'Europe/Istanbul')::date),
      (select jsonb_agg(e || '{"ilerleme":0,"durum":"suruyor"}'::jsonb) from kulube.sponsor_secim ss, jsonb_array_elements(kulube.ayar() #> '{sponsor,hedefler}') e
       where ss.team_id = k.team_id and ss.hafta = (kulube.hafta_bas() at time zone 'Europe/Istanbul')::date and e->>'kod' = any(ss.kodlar))));
end $function$;

-- public.kb_saha: adaylarda maç notu, gol, asist (Ekranlar isteği 9; eski maçta kaynak maçtan)
CREATE OR REPLACE FUNCTION public.kb_saha()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare me bigint;
begin
  perform kulube.kapi();
  me := kulube.benim();
  if kulube.giris_hatasi(me) is not null then return kulube.giris_hatasi(me); end if;
  return jsonb_build_object('ok', true, 'secimler', coalesce((
    select jsonb_agg(jsonb_build_object('match', x.match_id, 'zaman', x.zaman, 'adaylar', (
      select jsonb_agg(jsonb_build_object('player_id', p.id, 'mevki', kulube.mevki(p.pos, p.epos),
               'reyting', kulube.reyting(coalesce(p.attrs, '{}'::jsonb), p.pos, p.epos) / 100,
               'not', nullif(km.notes->(p.id::text)->>'n', '')::numeric, 'gol', coalesce(nullif(km.stats->(p.id::text)->>'g', '')::int, 0),
               'asist', coalesce(nullif(km.stats->(p.id::text)->>'a', '')::int, 0), 'mac_adami', coalesce(km.motm = p.id, false),
               'kadronda', exists (select 1 from kulube.kart c where c.kulup_id = me and c.sezon_id = x.sezon_id and c.player_id = p.id and c.kademe < 3),
               'ter', case when exists (select 1 from kulube.kart c where c.kulup_id = me and c.sezon_id = x.sezon_id and c.player_id = p.id and c.kademe < 3)
                           then round(kulube.deger(p.id, 0) * kulube.ai('{kart,satis_yuzde}') / 100.0)::int end) order by u.o)
      from unnest(x.adaylar) with ordinality u(pid, o) join public.players p on p.id = u.pid
      left join public.matches km on km.id = coalesce((select e.kaynak from kulube.eski_mac e where e.olay = x.match_id), x.match_id))) order by x.zaman)
    from kulube.saha_secim x where x.kulup_id = me and x.durum = 'bekliyor'), '[]'::jsonb));
end $function$;

-- ---------- yönetici test paneli ----------
-- durum: yalnız listedeki yönetici, yalnız bayrak açıkken (kapalıyken panel görünmez)
create or replace function public.kb_test_durum() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare t integer := private.cur_team(); s kulube.sezon;
begin
  perform kulube.kapi();
  perform kulube.test_yonetici();
  if not kulube.test_acik() then return kulube.hata('test_kapali'); end if;
  select * into s from kulube.sezon where team_id = t order by no desc limit 1;
  return jsonb_build_object('ok', true, 'acik', true,
    'izin', coalesce((select jsonb_agg(jsonb_build_object('ad', m.name) order by m.name) from private.members m, kulube.test x
                      where m.user_id = any(x.izin) and m.team_id = t), '[]'::jsonb),
    'izin_sayi', (select cardinality(izin) from kulube.test),
    'bot', (select count(*) from kulube.kulup where team_id = t and bot),
    'profil', (select jsonb_build_object('cok', count(*) filter (where bot_profil = 'cok'), 'orta', count(*) filter (where bot_profil = 'orta'),
                                         'az', count(*) filter (where bot_profil = 'az')) from kulube.kulup where team_id = t and bot),
    'hizli', kulube.hizli(),
    'sezon', case when s.id is null then null else jsonb_build_object('id', s.id, 'no', s.no, 'durum', s.durum, 'hafta', s.hafta, 'hizli', s.hizli,
                                                                        'baslangic', s.baslangic, 'durduruldu', s.durduruldu) end,
    'hata', (select count(*) from kulube.is_hata h where (h.team_id = t or h.team_id is null) and h.zaman > kulube.simdi() - interval '24 hours'),
    'yedekler', coalesce((select jsonb_agg(nspname order by nspname) from pg_namespace where nspname like 'kulube\_yedek\_%'), '[]'::jsonb));
end $f$;

-- süren (ya da hazırlıktaki) test sezonunu ödülsüz kapatır: oynanmamış lig ve kupa maçları silinir, açık artırmadaki teklif iade edilir,
-- sezon sonu sıfırlamaları yapılır (Ter, kondisyon, antrenman, kadro); ödül, müze, tören, kupa ödülü yok.
create or replace function public.kb_test_durdur() returns jsonb language plpgsql security definer set search_path to '' as $f$
declare t integer := private.cur_team(); s kulube.sezon; a kulube.artirma; k kulube.kulup; n integer;
begin
  perform kulube.kapi();
  perform kulube.test_yonetici();
  if not kulube.test_acik() then return kulube.hata('test_kapali'); end if;
  perform pg_advisory_xact_lock(hashtext('kulube_sezon:' || t));
  select * into s from kulube.sezon where team_id = t and durum in ('kurulum', 'suruyor') order by no desc limit 1 for update;
  if s.id is null then return kulube.hata('yok'); end if;
  if s.durum = 'kurulum' then
    delete from kulube.sezon where id = s.id;
    perform kulube.kadro_suz(x.id, null) from kulube.kulup x where x.team_id = t;
    return jsonb_build_object('ok', true, 'sezon', s.id, 'durum', 'silindi');
  end if;
  update kulube.fikstur f set mac_id = null from kulube.mac m where m.id = f.mac_id and m.sezon_id = s.id and m.tur in ('lig', 'kupa') and m.durum <> 'bitti';
  delete from kulube.mac where sezon_id = s.id and tur in ('lig', 'kupa') and durum <> 'bitti';
  get diagnostics n = row_count;
  for a in select * from kulube.artirma where sezon_id = s.id and durum = 'acik' for update loop
    if a.lider is not null then perform kulube.ter(a.lider, a.lider_miktar, 'artirma_iade', a.id::text, md5('durdur' || a.id)::uuid); end if;
    update kulube.artirma set durum = 'kapandi', kazanan = null, fiyat = null where id = a.id;
  end loop;
  for k in select * from kulube.kulup where team_id = t order by id for update loop
    if k.ter > 0 then perform kulube.ter(k.id, -k.ter, 'sezon_sonu', s.no::text, md5('sezon_sonu' || s.id || ':' || k.id)::uuid); end if;
    update kulube.kulup set kondisyon = '{}', kond_zaman = kulube.simdi(), antrenman = '{"sut":0,"pas":0,"savunma":0}', antrenman_gun = null where id = k.id;
    update kulube.kadro set sahada = '{}', yedek = '{}', guncelleme = kulube.simdi() where kulup_id = k.id;
    if not k.bot and not k.sistem then
      perform kulube.gelen_ekle(k.id, 'bilgi', 'Test sezonu durduruldu; ödül verilmedi.', jsonb_build_object('tur', 'test_durdu', 'sezon', s.no));
    end if;
  end loop;
  delete from kulube.kart where sezon_id = s.id and kademe = 3;
  perform kulube.saha_kapat(s.id, false);
  delete from kulube.bot_is where sonuc is null and kulup_id in (select id from kulube.kulup where team_id = t);
  update kulube.sezon set durum = 'bitti', durduruldu = true where id = s.id;
  return jsonb_build_object('ok', true, 'sezon', s.id, 'durum', 'durduruldu', 'silinen_mac', n);
end $f$;

-- yedek şeması: Kulübe'nin bütün tablolarının tam kopyası (aynı veritabanında); adı zamanı taşır
create or replace function kulube.yedek_al() returns text language plpgsql security definer set search_path to '' as $f$
declare ad text := 'kulube_yedek_' || to_char(kulube.simdi() at time zone 'Europe/Istanbul', 'YYYYMMDD_HH24MISS'); r record;
begin
  if exists (select 1 from pg_namespace where nspname = ad) then ad := ad || '_' || substr(md5(random()::text), 1, 4); end if;
  execute format('create schema %I', ad);
  execute format('revoke all on schema %I from public', ad);
  for r in select c.relname from pg_class c where c.relnamespace = 'kulube'::regnamespace and c.relkind = 'r' order by 1 loop
    execute format('create table %I.%I as table kulube.%I', ad, r.relname, r.relname);
  end loop;
  return ad;
end $f$;
-- 30 günden eski yedek şemaları silinir (günlük iş)
create or replace function kulube.yedek_temizle() returns integer language plpgsql security definer set search_path to '' set client_min_messages to warning as $f$
declare r record; n integer := 0;
begin
  for r in select nspname from pg_namespace where nspname ~ '^kulube_yedek_[0-9]{8}_[0-9]{6}' loop
    if to_timestamp(substr(r.nspname, 14, 15), 'YYYYMMDD_HH24MISS')::timestamp < (kulube.simdi() at time zone 'Europe/Istanbul') - interval '30 days' then
      execute format('drop schema %I cascade', r.nspname);
      n := n + 1;
    end if;
  end loop;
  return n;
end $f$;

-- açılış silmesi: yedek şeması, sonra Kulübe'nin bütün tabloları boşalır (test kaydı hariç), bayrak kapanır.
-- Yalnız listedeki yönetici, yalnız bayrak açıkken, süren sezon yokken (önce kb_test_durdur), onay metniyle.
create or replace function public.kb_test_sil(p_onay text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare yedek text; liste text;
begin
  perform kulube.kapi();
  perform kulube.test_yonetici();
  if not kulube.test_acik() then return kulube.hata('test_kapali'); end if;
  if p_onay is distinct from 'Kulübe test verisini sil' then return kulube.hata('onay'); end if;
  if exists (select 1 from kulube.sezon where durum = 'suruyor') then return kulube.hata('sezon_suruyor'); end if;
  perform pg_advisory_xact_lock(hashtext('kulube_sil'));
  yedek := kulube.yedek_al();
  select string_agg(format('kulube.%I', c.relname), ', ' order by c.relname) into liste
    from pg_class c where c.relnamespace = 'kulube'::regnamespace and c.relkind = 'r' and c.relname <> 'test';
  execute 'truncate ' || liste;
  update kulube.test set acik = false;
  return jsonb_build_object('ok', true, 'yedek', yedek, 'tablo', (select count(*) from pg_class c where c.relnamespace = 'kulube'::regnamespace and c.relkind = 'r'));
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
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'kbs\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;

-- ---------- yedek temizliği (günde bir; pg_cron varsa) ----------
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'kulube-yedek-temizle';
    perform cron.schedule('kulube-yedek-temizle', '17 4 * * *', 'select kulube.yedek_temizle()');
  end if;
end $$;
