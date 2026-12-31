-- Kulis · Demeç (31 Aralık 2026, Mihraç: "İkisi birlikte")
-- Kadro açıklanınca kadrodaki oyuncu uygulamanın sorusuna üç cevaptan birini verir (-1: Yorum Yok).
-- Soruların ve cevapların metni uygulamada (app.js KU_S); burada yalnız sorunun anahtarı ve cevabın sırası durur.
-- Demeç maç başlayana kadar değişir. Tutup tutmadığı maç verisinden uygulamada hesaplanır; puan, reyting ve sikke etkilenmez.
create table if not exists private.demec(
  match_id uuid not null references public.matches(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  team_id integer not null,
  soru text not null check (soru ~ '^[a-z0-9]{1,20}$'),
  cevap smallint not null check (cevap between -1 and 2),
  at timestamptz not null default now(),
  primary key (match_id, player_id));
create index if not exists demec_team_at on private.demec(team_id, at desc);
alter table private.demec enable row level security;
revoke all on private.demec from public, anon, authenticated;

-- herkes verilen demeçleri görür; "Yorum Yok" yalnız sahibine döner
create or replace function private.demec_json() returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('ok',true,'rows',coalesce((select jsonb_agg(jsonb_build_object('m',d.match_id,'p',d.player_id,'s',d.soru,'c',d.cevap) order by d.at)
    from (select x.* from private.demec x join public.matches m on m.id=x.match_id
           where x.team_id=private.cur_team() and not coalesce(m.archived,false) and (x.cevap>=0 or x.player_id=private.my_player())
           order by x.at desc limit 600) d),'[]'::jsonb))
$$;
revoke all on function private.demec_json() from public, anon, authenticated;

create or replace function public.demec_list() returns jsonb language plpgsql stable security definer set search_path to '' as $$
begin
  if auth.uid() is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  return private.demec_json();
end $$;
revoke all on function public.demec_list() from public, anon;
grant execute on function public.demec_list() to authenticated, service_role;

create or replace function public.demec_send(p_match uuid, p_soru text, p_cevap integer) returns jsonb language plpgsql security definer set search_path to '' as $$
declare m public.matches; pl uuid:=private.my_player();
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_soru is null or p_soru !~ '^[a-z0-9]{1,20}$' or p_cevap is null or p_cevap not between -1 and 2 then return jsonb_build_object('ok',false,'error','value'); end if;
  select * into m from public.matches where id=p_match and team_id=private.cur_team() for update;
  if not found then return jsonb_build_object('ok',false,'error','match'); end if;
  if m.state<>'takim' or coalesce(m.archived,false) or private.match_ts(m.date,m.time)<=now() then return jsonb_build_object('ok',false,'error','closed'); end if;
  if not (private.room_ids(m,'H') ? pl::text) then return jsonb_build_object('ok',false,'error','kadro'); end if;
  insert into private.demec(match_id,player_id,team_id,soru,cevap) values(m.id,pl,m.team_id,p_soru,p_cevap)
    on conflict (match_id,player_id) do update set soru=excluded.soru, cevap=excluded.cevap, at=now();
  return private.demec_json();
end $$;
revoke all on function public.demec_send(uuid,text,integer) from public, anon;
grant execute on function public.demec_send(uuid,text,integer) to authenticated, service_role;

-- kadro bozulursa hepsi, bir oyuncu kadrodan çıkarsa onunki silinir (bildirim gitmez)
create or replace function private.tr_demec_reset() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if new.state='kayit' then delete from private.demec where match_id=new.id;
  elsif new.state='takim' then delete from private.demec d where d.match_id=new.id and not (private.room_ids(new,'H') ? d.player_id::text); end if;
  return new;
end $$;
revoke all on function private.tr_demec_reset() from public, anon, authenticated;
drop trigger if exists demec_reset on public.matches;
create trigger demec_reset after update of state, team_a, team_b on public.matches for each row
  when (old.state is distinct from new.state or old.team_a is distinct from new.team_a or old.team_b is distinct from new.team_b)
  execute function private.tr_demec_reset();

-- haftalık yedeğe demeçler de girer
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
    'player_goals',(select coalesce(jsonb_agg(to_jsonb(t)),'[]') from private.player_goals t),
    'demec',(select coalesce(jsonb_agg(to_jsonb(t)),'[]') from private.demec t)) $$;
