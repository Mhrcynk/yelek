-- Kulübe · gizli test hazırlığı, 1. gün: test bayrağı, izin listesi, nötr kapı, Ter ve kart işlemlerinin iç işlevlere ayrılması.
-- Canlıya uygulanmadı; uygulama ana dala birleştirmeyle birlikte, kullanıcının onayıyla. 20261208_kulube_ek.sql'den sonra.
-- Plan: Kulübe projesi, kulube-test-hazirlik-plan.md (1., 2. ve 4. madde). Sonuç: kulube-hazirlik-sonuc.md.
--
-- Test bayrağı (kulube.test, tek kayıt) göçle AÇIK kurulur: canlıya yüklendiği an izin listesi boş, kimse giremez.
-- Kurulumda izin listesine kullanıcının Yelek kaydı yazılır (aşağıda); liste hiçbir an boş kalmaz.
-- Listeyi yalnız listedeki yönetici (ya da sunucu) kb_test_izin ile değiştirir; "liste boşken yönetici kendini ekler" yolu yok.
-- Bayrak açıkken her public.kb_* işlevi önce kulube.kapi() çağırır; listede olmayana Kulübe adı geçmeyen tek bir cevap döner:
-- HTTP 404, {"code":"404","message":"Bulunamadı"} (PostgREST'in PGRST yolu). Veri, Kulübe'ye özgü hata kodu ya da sayı yok.
-- Bayrak kapalıyken kapı hiçbir şey yapmaz (bugünkü davranış). Bayrağı yalnız açılış silmesi (kb_test_sil, 10 Aralık) kapatır.

-- ---------- test bayrağı ----------
create table kulube.test (
  tek boolean primary key default true check (tek),     -- tek kayıt
  acik boolean not null default true,
  izin uuid[] not null default '{}',                    -- Kulübe'ye girebilen kullanıcılar (auth.uid); test boyunca yalnız kullanıcı
  guncelleme timestamptz not null default now()
);
-- Kurulumda listeye yazılan tek kişi: kullanıcının Yelek'teki kendi kaydı (private.members.user_id; canlıdan yalnız okunarak
-- bulundu, 4 Aralık: takımın tek onaylı yöneticisi). Canlıya alırken denetim: bu kimlik private.members'ta onaylı yönetici olmalı
-- (kulube-test-hazirlik-plan.md, canlıya alma listesi). Değişirse yalnız bu satır değişir.
insert into kulube.test (izin) values (array['d8bac3ce-40c8-4ef7-babe-0732872cd273']::uuid[]) on conflict do nothing;
alter table kulube.test enable row level security;
revoke all on kulube.test from public, anon, authenticated;

create or replace function kulube.test_acik() returns boolean language sql stable security definer set search_path to '' as $f$
  select coalesce((select t.acik from kulube.test t), true)   -- kayıt yoksa açık say (gizlilik önce)
$f$;
-- çağıran Kulübe'ye girebilir mi: bayrak kapalıysa herkes (üyelik denetimi işlevlerin kendisinde); açıksa yalnız listedekiler.
-- Sunucunun kendisi (zamanlanmış işler, kulube-mac / kulube-bot) her zaman geçer.
create or replace function kulube.izinli() returns boolean language sql stable security definer set search_path to '' as $f$
  select kulube.servis_mi() or not kulube.test_acik()
      or (auth.uid() is not null and exists (select 1 from kulube.test t where auth.uid() = any(t.izin)))
$f$;
-- nötr cevap: izinsize her kb_* işlevi aynısını verir (HTTP 404, Kulübe adı yok)
create or replace function kulube.bulunamadi() returns void language plpgsql volatile set search_path to '' as $f$
begin
  raise sqlstate 'PGRST' using message = '{"code":"404","message":"Bulunamadı"}', detail = '{"status":404,"headers":{}}';
end $f$;
create or replace function kulube.kapi() returns void language plpgsql stable security definer set search_path to '' as $f$
begin
  if not kulube.izinli() then perform kulube.bulunamadi(); end if;
end $f$;

-- sayfa açılırken: {ok: true} girebilir, {ok: false} nötr "Sayfa bulunamadı" (kulube/kapi.js)
create or replace function public.kb_kapi() returns jsonb language sql stable security definer set search_path to '' as $f$
  select jsonb_build_object('ok', auth.uid() is not null and kulube.izinli())
$f$;

-- izin listesi: yalnız listedeki yönetici (ya da sunucu, service_role) değiştirir; liste boşken kimse kendini ekleyemez.
-- p_user boşsa çağıranın kendisi. Eklenecek kişi takımın onaylı üyesi olmalı. Son kişi çıkarılamaz (liste hiç boşalmaz).
-- Sayı dışında bir şey dönmez (adlar kb_test_durum'da).
create or replace function public.kb_test_izin(p_islem text, p_user uuid default null) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare t kulube.test; u uuid := coalesce(p_user, auth.uid()); servis boolean := kulube.servis_mi();
begin
  select * into t from kulube.test for update;
  -- sunucu değilse: yönetici ve listede olmalı; değilse nötr cevap (listedeki ama yönetici olmayana da, liste boşken herkese)
  if not servis and (auth.uid() is null or not private.is_admin() or not auth.uid() = any(t.izin)) then
    perform kulube.bulunamadi();
  end if;
  if not t.acik then return kulube.hata('test_kapali'); end if;
  if u is null then return kulube.hata('uye'); end if;
  if p_islem = 'ekle' then
    if not exists (select 1 from private.members m where m.user_id = u and m.status = 'onayli'
                   and (servis or m.team_id = private.cur_team())) then
      return kulube.hata('uye');
    end if;
    update kulube.test set izin = array_append(array_remove(izin, u), u), guncelleme = kulube.simdi() returning * into t;
  elsif p_islem = 'cikar' then
    if t.izin = array[u] then return kulube.hata('son_kisi'); end if;
    update kulube.test set izin = array_remove(izin, u), guncelleme = kulube.simdi() returning * into t;
  else
    return kulube.hata('islem');
  end if;
  return jsonb_build_object('ok', true, 'izin', cardinality(t.izin));
end $f$;

-- ---------- Ter ve kart işlemleri: kulüp kimliği alan iç işlevler ----------
-- Telefonun kb_* işlevi ince kabuktur (kapı, üyelik, kendi kulübü); işi iç işlev yapar. Botlar (7 – 9 Aralık) aynı iç işlevleri
-- sunucudan çağırır. İç işlevler kulube şemasında; telefon onları çağıramaz. Davranış önceki kb_* işlevleriyle aynı.

-- verilen kulübü kilitle ve istek tekrarını yakala; dönen onceki null değilse istek daha önce işlenmiş demektir
create or replace function kulube.basla_k(p_kulup bigint, p_istek uuid, out me bigint, out onceki jsonb) language plpgsql security definer set search_path to '' as $f$
begin
  select k.id into me from kulube.kulup k where k.id = p_kulup for update;
  if me is null then return; end if;
  if p_istek is not null then
    select i.sonuc || '{"tekrar":true}'::jsonb into onceki from kulube.istek i where i.kulup_id = me and i.istek = p_istek;
  end if;
end $f$;
create or replace function kulube.basla(p_istek uuid, out me bigint, out onceki jsonb) language plpgsql security definer set search_path to '' as $f$
begin
  select b.me, b.onceki into me, onceki from kulube.basla_k(kulube.benim(), p_istek) b;
end $f$;

-- paket
create or replace function kulube.paket_ac(p_kulup bigint, p_istek uuid) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare b record; k kulube.kulup; s kulube.sezon; fiyat integer; iade integer := 0; i integer; p uuid; kd integer; durum text; d integer;
        kartlar jsonb := '[]'::jsonb; r jsonb;
begin
  b := kulube.basla_k(p_kulup, p_istek);
  if b.me is null then return kulube.hata('kulup_yok'); end if;
  if kulube.disarida(b.me) then return kulube.hata('sezon_dolu'); end if;   -- sezon dolu kulüp: Pazar, tesis, antrenman, sahadan kart kapalı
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
create or replace function public.kb_paket_ac(p_istek uuid) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare me bigint;
begin
  perform kulube.kapi();
  me := kulube.benim();
  if kulube.giris_hatasi(me) is not null then return kulube.giris_hatasi(me); end if;
  return kulube.paket_ac(me, p_istek);
end $f$;

-- sisteme sat (değerin yarısı; başlangıç ve Haftanın oyuncusu kartı satılmaz)
create or replace function kulube.sat(p_kulup bigint, p_kart bigint, p_istek uuid) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare b record; c kulube.kart; s kulube.sezon; f integer; r jsonb;
begin
  b := kulube.basla_k(p_kulup, p_istek);
  if b.me is null then return kulube.hata('kulup_yok'); end if;
  if kulube.disarida(b.me) then return kulube.hata('sezon_dolu'); end if;   -- sezon dolu kulüp: Pazar, tesis, antrenman, sahadan kart kapalı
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
create or replace function public.kb_sat(p_kart bigint, p_istek uuid) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare me bigint;
begin
  perform kulube.kapi();
  me := kulube.benim();
  if kulube.giris_hatasi(me) is not null then return kulube.giris_hatasi(me); end if;
  return kulube.sat(me, p_kart, p_istek);
end $f$;

-- vitrin
create or replace function kulube.vitrin_al(p_kulup bigint, p_player uuid, p_istek uuid) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare b record; k kulube.kulup; s kulube.sezon; v kulube.vitrin; x jsonb; r jsonb;
begin
  b := kulube.basla_k(p_kulup, p_istek);
  if b.me is null then return kulube.hata('kulup_yok'); end if;
  if kulube.disarida(b.me) then return kulube.hata('sezon_dolu'); end if;   -- sezon dolu kulüp: Pazar, tesis, antrenman, sahadan kart kapalı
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
create or replace function public.kb_vitrin_al(p_player uuid, p_istek uuid) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare me bigint;
begin
  perform kulube.kapi();
  me := kulube.benim();
  if kulube.giris_hatasi(me) is not null then return kulube.giris_hatasi(me); end if;
  return kulube.vitrin_al(me, p_player, p_istek);
end $f$;

-- tesis
create or replace function kulube.tesis_yukselt(p_kulup bigint, p_tesis text, p_istek uuid) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare b record; k kulube.kulup; sv integer; mal integer; r jsonb;
begin
  b := kulube.basla_k(p_kulup, p_istek);
  if b.me is null then return kulube.hata('kulup_yok'); end if;
  if kulube.disarida(b.me) then return kulube.hata('sezon_dolu'); end if;   -- sezon dolu kulüp: Pazar, tesis, antrenman, sahadan kart kapalı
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
create or replace function public.kb_tesis(p_tesis text, p_istek uuid) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare me bigint;
begin
  perform kulube.kapi();
  me := kulube.benim();
  if kulube.giris_hatasi(me) is not null then return kulube.giris_hatasi(me); end if;
  return kulube.tesis_yukselt(me, p_tesis, p_istek);
end $f$;

-- açık artırma teklifi
create or replace function kulube.teklif_ver(p_kulup bigint, p_artirma bigint, p_miktar integer, p_istek uuid) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare b record; k kulube.kulup; a kulube.artirma; en_az integer; uz interval := make_interval(mins => kulube.ai('{artirma,uzama_dk}')); r jsonb;
begin
  b := kulube.basla_k(p_kulup, p_istek);
  if b.me is null then return kulube.hata('kulup_yok'); end if;
  if kulube.disarida(b.me) then return kulube.hata('sezon_dolu'); end if;   -- sezon dolu kulüp: Pazar, tesis, antrenman, sahadan kart kapalı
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
create or replace function public.kb_teklif(p_artirma bigint, p_miktar integer, p_istek uuid) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare me bigint;
begin
  perform kulube.kapi();
  me := kulube.benim();
  if kulube.giris_hatasi(me) is not null then return kulube.giris_hatasi(me); end if;
  return kulube.teklif_ver(me, p_artirma, p_miktar, p_istek);
end $f$;

-- kadro ve plan: kendi lig ya da kupa maçı başladıysa maç bitene kadar değişmez (5. adımdaki kabuk + 3. adımdaki gövde, tek işlevde)
create or replace function kulube.kadro_kaydet(p_kulup bigint, p_sahada bigint[], p_yedek bigint[], p_plan jsonb) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare b record; k kulube.kulup; s kulube.sezon; hepsi bigint[] := coalesce(p_sahada, '{}') || coalesce(p_yedek, '{}'); tl jsonb := '[]'::jsonb; x jsonb; yplan jsonb;
begin
  if p_kulup is not null and exists (select 1 from kulube.mac m where (m.ev = p_kulup or m.dep = p_kulup) and m.tur in ('lig', 'kupa')
                                       and m.durum in ('bekliyor', 'oynuyor') and coalesce(m.t0, m.zaman) <= kulube.simdi()) then
    return kulube.hata('mac_suruyor');
  end if;
  b := kulube.basla_k(p_kulup, null);
  if b.me is null then return kulube.hata('kulup_yok'); end if;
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
create or replace function public.kb_kadro(p_sahada bigint[], p_yedek bigint[], p_plan jsonb) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare me bigint;
begin
  perform kulube.kapi();
  me := kulube.benim();
  if kulube.giris_hatasi(me) is not null then return kulube.giris_hatasi(me); end if;
  return kulube.kadro_kaydet(me, p_sahada, p_yedek, p_plan);
end $f$;
drop function if exists kulube.kb_kadro_ic(bigint[], bigint[], jsonb);

-- antrenman: günde bir çalışma; sezonda toplam en çok +3 güç
create or replace function kulube.antrenman_sec(p_kulup bigint, p_ozellik text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare b record; k kulube.kulup; art integer; top integer;
begin
  b := kulube.basla_k(p_kulup, null);
  if b.me is null then return kulube.hata('kulup_yok'); end if;
  if kulube.disarida(b.me) then return kulube.hata('sezon_dolu'); end if;   -- sezon dolu kulüp: Pazar, tesis, antrenman, sahadan kart kapalı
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
end $f$;
create or replace function public.kb_antrenman(p_ozellik text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare me bigint;
begin
  perform kulube.kapi();
  me := kulube.benim();
  if kulube.giris_hatasi(me) is not null then return kulube.giris_hatasi(me); end if;
  return kulube.antrenman_sec(me, p_ozellik);
end $f$;

-- Meydan: meydan okuma (canlı davet ya da hemen oynanan maç; 5. adımdaki kural)
create or replace function kulube.meydan_oku(p_kulup bigint, p_rakip bigint, p_istek uuid, p_canli boolean) returns jsonb
language plpgsql security definer set search_path to '' as $f$
declare bs record; k kulube.kulup; rk kulube.kulup; hak integer; s kulube.sezon; mid bigint; r jsonb; canli boolean; su timestamptz := kulube.simdi();
begin
  bs := kulube.basla_k(p_kulup, p_istek);
  if bs.me is null then return kulube.hata('kulup_yok'); end if;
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
  update kulube.kulup set meydan_hak = hak - 1, meydan_hak_gun = kulube.oyun_gunu(), son_gorulme = su where id = k.id;
  s := kulube.aktif_sezon(k.team_id);
  canli := coalesce(p_canli, false) and rk.son_gorulme > su - make_interval(secs => kulube.ai('{mac,oyunda_sn}'));
  if canli then
    insert into kulube.mac (team_id, sezon_id, tur, ev, dep, zaman, tohum, mv, durum, davet_bitis, bolum_sn)
      values (k.team_id, s.id, 'meydan', k.id, rk.id, su, md5(random()::text || clock_timestamp()::text || k.id || rk.id), kulube.mv(),
              'davet', su + make_interval(secs => kulube.ai('{mac,davet_sn}')), kulube.ai('{mac,meydan_canli_sn}'))
      returning mac.id into mid;
  else
    insert into kulube.mac (team_id, sezon_id, tur, ev, dep, zaman, t0, tohum, mv, durum, bolum_sn, ham)
      values (k.team_id, s.id, 'meydan', k.id, rk.id, su, su, md5(random()::text || clock_timestamp()::text || k.id || rk.id), kulube.mv(),
              'bekliyor', 0, jsonb_build_object('ev', kulube.takim_ham(k.id, s.id, rk.id), 'dep', kulube.takim_ham(rk.id, s.id, k.id)))
      returning mac.id into mid;
  end if;
  r := jsonb_build_object('ok', true, 'mac', mid, 'hak', hak - 1, 'cift', kulube.cift_n(k.id, rk.id), 'canli', canli,
                          'davet_bitis', case when canli then su + make_interval(secs => kulube.ai('{mac,davet_sn}')) end);
  return kulube.bitir(k.id, p_istek, 'meydan', r);
end $f$;
create or replace function public.kb_meydan_oku(p_rakip bigint, p_istek uuid, p_canli boolean default false) returns jsonb
language plpgsql security definer set search_path to '' as $f$
declare me bigint;
begin
  perform kulube.kapi();
  me := kulube.benim();
  if kulube.giris_hatasi(me) is not null then return kulube.giris_hatasi(me); end if;
  return kulube.meydan_oku(me, p_rakip, p_istek, p_canli);
end $f$;

-- canlı Meydan davetine cevap (savunan). Kabul: 5 sn sonra 10 sn'lik 12 bölüm, iki menajer de "burada" başlar. Ret: hemen oynanır.
create or replace function kulube.meydan_kabul(p_kulup bigint, p_mac bigint, p_kabul boolean) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare m kulube.mac; su timestamptz := kulube.simdi(); bas timestamptz;
begin
  select * into m from kulube.mac where id = p_mac and team_id = (select k.team_id from kulube.kulup k where k.id = p_kulup) for update;
  if m.id is null or m.dep is distinct from p_kulup or m.durum <> 'davet' then return kulube.hata('yok'); end if;
  if m.davet_bitis <= su then return kulube.hata('sure_doldu'); end if;
  update kulube.kulup set son_gorulme = su where id = p_kulup;
  if coalesce(p_kabul, false) then
    bas := su + make_interval(secs => kulube.ai('{mac,hazirlik_sn}'));
    update kulube.mac set durum = 'bekliyor', canli = true, bolum_sn = kulube.ai('{mac,meydan_canli_sn}'), t0 = bas, zaman = bas,
      ham = jsonb_build_object('ev', kulube.takim_ham(m.ev, m.sezon_id, m.dep), 'dep', kulube.takim_ham(m.dep, m.sezon_id, m.ev)),
      girdiler = '[{"b":0,"taraf":0,"tur":"gel"},{"b":0,"taraf":1,"tur":"gel"}]'::jsonb,
      burada = jsonb_build_object('0', jsonb_build_object('var', true, 'son', su), '1', jsonb_build_object('var', true, 'son', su))
    where id = m.id;
    return jsonb_build_object('ok', true, 'mac', m.id, 'canli', true, 't0', bas);
  end if;
  update kulube.mac set durum = 'bekliyor', t0 = su, bolum_sn = 0,
    ham = jsonb_build_object('ev', kulube.takim_ham(m.ev, m.sezon_id, m.dep), 'dep', kulube.takim_ham(m.dep, m.sezon_id, m.ev))
  where id = m.id;
  return jsonb_build_object('ok', true, 'mac', m.id, 'canli', false);
end $f$;
-- önceki gibi: kulübü olmayan üye "yok" alır (davet onun değil)
create or replace function public.kb_meydan_kabul(p_mac bigint, p_kabul boolean) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare me bigint;
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_member() then return kulube.hata('auth'); end if;
  me := kulube.benim();
  if me is null or not exists (select 1 from kulube.mac m where m.id = p_mac and m.team_id = private.cur_team()) then return kulube.hata('yok'); end if;
  return kulube.meydan_kabul(me, p_mac, p_kabul);
end $f$;

-- sahadan kart seçimi (seçim yapılınca İş kapanır)
create or replace function kulube.saha_sec(p_kulup bigint, p_match uuid, p_player uuid, p_istek uuid) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare bs record; x kulube.saha_secim; s kulube.sezon; r jsonb;
begin
  bs := kulube.basla_k(p_kulup, p_istek);
  if bs.me is null then return kulube.hata('kulup_yok'); end if;
  if kulube.disarida(bs.me) then return kulube.hata('sezon_dolu'); end if;   -- sezon dolu kulüp: Pazar, tesis, antrenman, sahadan kart kapalı
  if bs.onceki is not null then return bs.onceki; end if;
  if p_istek is null then return kulube.hata('istek'); end if;
  select * into x from kulube.saha_secim where kulup_id = bs.me and match_id = p_match for update;
  if x.kulup_id is null or x.durum <> 'bekliyor' then return kulube.hata('yok'); end if;
  if not p_player = any(x.adaylar) then return kulube.hata('aday'); end if;
  s := kulube.aktif_sezon((select team_id from kulube.kulup where id = bs.me));
  if s.id is distinct from x.sezon_id then return kulube.hata('sezon'); end if;
  r := kulube.saha_ver(bs.me, x.sezon_id, p_player, p_match);
  update kulube.saha_secim set durum = 'secti', secilen = p_player, sonuc = r, secim_zaman = kulube.simdi()
    where kulup_id = bs.me and match_id = p_match;
  perform kulube.is_bitir(bs.me, 'sahadan_kart', p_match::text);
  return kulube.bitir(bs.me, p_istek, 'saha_sec', jsonb_build_object('ok', true) || r);
end $f$;
create or replace function public.kb_saha_sec(p_match uuid, p_player uuid, p_istek uuid) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare me bigint;
begin
  perform kulube.kapi();
  me := kulube.benim();
  if kulube.giris_hatasi(me) is not null then return kulube.giris_hatasi(me); end if;
  return kulube.saha_sec(me, p_match, p_player, p_istek);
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
