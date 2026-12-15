-- K2 geri alma yardımcısı: 20261215_k2_ultimate_fantezi_arsiv.sql'in değiştirdiği 5 işlevin
-- 15 Aralık 2026 canlı halleri (pg_get_functiondef). AYRICA UYGULANMAZ; yalnız geri almada kullanılır.
-- Not: admin_publish_lineup ve kadro_guncel'in bu halleri arsiv'e taşınan private.fantasy* tablolarını
-- kullanır; geri alırken önce tablolar private'a geri taşınmalı.

CREATE OR REPLACE FUNCTION public.admin_publish_lineup(p_pin text, p_id uuid, p_data jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare m public.matches; o public.matches; ta jsonb; tb jsonb; ca uuid; cb uuid; fz boolean; ng int := 0;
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

  fz := false;
  if p_data ? 'fz' then fz := private.fz_list_put(m, p_data->'fz'); end if;

  begin ng := private.kadro_guncel(o, m); exception when others then ng := 0; end;

  return jsonb_build_object('ok', true, 'cap_a', ca, 'cap_b', cb, 'fz', fz, 'guncel', ng);
end $function$
;

CREATE OR REPLACE FUNCTION private.kadro_guncel(o matches, n matches)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.settings; na text; nb text; ids text[]; pid text; so text; sn text; lo boolean; ln boolean;
  msg jsonb := '{}'::jsonb; t text; f record; drop_ text; r record; c int := 0; opool text[]; npool text[];
begin
  if n.state <> 'takim' or coalesce(n.archived,false) or coalesce(n.kind,'ic') <> 'ic' then return 0; end if;
  if not exists(select 1 from private.push_log where match_id = n.id and kind = 'kadro') then return 0; end if;
  if now() >= private.match_ts(n.date,n.time) then return 0; end if;
  select * into s from public.settings where id = n.team_id;
  na := coalesce(nullif(n.name_a,''),s.team_a_name,'A takımı'); nb := coalesce(nullif(n.name_b,''),s.team_b_name,'B takımı');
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

  for f in select fx.player_id, fx.picks from private.fantasy fx where fx.match_id = n.id loop
    select string_agg(private.short_name(x), ', ') into drop_ from unnest(f.picks) x
      where x::text = any(opool) and not (x::text = any(npool));
    if drop_ is not null then
      t := 'Fantezi: seçtiğin '||drop_||' sahada değil artık, kadronu güncelle.';
      msg := msg || jsonb_build_object(f.player_id::text, coalesce(msg->(f.player_id::text),'[]'::jsonb) || to_jsonb(t));
    end if;
  end loop;

  for r in select mb.user_id, mb.player_id from private.members mb
            where mb.team_id = n.team_id and mb.status = 'onayli' and mb.player_id is not null and msg ? mb.player_id::text loop
    perform private.push_send(array[r.user_id], 'Kadro güncellendi',
      (select string_agg(v,' ') from jsonb_array_elements_text(msg->(r.player_id::text)) v),
      private.team_url(n.team_id,'#mac/kadrolar'), 'kadro-guncel-'||n.id);
    c := c + 1;
  end loop;
  return c;
end $function$
;

CREATE OR REPLACE FUNCTION private.push_cat(p_tag text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$ select case
  when p_tag ~ '^(kadro|fkadro|sonuc|fsonuc|oylama|oylamakapat|sezon)-' then 'mac'
  when p_tag ~ '^(duello|duellos|duellokral|duellokap)-' then 'duello'
  when p_tag ~ '^(tahmin|tyorum|ttepki)-' then 'kupon'
  when p_tag ~ '^(tkupon|tbuyuk|ttuttu)-' then 'arkadas'
  when p_tag ~ '^tkral-' then 'yaris'
  when p_tag ~ '^(oda|odah)-' then 'sohbet'
  when p_tag ~ '^(odad|odan|odam|odagorev|odamark)-' then 'oda'
  when p_tag ~ '^(fzac|fzhat|fzsonuc|fzmen|fzcup|fzcupb)-' then 'fantezi'
  when p_tag ~ '^ult-' then 'ultimate'
  else null end $function$
;

CREATE OR REPLACE FUNCTION private.push_baslik(p_tag text, p_title text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select case when k is null then p_title else k||' · '||coalesce(nullif(regexp_replace(coalesce(p_title,''),'^[^[:alnum:]ÇĞİÖŞÜçğıöşü]+',''),''),p_title) end
  from (select case
    when coalesce(p_tag,'') ~ '^ult-' then '⚔️ Ultimate'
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
      when 'fantezi' then '⭐ Fantezi'
      else '⚽ Yelek' end end k) x
$function$
;

CREATE OR REPLACE FUNCTION public.push_prefs_set(p_off text[], p_quiet boolean DEFAULT NULL::boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o text[]; q boolean;
begin
  if auth.uid() is null then return jsonb_build_object('ok',false,'error','auth'); end if;
  select coalesce(array_agg(distinct x),'{}') into o from unnest(coalesce(p_off,'{}')) x where x in ('mac','duello','kupon','arkadas','yaris','sohbet','oda','fantezi','ultimate','ultgol');
  insert into private.push_prefs(user_id,off,quiet) values (auth.uid(),o,coalesce(p_quiet,false))
    on conflict (user_id) do update set off=excluded.off, quiet=coalesce(p_quiet,private.push_prefs.quiet), updated_at=now()
    returning quiet into q;
  return jsonb_build_object('ok',true,'off',to_jsonb(o),'quiet',q);
end $function$
;
