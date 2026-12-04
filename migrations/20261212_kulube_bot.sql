-- Kulübe · gizli test hazırlığı, 3. gün: bot menajerler. Canlıya uygulanmadı.
-- Plan: kulube-test-hazirlik-plan.md, 4. madde; kulube-yapim-plani.md, "Botlar". Sonuç: kulube-hazirlik-sonuc.md.
-- Kurallar:
--   * Bot, kulüp kaydında bot işaretli; Yelek üyesi değil (user_id boş). Menajer sayısına yalnız test bayrağı açıkken sayılır.
--   * Bot işlemleri yalnız sunucudan: kulüp kimliği alan iç işlevler (20261209). Telefon bot adına hiçbir işlev çağıramaz.
--   * Günlük kararlar (antrenman, Meydan, sahadan kart, vitrin, açık artırma, tesis, paket) kulube-bot sunucu işlevinde
--     (kulube/bot.js, ölçüm programı tools/kulube-ekonomi.js'nin kuralları). Her bot her oyun gününde bir kez, günün rastgele bir anında.
--   * Kadro ve plan: botun kayıtlı kadrosu yok; her maçta motorun planlayıcısı rakibin son planına göre kurar (oynat.js, takimKur).
--   * Canlı maç: profiline göre "maça gelen" bot (çok %90, orta %60, az %30; maçın tohumundan) her bölüm başında motorun canlı
--     menajer kuralıyla karar verir; kararlar o bölümün girdisi olarak yazılır (tekrar aynı maçı verir). Gelmeyen bot yedek talimatıyla.
--   * Canlı Meydan: çok oynayan bot daveti hemen kabul eder. Botlar da meydan okur (canlı değil).
--   * Görünüş: okumalarda bot: true. Bildirim yok (7. adımda bildirim kapısı botları da atlar).

-- ---------- kulüp kaydında bot ----------
alter table kulube.kulup add column bot boolean not null default false;
alter table kulube.kulup add column bot_profil text check (bot_profil in ('cok', 'orta', 'az'));
alter table kulube.kulup add column bot_durum jsonb not null default '{}'::jsonb;   -- haftalık kararların işareti
alter table kulube.kulup drop constraint if exists kulup_check;
alter table kulube.kulup add constraint kulup_kim check ((sistem or bot) = (user_id is null) and not (sistem and bot) and (bot = (bot_profil is not null)));

-- menajer mi: takımın onaylı üyesi, ya da test bayrağı açıkken bot
create or replace function kulube.menajer_mi(k kulube.kulup) returns boolean language sql stable security definer set search_path to '' as $f$
  select not k.sistem and ((k.bot and kulube.test_acik())
    or exists (select 1 from private.members m where m.user_id = k.user_id and m.team_id = k.team_id and m.status = 'onayli'))
$f$;

create or replace function kulube.adaylar(p_team integer) returns setof bigint language sql stable security definer set search_path to '' as $f$
  select k.id from kulube.kulup k
  where k.team_id = p_team and kulube.menajer_mi(k)
  order by exists (select 1 from kulube.sezon_dolu d join kulube.sezon s on s.id = d.sezon_id
                   where d.kulup_id = k.id and s.team_id = p_team and s.durum = 'bitti') desc, k.id
$f$;

create or replace function kulube.menajerler(p_team integer) returns setof bigint language plpgsql stable security definer set search_path to '' as $f$
declare sid bigint;
begin
  select s.id into sid from kulube.sezon s where s.team_id = p_team and s.durum in ('kurulum', 'suruyor') order by s.no desc limit 1;
  if sid is not null and exists (select 1 from kulube.sezon_kulup where sezon_id = sid) then
    return query select sk.kulup_id from kulube.sezon_kulup sk join kulube.kulup k on k.id = sk.kulup_id
      where sk.sezon_id = sid and kulube.menajer_mi(k)
      order by sk.kulup_id;
  else
    return query select a from kulube.adaylar(p_team) a;
  end if;
end $f$;

-- ---------- bot kurma ----------
-- uydurma, genel kulüp adları (gerçek takım ya da oyuncu adı değil)
create or replace function kulube.bot_adi(i integer) returns text language sql immutable set search_path to '' as $f$
  select (array['Çınaraltı', 'Liman Gücü', 'Yamaç SK', 'Değirmenspor', 'Kuzey Rüzgârı', 'Meşe FK', 'Dere Boyu', 'Tepeüstü',
                'Akşam Yıldızı', 'Bağ Evi', 'Fener Feneri', 'Sahil Kumu', 'Kavak SK', 'Çamlık Gençlik', 'Kırlangıç', 'Gölbaşı Dalga',
                'Taş Köprü', 'Ardıç FK', 'Yel Değirmeni', 'Kestane SK', 'Ilgaz Esintisi', 'Pınar Başı', 'Saray Bahçe', 'Kule Dibi'])[((i - 1) % 24) + 1]
$f$;
-- n botta profil dağılımı (16'da 5 çok, 5 orta, 6 az; oran korunur): i. bot (1'den)
create or replace function kulube.bot_profili(i integer, n integer) returns text language sql immutable set search_path to '' as $f$
  select case when i <= round(n * 5 / 16.0) then 'cok' when i <= 2 * round(n * 5 / 16.0) then 'orta' else 'az' end
$f$;

-- takımın bot sayısını n yap (12 – 24; yalnız test bayrağı açıkken ve süren sezon yokken). Fazlası silinir (en son kurulan önce).
create or replace function kulube.bot_ayarla(p_team integer, n integer) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare v integer; yeni bigint; s kulube.sezon; i integer; b record;
begin
  if not kulube.test_acik() then return kulube.hata('test_kapali'); end if;
  if n is null or n < 12 or n > 24 then return kulube.hata('sayi'); end if;
  perform pg_advisory_xact_lock(hashtext('kulube_bot:' || p_team));
  if exists (select 1 from kulube.sezon x where x.team_id = p_team and x.durum = 'suruyor') then return kulube.hata('sezon_suruyor'); end if;
  select count(*) into v from kulube.kulup where team_id = p_team and bot;
  -- fazlası: bot ve kayıtları silinir (yalnız sezon başlamamışken; test verisi)
  for b in select id from kulube.kulup where team_id = p_team and bot order by id desc limit greatest(v - n, 0) loop
    delete from kulube.mac where ev = b.id or dep = b.id;
    update kulube.artirma set kazanan = null where kazanan = b.id;
    update kulube.artirma set lider = null, lider_miktar = null where lider = b.id;
    delete from kulube.kulup where id = b.id;
  end loop;
  s := kulube.aktif_sezon(p_team);
  for i in v + 1 .. n loop
    insert into kulube.kulup (team_id, user_id, ad, bot, bot_profil, meydan_hak_gun, kond_zaman)
      values (p_team, null, kulube.bot_adi(i), true, 'az', kulube.oyun_gunu(), kulube.simdi()) returning kulup.id into yeni;
    insert into kulube.kadro (kulup_id) values (yeni);
    insert into kulube.gelen (kulup_id) values (yeni);
    if s.id is not null then perform kulube.baslangic(yeni, s.id); end if;
  end loop;
  -- profiller sayıya göre yeniden dağıtılır (oranlar korunur)
  update kulube.kulup k set bot_profil = kulube.bot_profili(x.i::int, n)
    from (select id, row_number() over (order by id) i from kulube.kulup where team_id = p_team and bot) x where k.id = x.id;
  return jsonb_build_object('ok', true, 'bot', n,
    'profil', (select jsonb_object_agg(p, c) from (select bot_profil p, count(*) c from kulube.kulup where team_id = p_team and bot group by 1) z));
end $f$;

-- test yöneticisi: listedeki yönetici (ya da sunucu); değilse nötr cevap
create or replace function kulube.test_yonetici() returns void language plpgsql stable security definer set search_path to '' as $f$
begin
  if kulube.servis_mi() then return; end if;
  if auth.uid() is null or not private.is_admin() or not exists (select 1 from kulube.test t where auth.uid() = any(t.izin)) then
    perform kulube.bulunamadi();
  end if;
end $f$;

-- yönetici test paneli: bot sayısı (12 – 24)
create or replace function public.kb_test_bot(p_n integer) returns jsonb language plpgsql security definer set search_path to '' as $f$
begin
  perform kulube.kapi();
  perform kulube.test_yonetici();
  return kulube.bot_ayarla(private.cur_team(), p_n);
end $f$;

-- yönetici test paneli: test sezonunu açar. Hızlı sezon herhangi bir günün 00.00'ında başlar (1 oyun haftası = 1 gerçek gün);
-- normal test sezonu Pazartesi. Yalnız test bayrağı açıkken. Gerçek sezonun "8 hafta çakışma" kuralına hızlı sezon sayılmaz.
create or replace function public.kb_test_sezon(p_baslangic date, p_hizli boolean default true) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare t integer := private.cur_team(); yeni bigint; no integer; m integer; hz boolean := coalesce(p_hizli, true);
begin
  perform kulube.kapi();
  perform kulube.test_yonetici();
  if not kulube.test_acik() then return kulube.hata('test_kapali'); end if;
  if p_baslangic is null or (not hz and extract(isodow from p_baslangic) <> 1) then return kulube.hata('pazartesi_degil'); end if;
  if p_baslangic < kulube.bugun() then return kulube.hata('gecmis'); end if;
  perform pg_advisory_xact_lock(hashtext('kulube_sezon:' || t));
  if exists (select 1 from kulube.sezon where team_id = t and durum in ('kurulum', 'suruyor')) then return kulube.hata('sezon_var'); end if;
  select coalesce(max(s.no), 0) + 1 into no from kulube.sezon s where s.team_id = t;
  insert into kulube.sezon (team_id, no, baslangic, ilk_baslangic, hafta, durum, acan, acilis, hizli)
    values (t, no, p_baslangic, p_baslangic, 1, 'kurulum', auth.uid(), kulube.simdi(), hz) returning sezon.id into yeni;
  select count(*) into m from kulube.adaylar(t);
  return jsonb_build_object('ok', true, 'sezon', yeni, 'no', no, 'baslangic', p_baslangic, 'hizli', hz, 'menajer', m,
                            'uyari', case when m < kulube.sezon_en_az() then 'menajer_sayisi' when m > kulube.sezon_en_cok() then 'sezon_dolu' end,
                            'bekleyecek', greatest(m - kulube.sezon_en_cok(), 0));
end $f$;

-- ---------- botun günlük işi ----------
-- bir oyuncunun verilen kademedeki motor kartı (vitrin ve sahadan kart adayları için; kart kaydı yok)
create or replace function kulube.oyuncu_kart(p_player uuid, p_kademe integer) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare p public.players; r integer; kal boolean; a jsonb;
begin
  select * into p from public.players where id = p_player;
  if p.id is null then return null; end if;
  a := coalesce(p.attrs, '{}'::jsonb);
  r := kulube.reyting(a, p.pos, p.epos);
  kal := p.pos = 'Kaleci';
  return jsonb_build_object('id', null, 'player_id', p.id, 'mevki', kulube.mevki(p.pos, p.epos), 'kademe', p_kademe, 'reyting', r,
    'sut', case when kal then r - 1200 else floor(kulube._ana(a, 'sut', false) * 100)::int end,
    'pas', floor(kulube._ana(a, case when kal then 'ayk' else 'pas' end, kal) * 100)::int,
    'savunma', case when kal then r - 1200 else floor(kulube._ana(a, 'def', false) * 100)::int end,
    'hiz', floor(kulube._ana(a, 'hiz', kal) * 100)::int,
    'kalecilik', case when kal then r else r - 2500 end);
end $f$;

create table kulube.bot_is (
  kulup_id bigint not null references kulube.kulup on delete cascade,
  gun date not null,                              -- oyun günü (hızlı modda gerçek günün yedide biri)
  vakit timestamptz not null,                     -- günün rastgele bir anı
  alindi timestamptz,                             -- sunucu işlevi aldı (2 dk içinde bitmezse yeniden alınır)
  yapildi timestamptz,
  sonuc jsonb,
  primary key (kulup_id, gun)
);
alter table kulube.bot_is enable row level security;
revoke all on kulube.bot_is from public, anon, authenticated;

-- dakikalık işten: bayrak açıkken her bota o oyun günü için bir iş yaz (vakit günün ilk %80'inde, kulübe ve güne göre sabit)
create or replace function kulube.bot_planla() returns integer language plpgsql security definer set search_path to '' as $f$
declare g date := kulube.oyun_gunu(); sn integer := 86400 / kulube.gun_kat(); n integer;
begin
  if not kulube.test_acik() then return 0; end if;
  insert into kulube.bot_is (kulup_id, gun, vakit)
    select k.id, g, kulube.simdi() + make_interval(secs => (abs(hashtext(k.id || ':' || g)) % greatest(sn * 8 / 10, 60)))
    from kulube.kulup k where k.bot
  on conflict do nothing;
  get diagnostics n = row_count;
  return n;
end $f$;
create or replace function kulube.bot_bekleyen() returns boolean language sql stable security definer set search_path to '' as $f$
  select kulube.test_acik() and exists (select 1 from kulube.bot_is b where b.yapildi is null and b.vakit <= kulube.simdi()
                                          and (b.alindi is null or b.alindi < kulube.simdi() - interval '2 minutes'))
$f$;

-- botun karar için gördüğü durum (yalnız sunucu işlevi okur)
create or replace function kulube.bot_durum(p_kulup bigint) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare k kulube.kulup; s kulube.sezon; v kulube.vitrin; ic boolean; n integer;
begin
  select * into k from kulube.kulup where id = p_kulup;
  if k.id is null or not k.bot then return null; end if;
  s := kulube.aktif_sezon(k.team_id);
  ic := s.id is not null and s.durum = 'suruyor' and not kulube.disarida(k.id);
  if ic then select * into v from kulube.vitrin x where x.sezon_id = s.id and x.hafta = s.hafta and x.acilis <= kulube.simdi(); end if;
  n := kulube.paket_sayisi(k.id);
  return jsonb_build_object(
    'kulup', k.id, 'profil', k.bot_profil, 'ter', k.ter, 'indirim', k.indirim,
    'tes', jsonb_build_object('std', k.tes_std, 'ant', k.tes_ant, 'sag', k.tes_sag),
    'sezonda', ic, 'hafta', case when ic then s.hafta end, 'hafta_bas', kulube.hafta_bas(), 'durum', k.bot_durum,
    'kartlar', coalesce((select jsonb_agg(kulube.motor_kart(c.id) order by c.id) from kulube.kart c
                         where c.kulup_id = k.id and c.sezon_id = s.id and (c.bitis is null or c.bitis > kulube.simdi())), '[]'::jsonb),
    'antrenman', ic and k.antrenman_gun is distinct from kulube.oyun_gunu(),
    'meydan', jsonb_build_object('hak', kulube.meydan_hak(k), 'cift_sinir', kulube.ai('{meydan,cift}'),
      'rakipler', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'cift', kulube.cift_n(k.id, r.id)) order by r.id)
                            from kulube.kulup r where r.team_id = k.team_id and r.id <> k.id and kulube.menajer_mi(r)), '[]'::jsonb)),
    'saha', case when ic then coalesce((select jsonb_agg(jsonb_build_object('match', x.match_id,
              'adaylar', (select jsonb_agg(kulube.oyuncu_kart(a.p, 0) order by a.o) from unnest(x.adaylar) with ordinality a(p, o))))
            from kulube.saha_secim x where x.kulup_id = k.id and x.durum = 'bekliyor' and x.sezon_id = s.id), '[]'::jsonb) else '[]'::jsonb end,
    'vitrin', case when v.sezon_id is not null then jsonb_build_object('hafta', s.id || ':' || s.hafta,
              'hak', not exists (select 1 from kulube.vitrin_alim a where a.kulup_id = k.id and a.sezon_id = s.id and a.hafta = s.hafta),
              'kartlar', (select jsonb_agg(e || jsonb_build_object('kart', kulube.oyuncu_kart((e->>'player_id')::uuid, (e->>'kademe')::int)))
                          from jsonb_array_elements(v.kartlar) e)) end,
    'artirma', case when ic then coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'lider_ben', a.lider = k.id,
              'en_az', coalesce(a.lider_miktar + kulube.ai('{artirma,adim}'), a.baslangic_fiyat)))
            from kulube.artirma a where a.sezon_id = s.id and a.durum = 'acik' and kulube.simdi() >= a.acilis and kulube.simdi() < a.kapanis), '[]'::jsonb)
            else '[]'::jsonb end,
    'paket', case when ic then (select jsonb_agg(kulube.paket_fiyat(n + i) order by i) from generate_series(0, 5) i) end,
    'tesis_maliyet', kulube.ayar()->'tesis'->'maliyet', 'tesis_en_cok', kulube.ai('{tesis,en_cok}'));
end $f$;

-- vakti gelen bot işleri (en çok p_limit); alınan iş 2 dk içinde yapılmazsa yeniden verilir
create or replace function kulube.bot_al(p_limit integer) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare b kulube.bot_is; o jsonb := '[]'::jsonb; d jsonb;
begin
  if not kulube.test_acik() then return o; end if;
  for b in select * from kulube.bot_is x where x.yapildi is null and x.vakit <= kulube.simdi()
             and (x.alindi is null or x.alindi < kulube.simdi() - interval '2 minutes')
           order by x.vakit limit greatest(1, least(p_limit, 50)) for update skip locked loop
    d := kulube.bot_durum(b.kulup_id);
    if d is null then delete from kulube.bot_is where kulup_id = b.kulup_id and gun = b.gun; continue; end if;
    update kulube.bot_is set alindi = kulube.simdi() where kulup_id = b.kulup_id and gun = b.gun;
    o := o || jsonb_build_array(d || jsonb_build_object('gun', b.gun));
  end loop;
  return o;
end $f$;

-- botun kararlarını uygula (iç işlevlerle, gerçek menajerle aynı kurallar). p: {kulup, gun, islemler: [...], durum: {...}}
create or replace function kulube.bot_yap(p jsonb) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare kl bigint := (p->>'kulup')::bigint; g date := (p->>'gun')::date; b kulube.bot_is; x jsonb; r jsonb; sn jsonb := '[]'::jsonb; i integer;
begin
  select * into b from kulube.bot_is where kulup_id = kl and gun = g for update;
  if b.kulup_id is null or b.yapildi is not null then return jsonb_build_object('ok', false, 'error', 'yok'); end if;
  if not exists (select 1 from kulube.kulup where id = kl and bot) or not kulube.test_acik() then return kulube.hata('bot'); end if;
  for x in select * from jsonb_array_elements(coalesce(p->'islemler', '[]'::jsonb)) loop
    begin
      r := case x->>'tur'
        when 'antrenman' then kulube.antrenman_sec(kl, x->>'ozellik')
        when 'meydan' then kulube.meydan_oku(kl, (x->>'rakip')::bigint, gen_random_uuid(), false)
        when 'saha' then kulube.saha_sec(kl, (x->>'match')::uuid, (x->>'player')::uuid, gen_random_uuid())
        when 'vitrin' then kulube.vitrin_al(kl, (x->>'player')::uuid, gen_random_uuid())
        when 'teklif' then kulube.teklif_ver(kl, (x->>'artirma')::bigint, (x->>'miktar')::int, gen_random_uuid())
        when 'tesis' then kulube.tesis_yukselt(kl, x->>'tesis', gen_random_uuid())
        when 'paket' then kulube.paket_ac(kl, gen_random_uuid())
        else kulube.hata('tur') end;
    exception when others then
      r := jsonb_build_object('ok', false, 'error', 'istisna', 'mesaj', left(sqlerrm, 200));
    end;
    sn := sn || jsonb_build_array(jsonb_build_object('tur', x->>'tur', 'ok', coalesce((r->>'ok')::boolean, false), 'error', r->>'error'));
  end loop;
  update kulube.kulup set bot_durum = bot_durum || coalesce(p->'durum', '{}'::jsonb) where id = kl;
  update kulube.bot_is set yapildi = kulube.simdi(), sonuc = sn where kulup_id = kl and gun = g;
  select count(*) into i from jsonb_array_elements(sn) e where (e->>'ok')::boolean;
  return jsonb_build_object('ok', true, 'islem', jsonb_array_length(sn), 'basarili', i);
end $f$;

create or replace function public.kbs_bot_al(p_limit integer default 20) returns jsonb language plpgsql security definer set search_path to '' as $f$
begin
  if not kulube.servis_mi() then raise exception 'yetki'; end if;
  return kulube.bot_al(p_limit);
end $f$;
create or replace function public.kbs_bot_yap(p jsonb) returns jsonb language plpgsql security definer set search_path to '' as $f$
begin
  if not kulube.servis_mi() then raise exception 'yetki'; end if;
  return kulube.bot_yap(p);
end $f$;

-- sunucu işlevini çağırır (pg_net). Adresler Vault'ta: kulube_mac_url, kulube_bot_url; anahtar ikisinde aynı (kulube_mac_anahtar).
create or replace function kulube.durt_ad(p_url text) returns boolean language plpgsql security definer set search_path to '' as $f$
declare u text; a text;
begin
  if not exists (select 1 from pg_extension where extname = 'pg_net') or not exists (select 1 from pg_namespace where nspname = 'vault') then
    return false;
  end if;
  execute 'select decrypted_secret from vault.decrypted_secrets where name = $1' into u using p_url;
  execute 'select decrypted_secret from vault.decrypted_secrets where name = $1' into a using 'kulube_mac_anahtar';
  if u is null or a is null then return false; end if;
  execute 'select net.http_post(url := $1, body := $2, headers := $3, timeout_milliseconds := 10000)'
    using u, '{}'::jsonb, jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || a);
  return true;
end $f$;
create or replace function kulube.durt() returns boolean language plpgsql security definer set search_path to '' as $f$
begin return kulube.durt_ad('kulube_mac_url'); end $f$;

-- dakikalık iş: 5. adımdaki işler + bayrak açıkken botların günlük işini yaz ve vakti gelen varsa kulube-bot'u dürt
create or replace function kulube.mac_dk() returns jsonb language plpgsql security definer set search_path to '' as $f$
declare d boolean := false; acik boolean := kulube.mac_penceresi(); a boolean; bp integer := 0; bd boolean := false;
begin
  if kulube.bekleyen_var() then d := kulube.durt(); end if;
  if kulube.test_acik() then
    bp := kulube.bot_planla();
    if kulube.bot_bekleyen() then bd := kulube.durt_ad('kulube_bot_url'); end if;
  end if;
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
  return jsonb_build_object('durt', d, 'pencere', acik, 'bot_is', bp, 'bot_durt', bd);
end $f$;

-- ---------- canlı maçta bot ----------
-- bot o maça "geliyor" mu: lig ve kupada profil olasılığıyla (maçın tohumundan; aynı maçta hep aynı cevap); canlı Meydan'da
-- daveti kabul eden (çok oynayan) bot hep maçta; canlı olmayan Meydan'da hamle yok
create or replace function kulube.bot_geliyor(m kulube.mac, t integer) returns boolean language sql stable security definer set search_path to '' as $f$
  select coalesce((
    select case when m.tur = 'meydan' then coalesce(m.canli, false) and k.bot_profil = 'cok'
                else abs(hashtext(m.tohum || ':bot:' || t)) % 100 < case k.bot_profil when 'cok' then 90 when 'orta' then 60 else 30 end end
    from kulube.kulup k where k.id = case t when 0 then m.ev else m.dep end and k.bot), false)
$f$;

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
      'ev_takim', m.ev_takim, 'dep_takim', m.dep_takim, 'ham', case when m.ev_takim is null then m.ham end,
      'botlar', case when kulube.bot_geliyor(m, 0) or kulube.bot_geliyor(m, 1)
                     then jsonb_build_array(kulube.bot_geliyor(m, 0), kulube.bot_geliyor(m, 1)) end));
  end loop;
  return o;
end $f$;

-- 5. adımdaki yazma + botun o bölümlerdeki kararları girdilere eklenir (yalnız bot girdisi; b ≥ eski bölüm)
create or replace function kulube.oynat_yaz(p jsonb) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare m kulube.mac; yeni integer := (p->>'yeni_bolum')::int; bitti boolean := coalesce(p->'sonuc', 'null'::jsonb) <> 'null'::jsonb;
        bg jsonb := coalesce(p->'bot_girdiler', '[]'::jsonb);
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
  -- bot girdileri yalnız bot tarafı için ve yalnız yazılan bölümlere
  if exists (select 1 from jsonb_array_elements(bg) g
             where not coalesce((g->>'bot')::boolean, false) or (g->>'b')::int < m.bolum or (g->>'b')::int >= yeni
                or not kulube.bot_geliyor(m, (g->>'taraf')::int)) then
    return jsonb_build_object('ok', false, 'error', 'bot_girdi');
  end if;
  update kulube.mac set
    ev_takim = coalesce(ev_takim, nullif(p->'ev_takim', 'null'::jsonb)),
    dep_takim = coalesce(dep_takim, nullif(p->'dep_takim', 'null'::jsonb)),
    girdiler = girdiler || bg,
    olaylar = olaylar || coalesce(p->'olaylar', '[]'::jsonb), bolum = yeni, ozet = p->'ozet',
    durum = case when bitti then 'bitti' else 'oynuyor' end,
    sonuc = case when bitti then p->'sonuc' else sonuc end,
    bitis = case when bitti then kulube.simdi() else bitis end
  where id = m.id;
  if bitti then perform kulube.mac_bitir(m.id); end if;
  return jsonb_build_object('ok', true, 'bitti', bitti, 'bolum', yeni);
end $f$;

-- ---------- Meydan: çok oynayan bot canlı daveti hemen kabul eder ----------
create or replace function kulube.meydan_oku(p_kulup bigint, p_rakip bigint, p_istek uuid, p_canli boolean) returns jsonb
language plpgsql security definer set search_path to '' as $f$
declare bs record; k kulube.kulup; rk kulube.kulup; hak integer; s kulube.sezon; mid bigint; r jsonb; canli boolean; su timestamptz := kulube.simdi();
        bot_kabul boolean; kb jsonb;
begin
  bs := kulube.basla_k(p_kulup, p_istek);
  if bs.me is null then return kulube.hata('kulup_yok'); end if;
  if bs.onceki is not null then return bs.onceki; end if;
  if p_istek is null then return kulube.hata('istek'); end if;
  select * into k from kulube.kulup where id = bs.me;
  select * into rk from kulube.kulup where id = p_rakip and team_id = k.team_id and not sistem;
  if rk.id is null or rk.id = k.id then return kulube.hata('rakip'); end if;
  if rk.bot and not kulube.test_acik() then return kulube.hata('rakip'); end if;
  hak := kulube.meydan_hak(k);
  if hak <= 0 then return kulube.hata('hak'); end if;
  if kulube.cift_n(k.id, rk.id) >= kulube.ai('{meydan,cift}') then return kulube.hata('cift_sinir'); end if;
  insert into kulube.meydan_cift (gun, a, b, n) values (kulube.oyun_gunu(), least(k.id, rk.id), greatest(k.id, rk.id), 1)
    on conflict (gun, a, b) do update set n = kulube.meydan_cift.n + 1;
  update kulube.kulup set meydan_hak = hak - 1, meydan_hak_gun = kulube.oyun_gunu(), son_gorulme = su where id = k.id;
  s := kulube.aktif_sezon(k.team_id);
  bot_kabul := coalesce(p_canli, false) and rk.bot and rk.bot_profil = 'cok';
  canli := coalesce(p_canli, false) and (bot_kabul or rk.son_gorulme > su - make_interval(secs => kulube.ai('{mac,oyunda_sn}')));
  if canli then
    insert into kulube.mac (team_id, sezon_id, tur, ev, dep, zaman, tohum, mv, durum, davet_bitis, bolum_sn)
      values (k.team_id, s.id, 'meydan', k.id, rk.id, su, md5(random()::text || clock_timestamp()::text || k.id || rk.id), kulube.mv(),
              'davet', su + make_interval(secs => kulube.ai('{mac,davet_sn}')), kulube.ai('{mac,meydan_canli_sn}'))
      returning mac.id into mid;
    if bot_kabul then kb := kulube.meydan_kabul(rk.id, mid, true); end if;
  else
    insert into kulube.mac (team_id, sezon_id, tur, ev, dep, zaman, t0, tohum, mv, durum, bolum_sn, ham)
      values (k.team_id, s.id, 'meydan', k.id, rk.id, su, su, md5(random()::text || clock_timestamp()::text || k.id || rk.id), kulube.mv(),
              'bekliyor', 0, jsonb_build_object('ev', kulube.takim_ham(k.id, s.id, rk.id), 'dep', kulube.takim_ham(rk.id, s.id, k.id)))
      returning mac.id into mid;
  end if;
  r := jsonb_build_object('ok', true, 'mac', mid, 'hak', hak - 1, 'cift', kulube.cift_n(k.id, rk.id), 'canli', canli,
                          'davet_bitis', case when canli then su + make_interval(secs => kulube.ai('{mac,davet_sn}')) end,
                          'kabul', case when bot_kabul then true end, 't0', kb->'t0');
  return kulube.bitir(k.id, p_istek, 'meydan', jsonb_strip_nulls(r) || jsonb_build_object('davet_bitis', r->'davet_bitis'));
end $f$;

-- ---------- okumalar: bot alanı ----------
create or replace function public.kb_kulup(p_id bigint) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare k kulube.kulup;
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_member() then return kulube.hata('auth'); end if;
  select * into k from kulube.kulup where id = p_id and team_id = private.cur_team();
  if k.id is null then return kulube.hata('yok'); end if;
  return jsonb_build_object('ok', true, 'kulup', jsonb_build_object(
    'id', k.id, 'ad', k.ad, 'sistem', k.sistem, 'bot', k.bot, 'seviye', k.seviye,
    'tesis', jsonb_build_object('std', k.tes_std, 'ant', k.tes_ant, 'sag', k.tes_sag),
    'son_plan', k.son_plan, 'son_ilk7', k.son_ilk7));
end $f$;

create or replace function public.kb_tablo(p_sezon bigint default null) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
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
    select jsonb_agg(jsonb_build_object('grup', x.grup, 'kulup', x.kulup, 'ad', k.ad, 'sistem', x.sistem, 'bot', k.bot, 'derece', x.derece, 'p', x.p, 'av', x.av, 'a', x.a)
             order by x.grup, x.derece nulls last)
    from kulube.grup_sira(sz) x join kulube.kulup k on k.id = x.kulup), '[]'::jsonb));
end $f$;

create or replace function public.kb_fikstur(p_sezon bigint default null) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare t integer := private.cur_team(); sz bigint;
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_member() then return kulube.hata('auth'); end if;
  sz := coalesce(p_sezon, kulube.son_sezon(t));
  if not exists (select 1 from kulube.sezon s where s.id = sz and s.team_id = t) then return kulube.hata('yok'); end if;
  return jsonb_build_object('ok', true, 'sezon', sz, 'maclar', coalesce((
    select jsonb_agg(jsonb_build_object('id', f.id, 'tur', f.tur, 'asama', f.asama, 'hafta', f.hafta, 'zaman', f.zaman, 'tur_no', f.tur_no,
             'grup', f.grup, 'sira', f.sira, 'ev', f.ev, 'dep', f.dep, 'mac', f.mac_id, 'durum', m.durum,
             'ev_bot', coalesce(ke.bot, false), 'dep_bot', coalesce(kd.bot, false),
             'skor', case when m.durum = 'bitti' then m.sonuc->'skor' end,
             'penalti', case when m.durum = 'bitti' then m.sonuc->'penalti' end) order by f.zaman, f.id)
    from kulube.fikstur f left join kulube.mac m on m.id = f.mac_id
      left join kulube.kulup ke on ke.id = f.ev left join kulube.kulup kd on kd.id = f.dep
    where f.sezon_id = sz), '[]'::jsonb));
end $f$;

-- Meydan rakip listesi: bot alanı; çok oynayan bot her zaman "oyunda" (canlı daveti kabul eder). Bayrak kapalıyken bot listede yok.
create or replace function public.kb_meydan_rakipler() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare me bigint := kulube.benim(); k kulube.kulup;
begin
  perform kulube.kapi();
  if kulube.giris_hatasi(me) is not null then return kulube.giris_hatasi(me); end if;
  select * into k from kulube.kulup where id = me;
  return jsonb_build_object('ok', true, 'hak', kulube.meydan_hak(k), 'cift_sinir', kulube.ai('{meydan,cift}'),
    'kademe', kulube.kademe_adi(k.meydan_puan), 'puan', k.meydan_puan,
    'rakipler', coalesce((select jsonb_agg(jsonb_build_object('kulup', r.id, 'ad', r.ad, 'bot', r.bot, 'kademe', kulube.kademe_adi(r.meydan_puan),
        'oyunda', (r.bot and r.bot_profil = 'cok') or coalesce(r.son_gorulme > kulube.simdi() - make_interval(secs => kulube.ai('{mac,oyunda_sn}')), false),
        'bugun', kulube.cift_n(me, r.id),
        'galibiyet', (select count(*) from kulube.mac m where m.tur = 'meydan' and m.durum = 'bitti'
                        and ((m.ev = me and m.dep = r.id and (m.sonuc->>'galip')::int = 0) or (m.dep = me and m.ev = r.id and (m.sonuc->>'galip')::int = 1))),
        'yenilgi', (select count(*) from kulube.mac m where m.tur = 'meydan' and m.durum = 'bitti'
                      and ((m.ev = me and m.dep = r.id and (m.sonuc->>'galip')::int = 1) or (m.dep = me and m.ev = r.id and (m.sonuc->>'galip')::int = 0))))
      order by r.ad, r.id)
      from kulube.kulup r where r.team_id = k.team_id and r.id <> me and not r.sistem and (not r.bot or kulube.test_acik())), '[]'::jsonb));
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
