-- Kulübe · gizli test hazırlığı, 2. gün: menajer sayısı 13 – 24, 6 kupa grubu, "sezon dolu" ve sonraki sezonda öncelik, kb_sezon'un yeni alanları.
-- Canlıya uygulanmadı (kulube-test-hazirlik-plan.md, 3. madde). Mantık kararı: kulube-sayilar-taslak.md, "Menajer sayısı" ve "Yapım'a not (4 Aralık gece)".
-- Kural: başlangıç anında kulüp kurma sırasına göre ilk 24 kulüp sezona girer (önceki sezonu bekleyenler önce). Sonrakiler "sezon dolu":
-- hazırlık haftası kurallarıyla oynar (Pazar, tesis, antrenman, sahadan kart kapalı; kulube.disarida), maç, haftalık özet, kademe ödülü yok;
-- gelen kutusunda tek Bilgi; telefona bildirim yok. Meydan'da ödülsüz hazırlık maçı kuralı hazırlık haftasıyla birlikte (10 Aralık).

-- sezona giren kulüpler (başlangıçta yazılır) ve sezon dolu yüzünden bekleyenler
create table kulube.sezon_kulup (
  sezon_id bigint not null references kulube.sezon on delete cascade,
  kulup_id bigint not null references kulube.kulup on delete cascade,
  primary key (sezon_id, kulup_id)
);
create table kulube.sezon_dolu (
  sezon_id bigint not null references kulube.sezon on delete cascade,
  kulup_id bigint not null references kulube.kulup on delete cascade,
  sira integer not null,                          -- kaçıncı aday olduğu (25, 26, …)
  primary key (sezon_id, kulup_id)
);
alter table kulube.sezon_kulup enable row level security;
alter table kulube.sezon_dolu enable row level security;
revoke all on kulube.sezon_kulup, kulube.sezon_dolu from public, anon, authenticated;
-- açılıştaki başlangıç Pazartesisi (sezon ertelenirse baslangic değişir, bu kalır)
alter table kulube.sezon add column ilk_baslangic date;

create or replace function kulube.sezon_en_az() returns integer language sql immutable set search_path to '' as $f$ select 13 $f$;
create or replace function kulube.sezon_en_cok() returns integer language sql immutable set search_path to '' as $f$ select 24 $f$;

create or replace function kulube.grup_sayisi(p_menajer integer) returns integer language sql immutable set search_path to '' as $f$
  select case when p_menajer between 13 and 16 then 4 when p_menajer between 17 and 20 then 5 when p_menajer between 21 and 24 then 6 end
$f$;

-- adaylar: takımın onaylı üyesi olan, sistem olmayan kulüpler; öncelik sırasıyla: önceki (biten) sezonda "sezon dolu" kalanlar, sonra kuruluş sırası
create or replace function kulube.adaylar(p_team integer) returns setof bigint language sql stable security definer set search_path to '' as $f$
  select k.id from kulube.kulup k
  where k.team_id = p_team and not k.sistem
    and exists (select 1 from private.members m where m.user_id = k.user_id and m.team_id = p_team and m.status = 'onayli')
  order by exists (select 1 from kulube.sezon_dolu d join kulube.sezon s on s.id = d.sezon_id
                   where d.kulup_id = k.id and s.team_id = p_team and s.durum = 'bitti') desc, k.id
$f$;

-- sezonun menajerleri: kurulum ya da süren sezonun katılımcıları yazıldıysa onlar (en çok 24), yazılmadıysa adaylar.
-- Lig, kupa, sistem takımı, sahadan kart, haftalık özet ve kademe ödülü bunu kullanır; sezon dolu kulüp bunlara girmez.
create or replace function kulube.menajerler(p_team integer) returns setof bigint language plpgsql stable security definer set search_path to '' as $f$
declare sid bigint;
begin
  select s.id into sid from kulube.sezon s where s.team_id = p_team and s.durum in ('kurulum', 'suruyor') order by s.no desc limit 1;
  if sid is not null and exists (select 1 from kulube.sezon_kulup where sezon_id = sid) then
    return query select sk.kulup_id from kulube.sezon_kulup sk join kulube.kulup k on k.id = sk.kulup_id
      where sk.sezon_id = sid
        and exists (select 1 from private.members m where m.user_id = k.user_id and m.team_id = p_team and m.status = 'onayli')
      order by sk.kulup_id;
  else
    return query select a from kulube.adaylar(p_team) a;
  end if;
end $f$;

-- kulüp süren sezonun dışında mı (sezon dolu): Pazar, tesis, antrenman ve sahadan kart kapalı
create or replace function kulube.disarida(p_kulup bigint) returns boolean language sql stable security definer set search_path to '' as $f$
  select exists (select 1 from kulube.kulup k join kulube.sezon s on s.team_id = k.team_id and s.durum = 'suruyor'
                 where k.id = p_kulup and not k.sistem
                   and exists (select 1 from kulube.sezon_kulup sk where sk.sezon_id = s.id)
                   and not exists (select 1 from kulube.sezon_kulup sk where sk.sezon_id = s.id and sk.kulup_id = k.id))
$f$;

create or replace function kulube.sezon_baslat(p_sezon bigint) returns boolean language plpgsql security definer set search_path to '' as $f$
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
    update kulube.kadro set sahada = '{}', yedek = '{}', guncelleme = kulube.simdi() where kulup_id = k;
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
end $f$;

-- sezon aç: uyarı 13'ün altında "menajer_sayisi", 24'ün üstünde "sezon_dolu" (bekleyecek kulüp sayısıyla); ikisi de açmayı engellemez
create or replace function public.kb_sezon_ac(p_baslangic date) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare t integer := private.cur_team(); yeni bigint; no integer; m integer;
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_admin() then return kulube.hata('yetki'); end if;
  if p_baslangic is null or extract(isodow from p_baslangic) <> 1 then return kulube.hata('pazartesi_degil'); end if;
  if p_baslangic < kulube.bugun() then return kulube.hata('gecmis'); end if;
  perform pg_advisory_xact_lock(hashtext('kulube_sezon:' || t));
  if exists (select 1 from kulube.sezon where team_id = t and durum in ('kurulum', 'suruyor')) then return kulube.hata('sezon_var'); end if;
  if exists (select 1 from kulube.sezon where team_id = t and not hizli and baslangic + 56 > p_baslangic) then return kulube.hata('cakisma'); end if;
  select coalesce(max(s.no), 0) + 1 into no from kulube.sezon s where s.team_id = t;
  insert into kulube.sezon (team_id, no, baslangic, ilk_baslangic, hafta, durum, acan, acilis)
    values (t, no, p_baslangic, p_baslangic, 1, 'kurulum', auth.uid(), kulube.simdi()) returning sezon.id into yeni;
  select count(*) into m from kulube.adaylar(t);
  return jsonb_build_object('ok', true, 'sezon', yeni, 'no', no, 'baslangic', p_baslangic, 'menajer', m,
                            'uyari', case when m < kulube.sezon_en_az() then 'menajer_sayisi' when m > kulube.sezon_en_cok() then 'sezon_dolu' end,
                            'bekleyecek', greatest(m - kulube.sezon_en_cok(), 0));
end $f$;

-- sezonun durumu (herkes). Kampüs durum satırı bunlardan yazılır:
--   durum: kurulum (başlangıç bekleniyor) · bekliyor (13'ten az) · ertelendi (sayı geç tamamlandı, başlangıç kaydı) · suruyor · bitti
--   baslangic: geçerli başlangıç; ilk_baslangic: açılıştaki; ertelendi ise ikisi farklı
--   yer (çağıran kulüp): sezonda · sezon_dolu · aday (sezon henüz başlamadı; sira ve sığıyor mu) · kulup_yok
--   menajer: sezondaki (başladıysa) ya da aday sayısı; en_az 13, en_cok 24; dolu: sezon dolu kalan kulüp sayısı
create or replace function public.kb_sezon() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare t integer := private.cur_team(); s kulube.sezon; me bigint; durum text; yer text; sira integer; m integer; dolu integer := 0;
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_member() then return kulube.hata('auth'); end if;
  select * into s from kulube.sezon where team_id = t order by no desc limit 1;
  select k.id into me from kulube.kulup k where k.team_id = t and k.user_id = auth.uid();
  if s.id is null then
    durum := null;
  elsif s.durum = 'kurulum' and s.hata like 'menajer_sayisi:%' then durum := 'bekliyor';
  elsif s.durum = 'kurulum' and s.baslangic <> coalesce(s.ilk_baslangic, s.baslangic) then durum := 'ertelendi';
  else durum := s.durum;
  end if;
  if s.id is not null and s.durum <> 'kurulum' then
    select count(*) into m from kulube.sezon_kulup where sezon_id = s.id;
    select count(*) into dolu from kulube.sezon_dolu where sezon_id = s.id;
  else
    select count(*) into m from kulube.adaylar(t);
    dolu := greatest(m - kulube.sezon_en_cok(), 0);
  end if;
  if me is null then yer := 'kulup_yok';
  elsif s.id is null or s.durum = 'kurulum' or s.durum = 'bitti' then
    yer := 'aday';
    select o into sira from (select a, row_number() over () o from kulube.adaylar(t) a) z where z.a = me;
  elsif exists (select 1 from kulube.sezon_dolu where sezon_id = s.id and kulup_id = me) then yer := 'sezon_dolu';
  else yer := 'sezonda';
  end if;
  return jsonb_build_object('ok', true, 'sezon', case when s.id is not null then
    jsonb_build_object('id', s.id, 'no', s.no, 'baslangic', s.baslangic, 'ilk_baslangic', coalesce(s.ilk_baslangic, s.baslangic),
                       'bitis', (kulube.sezon_an(s.baslangic, 9, 0, time '00:00') at time zone 'Europe/Istanbul')::date - 1, 'hizli', s.hizli,
                       'hafta', s.hafta, 'durum', durum, 'hata', s.hata) end,
    'menajer', m, 'en_az', kulube.sezon_en_az(), 'en_cok', kulube.sezon_en_cok(), 'dolu', dolu,
    'yer', yer, 'sira', sira, 'sigiyor', case when yer = 'aday' then sira <= kulube.sezon_en_cok() end,
    'yonetici', private.is_admin());
end $f$;
