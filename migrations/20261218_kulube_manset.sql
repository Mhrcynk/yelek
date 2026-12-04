-- Kulübe · 7. adım, 2. kısım: manşetler (bildirimler-kararlar.md, "Manşetler"). Canlıya uygulanmadı.
-- kulube.manset_yaz(team, tur, anahtar, öncelik, veri): kalıbı seçer (aynı türden bir önceki kalıp hariç), yer tutucuları Türkçe ekleriyle
-- doldurur, büyük harfe çevirir; tekil anahtar, günde en çok 3 (öncelik 1 sayılmaz; hızlı modda oyun günü), aynı türden günde 1,
-- sistem takımı ve sezon dışı kulüp kazanan olamaz, sezon dışında yalnız sezon_acildi. Olaylar dakikalık işte (kulube.manset_tara) ve
-- sezon açılınca / final bitince / haftalık özette yazılır.

alter table kulube.manset add column if not exists anahtar text;
alter table kulube.manset add column if not exists oncelik smallint not null default 3;
alter table kulube.manset add column if not exists kalip smallint;
alter table kulube.manset add column if not exists gun date;
create unique index if not exists manset_anahtar on kulube.manset (anahtar);

-- izleme durumu (lig lideri, işlenen akşamlar)
create table if not exists kulube.manset_durum (sezon_id bigint primary key references kulube.sezon(id) on delete cascade, lider bigint, son_aksam timestamptz);
alter table kulube.manset_durum enable row level security;
revoke all on kulube.manset_durum from public, anon, authenticated;

-- ablatif eki de (Kartallar'dan, Demirspor'dan, Ali'den, 4'ten)
create or replace function kulube.ek(p_ad text, p_ek text) returns text language plpgsql immutable set search_path to '' as $f$
declare u text; unlu boolean; son text; ince boolean; dort text; iki text; sert boolean;
begin
  select x.u, x.unlu, x.son into u, unlu, son from kulube.son_ses(p_ad) as x(u text, unlu boolean, son text);
  ince := u in ('e', 'i', 'ö', 'ü');
  dort := case u when 'a' then 'ı' when 'ı' then 'ı' when 'o' then 'u' when 'u' then 'u' when 'e' then 'i' when 'i' then 'i' when 'ö' then 'ü' else 'ü' end;
  iki := case when ince then 'e' else 'a' end;
  sert := son in ('f', 's', 't', 'k', 'ç', 'ş', 'h', 'p');
  return p_ad || '''' || case p_ek
    when 'in' then case when unlu then 'n' else '' end || dort || 'n'
    when 'e' then case when unlu then 'y' else '' end || iki
    when 'de' then case when sert then 't' else 'd' end || iki
    when 'den' then case when sert then 't' else 'd' end || iki || 'n'
    else '' end;
end $f$;
-- Türkçe büyük harf (i → İ, ı → I)
create or replace function kulube.buyuk(p text) returns text language sql immutable set search_path to '' as $f$
  select upper(replace(replace(p, 'i', 'İ'), 'ı', 'I'))
$f$;

create or replace function kulube.manset_kaliplari(p_tur text) returns text[] language sql immutable set search_path to '' as $f$
  select case p_tur
    when 'sezon_acildi' then array['{sezon}. SEZON {tarih:de} BAŞLIYOR', 'KULÜBE''DE YENİ SEZON: İLK DÜDÜK {tarih}', '{sezon}. SEZONUN TAKVİMİ BELLİ: BAŞLANGIÇ {tarih}']
    when 'kupa_sampiyon' then array['KUPA {kulup:in}!', 'FİNALDE {skor}: KUPA {kulup:e} GİTTİ', '{kulup} KUPAYI MÜZEYE GÖTÜRÜYOR', '{sezon}. SEZONUN KUPASI {kulup:in}']
    when 'ikinci_kupa_sampiyon' then array['İKİNCİ KUPA {kulup:in}!', '{kulup} İKİNCİ KUPAYI KALDIRDI: {skor}', 'İKİNCİ KUPADA SON SÖZ {kulup:in}']
    when 'lig_sampiyon' then array['ŞAMPİYON {kulup}!', 'LİGİN SAHİBİ BELLİ: {kulup}', '{kulup} ŞAMPİYONLUĞU İLAN ETTİ', '{sezon}. SEZONUN ŞAMPİYONU {kulup}']
    when 'sezon_toren' then array['{sezon}. SEZON KAPANDI: TÖREN BAŞLIYOR', 'PERDE İNDİ: ŞAMPİYONLAR ÖDÜLLERİNİ ALIYOR', 'SEZONUN SON GECESİ: TÖREN SAATİ']
    when 'kupa_finalistler' then array['{kupa} FİNAL BELLİ: {kulup} – {rakip}, {zaman}', 'FİNALİN ADI KONDU: {kulup} İLE {rakip}', '{kupa_adi} FİNALİ: {kulup} – {rakip}']
    when 'kupa_gruplar_bitti' then array['GRUPLAR KAPANDI: KUPADA SON 8', 'KUPADA ÇEYREK FİNAL KADROSU TAMAM', 'GRUP AŞAMASI BİTTİ: 8 KULÜP KUPADA YOLUNA DEVAM EDİYOR']
    when 'lig_zirve' then array['ZİRVEDE YENİ İSİM: {kulup}', '{kulup} LİDERLİK KOLTUĞUNDA', 'TABLONUN TEPESİ DEĞİŞTİ: {kulup} ÖNDE', '{kulup} ZİRVEYE YERLEŞTİ']
    when 'seri' then array['{kulup} DURMUYOR: ÜST ÜSTE {n} GALİBİYET', '{n:de} {n}: {kulup} SERİYİ SÜRDÜRÜYOR', '{kulup:de} SERİ {n:e} ÇIKTI']
    when 'geri_donus' then array['{kulup:den} BÜYÜK DÖNÜŞ: {skor}', '{fark} GOL GERİDEN GELDİ, KAZANDI: {kulup}', 'PES ETMEK YOK: {kulup} MAÇI ÇEVİRDİ']
    when 'farkli_galibiyet' then array['{kulup:den} GOL ŞOVU: {skor}', '{kulup} SAHADA FARK YARATTI: {skor}', 'GECENİN SKORU {kulup:den}: {skor}']
    when 'haftanin_oyuncusu' then array['HAFTANIN OYUNCUSU {oyuncu}: KART VİTRİNDE', 'SAHADA PARLADI, VİTRİNE ÇIKTI: {oyuncu}', '{oyuncu} HAFTANIN YILDIZI: ARTIRMA {bitis} BİTİYOR',
                                        'GÖZLER {oyuncu:de}: HAFTANIN OYUNCUSU ARTIRMADA']
    when 'kart_ucdu' then array['SAHADA PARLADI, KARTI UÇTU: {oyuncu} +%{yuzde}', '{oyuncu:in} KARTI YÜKSELİŞTE', 'HAFTANIN YÜKSELENİ: {oyuncu}']
    when 'rekor_transfer' then array['SEZONUN REKORU: {oyuncu} {ter} TER''E {kulup:de}', '{kulup} KESEYİ AÇTI: {oyuncu} İÇİN {ter} TER', 'ARTIRMADA REKOR: {ter} TER']
    when 'elmas_ilk' then array['ELMAS''A İLK ÇIKAN MENAJER: {kulup}', 'MEYDAN''DA İLK ELMAS {kulup:den}', '{kulup} MEYDAN''IN ZİRVESİNDE: İLK ELMAS']
  end
$f$;

-- yer tutucuları doldur: {ad} ya da {ad:ek}
create or replace function kulube.manset_doldur(p_kalip text, p_veri jsonb) returns text language plpgsql immutable set search_path to '' as $f$
declare s text := p_kalip; m text[]; d text;
begin
  for m in select regexp_matches(p_kalip, '\{([a-z_]+)(?::([a-z]+))?\}', 'g') loop
    d := p_veri->>m[1];
    if d is null then return null; end if;
    s := replace(s, '{' || m[1] || coalesce(':' || m[2], '') || '}', case when m[2] is null then d else kulube.ek(d, m[2]) end);
  end loop;
  return kulube.buyuk(s);
end $f$;

-- ana işlev. Dönen: yazılan manşetin kimliği ya da null.
create or replace function kulube.manset_yaz(p_team integer, p_tur text, p_anahtar text, p_oncelik integer, p_veri jsonb) returns bigint
language plpgsql security definer set search_path to '' as $f$
declare s kulube.sezon := kulube.aktif_sezon(p_team); sz bigint; k kulube.kulup; kal text[] := kulube.manset_kaliplari(p_tur); onceki smallint; i integer;
        metin text; bugun date := kulube.oyun_gunu(); n integer; at bigint; yeni bigint; v jsonb := coalesce(p_veri, '{}');
begin
  if kal is null or exists (select 1 from kulube.manset where anahtar = p_anahtar) then return null; end if;
  if s.id is null and p_tur <> 'sezon_acildi' then return null; end if;   -- sezon arası, hazırlık, bekleyiş: yalnız sezon açılışı
  sz := coalesce(s.id, (v->>'sezon_id')::bigint, kulube.son_sezon(p_team));
  if sz is null then return null; end if;
  if v ? 'kulup' then
    select * into k from kulube.kulup where id = (v->>'kulup')::bigint;
    if k.id is null or k.sistem or kulube.disarida(k.id) then return null; end if;
    v := v || jsonb_build_object('kulup', k.ad, 'kulup_id', k.id, 'bot', k.bot);
  end if;
  if v ? 'rakip' and jsonb_typeof(v->'rakip') = 'number' then
    v := v || jsonb_build_object('rakip', (select x.ad from kulube.kulup x where x.id = (v->>'rakip')::bigint), 'rakip_id', (v->>'rakip')::bigint,
                                 'rakip_bot', (select x.bot from kulube.kulup x where x.id = (v->>'rakip')::bigint));
  end if;
  -- aynı türden günde 1
  if exists (select 1 from kulube.manset m where m.sezon_id = sz and m.tur = p_tur and m.gun = bugun) then return null; end if;
  -- günde 3 (öncelik 1 sayılmaz); doluysa daha önemli olan, bugünün en önemsizinin yerine geçer
  if p_oncelik > 1 then
    select count(*) into n from kulube.manset m where m.sezon_id = sz and m.gun = bugun and m.oncelik > 1;
    if n >= 3 then
      select m.id into at from kulube.manset m where m.sezon_id = sz and m.gun = bugun and m.oncelik > p_oncelik order by m.oncelik desc, m.id desc limit 1;
      if at is null then return null; end if;
      delete from kulube.manset where id = at;
    end if;
  end if;
  -- kalıp: aynı türden bir önceki manşetin kalıbı hariç, sırayla
  select m.kalip into onceki from kulube.manset m join kulube.sezon x on x.id = m.sezon_id where x.team_id = p_team and m.tur = p_tur order by m.id desc limit 1;
  i := case when onceki is null then abs(hashtext(p_anahtar)) % cardinality(kal) else (onceki + 1) % cardinality(kal) end;
  for n in 0 .. cardinality(kal) - 1 loop
    metin := kulube.manset_doldur(kal[((i + n) % cardinality(kal)) + 1], v);
    if metin is not null then i := (i + n) % cardinality(kal); exit; end if;
  end loop;
  if metin is null then return null; end if;
  insert into kulube.manset (sezon_id, zaman, tur, metin, veri, anahtar, oncelik, kalip, gun)
    values (sz, kulube.simdi(), p_tur, metin, v, p_anahtar, p_oncelik, i, bugun) on conflict (anahtar) do nothing returning id into yeni;
  return yeni;
end $f$;

-- ---------- olaylar ----------
-- sezon açıldı ve kupa şampiyonu: bildirim tetikleyicilerinin yanına manşet
create or replace function kulube.sezon_acildi_manset_tg() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  perform kulube.manset_yaz(new.team_id, 'sezon_acildi', 'sezon_acildi:' || new.id, 1,
                            jsonb_build_object('sezon', new.no, 'tarih', kulube.gun_ay(new.baslangic), 'sezon_id', new.id));
  return null;
end $f$;
drop trigger if exists sezon_acildi_manset on kulube.sezon;
create trigger sezon_acildi_manset after insert on kulube.sezon for each row when (new.durum = 'kurulum') execute function kulube.sezon_acildi_manset_tg();

-- dakikalık tarama: bitmiş maçlardan, tablodan ve kart günü / artırma / değer kayıtlarından manşet
create or replace function kulube.manset_tara(p_team integer) returns integer language plpgsql security definer set search_path to '' as $f$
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
      if r.p > coalesce(ust, -1) and kulube.manset_yaz(p_team, 'lig_sampiyon', 'lig_sampiyon:' || s.id, 1, jsonb_build_object('kulup', r.kulup, 'sezon', s.no)) is not null then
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
end $f$;

-- kupa / İkinci kupa şampiyonu: bildirim + manşet
create or replace function kulube.kupa_sampiyon_tg() returns trigger language plpgsql security definer set search_path to '' as $f$
declare s kulube.sezon; k bigint; f kulube.fikstur; m kulube.mac; sk jsonb;
begin
  select * into s from kulube.sezon x where x.team_id = (select team_id from kulube.kulup where id = new.kulup_id) and x.no = new.sezon_no;
  select * into f from kulube.fikstur x where x.sezon_id = s.id and x.tur = new.neden and x.asama = 'final';
  if f.id is null then return null; end if;
  select * into m from kulube.mac where id = f.mac_id;
  sk := m.sonuc->'skor';
  perform kulube.manset_yaz(s.team_id, case when new.neden = 'kupa' then 'kupa_sampiyon' else 'ikinci_kupa_sampiyon' end, 'sampiyon:' || f.id, 1,
    jsonb_build_object('kulup', new.kulup_id, 'sezon', s.no,
                       'skor', greatest((sk->>0)::int, (sk->>1)::int) || '-' || least((sk->>0)::int, (sk->>1)::int)));
  for k in select sk2.kulup_id from kulube.sezon_kulup sk2 join kulube.kulup kl on kl.id = sk2.kulup_id where sk2.sezon_id = s.id and not kl.sistem loop
    perform kulube.bildir(k, case when new.neden = 'kupa' then 'kupa_sampiyon' else 'ikinci_kupa_sampiyon' end, 'sampiyon:' || f.id || ':' || k,
                          jsonb_build_object('fikstur', f.id, 'mac', f.mac_id, 'kulup', new.kulup_id));
  end loop;
  return null;
end $f$;

-- haftalık özet: bildirim; 8. haftada tören bildirimi ve tören manşeti
create or replace function kulube.ozet_tg() returns trigger language plpgsql security definer set search_path to '' as $f$
declare s kulube.sezon; t integer;
begin
  select team_id into t from kulube.kulup where id = new.kulup_id;
  s := kulube.aktif_sezon(t);
  perform kulube.bildir(new.kulup_id, 'haftalik_ozet', 'ozet:' || new.id, new.veri || jsonb_build_object('gelen', new.id));
  if s.id is not null and s.hafta = 8 then
    perform kulube.bildir(new.kulup_id, 'sezon_toren', 'toren:' || s.id || ':' || new.kulup_id, jsonb_build_object('sezon', s.id, 'sira', new.veri->'sira'));
    perform kulube.manset_yaz(t, 'sezon_toren', 'toren:' || s.id, 1, jsonb_build_object('sezon', s.no));
  end if;
  return null;
end $f$;

-- dakikalık iş: bildirimler + manşet taraması
create or replace function kulube.bildirim_tik() returns jsonb language plpgsql security definer set search_path to '' as $f$
declare a integer; g integer; d integer; m integer := 0; t integer;
begin
  for t in select distinct x.team_id from kulube.sezon x where x.durum = 'suruyor' loop
    m := m + kulube.manset_tara(t);
  end loop;
  a := kulube.mac_bildir();
  g := kulube.bildirim_gonder();
  d := kulube.duyuru_gonder();
  return jsonb_build_object('yeni', a, 'gonderilen', g, 'duyuru', d, 'manset', m);
exception when others then
  insert into kulube.is_hata (team_id, zaman, hata) values (null, kulube.simdi(), 'bildirim: ' || sqlerrm);
  return jsonb_build_object('hata', sqlerrm);
end $f$;

-- manşet okuması: öncelik ve bot alanı
create or replace function public.kb_mansetler() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_member() then return kulube.hata('auth'); end if;
  return jsonb_build_object('ok', true, 'mansetler', coalesce((
    select jsonb_agg(jsonb_build_object('id', m.id, 'zaman', m.zaman, 'tur', m.tur, 'metin', m.metin, 'oncelik', m.oncelik,
                                        'kulup', m.veri->'kulup_id', 'bot', coalesce((m.veri->>'bot')::boolean, false),
                                        'rakip', m.veri->'rakip_id', 'rakip_bot', coalesce((m.veri->>'rakip_bot')::boolean, false),
                                        'player_id', m.veri->'player_id', 'veri', m.veri) order by m.zaman desc, m.id desc)
    from kulube.manset m join kulube.sezon s on s.id = m.sezon_id
    where s.team_id = private.cur_team() and m.zaman >= kulube.simdi() - interval '7 days' and m.zaman <= kulube.simdi()), '[]'::jsonb));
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
