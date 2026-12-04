-- Kulübe · maç (yapım planı 5. adım). Canlıya uygulanmadı; uygulama ana dala birleştirmeyle birlikte, kullanıcının onayıyla.
-- Her public.kb_* işlevi önce kulube.kapi() çağırır: test bayrağı açıkken izin listesinde olmayana nötr "bulunamadı" (20261209_kulube_test.sql).
-- Maç sunucuda bölüm bölüm oynar; telefon izler. Bölümü sunucu işlevi kulube-mac oynatır (motor JavaScript): veritabanı vakti gelen
-- maçları verir (kbs_oynat_al), işlev oynatıp geri yazar (kbs_oynat_yaz). Yazma "bölüm hâlâ eskisiyse ve araya o bölümleri etkileyen
-- girdi girmediyse" yapılır; aynı bölüm iki kez yazılamaz, birkaç çağrı aynı anda gelse de zararsızdır.
-- Zaman çizelgesi: bölüm b, t0 + b × bolum_sn'de başlar. Lig ve kupa 21.30'da, 25 sn'lik 12 bölüm (≈ 5 dk). Canlı Meydan 10 sn'lik
-- 12 bölüm (≈ 2 dk). Canlı olmayan Meydan bolum_sn = 0: 12 bölümün hepsi hemen oynanır.
-- Bir bölüm başladıktan sonra gelen hamle bir sonraki bölüme gider (motor kuralı: girdi kendi bölümünün başında uygulanır).
-- Çağıranlar: maç akşamları 5 sn'lik iş (kulube-mac-5sn; dakikalık iş yalnız maç penceresinde açar), dakikalık iş (yedek),
-- maçı izleyen telefon (gecikmiş bölümü dürter; canlı Meydan'da her bölüm sınırında), Meydan'ı başlatan telefon.

-- ---------- tablo değişiklikleri ----------
alter table kulube.mac
  add column t0 timestamptz,                                -- 0. bölümün başladığı an (boşsa zaman)
  add column bolum_sn smallint not null default 25 check (bolum_sn between 0 and 60),
  add column canli boolean not null default false,          -- canlı Meydan (rakip daveti kabul etti)
  add column davet_bitis timestamptz,                       -- canlı Meydan davetinin süresi
  add column olaylar jsonb not null default '[]'::jsonb,    -- yazılmış bölümlerin olayları
  add column ozet jsonb,                                    -- son yazılan bölümden sonra: skor, hak, plan, kadro, kondisyon ortalaması, topa sahip olma
  add column ham jsonb,                                     -- kilit anındaki kulüp verisi (kartlar, kayıtlı kadro ve plan, kondisyon, antrenman)
  add column burada jsonb not null default '{}'::jsonb;     -- {"0": {"var": true, "son": zaman}, "1": …}
do $$ declare c text;
begin
  select conname into c from pg_constraint
    where conrelid = 'kulube.mac'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%durum%' and pg_get_constraintdef(oid) like '%bitti%';
  execute format('alter table kulube.mac drop constraint %I', c);
end $$;
alter table kulube.mac add constraint mac_durum check (durum in ('davet', 'bekliyor', 'oynuyor', 'bitti'));
create index mac_suren on kulube.mac (durum) where durum <> 'bitti';
alter table kulube.kulup add column son_gorulme timestamptz;   -- "oyunda" (canlı Meydan daveti için)

-- ---------- yardımcılar ----------
create or replace function kulube.servis_mi() returns boolean language sql stable set search_path to '' as $f$
  select coalesce(nullif(current_setting('request.jwt.claims', true), '')::json->>'role', '') = 'service_role'
$f$;
-- yazılmış olması gereken bölüm sayısı; aynı zamanda şimdi gelen hamlenin gideceği bölüm (0..12; 12 = maç bitiyor)
create or replace function kulube.vade(m kulube.mac) returns integer language sql stable set search_path to '' as $f$
  select case when m.durum in ('davet', 'bitti') then m.bolum
              when kulube.simdi() < coalesce(m.t0, m.zaman) then 0
              when m.bolum_sn = 0 then 12
              else least(12, floor(extract(epoch from (kulube.simdi() - coalesce(m.t0, m.zaman))) / m.bolum_sn)::int + 1) end
$f$;

-- kilit anındaki kulüp verisi: motor kartları (geçerli kartlar), kayıtlı kadro ve plan, toparlanmış kondisyon, antrenman, rakibin son planı
create or replace function kulube.takim_ham(p_kulup bigint, p_sezon bigint, p_rakip bigint) returns jsonb
language plpgsql stable security definer set search_path to '' as $f$
declare k kulube.kulup; d kulube.kadro; sz bigint;
begin
  select * into k from kulube.kulup where id = p_kulup;
  select * into d from kulube.kadro where kulup_id = p_kulup;
  sz := coalesce(p_sezon, kulube.son_sezon(k.team_id));
  return jsonb_build_object('kulup', k.id, 'ad', k.ad, 'stadyum', k.tes_std, 'sistem', k.sistem,
    'kartlar', coalesce((select jsonb_agg(x.mk order by x.id) from (
        select c.id, kulube.motor_kart(c.id) mk from kulube.kart c
        where c.kulup_id = k.id and c.sezon_id = sz and (c.bitis is null or c.bitis > kulube.simdi())) x where x.mk is not null), '[]'::jsonb),
    'sahada', to_jsonb(coalesce(d.sahada, '{}')), 'yedek', to_jsonb(coalesce(d.yedek, '{}')), 'plan', d.plan,
    'kondisyon', kulube.kond_simdi(k.id), 'antrenman', k.antrenman,
    'rakip_plan', (select r.son_plan from kulube.kulup r where r.id = p_rakip));
end $f$;

-- ---------- burada / yok ----------
-- maç sürerken burada_sn (40) saniye "buradayım" demeyen menajere sıradaki bölümden "çıktı" yazılır (yedek talimatı devreye girer)
create or replace function kulube.burada_tara() returns integer language plpgsql security definer set search_path to '' as $f$
declare m kulube.mac; t integer; e jsonb; b integer; n integer := 0; sinir interval := make_interval(secs => kulube.ai('{mac,burada_sn}'));
begin
  for m in select * from kulube.mac where durum in ('bekliyor', 'oynuyor') and burada <> '{}'::jsonb order by id for update loop
    for t in 0 .. 1 loop
      e := m.burada->(t::text);
      if coalesce((e->>'var')::boolean, false) and (e->>'son')::timestamptz < kulube.simdi() - sinir then
        b := kulube.vade(m);
        if b <= 11 then m.girdiler := m.girdiler || jsonb_build_array(jsonb_build_object('b', b, 'taraf', t, 'tur', 'git', 'neden', 'sessiz')); end if;
        m.burada := jsonb_set(m.burada, array[t::text], jsonb_build_object('var', false, 'son', e->'son'));
        n := n + 1;
      end if;
    end loop;
    update kulube.mac set girdiler = m.girdiler, burada = m.burada where id = m.id;
  end loop;
  return n;
end $f$;

-- ---------- oynatma: al ve yaz (yalnız sunucu işlevi) ----------
create or replace function kulube.oynat_al(p_limit integer) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare m kulube.mac; o jsonb := '[]'::jsonb;
begin
  -- süresi dolan canlı Meydan daveti: kayıtlı kadrolarla hemen oynanır
  update kulube.mac set durum = 'bekliyor', t0 = davet_bitis, bolum_sn = 0 where durum = 'davet' and davet_bitis <= kulube.simdi();
  perform kulube.burada_tara();
  for m in select * from kulube.mac x where x.durum in ('bekliyor', 'oynuyor') and coalesce(x.t0, x.zaman) <= kulube.simdi()
             and x.bolum < kulube.vade(x) order by coalesce(x.t0, x.zaman), x.id limit greatest(1, least(p_limit, 100)) for update skip locked loop
    if m.ev_takim is null and m.ham is null then
      update kulube.mac set ham = jsonb_build_object('ev', kulube.takim_ham(m.ev, m.sezon_id, m.dep), 'dep', kulube.takim_ham(m.dep, m.sezon_id, m.ev))
        where id = m.id returning * into m;
    end if;
    o := o || jsonb_build_array(jsonb_build_object('id', m.id, 'tur', m.tur, 'tohum', m.tohum, 'bolum', m.bolum, 'hedef', kulube.vade(m),
      'girdiler', m.girdiler, 'girdi_n', jsonb_array_length(m.girdiler), 'olay_n', jsonb_array_length(m.olaylar),
      'ev_takim', m.ev_takim, 'dep_takim', m.dep_takim, 'ham', case when m.ev_takim is null then m.ham end));
  end loop;
  return o;
end $f$;

create or replace function kulube.oynat_yaz(p jsonb) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare m kulube.mac; yeni integer := (p->>'yeni_bolum')::int; bitti boolean := coalesce(p->'sonuc', 'null'::jsonb) <> 'null'::jsonb;
begin
  select * into m from kulube.mac where id = (p->>'id')::bigint for update;
  if m.id is null or m.durum not in ('bekliyor', 'oynuyor') or m.bolum <> (p->>'eski_bolum')::int or yeni <= m.bolum or yeni > 12
     or (bitti and yeni <> 12) or yeni > kulube.vade(m) then
    return jsonb_build_object('ok', false, 'error', 'cakisma');
  end if;
  -- oynatılan bölümlere düşen yeni girdi geldiyse (okuma ile yazma arasında) yeniden oynatılmalı
  if exists (select 1 from jsonb_array_elements(m.girdiler) with ordinality x(g, i)
             where x.i > (p->>'girdi_n')::int and (x.g->>'b')::int < yeni) then
    return jsonb_build_object('ok', false, 'error', 'cakisma');
  end if;
  update kulube.mac set
    ev_takim = coalesce(ev_takim, nullif(p->'ev_takim', 'null'::jsonb)),
    dep_takim = coalesce(dep_takim, nullif(p->'dep_takim', 'null'::jsonb)),
    olaylar = olaylar || coalesce(p->'olaylar', '[]'::jsonb), bolum = yeni, ozet = p->'ozet',
    durum = case when bitti then 'bitti' else 'oynuyor' end,
    sonuc = case when bitti then p->'sonuc' else sonuc end,
    bitis = case when bitti then kulube.simdi() else bitis end
  where id = m.id;
  if bitti then perform kulube.mac_bitir(m.id); end if;
  return jsonb_build_object('ok', true, 'bitti', bitti, 'bolum', yeni);
end $f$;

create or replace function public.kbs_oynat_al(p_limit integer default 40) returns jsonb language plpgsql security definer set search_path to '' as $f$
begin
  if not kulube.servis_mi() then raise exception 'yetki'; end if;
  return kulube.oynat_al(p_limit);
end $f$;
create or replace function public.kbs_oynat_yaz(p jsonb) returns jsonb language plpgsql security definer set search_path to '' as $f$
begin
  if not kulube.servis_mi() then raise exception 'yetki'; end if;
  return kulube.oynat_yaz(p);
end $f$;

-- ---------- maç sonu (bir kez; oynat_yaz son bölümü yazınca aynı işlemde) ----------
-- savunanın gelen kutusunda meydan okumalar günde tek kayıt (bildirim kararı)
create or replace function kulube.meydan_gun(p_kulup bigint, p_kazandi boolean) returns void language plpgsql security definer set search_path to '' as $f$
declare g jsonb; i integer; e jsonb; n integer := 0; gl integer := 0; yn integer := 0; gun text := kulube.oyun_gunu()::text;
begin
  select kayitlar into g from kulube.gelen where kulup_id = p_kulup for update;
  if g is null then return; end if;
  select x.o - 1 into i from jsonb_array_elements(g) with ordinality x(e, o)
    where x.e->'veri'->>'tur' = 'meydan_gun' and x.e->'veri'->>'gun' = gun limit 1;
  if i is not null then
    e := g->i; n := (e#>>'{veri,n}')::int; gl := (e#>>'{veri,g}')::int; yn := (e#>>'{veri,y}')::int;
  end if;
  n := n + 1;
  if p_kazandi then gl := gl + 1; else yn := yn + 1; end if;
  e := jsonb_build_object('tur', 'bilgi', 'zaman', kulube.simdi(),
         'metin', 'Hocam, bugün ' || n || ' meydan okuma geldi: ' || gl || ' galibiyet, ' || yn || ' yenilgi.',
         'veri', jsonb_build_object('tur', 'meydan_gun', 'gun', gun, 'n', n, 'g', gl, 'y', yn));
  if i is null then g := g || jsonb_build_array(e); else g := jsonb_set(g, array[i::text], e); end if;
  update kulube.gelen set kayitlar = g where kulup_id = p_kulup;
end $f$;

-- Lig ve kupa: son resmî maç bilgisi (plan, ilk 7, güç), kondisyon, maç geliri (Stadyum her seviyede +%10), lig maçında sponsor,
-- kupada sonraki tur. Meydan: Meydan sonucu (puan, okuyana 10 Ter, sponsor) ve savunanın günlük kaydı. Kondisyon Meydan'da değişmez.
create or replace function kulube.mac_bitir(p_mac bigint) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare m kulube.mac; s jsonb; gal integer; t integer; kl bigint; k kulube.kulup; tk jsonb; at_ integer; ye integer;
        taban integer; prim integer; gelir integer; std integer; metin text;
begin
  select * into m from kulube.mac where id = p_mac;
  if m.id is null or m.durum <> 'bitti' then return null; end if;
  s := m.sonuc; gal := (s->>'galip')::int;
  if m.tur = 'meydan' then
    perform kulube.meydan_sonuc(m.id);
    perform kulube.meydan_gun(m.dep, gal = 1);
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
end $f$;

-- ---------- telefonun çağırdıkları ----------
-- "oyunda" bilgisi (uygulama açıkken 30 sn'de bir) ve bana gelen canlı Meydan davetleri. Sunucu işlevi de üyeliği bununla denetler.
create or replace function public.kb_nabiz() returns jsonb language plpgsql security definer set search_path to '' as $f$
declare me bigint;
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_member() then return kulube.hata('auth'); end if;
  me := kulube.benim();
  if me is null then return jsonb_build_object('ok', true, 'davetler', '[]'::jsonb); end if;
  update kulube.kulup set son_gorulme = kulube.simdi() where id = me;
  return jsonb_build_object('ok', true, 'now', kulube.simdi(), 'davetler', coalesce((
    select jsonb_agg(jsonb_build_object('mac', m.id, 'rakip', m.ev, 'ad', k.ad, 'bitis', m.davet_bitis) order by m.id)
    from kulube.mac m join kulube.kulup k on k.id = m.ev
    where m.dep = me and m.durum = 'davet' and m.davet_bitis > kulube.simdi()), '[]'::jsonb));
end $f$;

-- maç: herkes izler. Oynanırken: yazılmış bölümlerin olayları (p_olay_den'den sonrası), özet, kendi takımı tam, rakibin sahadakileri
-- (oyuncu, mevki, kademe; güç ve reyting yok), kendi girdileri ve rakibin bölümü başlamış girdileri, kalan hak. Tohum maç bitene kadar gizli.
-- Bitince: tohum, kilitli takımlar ve bütün girdiler (tekrar telefonda bunlardan üretilir) ve sonuç.
drop function if exists public.kb_mac(bigint);
create or replace function public.kb_mac(p_id bigint, p_olay_den integer default 0) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare m kulube.mac; me bigint := kulube.benim(); taraf integer; o jsonb; bek integer; kendi jsonb; rk jsonb;
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_member() then return kulube.hata('auth'); end if;
  select * into m from kulube.mac where id = p_id and team_id = private.cur_team();
  if m.id is null then return kulube.hata('yok'); end if;
  taraf := case when me = m.ev then 0 when me = m.dep then 1 else -1 end;
  o := jsonb_build_object('ok', true, 'id', m.id, 'tur', m.tur, 'ev', m.ev, 'dep', m.dep, 'zaman', m.zaman, 'mv', m.mv,
         't0', coalesce(m.t0, m.zaman), 'bolum_sn', m.bolum_sn, 'canli', m.canli, 'davet_bitis', m.davet_bitis,
         'durum', m.durum, 'bolum', m.bolum, 'sira', kulube.vade(m), 'now', kulube.simdi(), 'taraf', taraf,
         'burada', case when taraf >= 0 then coalesce((m.burada->(taraf::text)->>'var')::boolean, false) end);
  if m.durum in ('davet', 'bekliyor') and m.bolum = 0 then return o; end if;
  o := o || jsonb_build_object('olay_n', jsonb_array_length(m.olaylar),
    'olaylar', coalesce((select jsonb_agg(x.e order by x.i) from jsonb_array_elements(m.olaylar) with ordinality x(e, i)
                         where x.i > greatest(0, coalesce(p_olay_den, 0))), '[]'::jsonb),
    'ozet', m.ozet - 'sahada' - 'yedek');
  if m.durum = 'bitti' then
    return o || jsonb_build_object('tohum', m.tohum, 'sonuc', m.sonuc, 'bitis', m.bitis, 'ev_takim', m.ev_takim, 'dep_takim', m.dep_takim,
                                   'girdiler', m.girdiler);
  end if;
  if taraf >= 0 then
    kendi := case taraf when 0 then m.ev_takim else m.dep_takim end;
    rk := case taraf when 0 then m.dep_takim else m.ev_takim end;
    select count(*) into bek from jsonb_array_elements(m.girdiler) g
      where (g->>'taraf')::int = taraf and g->>'tur' in ('degisiklik', 'ayar') and (g->>'b')::int >= m.bolum;
    o := o || jsonb_build_object('takim', kendi - 'kondisyon', 'kendi_sahada', m.ozet->'sahada'->taraf, 'kendi_yedek', m.ozet->'yedek'->taraf,
      'hak', greatest(0, coalesce((m.ozet->'hak'->>taraf)::int, 3) - bek),
      'rakip', jsonb_build_object('ad', rk->>'ad', 'sahada', coalesce((
          select jsonb_agg(jsonb_build_object('id', c.id, 'player_id', c.player_id, 'mevki', x.e->>'mevki', 'kademe', c.kademe) order by x.o)
          from jsonb_array_elements(rk->'sahada') with ordinality x(e, o) join kulube.kart c on c.id = (x.e->>'id')::bigint), '[]'::jsonb)));
  end if;
  -- girdiler: kendi girdilerinin hepsi; rakibin (izleyicide iki tarafın) yalnız bölümü başlamış olanları
  return o || jsonb_build_object('girdiler', coalesce((select jsonb_agg(g order by i) from jsonb_array_elements(m.girdiler) with ordinality x(g, i)
                            where (g->>'taraf')::int = taraf or (g->>'b')::int < m.bolum), '[]'::jsonb));
end $f$;

-- maç içi hamle: oyuncu değişikliği ya da ayar (diziliş, tarz, tempo). Şimdi başlamış bölümden sonraki bölüme gider. Her hamle 1 hak.
create or replace function public.kb_mac_hamle(p_mac bigint, p_hamle jsonb, p_istek uuid) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare bs record; m kulube.mac; taraf integer; b integer; kalan integer; tk jsonb; g jsonb; ids bigint[];
begin
  perform kulube.kapi();
  bs := kulube.basla(p_istek);
  if kulube.giris_hatasi(bs.me) is not null then return kulube.giris_hatasi(bs.me); end if;
  if bs.onceki is not null then return bs.onceki; end if;
  if p_istek is null then return kulube.hata('istek'); end if;
  select * into m from kulube.mac where id = p_mac for update;
  if m.id is null then return kulube.hata('yok'); end if;
  taraf := case when bs.me = m.ev then 0 when bs.me = m.dep then 1 else -1 end;
  if taraf < 0 then return kulube.hata('taraf'); end if;
  if m.durum = 'bitti' then return kulube.hata('bitti'); end if;
  if m.durum not in ('bekliyor', 'oynuyor') or kulube.simdi() < coalesce(m.t0, m.zaman) then return kulube.hata('baslamadi'); end if;
  if m.tur = 'meydan' and not m.canli then return kulube.hata('canli_degil'); end if;
  b := kulube.vade(m);
  if b > 11 then return kulube.hata('bitti'); end if;
  tk := case taraf when 0 then m.ev_takim else m.dep_takim end;
  if tk is null then return kulube.hata('baslamadi'); end if;   -- takım 0. bölümle kilitlenir
  select greatest(0, coalesce((m.ozet->'hak'->>taraf)::int, 3) - count(*)) into kalan from jsonb_array_elements(m.girdiler) x
    where (x->>'taraf')::int = taraf and x->>'tur' in ('degisiklik', 'ayar') and (x->>'b')::int >= m.bolum;
  if kalan <= 0 then return kulube.hata('hak'); end if;
  if p_hamle->>'tur' = 'degisiklik' then
    select array_agg((e->>'id')::bigint) into ids from jsonb_array_elements((tk->'sahada') || (tk->'yedek')) e;
    if not ((p_hamle->>'cikan')::bigint = any(ids) and (p_hamle->>'giren')::bigint = any(ids)) or p_hamle->>'cikan' = p_hamle->>'giren' then
      return kulube.hata('oyuncu');
    end if;
    g := jsonb_build_object('b', b, 'taraf', taraf, 'tur', 'degisiklik', 'cikan', (p_hamle->>'cikan')::bigint, 'giren', (p_hamle->>'giren')::bigint);
  elsif p_hamle->>'tur' = 'ayar' then
    if not ((p_hamle->>'ayar' = 'dizilis' and p_hamle->>'deger' in ('4-1-1','3-2-1','3-1-2','2-3-1','2-2-2','1-4-1','2-1-3','1-3-2','1-2-3'))
         or (p_hamle->>'ayar' = 'tarz' and p_hamle->>'deger' in ('baski','pas','kontra'))
         or (p_hamle->>'ayar' = 'tempo' and p_hamle->>'deger' in ('dusuk','normal','yuksek'))) then
      return kulube.hata('ayar');
    end if;
    g := jsonb_build_object('b', b, 'taraf', taraf, 'tur', 'ayar', 'ayar', p_hamle->>'ayar', 'deger', p_hamle->>'deger');
  else
    return kulube.hata('tur');
  end if;
  update kulube.mac set girdiler = girdiler || jsonb_build_array(g),
    burada = jsonb_set(burada, array[taraf::text], jsonb_build_object('var', true, 'son', kulube.simdi()))
  where id = m.id;
  return kulube.bitir(bs.me, p_istek, 'hamle', jsonb_build_object('ok', true, 'b', b, 'hak', kalan - 1));
end $f$;

-- maç ekranı açıkken 20 sn'de bir p_var = true; ekrandan çıkınca false. Durum değişirse sıradaki bölüme "girdi" / "çıktı" yazılır.
create or replace function public.kb_mac_burada(p_mac bigint, p_var boolean) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare me bigint := kulube.benim(); m kulube.mac; taraf integer; onceki boolean; b integer;
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_member() then return kulube.hata('auth'); end if;
  select * into m from kulube.mac where id = p_mac and team_id = private.cur_team() for update;
  if m.id is null then return kulube.hata('yok'); end if;
  taraf := case when me = m.ev then 0 when me = m.dep then 1 else -1 end;
  update kulube.kulup set son_gorulme = kulube.simdi() where id = me;
  if taraf < 0 or m.durum not in ('bekliyor', 'oynuyor') then return jsonb_build_object('ok', true, 'durum', m.durum); end if;
  onceki := coalesce((m.burada->(taraf::text)->>'var')::boolean, false);
  b := kulube.vade(m);
  if onceki is distinct from coalesce(p_var, false) and b <= 11 then
    m.girdiler := m.girdiler || jsonb_build_array(jsonb_build_object('b', b, 'taraf', taraf, 'tur', case when p_var then 'gel' else 'git' end));
  end if;
  update kulube.mac set girdiler = m.girdiler,
    burada = jsonb_set(burada, array[taraf::text], jsonb_build_object('var', coalesce(p_var, false), 'son', kulube.simdi()))
  where id = m.id;
  return jsonb_build_object('ok', true, 'b', b, 'durum', m.durum);
end $f$;

-- Meydan: rakip "oyunda"ysa (son 60 sn içinde görüldüyse) ve p_canli ise canlı davet (60 sn); değilse ya da kabul edilmezse
-- iki tarafın kayıtlı kadro ve talimatlarıyla hemen oynanır (bolum_sn = 0). Hak ve çift sınırı 3. adımdaki gibi.
drop function if exists public.kb_meydan_oku(bigint, uuid);
create or replace function public.kb_meydan_oku(p_rakip bigint, p_istek uuid, p_canli boolean default false) returns jsonb
language plpgsql security definer set search_path to '' as $f$
declare bs record; k kulube.kulup; rk kulube.kulup; hak integer; s kulube.sezon; mid bigint; r jsonb; canli boolean; su timestamptz := kulube.simdi();
begin
  perform kulube.kapi();
  bs := kulube.basla(p_istek);
  if kulube.giris_hatasi(bs.me) is not null then return kulube.giris_hatasi(bs.me); end if;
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

-- canlı Meydan davetine cevap (savunan). Kabul: 5 sn sonra 10 sn'lik 12 bölüm, iki menajer de "burada" başlar. Ret: hemen oynanır.
create or replace function public.kb_meydan_kabul(p_mac bigint, p_kabul boolean) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare me bigint := kulube.benim(); m kulube.mac; su timestamptz := kulube.simdi(); bas timestamptz;
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_member() then return kulube.hata('auth'); end if;
  select * into m from kulube.mac where id = p_mac and team_id = private.cur_team() for update;
  if m.id is null or m.dep is distinct from me or m.durum <> 'davet' then return kulube.hata('yok'); end if;
  if m.davet_bitis <= su then return kulube.hata('sure_doldu'); end if;
  update kulube.kulup set son_gorulme = su where id = me;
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

-- kadro ve plan: kendi lig ya da kupa maçı başladıysa maç bitene kadar değişmez (maç içinden hamleyle değişir)
alter function public.kb_kadro(bigint[], bigint[], jsonb) rename to kb_kadro_ic;
alter function public.kb_kadro_ic(bigint[], bigint[], jsonb) set schema kulube;
create or replace function public.kb_kadro(p_sahada bigint[], p_yedek bigint[], p_plan jsonb) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare me bigint := kulube.benim();
begin
  perform kulube.kapi();
  if me is not null and exists (select 1 from kulube.mac m where (m.ev = me or m.dep = me) and m.tur in ('lig', 'kupa')
                                  and m.durum in ('bekliyor', 'oynuyor') and coalesce(m.t0, m.zaman) <= kulube.simdi()) then
    return kulube.hata('mac_suruyor');
  end if;
  return kulube.kb_kadro_ic(p_sahada, p_yedek, p_plan);
end $f$;

-- ---------- zamanlama ----------
-- vakti gelmiş ama yazılmamış bölüm ya da süresi dolmuş davet var mı (çok ucuz; 5 sn'lik iş önce buna bakar)
create or replace function kulube.bekleyen_var() returns boolean language sql stable security definer set search_path to '' as $f$
  select exists (select 1 from kulube.mac x where x.durum in ('bekliyor', 'oynuyor') and coalesce(x.t0, x.zaman) <= kulube.simdi()
                   and x.bolum < kulube.vade(x))
      or exists (select 1 from kulube.mac x where x.durum = 'davet' and x.davet_bitis <= kulube.simdi())
$f$;
-- sunucu işlevini çağırır (pg_net). Adres ve anahtar Vault'ta: kulube_mac_url, kulube_mac_anahtar. Yoksa (yerel test) bir şey yapmaz.
create or replace function kulube.durt() returns boolean language plpgsql security definer set search_path to '' as $f$
declare u text; a text;
begin
  if not exists (select 1 from pg_extension where extname = 'pg_net') or not exists (select 1 from pg_namespace where nspname = 'vault') then
    return false;
  end if;
  execute 'select decrypted_secret from vault.decrypted_secrets where name = $1' into u using 'kulube_mac_url';
  execute 'select decrypted_secret from vault.decrypted_secrets where name = $1' into a using 'kulube_mac_anahtar';
  if u is null or a is null then return false; end if;
  execute 'select net.http_post(url := $1, body := $2, headers := $3, timeout_milliseconds := 10000)'
    using u, '{}'::jsonb, jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || a);
  return true;
end $f$;
-- 5 sn'lik iş (yalnız maç penceresinde açık)
create or replace function kulube.saat5() returns boolean language plpgsql security definer set search_path to '' as $f$
begin
  if kulube.bekleyen_var() then return kulube.durt(); end if;
  return false;
end $f$;
-- lig ya da kupa maçı 2 dk içinde başlayacak ya da sürüyorsa (en çok 15 dk geriye) maç penceresi açık
create or replace function kulube.mac_penceresi() returns boolean language sql stable security definer set search_path to '' as $f$
  select exists (select 1 from kulube.mac x where x.tur in ('lig', 'kupa') and x.durum <> 'bitti'
                   and x.zaman between kulube.simdi() - interval '15 minutes' and kulube.simdi() + interval '2 minutes')
$f$;
-- dakikalık iş: yedek dürtme (canlı olmayan ve canlı Meydan dahil), 5 sn'lik işi maç penceresine göre aç / kapat, eski çalışma kayıtlarını sil
create or replace function kulube.mac_dk() returns jsonb language plpgsql security definer set search_path to '' as $f$
declare d boolean := false; acik boolean := kulube.mac_penceresi(); a boolean;
begin
  if kulube.bekleyen_var() then d := kulube.durt(); end if;
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    execute 'select active from cron.job where jobname = $1' into a using 'kulube-mac-5sn';
    if a is not null and a is distinct from acik then
      execute 'select cron.alter_job(job_id := (select jobid from cron.job where jobname = $1), active := $2)' using 'kulube-mac-5sn', acik;
    end if;
    if extract(minute from kulube.simdi()) = 0 then
      execute 'delete from cron.job_run_details where jobid in (select jobid from cron.job where jobname in ($1, $2, $3)) and end_time < now() - interval ''1 day'''
        using 'kulube-mac-5sn', 'kulube-mac-dk', 'kulube-tik';
    end if;
  end if;
  return jsonb_build_object('durt', d, 'pencere', acik);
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

-- ---------- zamanlanmış işler (pg_cron varsa; yerel testte yok) ----------
-- 5 sn'lik iş kapalı kurulur; dakikalık iş maç penceresinde açar. Saniyelik zamanlama Postgres 15.1.1.61+ ister (Yelek: 17).
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname in ('kulube-mac-5sn', 'kulube-mac-dk');
    perform cron.schedule('kulube-mac-5sn', '5 seconds', 'select kulube.saat5()');
    perform cron.alter_job(job_id := (select jobid from cron.job where jobname = 'kulube-mac-5sn'), active := false);
    perform cron.schedule('kulube-mac-dk', '* * * * *', 'select kulube.mac_dk()');
  end if;
end $$;
