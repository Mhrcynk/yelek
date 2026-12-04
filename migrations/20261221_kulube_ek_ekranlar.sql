-- Kulübe · ikinci yükleme öncesi sunucu işleri (Kontrol merkezi, 4 Aralık; Ekranlar'ın notları, kulube-adim6-ek-ekranlar.md):
-- 1) Antrenman sahası her seviyede gerçekten büyütür: artış onda bir birimde birikir (50, 55, 60, 65, 70 = +5,0 … +7,0 yüzde bir güç;
--    Mantık'ın onaylı etkisi +%10 / seviye aynen). Tam kısmı eklenir, kesir `antrenman.kesir`'de sonraki çalışmaya kalır
--    (2. seviye: +5, +6, +5, +6 …; önce tam sayı bölmesi yüzünden 1. ve 2. seviye ikisi de +5'ti). Sezon sonu sıfırlaması kesiri de siler.
-- 2) Kupa / İkinci kupa şampiyonu ve sezon töreni bildirimleri tören ekranına açılır: #/toren/kupa/<fikstür>, #/toren/sezon/<sıra>.
--    Birleşik bildirimde (haftalık özet + tören, maç bitti + kupa şampiyonu) tören varsa bildirim tören ekranına açılır.
-- 3) kb_pazar.sponsor_bitis: sponsor hedeflerinin bitiş anı (bu oyun haftasının sonu; hızlı modda ertesi gün 00.00).

CREATE OR REPLACE FUNCTION kulube.antrenman_sec(p_kulup bigint, p_ozellik text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare b record; k kulube.kulup; art integer; top integer; hiz integer; kesir integer; onda integer;
begin
  b := kulube.basla_k(p_kulup, null);
  if b.me is null then return kulube.hata('kulup_yok'); end if;
  if kulube.disarida(b.me) then return kulube.hata('sezon_dolu'); end if;   -- sezon dolu kulüp: Pazar, tesis, antrenman, sahadan kart kapalı
  if kulube.hazirlik(b.me) then return kulube.hata('hazirlik'); end if;   -- hazırlık haftası: Pazar, tesis, antrenman kapalı
  if p_ozellik is null or p_ozellik not in ('sut', 'pas', 'savunma') then return kulube.hata('ozellik'); end if;
  select * into k from kulube.kulup where id = b.me;
  if k.antrenman_gun = kulube.oyun_gunu() then return kulube.hata('bugun_yapildi'); end if;
  top := (k.antrenman->>'sut')::int + (k.antrenman->>'pas')::int + (k.antrenman->>'savunma')::int;
  -- artış onda bir birimde birikir (Antrenman sahası 1 – 5: 50, 55, 60, 65, 70 = +5,0 … +7,0 yüzde bir güç); tam kısmı eklenir, artan kesir sonraki çalışmaya kalır
  hiz := kulube.ai('{antrenman,artis}') * 10 * (100 + kulube.ai('{tesis,etki_yuzde}') * (k.tes_ant - 1)) / 100;
  kesir := coalesce((k.antrenman->>'kesir')::int, 0);
  onda := kesir + hiz;
  art := least(kulube.ai('{antrenman,tavan}') - top, onda / 10);
  if art <= 0 then return kulube.hata('tavan'); end if;
  kesir := case when art = onda / 10 then onda % 10 else 0 end;
  update kulube.kulup set antrenman = jsonb_set(jsonb_set(antrenman, array[p_ozellik], to_jsonb((antrenman->>p_ozellik)::int + art)), '{kesir}', to_jsonb(kesir)),
    antrenman_gun = kulube.oyun_gunu()
    where id = k.id returning * into k;
  perform kulube.sponsor_olay(k.id, '{"tur":"antrenman"}');
  return jsonb_build_object('ok', true, 'artis', art, 'hiz', hiz, 'kesir', kesir, 'antrenman', k.antrenman);
end $function$;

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
    'meydan', jsonb_build_object('hak', kulube.meydan_hak(k), 'puan', k.meydan_puan, 'kademe_kapanis', kulube.kademe_kapanis(k.id),
      'bugun', coalesce((select jsonb_object_agg(case when c.a = me then c.b else c.a end, c.n) from kulube.meydan_cift c
                         where c.gun = kulube.oyun_gunu() and me in (c.a, c.b)), '{}'::jsonb)),
    'sponsor', coalesce((select hedefler from kulube.sponsor sp where sp.kulup_id = me and sp.hafta = (kulube.hafta_bas() at time zone 'Europe/Istanbul')::date),
      (select jsonb_agg(e || '{"ilerleme":0,"durum":"suruyor"}'::jsonb) from kulube.sponsor_secim ss, jsonb_array_elements(kulube.ayar() #> '{sponsor,hedefler}') e
       where ss.team_id = k.team_id and ss.hafta = (kulube.hafta_bas() at time zone 'Europe/Istanbul')::date and e->>'kod' = any(ss.kodlar))),
    -- sponsor hedeflerinin bitiş anı: bu oyun haftasının sonu (sonraki hafta başı; hızlı modda ertesi gün 00.00); sezonda değilse boş
    'sponsor_bitis', case when s.id is not null and not kulube.disarida(me)
                          then kulube.sezon_an((kulube.hafta_bas() at time zone 'Europe/Istanbul')::date, 2, 0, time '00:00') end);
end $function$;

-- bildirime dokununca açılacak yer
create or replace function kulube.bildirim_yol(b kulube.bildirim) returns text language sql immutable set search_path to '' as $f$
  select case when b.tur in ('mac15', 'mac_basladi', 'mac_bitti') then '#/mac/' || (b.veri->>'mac')
              when b.tur in ('teklif_gecildi', 'artirma_kazandin') then '#/transfer'
              when b.tur in ('kupa_sampiyon', 'ikinci_kupa_sampiyon') then '#/toren/kupa/' || split_part(b.anahtar, ':', 2)   -- anahtar sampiyon:<fikstür>:<kulüp>
              when b.tur = 'sezon_toren' then '#/toren/sezon' || coalesce('/' || (b.veri->>'sira'), '')
              else '#/gelen' end
$f$;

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
    perform private.push_send(array[kisi.user_id], 'Kulübe', left(coalesce(govde, ''), 200), './kulube/?b=' || ana.id || coalesce((select kulube.bildirim_yol(x) from kulube.bildirim x
        where (x.id = ana.id or x.birlesik = ana.id) and x.tur in ('kupa_sampiyon', 'ikinci_kupa_sampiyon', 'sezon_toren') order by x.id limit 1),   -- birleşik bildirimde tören varsa tören ekranı
      kulube.bildirim_yol(ana)), 'kulube-' || ana.tur || '-' || ana.id);
    n := n + 1;
  end loop;
  return n;
end $function$;
