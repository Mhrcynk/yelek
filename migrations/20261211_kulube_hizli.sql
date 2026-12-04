-- Kulübe · gizli test hazırlığı, 2. gün: hızlı test modu (1 oyun haftası = 1 gerçek gün). Canlıya uygulanmadı.
-- Yalnız test bayrağı açıkken ve hızlı işaretli sezon kurulum ya da sürüyorken çalışır (kulube.hizli); kapalıyken her şey bugünkü gibi.
-- Takvim (kulube-test-hazirlik-plan.md, 5. madde; yapım planı 8. adım):
--   00.00 Pazartesi işleri · 09.00 kart günü · 12.30 1. lig maçı · 17.00 açık artırma biter · 19.30 2. lig maçı · 21.30 kupa · 22.30 Pazar işleri
--   (08.55 "o haftanın gerçek maçı" eski maç verisiyle; 6. madde, 9 Aralık)
-- Gün sayaçları 7 kat hızlı (kulube.oyun_gunu, kulube.gun_kat): antrenman, Meydan hakkı ve birikimi, aynı çift sayacı, kondisyon toparlanması.
-- Haftalık sayaçlar (paket fiyatı, sponsor, Meydan puanının yarıya inmesi, çarpanın haftalık sınırı) gerçek güne göre (kulube.hafta_bas).

alter table kulube.sezon add column hizli boolean not null default false;

-- takvim haftasının başı: hızlı modda o gerçek günün 00.00'ı
create or replace function kulube.hafta_bas() returns timestamptz language plpgsql stable security definer set search_path to '' as $f$
begin
  if kulube.hizli() then return date_trunc('day', kulube.simdi() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul'; end if;
  return date_trunc('week', kulube.simdi() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul';
end $f$;

-- oyun haftasındaki an (gün 0 = Pazartesi … 6 = Pazar, saat) → hızlı günde gerçek saat. Takvimdeki anlar tablodaki saate,
-- diğerleri günün orantılı yerine düşer.
create or replace function kulube.hizli_an(p_gun integer, p_saat time) returns interval language sql immutable set search_path to '' as $f$
  select case
    when p_gun = 0 and p_saat = time '00:00' then interval '0'
    when p_gun = 1 and p_saat = time '12:00' then interval '09:00'   -- kart günü
    when p_gun = 1 and p_saat = time '21:30' then interval '12:30'   -- 1. lig maçı
    when p_gun = 2 and p_saat = time '21:00' then interval '17:00'   -- açık artırma biter
    when p_gun = 3 and p_saat = time '21:30' then interval '19:30'   -- 2. lig maçı
    when p_gun = 5 and p_saat = time '21:30' then interval '21:30'   -- kupa
    when p_gun = 6 and p_saat = time '21:00' then interval '22:30'   -- Pazar işleri
    else make_interval(secs => (p_gun * 86400 + extract(epoch from p_saat)) / 7)
  end
$f$;

-- sezon takviminde bir an. p_bas bir hızlı sezonun günlerindense (test bayrağı açıkken) her hafta bir gün, saatler yukarıdaki tablodan.
create or replace function kulube.sezon_an(p_bas date, p_hafta integer, p_gun integer, p_saat time) returns timestamptz
language plpgsql stable security definer set search_path to '' as $f$
begin
  if coalesce((select t.acik from kulube.test t), false)
     and exists (select 1 from kulube.sezon s where s.hizli and p_bas >= s.baslangic and p_bas < s.baslangic + 9) then
    return ((p_bas + (p_hafta - 1))::timestamp + kulube.hizli_an(p_gun, p_saat)) at time zone 'Europe/Istanbul';
  end if;
  return ((p_bas + (p_hafta - 1) * 7 + p_gun) + p_saat) at time zone 'Europe/Istanbul';
end $f$;
