-- Kulübe · yükleme öncesi düzeltmeler (Kontrol merkezi, 7. gün):
-- 1) Manşet yalnız kazananı yazar: "geri dönüş" yalnız geriden gelip skorla kazanana; berabere biten (penaltıyla geçilen) maçta çıkmaz.
-- 2) Haftada 10 sınırı yalnız planlı bildirimleri keser ve yalnız onları sayar (kazandın, haftalık özet, tören, sezon açıldı, büyük manşetler);
--    maç bildirimleri (15 dk, başladı, bitti) ve "teklifin geçildi" haftalık sınırla kesilmez (bildirimler-kararlar.md, Kontrol 2).
--    "Maç bitti" günde 3 sınırına sayılmaya devam eder.
-- 3) Lig şampiyonu manşeti: lig bitince puan eşitliğinde de yazılır (önce yalnız "kalan maçlarla yakalanamaz" durumunda yazılıyordu;
--    son haftada eşit puanla biten ligde hiç çıkmıyordu — 7. günün bot testinde görüldü).

create or replace function kulube.bildirim_haftalik(p_tur text) returns boolean language sql immutable set search_path to '' as $f$
  select kulube.bildirim_sinira(p_tur) and p_tur <> 'mac_bitti'
$f$;

CREATE OR REPLACE FUNCTION kulube.manset_tara(p_team integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s kulube.sezon := kulube.aktif_sezon(p_team); d kulube.manset_durum; n integer := 0; r record; aksam timestamptz; ld bigint; kalan integer;
        ust integer; fk kulube.fikstur; ad text; x record; y record;
begin
  if s.id is null then return 0; end if;
  insert into kulube.manset_durum (sezon_id) values (s.id) on conflict do nothing;
  select * into d from kulube.manset_durum where sezon_id = s.id for update;
  -- 1. maç akşamları: aynı anda başlayan lig / kupa maçlarının hepsi bittiyse (bir kez)
  for aksam in select m.zaman from kulube.mac m where m.sezon_id = s.id and m.tur in ('lig', 'kupa')
               group by m.zaman having bool_and(m.durum = 'bitti') and m.zaman > coalesce(d.son_aksam, '-infinity') order by m.zaman loop
    -- geri dönüş (2+ gol geriden kazanan; akşamda en büyük fark) ya da farklı galibiyet (4+ gol; geri dönüş yoksa)
    select z.* into x from (
      select m.id, g.galip, m.sonuc->'skor' sk,
             (select max(case when g.galip = 0 then o.dep - o.ev else o.ev - o.dep end) from (
                select sum(case when (e->>'taraf')::int = 0 then 1 else 0 end) over w ev, sum(case when (e->>'taraf')::int = 1 then 1 else 0 end) over w dep
                from jsonb_array_elements(m.olaylar) with ordinality q(e, i) where e->>'tur' = 'gol' window w as (order by i)) o) geri
      from kulube.mac m cross join lateral (select (m.sonuc->>'galip')::int galip) g
      where m.sezon_id = s.id and m.zaman = aksam and m.tur in ('lig', 'kupa') and g.galip in (0, 1)
        and (m.sonuc->'skor'->>g.galip)::int > (m.sonuc->'skor'->>(1 - g.galip))::int   -- yalnız skorla kazanan (penaltıyla geçen berabere maç değil)
        and not exists (select 1 from kulube.kulup k where k.id in (m.ev, m.dep) and k.sistem)) z
      where z.geri >= 2 order by z.geri desc, z.id limit 1;
    if found then
      select * into y from kulube.mac where id = x.id;
      if kulube.manset_yaz(p_team, 'geri_donus', 'geri:' || x.id, 2, jsonb_build_object('kulup', case x.galip when 0 then y.ev else y.dep end,
           'skor', (x.sk->>x.galip) || '-' || (x.sk->>(1 - x.galip)), 'fark', x.geri)) is not null then n := n + 1; end if;
    else
      select m.id, (m.sonuc->>'galip')::int galip, m.sonuc->'skor' sk, m.ev, m.dep into x from kulube.mac m
        where m.sezon_id = s.id and m.zaman = aksam and m.tur in ('lig', 'kupa') and (m.sonuc->>'galip')::int in (0, 1)
          and abs((m.sonuc->'skor'->>0)::int - (m.sonuc->'skor'->>1)::int) >= 4
          and not exists (select 1 from kulube.kulup k where k.id in (m.ev, m.dep) and k.sistem)
        order by abs((m.sonuc->'skor'->>0)::int - (m.sonuc->'skor'->>1)::int) desc, m.id limit 1;
      if found then
        if kulube.manset_yaz(p_team, 'farkli_galibiyet', 'fark:' || x.id, 3, jsonb_build_object('kulup', case x.galip when 0 then x.ev else x.dep end,
             'skor', (x.sk->>x.galip) || '-' || (x.sk->>(1 - x.galip)))) is not null then n := n + 1; end if;
      end if;
    end if;
    -- lig akşamıysa: zirve ve seriler
    if exists (select 1 from kulube.mac m where m.sezon_id = s.id and m.zaman = aksam and m.tur = 'lig') then
      select l.kulup into ld from kulube.lig_sira(s.id) l join kulube.kulup k on k.id = l.kulup where not k.sistem order by l.sira limit 1;
      if d.lider is not null and ld is distinct from d.lider then
        if kulube.manset_yaz(p_team, 'lig_zirve', 'zirve:' || s.id || ':' || extract(epoch from aksam)::bigint, 2, jsonb_build_object('kulup', ld)) is not null then n := n + 1; end if;
      end if;
      update kulube.manset_durum set lider = ld where sezon_id = s.id;
      d.lider := ld;
      for r in select k.id, (select count(*) from (
                 select m.id, (m.sonuc->>'galip')::int = case when m.ev = k.id then 0 else 1 end kazandi,
                        sum(case when (m.sonuc->>'galip')::int = case when m.ev = k.id then 0 else 1 end then 0 else 1 end) over (order by m.zaman desc, m.id desc) kirik
                 from kulube.mac m where m.sezon_id = s.id and m.tur = 'lig' and m.durum = 'bitti' and k.id in (m.ev, m.dep)) z where z.kirik = 0) seri
               from kulube.kulup k where k.team_id = p_team and not k.sistem
                 and exists (select 1 from kulube.mac m where m.sezon_id = s.id and m.zaman = aksam and m.tur = 'lig' and k.id in (m.ev, m.dep)) loop
        if r.seri in (5, 8, 10) and kulube.manset_yaz(p_team, 'seri', 'seri:' || s.id || ':' || r.id || ':' || r.seri, 2, jsonb_build_object('kulup', r.id, 'n', r.seri)) is not null then
          n := n + 1;
        end if;
      end loop;
    end if;
    update kulube.manset_durum set son_aksam = aksam where sezon_id = s.id;
  end loop;
  -- 2. lig şampiyonu kesinleşti (lider, kalan maçlarla yakalanamaz)
  if not exists (select 1 from kulube.manset where anahtar = 'lig_sampiyon:' || s.id) then
    select l.kulup, l.p into r from kulube.lig_sira(s.id) l join kulube.kulup k on k.id = l.kulup where not k.sistem order by l.sira limit 1;
    if found then
      select max(l.p + 3 * (select count(*) from kulube.fikstur f left join kulube.mac m on m.id = f.mac_id
                             where f.sezon_id = s.id and f.tur = 'lig' and l.kulup in (f.ev, f.dep) and coalesce(m.durum, '') <> 'bitti'))
        into ust from kulube.lig_sira(s.id) l join kulube.kulup k on k.id = l.kulup where not k.sistem and l.kulup <> r.kulup;
      -- kalan maçlarla yakalanamaz; ya da lig bitti (puan eşitliğinde sıralamanın lideri şampiyon)
      if (r.p > coalesce(ust, -1) or not exists (select 1 from kulube.fikstur f left join kulube.mac m on m.id = f.mac_id
                                                  where f.sezon_id = s.id and f.tur = 'lig' and coalesce(m.durum, '') <> 'bitti'))
         and kulube.manset_yaz(p_team, 'lig_sampiyon', 'lig_sampiyon:' || s.id, 1, jsonb_build_object('kulup', r.kulup, 'sezon', s.no)) is not null then
        n := n + 1;
      end if;
    end if;
  end if;
  -- 3. kupa grupları bitti; finalistler belli
  if exists (select 1 from kulube.fikstur f where f.sezon_id = s.id and f.asama = 'grup')
     and not exists (select 1 from kulube.fikstur f left join kulube.mac m on m.id = f.mac_id where f.sezon_id = s.id and f.asama = 'grup' and coalesce(m.durum, '') <> 'bitti')
     and kulube.manset_yaz(p_team, 'kupa_gruplar_bitti', 'gruplar:' || s.id, 3, '{}') is not null then n := n + 1; end if;
  for fk in select * from kulube.fikstur fx where fx.sezon_id = s.id and fx.asama = 'final' and fx.ev is not null and fx.dep is not null loop
    if kulube.manset_yaz(p_team, 'kupa_finalistler', 'finalist:' || fk.id, 2, jsonb_build_object('kulup', fk.ev, 'rakip', fk.dep,
         'kupa', case when fk.tur = 'kupa' then 'KUPADA' else 'İKİNCİ KUPADA' end, 'kupa_adi', case when fk.tur = 'kupa' then 'KUPA' else 'İKİNCİ KUPA' end,
         'zaman', (array['PAZARTESİ','SALI','ÇARŞAMBA','PERŞEMBE','CUMA','CUMARTESİ','PAZAR'])[extract(isodow from fk.zaman at time zone 'Europe/Istanbul')::int] || ' ' ||
                  to_char(fk.zaman at time zone 'Europe/Istanbul', 'HH24.MI'))) is not null then n := n + 1; end if;
  end loop;
  -- 4. Haftanın oyuncusu (açık artırma açılınca), rekor transfer (artırma kapanınca)
  for r in select a.* from kulube.artirma a where a.sezon_id = s.id and a.acilis <= kulube.simdi() loop
    select p.name into ad from public.players p where p.id = r.player_id;
    if kulube.manset_yaz(p_team, 'haftanin_oyuncusu', 'ho:' || s.id || ':' || r.hafta, 2, jsonb_build_object('oyuncu', ad, 'player_id', r.player_id,
         'bitis', (array['PAZARTESİ','SALI','ÇARŞAMBA','PERŞEMBE','CUMA','CUMARTESİ','PAZAR'])[extract(isodow from r.kapanis at time zone 'Europe/Istanbul')::int] || ' ' ||
                  to_char(r.kapanis at time zone 'Europe/Istanbul', 'HH24.MI'))) is not null then n := n + 1; end if;
    if r.durum = 'kapandi' and r.kazanan is not null and r.fiyat is not null
       and exists (select 1 from kulube.artirma o where o.sezon_id = s.id and o.durum = 'kapandi' and o.fiyat is not null and o.id <> r.id and o.kapanis < r.kapanis)
       and r.fiyat > (select max(o.fiyat) from kulube.artirma o where o.sezon_id = s.id and o.durum = 'kapandi' and o.id <> r.id and o.kapanis < r.kapanis)
       and kulube.manset_yaz(p_team, 'rekor_transfer', 'rekor:' || r.id, 2, jsonb_build_object('kulup', r.kazanan, 'oyuncu', ad, 'player_id', r.player_id,
             'ter', to_char(r.fiyat, 'FM999G999G999'))) is not null then n := n + 1; end if;
  end loop;
  -- 5. kartı uçtu: bu hafta çarpanı haftalık sınıra (+) değen, mevki içi notu en yüksek oyuncu (Haftanın oyuncusu değilse); haftada 1
  select g.player_id, p.name, g.degisim into x from kulube.deger_gecmis g join public.players p on p.id = g.player_id
    where g.sezon_id = s.id and g.sinir and g.degisim > 0 and g.zaman >= kulube.hafta_bas()
      and not exists (select 1 from kulube.hafta_oyuncu h where h.sezon_id = s.id and h.hafta = s.hafta and h.player_id = g.player_id)
    order by g.nt - g.ort desc, g.id limit 1;
  if found then
    if kulube.manset_yaz(p_team, 'kart_ucdu', 'ucdu:' || s.id || ':' || s.hafta, 3,
         jsonb_build_object('oyuncu', x.name, 'player_id', x.player_id, 'yuzde', kulube.ai('{kart,deger_oynama_haftalik_yuzde}'))) is not null then n := n + 1; end if;
  end if;
  -- 6. Meydan'da ilk Elmas
  if not exists (select 1 from kulube.manset where anahtar = 'elmas:' || s.id) then
    select k.id into ld from kulube.kulup k where k.team_id = p_team and not k.sistem and k.meydan_puan >= (kulube.ayar() #>> '{meydan,kademe,3,0}')::int
      order by k.meydan_puan desc, k.id limit 1;
    if ld is not null and kulube.manset_yaz(p_team, 'elmas_ilk', 'elmas:' || s.id, 3, jsonb_build_object('kulup', ld)) is not null then n := n + 1; end if;
  end if;
  return n;
end $function$;

CREATE OR REPLACE FUNCTION kulube.bildirim_gonder()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare b kulube.bildirim; k kulube.kulup; ayar jsonb; ay text; su timestamptz := kulube.simdi(); saat time := (kulube.simdi() at time zone 'Europe/Istanbul')::time;
        og date := kulube.oyun_gunu(); oh date := (kulube.hafta_bas() at time zone 'Europe/Istanbul')::date; nd text; u uuid; n integer := 0;
        kisi record; ana kulube.bildirim; govde text;
begin
  -- 1. her bekleyen bildirim kapıdan geçer
  for b in select * from kulube.bildirim where durum = 'bekliyor' and gonder_an <= su order by gonder_an, id for update skip locked loop
    select * into k from kulube.kulup where id = b.kulup_id;
    select m.user_id into u from private.members m where m.user_id = k.user_id and m.status = 'onayli' and m.team_id = k.team_id;
    ayar := coalesce(k.bildirim, '{}'::jsonb); ay := kulube.bildirim_ayari(b.tur);
    nd := case
      when k.bot or u is null then 'bot'
      when kulube.test_acik() and not exists (select 1 from kulube.test t where u = any(t.izin)) then 'kapi'
      when ay in ('maclarim', 'transfer', 'haftalik_ozet') and coalesce((ayar->>ay)::boolean, true) is false then 'ayar'
      when ay = 'buyuk_sezon' and coalesce(ayar->>'buyuk_manset', 'sezon') = 'kapali' then 'ayar'
      when ay = 'buyuk_hepsi' and coalesce(ayar->>'buyuk_manset', 'sezon') <> 'hepsi' then 'ayar'
      when b.tur <> 'sezon_acildi' and b.gonder_an < su - interval '20 minutes' then 'gecikti'
      end;
    if nd is null and (saat >= time '23:00' or saat < time '08:00') then
      if b.tur = 'sezon_acildi' then
        update kulube.bildirim set gonder_an = ((su at time zone 'Europe/Istanbul')::date + case when saat >= time '23:00' then 1 else 0 end + time '12:00')
                                                at time zone 'Europe/Istanbul' where id = b.id;
        continue;
      end if;
      nd := 'sessiz';
    end if;
    if nd is null then
      nd := case b.tur
        when 'mac15' then case when kulube.uygulamada(b.kulup_id) or kulube.mac_izledi((b.veri->>'mac')::bigint, b.kulup_id) then 'uygulamada' end
        when 'mac_basladi' then (
          select case when z.id is null or z.durum <> 'gonderildi' then 'onceki_yok'          -- 15 dk bildirimi gitmediyse
                      when z.acildi is null then 'acilmadi'                                    -- 15 dk bildirimini açmadıysa
                      when kulube.uygulamada(b.kulup_id) or kulube.mac_izledi((b.veri->>'mac')::bigint, b.kulup_id) then 'uygulamada' end
          from (select 1) d left join kulube.bildirim z on z.anahtar = 'mac15:' || (b.veri->>'mac') || ':' || b.kulup_id)
        when 'mac_bitti' then case when kulube.mac_izledi((b.veri->>'mac')::bigint, b.kulup_id) or kulube.uygulamada(b.kulup_id, 120) then 'izledi' end
        when 'kupa_sampiyon' then case when kulube.mac_izledi((b.veri->>'mac')::bigint, b.kulup_id) then 'izledi'
                                       when kulube.disarida(b.kulup_id) then 'sezon_disi' end
        when 'ikinci_kupa_sampiyon' then case when kulube.mac_izledi((b.veri->>'mac')::bigint, b.kulup_id) then 'izledi'
                                              when kulube.disarida(b.kulup_id) then 'sezon_disi' end
        else null end;
    end if;
    if nd is not null then
      update kulube.bildirim set durum = 'dustu', neden = nd, user_id = u, oyun_gunu = og, oyun_hafta = oh where id = b.id;
      continue;
    end if;
    -- sınırlar: planlı bildirim günde 3 (oyun günü), haftada 10 (oyun haftası)
    if b.sinira and (select count(*) from kulube.bildirim x where x.user_id = u and x.durum = 'gonderildi' and x.sinira and x.oyun_gunu = og) >= 3 then
      update kulube.bildirim set durum = 'dustu', neden = 'sinir', user_id = u, oyun_gunu = og, oyun_hafta = oh where id = b.id;
      continue;
    end if;
    -- haftada 10 yalnız planlı bildirimleri (kulube.bildirim_haftalik) keser ve yalnız onları sayar (birleşenler dahil)
    if kulube.bildirim_haftalik(b.tur) and (select count(*) from kulube.bildirim x where x.user_id = u and x.durum in ('gonderildi', 'birlesti')
        and kulube.bildirim_haftalik(x.tur) and x.oyun_hafta = oh) >= 10 then
      update kulube.bildirim set durum = 'dustu', neden = 'hafta_sinir', user_id = u, oyun_gunu = og, oyun_hafta = oh where id = b.id;
      continue;
    end if;
    update kulube.bildirim set user_id = u, durum = 'bekliyor', neden = 'hazir', metin = kulube.bildirim_metin(b), oyun_gunu = og, oyun_hafta = oh where id = b.id;
  end loop;
  -- 2. kişi başına birleştir ve gönder (sınıra sayılmayan öne)
  for kisi in select distinct x.user_id from kulube.bildirim x where x.durum = 'bekliyor' and x.neden = 'hazir' loop
    select * into ana from kulube.bildirim x where x.durum = 'bekliyor' and x.neden = 'hazir' and x.user_id = kisi.user_id order by x.sinira, x.id limit 1;
    select string_agg(x.metin, ' · ' order by x.sinira, x.id) into govde from kulube.bildirim x
      where x.durum = 'bekliyor' and x.neden = 'hazir' and x.user_id = kisi.user_id and x.metin is not null;
    update kulube.bildirim x set durum = 'birlesti', neden = null, birlesik = ana.id, gonderim = su
      where x.durum = 'bekliyor' and x.neden = 'hazir' and x.user_id = kisi.user_id and x.id <> ana.id;
    update kulube.bildirim x set durum = 'gonderildi', neden = null, gonderim = su, metin = coalesce(govde, x.metin), baslik = 'Kulübe',
      sinira = x.sinira or exists (select 1 from kulube.bildirim y where y.birlesik = ana.id and y.sinira)
      where x.id = ana.id;
    perform private.push_send(array[kisi.user_id], 'Kulübe', left(coalesce(govde, ''), 200), './kulube/?b=' || ana.id || kulube.bildirim_yol(ana), 'kulube-' || ana.tur || '-' || ana.id);
    n := n + 1;
  end loop;
  return n;
end $function$;
