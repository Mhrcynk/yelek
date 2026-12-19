-- Haftanın golü oylamaya giriyor (19 Aralık 2026)
--  * private.match_picks'e "gol" sütunu (boş olabilir). Var olan kayıtlar değişmez.
--  * vote_submit: p_gol (isteğe bağlı). Verilirse o maçta gol atan (stats.g > 0), oy verenden başka bir oyuncu olmalı.
--    Boş gelirse kabul edilir (eski sürümdeki uygulamalar bozulmasın); yeni uygulama adımı zorunlu tutar.
--  * Kapanışta Haftanın golü: en çok oy; eşitse o maçta daha çok gol atan; o da eşitse maç notu yüksek olan; yine eşitse çıkmaz.
--    6 oydan az ise çıkmaz (Maçın adamı ve Fiyasko ile aynı). Golsüz maçta çıkmaz.
--  * Yeniden açılınca oylamadan gelen Haftanın golü silinir (yöneticinin elle seçtiği kalır).
--  * vote_status ve admin_votes gol seçimini de döndürür.

alter table private.match_picks add column if not exists gol uuid;

create or replace function private.vote_pick_gol(p_match uuid, p_pl text[], p_st jsonb, p_nt jsonb)
returns table(pid uuid, c int)
language sql stable
set search_path to ''
as $$
  with x as (
    select k.gol as pid, count(*)::int as c from private.match_picks k
    where k.match_id = p_match and k.gol is not null group by 1),
  y as (
    select x.pid, x.c,
      coalesce((p_st -> x.pid::text ->> 'g')::int, 0) as g,
      case when jsonb_typeof(p_nt -> x.pid::text) = 'number' then round((p_nt ->> x.pid::text)::numeric, 1) end as nt
    from x where x.pid::text = any(p_pl) and coalesce((p_st -> x.pid::text ->> 'g')::int, 0) > 0),
  o as (select y.*, row_number() over (order by y.c desc, y.g desc, y.nt desc nulls last, y.pid) as rn from y)
  select o.pid, o.c from o
  where o.rn = 1
    and not exists (select 1 from o o2 where o2.rn > 1 and o2.c = o.c and o2.g = o.g and o2.nt is not distinct from o.nt);
$$;
revoke all on function private.vote_pick_gol(uuid, text[], jsonb, jsonb) from public, anon, authenticated;

drop function if exists public.vote_submit(uuid, uuid, jsonb, uuid, uuid);
create or replace function public.vote_submit(p_match uuid, p_voter uuid, p_votes jsonb, p_motm uuid default null, p_fiy uuid default null, p_gol uuid default null)
returns jsonb
language plpgsql security definer
set search_path to ''
as $function$
declare m public.matches; pl text[]; k text; v jsonb; n1 int := 0; n4 int := 0; cnt int := 0;
begin
  if not private.can_act(p_voter) then return jsonb_build_object('ok',false,'error','auth'); end if;
  select * into m from public.matches where id = p_match and team_id = private.cur_team() for update;
  if not found or not private.vote_is_open(m) then return jsonb_build_object('ok',false,'error','closed'); end if;
  pl := private.match_pl(m);
  if not (p_voter::text = any(pl)) then return jsonb_build_object('ok',false,'error','not_played'); end if;
  if jsonb_typeof(p_votes) <> 'object' then return jsonb_build_object('ok',false,'error','value'); end if;
  for k, v in select * from jsonb_each(p_votes) loop
    if k = p_voter::text then return jsonb_build_object('ok',false,'error','self'); end if;
    if not (k = any(pl)) then return jsonb_build_object('ok',false,'error','value'); end if;
    if jsonb_typeof(v) <> 'number' or (v::text)::int not between 1 and 4 then return jsonb_build_object('ok',false,'error','value'); end if;
    if (v::text)::int = 1 then n1 := n1 + 1; end if;
    if (v::text)::int = 4 then n4 := n4 + 1; end if;
    cnt := cnt + 1;
  end loop;
  if cnt <> array_length(pl,1) - 1 then return jsonb_build_object('ok',false,'error','incomplete'); end if;
  if n1 > 3 or n4 > 3 then return jsonb_build_object('ok',false,'error','quota'); end if;
  if p_motm is null or coalesce((p_votes->>(p_motm::text))::int,0) <> 1 then return jsonb_build_object('ok',false,'error','motm'); end if;
  if p_fiy is null or coalesce((p_votes->>(p_fiy::text))::int,0) <> 4 then return jsonb_build_object('ok',false,'error','fiy'); end if;
  -- Haftanın golü: verilirse bu maçta gol atan, kendisi olmayan bir oyuncu
  if p_gol is not null and (p_gol = p_voter or not (p_gol::text = any(pl))
     or coalesce((m.stats -> p_gol::text ->> 'g')::int, 0) <= 0) then
    return jsonb_build_object('ok',false,'error','gol'); end if;
  if exists(select 1 from private.match_votes where match_id = p_match and voter = p_voter) then return jsonb_build_object('ok',false,'error','voted'); end if;
  insert into private.match_votes(match_id, voter, target, v, by_admin)
    select p_match, p_voter, e.key::uuid, (e.value::text)::smallint, private.my_player() is distinct from p_voter from jsonb_each(p_votes) e;
  insert into private.match_picks(match_id, voter, motm, fiy, gol, by_admin) values (p_match, p_voter, p_motm, p_fiy, p_gol, private.my_player() is distinct from p_voter)
    on conflict (match_id, voter) do update set motm = excluded.motm, fiy = excluded.fiy, gol = excluded.gol, by_admin = excluded.by_admin, at = now();
  return jsonb_build_object('ok', true);
end $function$;
revoke all on function public.vote_submit(uuid, uuid, jsonb, uuid, uuid, uuid) from public, anon;
grant execute on function public.vote_submit(uuid, uuid, jsonb, uuid, uuid, uuid) to authenticated, service_role;

create or replace function public.admin_vote_close(p_pin text, p_match uuid, p_perf jsonb, p_sum jsonb, p_note jsonb default null)
returns jsonb
language plpgsql security definer
set search_path to ''
as $function$
declare m public.matches; pl text[]; st jsonb; k text; n int; mo uuid; mon int; fy uuid; fyn int; go uuid; gon int; ex jsonb; nt jsonb;
begin
  if not private.pin_ok(p_pin) then return private.deny(); end if;
  select * into m from public.matches where id = p_match and team_id = private.cur_team() for update;
  if not found or not m.vote_on then return jsonb_build_object('ok',false,'error','match'); end if;
  if jsonb_typeof(coalesce(p_perf,'{}'::jsonb)) <> 'object' or jsonb_typeof(coalesce(p_sum,'{}'::jsonb)) <> 'object' or pg_column_size(p_sum) > 8000
     or jsonb_typeof(coalesce(p_note,'{}'::jsonb)) <> 'object' or pg_column_size(p_note) > 8000 then
    return jsonb_build_object('ok',false,'error','value'); end if;
  pl := private.match_pl(m);
  n := (select count(distinct voter) from private.match_votes where match_id = p_match);
  if n < 6 then p_perf := '{}'::jsonb; end if;
  st := coalesce(m.stats, '{}'::jsonb);
  foreach k in array pl loop
    st := jsonb_set(st, array[k], (coalesce(st->k, '{}'::jsonb) - 'k') ||
      case when p_perf ? k and jsonb_typeof(p_perf->k) = 'number' and (p_perf->>k)::int between 1 and 4 then jsonb_build_object('k', (p_perf->>k)::int) else '{}'::jsonb end);
  end loop;
  nt := p_note;
  if nt is null and jsonb_typeof(m.notes) = 'object' then
    select jsonb_object_agg(e.key, e.value->'n') into nt from jsonb_each(m.notes) e where jsonb_typeof(e.value) = 'object';
  end if;
  nt := coalesce(nt, '{}'::jsonb);
  if n >= 6 then
    select x.pid, x.c into mo, mon from private.vote_pick(p_match, pl, false, nt) x;
    select x.pid, x.c into fy, fyn from private.vote_pick(p_match, pl, true, nt) x;
    select x.pid, x.c into go, gon from private.vote_pick_gol(p_match, pl, st, nt) x;
  end if;
  ex := jsonb_build_object('_n', n);
  if mo is not null then ex := ex || jsonb_build_object('_motm', mo, '_motmN', mon); end if;
  if fy is not null then ex := ex || jsonb_build_object('_fiy', fy, '_fiyN', fyn); end if;
  if go is not null then ex := ex || jsonb_build_object('_gol', go, '_golN', gon); end if;
  update public.matches set stats = st, vsum = coalesce(p_sum,'{}'::jsonb) || ex, vote_closed_at = now(),
    motm = case when state = 'bitti' then coalesce(mo, motm) else motm end,
    fiy_id = case when state = 'bitti' then coalesce(fy, fiy_id) else fiy_id end,
    gol_id = case when state = 'bitti' then coalesce(go, gol_id) else gol_id end where id = p_match;
  return jsonb_build_object('ok', true, 'n', n, 'motm', mo, 'fiy', fy, 'gol', go);
end $function$;

create or replace function public.admin_vote_reopen(p_pin text, p_match uuid)
returns jsonb
language plpgsql security definer
set search_path to ''
as $function$
begin
  if not private.pin_ok(p_pin) then return private.deny(); end if;
  update public.matches set vote_closed_at = null, vsum = null,
    motm = case when vsum ? '_motm' and motm::text = vsum->>'_motm' then null else motm end,
    fiy_id = case when vsum ? '_fiy' and fiy_id::text = vsum->>'_fiy' then null else fiy_id end,
    gol_id = case when vsum ? '_gol' and gol_id::text = vsum->>'_gol' then null else gol_id end
  where id = p_match and team_id = private.cur_team() and vote_on;
  return jsonb_build_object('ok', found);
end $function$;

create or replace function public.vote_status(p_match uuid)
returns jsonb
language plpgsql stable security definer
set search_path to ''
as $function$
declare m public.matches; me uuid := private.my_player(); mine jsonb;
begin
  select * into m from public.matches where id = p_match and team_id = private.cur_team();
  if not found then return jsonb_build_object('ok',false); end if;
  select jsonb_object_agg(target::text, v) into mine from private.match_votes where match_id = p_match and voter = me and me is not null;
  return jsonb_build_object('ok', true, 'open', private.vote_is_open(m),
    'n', (select count(distinct voter) from private.match_votes where match_id = p_match),
    'voters', case when private.is_admin() or private.is_member() then (select coalesce(jsonb_agg(distinct voter),'[]'::jsonb) from private.match_votes where match_id = p_match) else null end,
    'mine', mine,
    'pick', (select jsonb_build_object('motm',k.motm,'fiy',k.fiy,'gol',k.gol) from private.match_picks k where k.match_id = p_match and k.voter = me and me is not null));
end $function$;

create or replace function public.admin_votes(p_pin text, p_match uuid)
returns jsonb
language plpgsql stable security definer
set search_path to ''
as $function$
begin
  if not private.pin_ok(p_pin) then return private.deny(); end if;
  if not exists (select 1 from public.matches where id = p_match and team_id = private.cur_team()) then return jsonb_build_object('ok',false,'error','match'); end if;
  return jsonb_build_object('ok', true, 'rows', coalesce((select jsonb_agg(jsonb_build_object('f',voter,'t',target,'v',v,'a',by_admin)) from private.match_votes where match_id = p_match), '[]'::jsonb),
    'picks', coalesce((select jsonb_agg(jsonb_build_object('f',voter,'m',motm,'y',fiy,'g',gol)) from private.match_picks where match_id = p_match), '[]'::jsonb));
end $function$;
