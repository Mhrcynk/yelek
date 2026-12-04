-- Kulübe · gizli test hazırlığı, 4. gün: hızlı test sezonunda "o haftanın gerçek maçı" eski maç verisiyle (08.55). Canlıya uygulanmadı.
-- Plan: kulube-test-hazirlik-plan.md, 6. madde. Sonuç: kulube-hazirlik-sonuc.md.
-- Kural: hızlı test sezonunun her günü (bir oyun haftası) 08.55'te Yelek'in eski iç maçlarından biri, tarih sırasıyla, o haftanın gerçek
-- maçı olarak işlenir: mevki ortalaması (o maçtan önceki 8 maç), sahadan kart adayları, Haftanın oyuncusu, kart değeri çarpanı.
-- Eski maç = takımın bitmiş, maç notu girilmiş iç maçı; hızlı sezonun başlangıcından önce bitmiş. Sıra test sezonları boyunca sürer;
-- eski maçlar biterse baştan döner (Yelek'te bugün 6 notlu maç var; 8 günlük sezon ve 23 Aralık denemesi için yetmez).
-- Yelek'in tablosuna dokunulmaz, yalnız okunur. Kulübe'deki kayıtlar her işleme için ayrı bir "işlem kimliği"yle tutulur (aynı eski maç
-- iki kez işlenebilsin diye); açılış silmesinde gider. Hızlı test sezonu sürerken Yelek'in yeni gerçek maçları işlenmez (iki maç karışmasın).

create table kulube.eski_mac (
  sezon_id bigint not null references kulube.sezon on delete cascade,
  hafta smallint not null,
  kaynak uuid not null,                           -- Yelek'teki eski maç (public.matches.id)
  olay uuid not null unique,                      -- Kulübe kayıtlarındaki kimliği (saha_secim, deger_gecmis, gelen kutusu)
  zaman timestamptz not null default now(),
  primary key (sezon_id, hafta)
);
alter table kulube.eski_mac enable row level security;
revoke all on kulube.eski_mac from public, anon, authenticated;

-- çarpan: kaynak maçın notlarıyla, kayıtlar olay kimliğiyle (gerçek maçta ikisi aynı)
create or replace function kulube.carpan_isle(p_team integer, p_kaynak uuid, p_sezon bigint, p_olay uuid) returns integer
language plpgsql security definer set search_path to '' as $f$
declare r record; once integer; sonra integer; ham integer; n integer := 0; k record; tarih date;
begin
  if p_olay = p_kaynak then select date into tarih from public.matches where id = p_kaynak;
  else tarih := (kulube.simdi() at time zone 'Europe/Istanbul')::date; end if;
  for r in select * from kulube.saha_notlar(p_kaynak) order by player_id loop
    if exists (select 1 from kulube.deger_gecmis g where g.player_id = r.player_id and g.match_id = p_olay) then continue; end if;
    select coalesce((select yuzde from kulube.deger_carpan where team_id = p_team and player_id = r.player_id), 100) into once;
    ham := round((r.nt - r.ort) * kulube.ai('{kart,deger_not_yuzde}'))::int;
    sonra := kulube.carpan_uygula(p_team, r.player_id, ham);
    insert into kulube.deger_gecmis (team_id, player_id, sezon_id, match_id, mac_tarih, nt, ort, degisim, sinir, once, sonra, taban, zaman)
      values (p_team, r.player_id, p_sezon, p_olay, tarih, r.nt, r.ort, greatest(-10, least(10, ham)),
              abs(ham) > kulube.ai('{kart,deger_oynama_haftalik_yuzde}') or sonra <> round(once * (100 + greatest(-10, least(10, ham))) / 100.0)::int,
              once, sonra, kulube.deger_taban(r.player_id), kulube.simdi());
    n := n + 1;
  end loop;
  for k in
    select c.kulup_id, count(*) filter (where g.sonra > g.once) yuk, count(*) filter (where g.sonra < g.once) dus,
           (array_agg(p.name order by abs(g.sonra - g.once) desc, g.sonra desc, p.name))[1] en_ad,
           (array_agg(round((g.sonra - g.once) * 100.0 / g.once)::int order by abs(g.sonra - g.once) desc, g.sonra desc, p.name))[1] en_yuzde
    from kulube.deger_gecmis g join kulube.kart c on c.player_id = g.player_id and c.sezon_id = p_sezon and c.kademe < 3
    join kulube.kulup kl on kl.id = c.kulup_id and kl.team_id = p_team and not kl.sistem
    join public.players p on p.id = g.player_id
    where g.match_id = p_olay and g.sonra <> g.once
    group by c.kulup_id
  loop
    perform kulube.gelen_yaz(k.kulup_id, 'bilgi', 'deger:' || p_olay,
      'Hocam, kartlarının değeri güncellendi: ' ||
      concat_ws(', ', case when k.yuk > 0 then k.yuk || ' kart yükseldi' end, case when k.dus > 0 then k.dus || ' kart düştü' end) ||
      '. En çok ' || k.en_ad || ': ' || case when k.en_yuzde >= 0 then '+' else '−' end || '%' || abs(k.en_yuzde) || '.',
      jsonb_build_object('tur', 'deger', 'match', p_olay, 'yukseldi', k.yuk, 'dustu', k.dus));
  end loop;
  return n;
end $f$;
create or replace function kulube.carpan_isle(p_team integer, p_match uuid, p_sezon bigint) returns integer
language sql security definer set search_path to '' as $f$ select kulube.carpan_isle(p_team, p_match, p_sezon, p_match) $f$;

-- bir gerçek maçı (ya da eski maçı) işle: sahadan kart adayları ve İş, Haftanın oyuncusu (artırma), çarpan. Kaynak notlar, olay kimliği kayıtlar.
create or replace function kulube.mac_isle(p_team integer, p_sezon bigint, p_kaynak uuid, p_olay uuid) returns jsonb
language plpgsql security definer set search_path to '' as $f$
declare s kulube.sezon; ad uuid[]; k bigint; hbd date; sali timestamptz; carsamba timestamptz; ac boolean := false; adlar text;
begin
  select * into s from kulube.sezon where id = p_sezon;
  ad := kulube.saha_adaylar(p_kaynak);
  if cardinality(ad) > 0 then
    perform kulube.saha_kapat(s.id, true);
    adlar := kulube.oyuncu_adlari(ad);
    for k in select x from kulube.menajerler(p_team) x loop
      insert into kulube.saha_secim (kulup_id, match_id, sezon_id, adaylar, zaman) values (k, p_olay, s.id, ad, kulube.simdi());
      perform kulube.gelen_ekle(k, 'is',
        'Hocam, sahadan ' || cardinality(ad) || ' aday geldi: ' || adlar || '. Mevkisine göre en iyiler. Birini seç, kart Bronz gelir.',
        jsonb_build_object('tur', 'sahadan_kart', 'match', p_olay, 'adaylar', to_jsonb(ad),
                           'alt', 'Bir sonraki maç işlenene kadar seçmezsen ' || kulube.oyuncu_adlari(array[ad[1]]) || ' gelir.'));
    end loop;
    -- Haftanın oyuncusu: haftada bir; veri Salı 12.00'den sonra işlendiyse artırma hemen açılır, Çarşamba 21.00'den sonraysa o hafta açılmaz
    insert into kulube.hafta_oyuncu (sezon_id, hafta, player_id) values (s.id, s.hafta, ad[1]) on conflict do nothing;
    if found then
      hbd := (kulube.hafta_bas() at time zone 'Europe/Istanbul')::date;
      sali := kulube.sezon_an(hbd, 1, 1, time '12:00'); carsamba := kulube.sezon_an(hbd, 1, 2, time '21:00');
      if kulube.simdi() >= sali and kulube.simdi() < carsamba then
        ac := kulube.artirma_ac(s.id, ad[1], kulube.simdi(), carsamba) is not null;
      end if;
    end if;
  end if;
  perform kulube.carpan_isle(p_team, p_kaynak, s.id, p_olay);
  return jsonb_build_object('adaylar', to_jsonb(ad), 'artirma', ac);
end $f$;

-- Yelek'te biten gerçek maçlar (sezon içinde, bir kez). Hızlı test sezonunda çalışmaz (o hafta eski maç işlenir).
create or replace function kulube.saha_tara(p_team integer) returns integer language plpgsql security definer set search_path to '' as $f$
declare s kulube.sezon; mt record; n integer := 0; r jsonb;
begin
  s := kulube.aktif_sezon(p_team);
  if s.id is null or kulube.hizli() then return 0; end if;
  for mt in select m.id from public.matches m
            where m.team_id = p_team and m.state = 'bitti' and coalesce(m.kind, 'ic') = 'ic'
              and coalesce(m.notes, '{}'::jsonb) not in ('{}'::jsonb, '[]'::jsonb, 'null'::jsonb)
              and m.finished_at >= (s.baslangic::timestamp at time zone 'Europe/Istanbul')
              and not exists (select 1 from kulube.saha_mac x where x.match_id = m.id)
            order by m.finished_at loop
    r := kulube.mac_isle(p_team, s.id, mt.id, mt.id);
    insert into kulube.saha_mac (match_id, team_id, sezon_id, islenme, sonuc) values (mt.id, p_team, s.id, kulube.simdi(), r);
    n := n + 1;
  end loop;
  return n;
end $f$;

-- eski maçlar: bitmiş, notlu iç maçlar, verilen andan önce bitmiş; tarih sırasıyla
create or replace function kulube.eski_maclar(p_team integer, p_once timestamptz) returns setof uuid language sql stable security definer set search_path to '' as $f$
  select m.id from public.matches m
  where m.team_id = p_team and m.state = 'bitti' and coalesce(m.kind, 'ic') = 'ic' and m.finished_at < p_once
    and coalesce(m.notes, '{}'::jsonb) not in ('{}'::jsonb, '[]'::jsonb, 'null'::jsonb)
  order by m.finished_at, m.id
$f$;

-- hızlı test sezonunda her gün 08.55: o haftanın gerçek maçı (bir kez). İşlendiyse true.
create or replace function kulube.eski_mac_isle(p_team integer) returns boolean language plpgsql security definer set search_path to '' as $f$
declare s kulube.sezon; hbd date; liste uuid[]; i integer; kaynak uuid; olay uuid;
begin
  if not kulube.hizli() then return false; end if;
  s := kulube.aktif_sezon(p_team);
  if s.id is null or not s.hizli or s.durum <> 'suruyor' then return false; end if;
  hbd := (kulube.hafta_bas() at time zone 'Europe/Istanbul')::date;
  if kulube.simdi() < (hbd::timestamp + time '08:55') at time zone 'Europe/Istanbul' then return false; end if;
  if exists (select 1 from kulube.eski_mac where sezon_id = s.id and hafta = s.hafta) then return false; end if;
  liste := array(select kulube.eski_maclar(p_team, (s.baslangic::timestamp at time zone 'Europe/Istanbul')));
  if cardinality(liste) = 0 then return false; end if;
  -- sıra test sezonları boyunca sürer, biterse baştan
  select count(*) into i from kulube.eski_mac e join kulube.sezon z on z.id = e.sezon_id where z.team_id = p_team;
  kaynak := liste[(i % cardinality(liste)) + 1];
  olay := md5('kulube-eski:' || s.id || ':' || s.hafta)::uuid;
  insert into kulube.eski_mac (sezon_id, hafta, kaynak, olay, zaman) values (s.id, s.hafta, kaynak, olay, kulube.simdi());
  perform kulube.mac_isle(p_team, s.id, kaynak, olay);
  return true;
end $f$;

-- dakikalık takım işi: hızlı sezonda 08.55 eski maç (kart gününden önce, böylece 09.00'da Haftanın oyuncusu artırması açılır)
create or replace function kulube.tik_takim(p_team integer) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare s kulube.sezon; su timestamptz := kulube.simdi(); hb timestamptz := kulube.hafta_bas(); hbd date; an text; h integer; y jsonb := '{}'::jsonb;
        p uuid;
begin
  hbd := (hb at time zone 'Europe/Istanbul')::date;
  an := to_char(hbd, 'YYYY-MM-DD');
  -- sezon başı
  select * into s from kulube.sezon where team_id = p_team and durum = 'kurulum' order by no desc limit 1;
  if s.id is not null and su >= (s.baslangic::timestamp at time zone 'Europe/Istanbul') then
    if kulube.sezon_baslat(s.id) then y := y || '{"sezon_basladi":true}'; end if;
  end if;
  s := kulube.aktif_sezon(p_team);
  -- sezon sonu: 8. haftadan sonraki Pazartesi 00.00
  if s.id is not null and su >= kulube.sezon_an(s.baslangic, 9, 0, time '00:00') then   -- hızlı modda 8 gün
    perform kulube.kupa_ilerle(s.id);
    if kulube.sezon_bitir(s.id) then y := y || '{"sezon_bitti":true}'; end if;
    s := null;
  end if;
  -- Pazartesi 00.00: Meydan puanı yarıya (sezon olmasa da). Yalnız Pazartesi günü içinde yapılır.
  if su < hb + interval '1 day' and kulube.bir_kez(p_team, 'pazartesi', an) then
    perform kulube.meydan_yariya(p_team);
    y := y || '{"pazartesi":true}';
  end if;
  if s.id is not null then
    h := least(8, greatest(1, (hbd - s.baslangic) / (7 / kulube.gun_kat()) + 1));   -- hızlı modda her gün bir oyun haftası
    if s.hafta <> h then update kulube.sezon set hafta = h where id = s.id; s.hafta := h; end if;
    if kulube.bir_kez(p_team, 'sponsor', an) then perform kulube.sponsor_sec(p_team); end if;
    -- hızlı test sezonu: 08.55 o haftanın gerçek maçı (eski maç verisiyle)
    if kulube.eski_mac_isle(p_team) then y := y || '{"eski_mac":true}'; end if;
    -- Salı 12.00: kart günü (hızlı modda 09.00)
    if su >= kulube.sezon_an(hbd, 1, 1, time '12:00') and kulube.bir_kez(p_team, 'kart_gunu', s.id || ':' || s.hafta) then
      perform kulube.vitrin_kur(s.id);
      perform kulube.sistem_ayarla(s.id);
      select player_id into p from kulube.hafta_oyuncu where sezon_id = s.id and hafta = s.hafta;
      if p is not null then
        perform kulube.artirma_ac(s.id, p, kulube.sezon_an(hbd, 1, 1, time '12:00'), kulube.sezon_an(hbd, 1, 2, time '21:00'));
      end if;
      y := y || '{"kart_gunu":true}';
    end if;
    perform kulube.kupa_ilerle(s.id);
    if kulube.saha_tara(p_team) > 0 then y := y || '{"saha":true}'; end if;
  end if;
  -- Pazar 21.00: Meydan kademe ödülü ve haftalık özet (yalnız sezon sürerken)
  if s.id is not null and su >= kulube.sezon_an(hbd, 1, 6, time '21:00') and kulube.bir_kez(p_team, 'pazar', an) then
    perform kulube.meydan_kademe_ode(p_team);
    perform kulube.haftalik_ozet(p_team);
    y := y || '{"pazar":true}';
  end if;
  return y;
end $f$;

revoke all on all functions in schema kulube from public, anon, authenticated;
