-- Geri alma: oylama yine yalnız yönetici kapatınca kapanır (20261220_oylama_otomatik_kapanis öncesi hâl)
create or replace function public.vote_submit(p_match uuid, p_voter uuid, p_votes jsonb, p_motm uuid default null, p_fiy uuid default null, p_gol uuid default null)
 returns jsonb
 language plpgsql
 security definer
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

drop function if exists private.vote_autoclose(uuid);
