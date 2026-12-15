-- K2 · Ultimate ve Fantezi kaldırılıyor: sunucu tarafı (15 Aralık 2026, claude/sezon-2-hazirlik-analiz.md › 3)
-- CANLIYA UYGULANMADI. Kontrol Merkezi uygular; sıra: önce uygulama yayına girer (yeni sürüm Ultimate ve
-- Fantezi işlevlerini artık çağırmaz), sonra bu dosya.
--
-- Ne yapar:
-- 1) Zamanlanmış işler durur: yelek-fantezi, yelek-ult-sponsor, yelek-ult-destek, yelek-ult-hatirlat.
--    ikimiz-bildirim Yelek'e ait değil: ona dokunulmaz (adıyla seçilmez, aşağıdaki liste sabit).
-- 2) 38 tablo (33 ult_* + 5 fantasy*) silinmez, yeni "arsiv" şemasına taşınır.
--    - Taşınan tablolardaki oyuncu ve maç bağlantıları (on delete cascade) kaldırılır; yoksa ileride bir oyuncu
--      ya da maç silinince arşivdeki satırlar da silinirdi.
--    - Tablolardaki tetikleyiciler kapatılır (silinmez).
--    - Arşive uygulamadan ve ziyaretçiden erişim yoktur.
-- 3) Uygulamanın çağırabildiği Ultimate ve Fantezi işlevleri kapatılır (silinmez; çağırma izni geri alınır).
-- 4) admin_publish_lineup: Fantezi fiyat listesi yazımı çıkar. Eski telefon 'fz' gönderirse yok sayılır;
--    dönüşte 'fz' alanı false olarak kalır (eski sürüm bozulmasın).
-- 5) private.kadro_guncel: Fantezi satırı çıkar ("Fantezi: seçtiğin ... sahada değil"). Yedek / ilk diziliş
--    bildirimi aynen kalır (private.fz_side bu yüzden silinmez; adı Fantezi'den kalma ama kadro hesabı).
-- 6) Bildirim türlerinden 'fantezi' ve 'ultimate' (ve Ultimate'in gol alt türü 'ultgol') çıkar:
--    push_prefs_set, push_cat, push_baslik. Kayıtlı tercihlerden de silinir (15 Aralık'ta kimsede yoktu).
--
-- Dokunulmayanlar: ikimiz şeması ve ikimiz-bildirim işi; private.delete_team (yalnız private şemasını tarar,
-- arşive inmez); haftalık yedek (zaten bu tabloları almıyordu); eski migration dosyaları.
-- Ultimate'in sunucu işlevi "ult-skor" (Edge Function) bu araçla silinemez; çağıran kalmadı. Kullanıcı
-- Supabase panelinden siler ya da 30 günlük kalıcı silmeyle birlikte kaldırılır.
--
-- Kalıcı silme: 30 gün sonra, kullanıcının ayrı onayıyla (en erken 14 Ocak 2027):
--   drop schema arsiv cascade;  + Ultimate ve Fantezi işlevlerinin silinmesi + ult-skor.
--
-- Geri alma (kalıcı silmeden önce): bu dosyanın sonundaki "GERİ ALMA" bölümü.

begin;

-- ---------- 1 · zamanlanmış işler ----------
do $$
declare j text;
begin
  foreach j in array array['yelek-fantezi','yelek-ult-sponsor','yelek-ult-destek','yelek-ult-hatirlat'] loop
    if exists(select 1 from cron.job where jobname = j) then perform cron.unschedule(j); end if;
  end loop;
end $$;

-- ---------- 2 · arşiv şeması ve taşıma ----------
create schema if not exists arsiv;
revoke all on schema arsiv from public, anon, authenticated;
comment on schema arsiv is 'K2 (15 Aralık 2026): kaldırılan Ultimate ve Fantezi verisi. Kalıcı silme 30 gün sonra, kullanıcı onayıyla.';

do $$
declare t text; c record; n int := 0;
  L text[] := array[
    -- Fantezi (5)
    'fantasy','fantasy_cup','fantasy_cup_result','fantasy_prices','fantasy_result',
    -- Ultimate (33, yedek tablolar dahil)
    'ult_art','ult_art_tk','ult_bildirim_kuyruk','ult_bildirim_log','ult_cfg','ult_cm','ult_cm_iz','ult_davet',
    'ult_destek','ult_draft','ult_duyuru','ult_events','ult_events_bak_20261126','ult_g1_yedek','ult_kupa','ult_lig',
    'ult_lig_bak_20261126','ult_meta','ult_nabiz','ult_onur','ult_ozel','ult_plus','ult_sir','ult_sponsor_durum',
    'ult_sponsor_hafta','ult_state','ult_state_bak_20261126','ult_state_bak_20261129','ult_tavan','ult_ter',
    'ult_ter_bekle','ult_ter_hesap','ult_tesis'];
begin
  foreach t in array L loop
    if to_regclass('private.'||t) is null then raise notice 'yok: private.%', t; continue; end if;
    -- arşivi oyuncu / maç silinmesinden ayır
    for c in select conname from pg_constraint where conrelid = ('private.'||t)::regclass and contype = 'f' loop
      execute format('alter table private.%I drop constraint %I', t, c.conname);
    end loop;
    execute format('alter table private.%I disable trigger user', t);
    execute format('alter table private.%I set schema arsiv', t);
    execute format('revoke all on arsiv.%I from public, anon, authenticated', t);
    n := n + 1;
  end loop;
  if n <> 38 then raise exception 'K2: 38 tablo bekleniyordu, % taşındı', n; end if;
end $$;

-- ---------- 3 · Ultimate ve Fantezi işlevleri kapanır ----------
-- public şemasındaki ult_* / fz* / fantasy* / admin_fantasy* işlevleri: anon ve authenticated çağıramaz.
-- private şemasındakiler zaten uygulamaya kapalı; zamanlanmış işleri yukarıda durdu.
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname ~ '^(ult|fz|fantasy|admin_fantasy)' loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
  end loop;
end $$;

-- ---------- 4 · admin_publish_lineup: Fantezi fiyat listesi çıkar ----------
create or replace function public.admin_publish_lineup(p_pin text, p_id uuid, p_data jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare m public.matches; o public.matches; ta jsonb; tb jsonb; ca uuid; cb uuid; ng int := 0;
begin
  if not private.pin_ok(p_pin) then return private.deny(); end if;
  if jsonb_typeof(p_data) is distinct from 'object' or pg_column_size(p_data) > 60000 then
    return jsonb_build_object('ok',false,'error','value'); end if;
  if jsonb_typeof(p_data->'team_a') <> 'array' or jsonb_typeof(p_data->'team_b') <> 'array'
     or jsonb_typeof(p_data->'pos_a') <> 'array' or jsonb_typeof(p_data->'pos_b') <> 'array'
     or jsonb_typeof(coalesce(p_data->'lineup_a','[]')) <> 'array' or jsonb_typeof(coalesce(p_data->'lineup_b','[]')) <> 'array' then
    return jsonb_build_object('ok',false,'error','value'); end if;

  select * into m from public.matches where id = p_id and team_id = private.cur_team() for update;
  if not found then return jsonb_build_object('ok',false,'error','match'); end if;
  o := m;

  ta := p_data->'team_a'; tb := p_data->'team_b';
  begin
    ca := nullif(p_data->>'cap_a','')::uuid; cb := nullif(p_data->>'cap_b','')::uuid;
  exception when others then return jsonb_build_object('ok',false,'error','value'); end;
  if ca is not null and not (ta ? ca::text) then ca := null; end if;
  if cb is not null and not (tb ? cb::text) then cb := null; end if;

  update public.matches set
    team_a = ta, team_b = tb,
    form_a = p_data->>'form_a', form_b = p_data->>'form_b',
    lineup_a = p_data->'lineup_a', lineup_b = p_data->'lineup_b',
    pos_a = p_data->'pos_a', pos_b = p_data->'pos_b',
    cap_a = ca, cap_b = cb,
    state = case when state = 'bitti' then 'bitti' else 'takim' end
  where id = p_id
  returning * into m;
  ca := m.cap_a; cb := m.cap_b;

  -- K2: Fantezi kaldırıldı; eski sürümün gönderdiği p_data.fz yok sayılır

  begin ng := private.kadro_guncel(o, m); exception when others then ng := 0; end;

  return jsonb_build_object('ok', true, 'cap_a', ca, 'cap_b', cb, 'fz', false, 'guncel', ng);
end $function$;

-- ---------- 5 · kadro_guncel: Fantezi satırı çıkar ----------
create or replace function private.kadro_guncel(o public.matches, n public.matches)
 returns integer
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare s public.settings; na text; nb text; ids text[]; pid text; so text; sn text; lo boolean; ln boolean;
  msg jsonb := '{}'::jsonb; t text; r record; c int := 0; opool text[]; npool text[];
begin
  if n.state <> 'takim' or coalesce(n.archived,false) or coalesce(n.kind,'ic') <> 'ic' then return 0; end if;
  if not exists(select 1 from private.push_log where match_id = n.id and kind = 'kadro') then return 0; end if;
  if now() >= private.match_ts(n.date,n.time) then return 0; end if;
  select * into s from public.settings where id = n.team_id;
  na := coalesce(nullif(n.name_a,''),s.team_a_name,'A takımı'); nb := coalesce(nullif(n.name_b,''),s.team_b_name,'B takımı');
  -- sahaya çıkanlar (diziliş; yoksa takım). private.fz_side adı Fantezi'den kalma, kadro hesabıdır.
  opool := private.fz_side(o,'A')||private.fz_side(o,'B'); npool := private.fz_side(n,'A')||private.fz_side(n,'B');

  select array_agg(distinct x) into ids from (
    select jsonb_array_elements_text(coalesce(o.team_a,'[]'::jsonb)||coalesce(o.team_b,'[]'::jsonb)) x
    union select jsonb_array_elements_text(coalesce(n.team_a,'[]'::jsonb)||coalesce(n.team_b,'[]'::jsonb))) z;
  foreach pid in array coalesce(ids,'{}') loop
    so := case when coalesce(o.team_a,'[]'::jsonb) ? pid then 'A' when coalesce(o.team_b,'[]'::jsonb) ? pid then 'B' end;
    sn := case when coalesce(n.team_a,'[]'::jsonb) ? pid then 'A' when coalesce(n.team_b,'[]'::jsonb) ? pid then 'B' end;
    lo := pid = any(opool); ln := pid = any(npool);
    t := case
      when so is null and sn is not null then 'Kadroya alındın · takımın '||case sn when 'A' then na else nb end||case when ln then '.' else ', yedek.' end
      when so is not null and sn is null then 'Bu hafta kadroda değilsin artık.'
      when so <> sn then 'Takımın değişti · artık '||case sn when 'A' then na else nb end||case when ln then '.' else ', yedek.' end
      when lo and not ln then 'Yedeğe alındın.'
      when ln and not lo then 'İlk dizilişe alındın.'
      end;
    if t is not null then msg := msg || jsonb_build_object(pid, jsonb_build_array(t)); end if;
  end loop;

  for r in select mb.user_id, mb.player_id from private.members mb
            where mb.team_id = n.team_id and mb.status = 'onayli' and mb.player_id is not null and msg ? mb.player_id::text loop
    perform private.push_send(array[r.user_id], 'Kadro güncellendi',
      (select string_agg(v,' ') from jsonb_array_elements_text(msg->(r.player_id::text)) v),
      private.team_url(n.team_id,'#mac/kadrolar'), 'kadro-guncel-'||n.id);
    c := c + 1;
  end loop;
  return c;
end $function$;

-- ---------- 6 · bildirim türleri: 'fantezi' ve 'ultimate' çıkar ----------
create or replace function private.push_cat(p_tag text)
 returns text
 language sql
 immutable
 set search_path to ''
as $function$ select case
  when p_tag ~ '^(kadro|fkadro|sonuc|fsonuc|oylama|oylamakapat|sezon)-' then 'mac'
  when p_tag ~ '^(duello|duellos|duellokral|duellokap)-' then 'duello'
  when p_tag ~ '^(tahmin|tyorum|ttepki)-' then 'kupon'
  when p_tag ~ '^(tkupon|tbuyuk|ttuttu)-' then 'arkadas'
  when p_tag ~ '^tkral-' then 'yaris'
  when p_tag ~ '^(oda|odah)-' then 'sohbet'
  when p_tag ~ '^(odad|odan|odam|odagorev|odamark)-' then 'oda'
  else null end $function$;

create or replace function private.push_baslik(p_tag text, p_title text)
 returns text
 language sql
 immutable
 set search_path to ''
as $function$
  select case when k is null then p_title else k||' · '||coalesce(nullif(regexp_replace(coalesce(p_title,''),'^[^[:alnum:]ÇĞİÖŞÜçğıöşü]+',''),''),p_title) end
  from (select case
    when coalesce(p_tag,'') ~ '^bulten-' then '📰 Bülten'
    when coalesce(p_tag,'') ~ '^odul-' then '🏆 Ödüller'
    when coalesce(p_tag,'') ~ '^(join|ok)-' then '👥 Üyelik'
    when coalesce(p_tag,'') ~ '^sikayet-' then '🛡️ Yönetim'
    when coalesce(p_tag,'') ~ '^(team|teamok|teamno)-' then '🏟️ Takım'
    when coalesce(p_tag,'') ~ '^(odagorev|odamark|odan|odad|odam)-' then '📣 Soyunma odası'
    else case private.push_cat(coalesce(p_tag,''))
      when 'mac' then '⚽ Maç'
      when 'duello' then '🥊 Düello'
      when 'kupon' then '🎯 Tahmin'
      when 'arkadas' then '🎯 Tahmin'
      when 'yaris' then '🎯 Tahmin'
      when 'sohbet' then '💬 Soyunma odası'
      else '⚽ Yelek' end end k) x
$function$;

create or replace function public.push_prefs_set(p_off text[], p_quiet boolean default null::boolean)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare o text[]; q boolean;
begin
  if auth.uid() is null then return jsonb_build_object('ok',false,'error','auth'); end if;
  select coalesce(array_agg(distinct x),'{}') into o from unnest(coalesce(p_off,'{}')) x where x in ('mac','duello','kupon','arkadas','yaris','sohbet','oda');
  insert into private.push_prefs(user_id,off,quiet) values (auth.uid(),o,coalesce(p_quiet,false))
    on conflict (user_id) do update set off=excluded.off, quiet=coalesce(p_quiet,private.push_prefs.quiet), updated_at=now()
    returning quiet into q;
  return jsonb_build_object('ok',true,'off',to_jsonb(o),'quiet',q);
end $function$;

update private.push_prefs set off = array(select x from unnest(off) x where x not in ('fantezi','ultimate','ultgol'))
 where off && array['fantezi','ultimate','ultgol'];

-- ---------- denetim ----------
do $$
begin
  if exists(select 1 from cron.job where jobname in ('yelek-fantezi','yelek-ult-sponsor','yelek-ult-destek','yelek-ult-hatirlat')) then
    raise exception 'K2: zamanlanmış iş duramadı'; end if;
  if not exists(select 1 from cron.job where jobname = 'ikimiz-bildirim') then
    raise exception 'K2: ikimiz-bildirim kayıp'; end if;
  if exists(select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'private' and c.relkind = 'r' and (c.relname ~ '^ult_' or c.relname ~ '^fantasy')) then
    raise exception 'K2: private şemasında Ultimate / Fantezi tablosu kaldı'; end if;
end $$;

commit;

-- ================= GERİ ALMA (yalnız gerektiğinde, kalıcı silmeden önce) =================
-- Tabloları geri taşı:
--   do $$ declare t text; begin for t in select tablename from pg_tables where schemaname='arsiv' loop
--     execute format('alter table arsiv.%I set schema private', t);
--     execute format('alter table private.%I enable trigger user', t); end loop; end $$;
-- Kaldırılan bağlantılar (gerekirse yeniden eklenir):
--   private.ult_state(player_id) → public.players(id) on delete cascade
--   private.fantasy, fantasy_prices, fantasy_result, fantasy_cup_result (match_id) → public.matches(id) on delete cascade
-- İşlev izinleri: grant execute on function public.<ult/fz işlevi> to authenticated (anon izni olanlar için ayrıca).
-- Zamanlanmış işler (15 Aralık'taki halleriyle):
--   select cron.schedule('yelek-fantezi','*/10 * * * *','select private.push_fantezi()');
--   select cron.schedule('yelek-ult-sponsor','0 21 * * 0','select private.ult_sponsor_hepsi()');
--   select cron.schedule('yelek-ult-destek','5 21 * * 0','select private.ult_destek_hepsi()');
--   select cron.schedule('yelek-ult-hatirlat','* * * * *','select private.ult_bildirim_hatirlat()');
-- admin_publish_lineup, kadro_guncel, push_cat, push_baslik, push_prefs_set: 15 Aralık'taki canlı halleri
-- migrations/20261215_k2_onceki_tanimlar.sql dosyasında (yalnız geri alma için; ayrıca uygulanmaz).
