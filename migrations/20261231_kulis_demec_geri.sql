-- 20261231_kulis_demec.sql geri alma: verilen demeçler de silinir
create or replace function private.yedek_ek() returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object(
    'coupons',(select coalesce(jsonb_agg(to_jsonb(t)),'[]') from private.coupons t),
    'bets',(select coalesce(jsonb_agg(to_jsonb(t)),'[]') from private.bets t),
    'bet_comments',(select coalesce(jsonb_agg(to_jsonb(t)),'[]') from private.bet_comments t),
    'bet_reacts',(select coalesce(jsonb_agg(to_jsonb(t)),'[]') from private.bet_reacts t),
    'bet_kral',(select coalesce(jsonb_agg(to_jsonb(t)),'[]') from private.bet_kral t),
    'bet_skral',(select coalesce(jsonb_agg(to_jsonb(t)),'[]') from private.bet_skral t),
    'duels',(select coalesce(jsonb_agg(to_jsonb(t)),'[]') from private.duels t),
    'duel_kings',(select coalesce(jsonb_agg(to_jsonb(t)),'[]') from private.duel_kings t),
    'match_votes',(select coalesce(jsonb_agg(to_jsonb(t)),'[]') from private.match_votes t),
    'match_picks',(select coalesce(jsonb_agg(to_jsonb(t)),'[]') from private.match_picks t),
    'player_goals',(select coalesce(jsonb_agg(to_jsonb(t)),'[]') from private.player_goals t)) $$;
drop trigger if exists demec_reset on public.matches;
drop function if exists private.tr_demec_reset();
drop function if exists public.demec_send(uuid,text,integer);
drop function if exists public.demec_list();
drop function if exists private.demec_json();
drop table if exists private.demec;
