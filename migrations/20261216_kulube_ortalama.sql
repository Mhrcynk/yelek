-- Kulübe · gizli test hazırlığı, 6. gün: Mantık'ın mevki ortalaması düzeltmesi, reyting birimi, Ekranlar'ın kalan okuma istekleri. Canlıya uygulanmadı.
-- 1. Mevki ortalaması (kulube-sayilar-taslak.md, "Yapım 2'ye not"): önceki 8 gerçek maçtaki o mevkinin kayıtları; 6'dan azsa eksik yerler
--    mevkinin bütün geçmiş ortalamasıyla (takımın işlenen maçtan önceki bütün notlu iç maçları), geçmiş yoksa bu maçta aynı mevkide
--    oynayanların ortalamasıyla doldurulur. Takım ortalamasına ve 7,0'a geri düşme yok. Sahadan kart adayları, Haftanın oyuncusu ve
--    çarpan aynı ortalamayı kullanır.
-- 2. Reyting her okumada aynı birimde (×100, Kartlarım'daki gibi): kb_saha düzeltildi.
-- 3. Ekranlar: günlük Meydan özetinde son maçın kimliği (veri.son_mac), kademenin kapanış anı (kademe_kapanis), kupa grup tablosu
--    sunucunun sıralamasıyla (kb_tablo.gruplar: derece, oynanan, G / B / M, en iyi ikinciler sırası, ana kupaya gidiş).

-- ---------- 1. mevki ortalaması ----------
-- {"K": …, "D": …, "O": …, "F": …, "hepsi": pencerenin takım ortalaması (yalnız bilgi), "say": pencerede mevki başı kayıt, "gecmis": mevki başı geçmiş kayıt}
create or replace function kulube.mevki_ort(p_match uuid) returns jsonb language sql stable security definer set search_path to '' as $f$
  with m0 as (select * from public.matches where id = p_match),
  tum as (
    select m.* from public.matches m, m0
    where m.team_id = m0.team_id and m.id <> m0.id and m.state = 'bitti' and coalesce(m.kind, 'ic') = 'ic'
      and coalesce(m.notes, '{}'::jsonb) not in ('{}'::jsonb, '[]'::jsonb, 'null'::jsonb)
      and (kulube.mac_an(m), m.id::text) < (kulube.mac_an(m0), m0.id::text)),
  pencere as (select id from tum order by kulube.mac_an(tum) desc, id desc limit 8),
  kayit as (
    select kulube.mevki(p.pos, p.epos) mv, (n.value->>'n')::numeric nt, t.id in (select id from pencere) pn
    from tum t cross join lateral jsonb_each(t.notes) n join public.players p on p.id::text = n.key
    where p.team_id = t.team_id and not coalesce(p.guest, false) and nullif(n.value->>'n', '') is not null),
  bu as (
    select kulube.mevki(p.pos, p.epos) mv, avg((n.value->>'n')::numeric) a
    from m0 cross join lateral jsonb_each(coalesce(m0.notes, '{}'::jsonb)) n join public.players p on p.id::text = n.key
    where p.team_id = m0.team_id and not coalesce(p.guest, false) and nullif(n.value->>'n', '') is not null group by 1),
  x as (
    select v.mv, count(k.nt) filter (where k.pn) c, sum(k.nt) filter (where k.pn) s, avg(k.nt) ga, count(k.nt) gc,
           coalesce(avg(k.nt), (select bu.a from bu where bu.mv = v.mv)) onu
    from (values ('K'), ('D'), ('O'), ('F')) v(mv) left join kayit k on k.mv = v.mv group by v.mv)
  select jsonb_build_object('hepsi', (select round(avg(nt), 3) from kayit where pn),
                            'say', (select jsonb_object_agg(mv, c) from x), 'gecmis', (select jsonb_object_agg(mv, gc) from x))
      || (select jsonb_object_agg(mv, round((coalesce(s, 0) + greatest(0, 6 - c) * onu) / (c + greatest(0, 6 - c)), 3)) from x)
$f$;

-- ---------- 3. Meydan: günlük özette son maç; kademenin kapanış anı ----------
create or replace function kulube.meydan_gun(p_kulup bigint, p_kazandi boolean, p_mac bigint) returns void language plpgsql security definer set search_path to '' as $f$
declare gun text := kulube.oyun_gunu()::text; v jsonb; n integer; gl integer; yn integer;
begin
  select veri into v from kulube.gelen_kayit where kulup_id = p_kulup and anahtar = 'meydan_gun:' || gun;
  n := coalesce((v->>'n')::int, 0) + 1; gl := coalesce((v->>'g')::int, 0) + case when p_kazandi then 1 else 0 end; yn := n - gl;
  perform kulube.gelen_yaz(p_kulup, 'bilgi', 'meydan_gun:' || gun,
    'Hocam, bugün ' || n || ' meydan okuma geldi: ' || gl || ' galibiyet, ' || yn || ' yenilgi.',
    jsonb_build_object('tur', 'meydan_gun', 'gun', gun, 'n', n, 'g', gl, 'y', yn, 'son_mac', coalesce(p_mac, (v->>'son_mac')::bigint)));
end $f$;
create or replace function kulube.meydan_gun(p_kulup bigint, p_kazandi boolean) returns void language sql security definer set search_path to '' as $f$
  select kulube.meydan_gun(p_kulup, p_kazandi, null::bigint)
$f$;
-- kademe ödülünün verileceği an (bu oyun haftasının Pazar işleri; hızlı modda o günün 22.30'u). Süren sezonda olmayan kulübe null.
create or replace function kulube.kademe_kapanis(p_kulup bigint) returns timestamptz language sql stable security definer set search_path to '' as $f$
  select case when s.id is not null and not kulube.disarida(p_kulup)
              then kulube.sezon_an((kulube.hafta_bas() at time zone 'Europe/Istanbul')::date, 1, 6, time '21:00') end
  from kulube.kulup k left join kulube.sezon s on s.id = (kulube.aktif_sezon(k.team_id)).id
  where k.id = p_kulup
$f$;

-- ---------- 3. kupa grup tablosu (sunucunun derecesiyle) ----------
create or replace function kulube.grup_tablo(p_sezon bigint) returns table (grup smallint, kulup bigint, sistem boolean, derece integer, p integer, av integer, a integer,
  o integer, g integer, b integer, m integer, ikinci_sira integer, ana_kupa boolean) language sql stable security definer set search_path to '' as $f$
  with gs as (select count(distinct kg.grup)::int n from kulube.kupa_grup kg where kg.sezon_id = p_sezon),
  r as (select * from kulube.grup_sira(p_sezon)),
  ik as (select r.kulup, (row_number() over (order by r.xp::numeric / greatest(r.xo, 1) desc, r.xav::numeric / greatest(r.xo, 1) desc,
                                                     r.xa::numeric / greatest(r.xo, 1) desc, r.kura))::int o from r where r.derece = 2),
  sk as (
    select x.k, (mc.sonuc->'skor'->>x.i)::int ag, (mc.sonuc->'skor'->>(1 - x.i))::int yg
    from kulube.fikstur f join kulube.mac mc on mc.id = f.mac_id
    cross join lateral (values (mc.ev, 0), (mc.dep, 1)) x(k, i)
    where f.sezon_id = p_sezon and f.asama = 'grup' and mc.durum = 'bitti')
  select r.grup, r.kulup, r.sistem, r.derece, r.p, r.av, r.a,
         (select count(*) from sk where sk.k = r.kulup)::int, (select count(*) from sk where sk.k = r.kulup and sk.ag > sk.yg)::int,
         (select count(*) from sk where sk.k = r.kulup and sk.ag = sk.yg)::int, (select count(*) from sk where sk.k = r.kulup and sk.ag < sk.yg)::int,
         ik.o, coalesce(r.derece = 1 or (r.derece = 2 and ik.o <= 8 - (select n from gs)), false)
  from r left join ik on ik.kulup = r.kulup
$f$;

-- public.kb_saha: reyting bütün okumalardaki birimle (×100, Kartlarım'daki gibi)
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
               'reyting', kulube.reyting(coalesce(p.attrs, '{}'::jsonb), p.pos, p.epos),
               'not', nullif(km.notes->(p.id::text)->>'n', '')::numeric, 'gol', coalesce(nullif(km.stats->(p.id::text)->>'g', '')::int, 0),
               'asist', coalesce(nullif(km.stats->(p.id::text)->>'a', '')::int, 0), 'mac_adami', coalesce(km.motm = p.id, false),
               'kadronda', exists (select 1 from kulube.kart c where c.kulup_id = me and c.sezon_id = x.sezon_id and c.player_id = p.id and c.kademe < 3),
               'ter', case when exists (select 1 from kulube.kart c where c.kulup_id = me and c.sezon_id = x.sezon_id and c.player_id = p.id and c.kademe < 3)
                           then round(kulube.deger(p.id, 0) * kulube.ai('{kart,satis_yuzde}') / 100.0)::int end) order by u.o)
      from unnest(x.adaylar) with ordinality u(pid, o) join public.players p on p.id = u.pid
      left join public.matches km on km.id = coalesce((select e.kaynak from kulube.eski_mac e where e.olay = x.match_id), x.match_id))) order by x.zaman)
    from kulube.saha_secim x where x.kulup_id = me and x.durum = 'bekliyor'), '[]'::jsonb));
end $function$;

-- kulube.mac_bitir: günlük Meydan özetine maçın kimliği
CREATE OR REPLACE FUNCTION kulube.mac_bitir(p_mac bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare m kulube.mac; s jsonb; gal integer; t integer; kl bigint; k kulube.kulup; tk jsonb; at_ integer; ye integer;
        taban integer; prim integer; gelir integer; std integer; metin text;
begin
  select * into m from kulube.mac where id = p_mac;
  if m.id is null or m.durum <> 'bitti' then return null; end if;
  s := m.sonuc; gal := (s->>'galip')::int;
  if m.tur = 'meydan' then
    perform kulube.meydan_sonuc(m.id);
    perform kulube.meydan_gun(m.dep, gal = 1, m.id);
    return jsonb_build_object('meydan', true);
  end if;
  perform 1 from kulube.kulup where id in (m.ev, m.dep) order by id for update;
  for t in 0 .. 1 loop
    kl := case t when 0 then m.ev else m.dep end;
    select * into k from kulube.kulup where id = kl;
    tk := case t when 0 then m.ev_takim else m.dep_takim end;
    update kulube.kulup set
      son_plan = jsonb_build_object('dizilis', tk#>>'{plan,dizilis}', 'tarz', tk#>>'{plan,tarz}'),
      son_ilk7 = (select jsonb_agg(jsonb_build_object('player_id', c.player_id, 'mevki', x.e->>'mevki', 'kademe', c.kademe) order by x.o)
                  from jsonb_array_elements(tk->'sahada') with ordinality x(e, o) join kulube.kart c on c.id = (x.e->>'id')::bigint),
      son_guc = (tk->>'guc')::int
    where id = kl;
    if k.sistem then continue; end if;
    perform kulube.kond_yaz(kl, s->'kalanKondisyon'->t);
    at_ := (s->'skor'->>t)::int; ye := (s->'skor'->>(1 - t))::int;
    if m.tur = 'lig' then
      taban := kulube.ai('{gelir,lig}');
      prim := case when gal = t then kulube.ai('{gelir,lig_gal}') when gal = -1 then kulube.ai('{gelir,lig_ber}') else 0 end;
    else
      taban := kulube.ai('{gelir,kupa}');
      prim := case when gal = t then kulube.ai('{gelir,kupa_gal}') else 0 end;
    end if;
    std := kulube.ai('{tesis,etki_yuzde}') * (k.tes_std - 1);
    gelir := round((taban + prim) * (100 + std) / 100.0)::int;
    if not exists (select 1 from kulube.ter_hareket where istek = md5('gelir' || m.id || ':' || kl)::uuid) then
      perform kulube.ter(kl, gelir, 'mac_geliri', m.id::text, md5('gelir' || m.id || ':' || kl)::uuid);
      metin := '+' || gelir || ' Ter · Maç geliri ' || taban ||
               case when prim > 0 then case when gal = t then ', galibiyet ' else ', beraberlik ' end || prim else '' end ||
               case when std > 0 then ', Stadyum +%' || std else '' end;
      perform kulube.gelen_ekle(kl, 'bilgi', metin, jsonb_build_object('tur', 'mac_geliri', 'mac', m.id, 'ter', gelir));
    end if;
    if m.tur = 'lig' then
      perform kulube.sponsor_olay(kl, jsonb_build_object('tur', 'lig', 'at', at_, 'ye', ye,
                                                         'sahiplik', (s#>>array['istatistik', 'sahiplik', t::text])::int));
    end if;
  end loop;
  if m.tur = 'kupa' and m.sezon_id is not null then perform kulube.kupa_ilerle(m.sezon_id); end if;
  return jsonb_build_object('ok', true);
end $function$;

-- public.kb_pazar: kademenin kapanış anı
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
       where ss.team_id = k.team_id and ss.hafta = (kulube.hafta_bas() at time zone 'Europe/Istanbul')::date and e->>'kod' = any(ss.kodlar))));
end $function$;

-- public.kb_meydan_rakipler: kademenin kapanış anı
CREATE OR REPLACE FUNCTION public.kb_meydan_rakipler()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare me bigint := kulube.benim(); k kulube.kulup;
begin
  perform kulube.kapi();
  if kulube.giris_hatasi(me) is not null then return kulube.giris_hatasi(me); end if;
  select * into k from kulube.kulup where id = me;
  return jsonb_build_object('ok', true, 'hak', kulube.meydan_hak(k), 'cift_sinir', kulube.ai('{meydan,cift}'),
    'kademe', kulube.kademe_adi(k.meydan_puan), 'puan', k.meydan_puan, 'kademe_kapanis', kulube.kademe_kapanis(k.id),
    'rakipler', coalesce((select jsonb_agg(jsonb_build_object('kulup', r.id, 'ad', r.ad, 'bot', r.bot, 'kademe', kulube.kademe_adi(r.meydan_puan),
        'oyunda', (r.bot and r.bot_profil = 'cok') or coalesce(r.son_gorulme > kulube.simdi() - make_interval(secs => kulube.ai('{mac,oyunda_sn}')), false),
        'bugun', kulube.cift_n(me, r.id),
        'galibiyet', (select count(*) from kulube.mac m where m.tur = 'meydan' and m.durum = 'bitti'
                        and ((m.ev = me and m.dep = r.id and (m.sonuc->>'galip')::int = 0) or (m.dep = me and m.ev = r.id and (m.sonuc->>'galip')::int = 1))),
        'yenilgi', (select count(*) from kulube.mac m where m.tur = 'meydan' and m.durum = 'bitti'
                      and ((m.ev = me and m.dep = r.id and (m.sonuc->>'galip')::int = 1) or (m.dep = me and m.ev = r.id and (m.sonuc->>'galip')::int = 0))))
      order by r.ad, r.id)
      from kulube.kulup r where r.team_id = k.team_id and r.id <> me and not r.sistem and (not r.bot or kulube.test_acik())), '[]'::jsonb));
end $function$;

-- public.kb_tablo: grup tablosu sunucunun sıralamasıyla (oynanan, G / B / M, en iyi ikinciler sırası, ana kupaya gidiş)
CREATE OR REPLACE FUNCTION public.kb_tablo(p_sezon bigint DEFAULT NULL::bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t integer := private.cur_team(); sz bigint;
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_member() then return kulube.hata('auth'); end if;
  sz := coalesce(p_sezon, kulube.son_sezon(t));
  if not exists (select 1 from kulube.sezon s where s.id = sz and s.team_id = t) then return kulube.hata('yok'); end if;
  return jsonb_build_object('ok', true, 'sezon', sz, 'tablo', coalesce((
    select jsonb_agg(jsonb_build_object('kulup', x.kulup, 'ad', k.ad, 'sistem', x.sistem, 'bot', k.bot, 'sira', x.sira, 'o', x.o, 'g', x.g, 'b', x.b, 'm', x.m,
             'a', x.a, 'y', x.y, 'p', x.p))
    from kulube.lig_sira(sz) x join kulube.kulup k on k.id = x.kulup), '[]'::jsonb),
    'gruplar', coalesce((
    select jsonb_agg(jsonb_build_object('grup', x.grup, 'kulup', x.kulup, 'ad', k.ad, 'sistem', x.sistem, 'bot', k.bot, 'derece', x.derece, 'p', x.p, 'av', x.av, 'a', x.a,
             'o', x.o, 'g', x.g, 'b', x.b, 'm', x.m, 'y', x.a - x.av, 'ikinci_sira', x.ikinci_sira, 'ana_kupa', x.ana_kupa)
             order by x.grup, x.derece nulls last)
    from kulube.grup_tablo(sz) x join kulube.kulup k on k.id = x.kulup), '[]'::jsonb));
end $function$;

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
