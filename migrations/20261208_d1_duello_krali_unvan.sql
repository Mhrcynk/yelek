-- D1 · Düello kralı yalnız unvan (8 Aralık 2026)
-- CANLIYA UYGULANDI: 8 Aralık 2026 ~03.15 (apply_migration "d1_duello_krali_unvan"). Düzeltme bildirimi aynı anda gönderildi.
-- 1) Kral kaptan yapılmaz: tetikleyici ve kralın rakip kaptan seçme işlevi kalkar.
-- 2) Kral hesabı: saha verisi girildiği halde sonuçlanmayan düello sayılmaz;
--    bekleyen düello varken lider kesinleşmişse kral ilan edilir;
--    zirvede tam eşitlikte (galibiyet, yenilgi, düello sayısı) en çok 3 ortak kral.
-- 3) Bildirim metninde kaptanlık sözü yok. p_quiet ile bildirimsiz yazılabilir.
-- 4) Kralı olmayan eski maçlar bildirimsiz yeniden hesaplanır (30 Kasım).
-- duels ve duel_kings kayıtları silinmez; pick / pick_match sütunları yalnız kullanılmaz.

drop trigger if exists duel_king_cap on public.matches;
drop function if exists private.tr_duel_king_cap();
drop function if exists public.duel_king_pick(uuid, uuid);

alter table private.duel_kings add column if not exists players uuid[];
update private.duel_kings set players = array[player] where player is not null and players is null;

drop function if exists private.duel_king_set(public.matches);

create or replace function private.duel_king_set(m public.matches, p_quiet boolean default false)
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  d private.duels; w text; T jsonb := '{}'::jsonb; pend jsonb := '{}'::jsonb;
  n int := 0; np int := 0; trk boolean; top jsonb; ks uuid[]; old private.duel_kings;
  t0 jsonb; lw int; ll int; ln int; lp int; xw int; xl int; xn int; e record; ok boolean;
  nm text; us uuid[]; oldks uuid[];
begin
  if m.state <> 'bitti' or m.score_a is null or m.score_b is null then return; end if;
  -- saha verisi girilmiş mi (en az bir oyuncu)
  trk := m.track is not null and jsonb_typeof(m.track) = 'object' and m.track <> '{}'::jsonb;

  for d in select * from private.duels where match_id = m.id and status = 'kabul'
      and (coalesce(m.team_a,'[]'::jsonb)||coalesce(m.team_b,'[]'::jsonb)) ? a::text
      and (coalesce(m.team_a,'[]'::jsonb)||coalesce(m.team_b,'[]'::jsonb)) ? b::text loop
    w := private.duel_win(d, m);
    if w is null then
      -- saha verisi girildi ama bu düellonun verisi yok (yedek vb.): sonuçsuz, sayılmaz
      if trk then continue; end if;
      np := np + 1;
      pend := jsonb_set(pend, array[d.a::text], to_jsonb(coalesce((pend->>(d.a::text))::int,0)+1));
      pend := jsonb_set(pend, array[d.b::text], to_jsonb(coalesce((pend->>(d.b::text))::int,0)+1));
      continue;
    end if;
    n := n + 1;
    T := jsonb_set(T, array[d.a::text], jsonb_build_object('w',coalesce((T->(d.a::text)->>'w')::int,0)+(w='a')::int,'l',coalesce((T->(d.a::text)->>'l')::int,0)+(w='b')::int,'n',coalesce((T->(d.a::text)->>'n')::int,0)+1));
    T := jsonb_set(T, array[d.b::text], jsonb_build_object('w',coalesce((T->(d.b::text)->>'w')::int,0)+(w='b')::int,'l',coalesce((T->(d.b::text)->>'l')::int,0)+(w='a')::int,'n',coalesce((T->(d.b::text)->>'n')::int,0)+1));
  end loop;

  if n = 0 then
    if np = 0 then delete from private.duel_kings where match_id = m.id; end if;
    return;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('p',e2.key,'w',(e2.value->>'w')::int,'l',(e2.value->>'l')::int,'n',(e2.value->>'n')::int)
    order by (e2.value->>'w')::int desc, (e2.value->>'l')::int asc, (e2.value->>'n')::int desc, e2.key), '[]'::jsonb)
    into top from jsonb_each(T) e2;

  t0 := top->0; lw := (t0->>'w')::int; ll := (t0->>'l')::int; ln := (t0->>'n')::int;
  ks := null;
  if lw > 0 then
    if np = 0 then
      -- bütün düellolar belli: zirvedeki tam eşitler ortak kral (en çok 3)
      select array_agg((x->>'p')::uuid order by ord) into ks
        from jsonb_array_elements(top) with ordinality as a(x, ord)
        where (x->>'w')::int = lw and (x->>'l')::int = ll and (x->>'n')::int = ln;
      if array_length(ks,1) > 3 then ks := null; end if;
    else
      -- bekleyen var: lider, bekleyenlerin hepsi aleyhine sonuçlansa bile tek başına öndeyse kral
      lp := coalesce((pend->>(t0->>'p'))::int, 0);
      ok := true;
      for e in select k as p from (select jsonb_object_keys(T) k union select jsonb_object_keys(pend)) z where k <> t0->>'p' loop
        xw := coalesce((T->(e.p)->>'w')::int,0) + coalesce((pend->>(e.p))::int,0);
        xl := coalesce((T->(e.p)->>'l')::int,0);
        xn := coalesce((T->(e.p)->>'n')::int,0) + coalesce((pend->>(e.p))::int,0);
        if not (lw > xw or (lw = xw and (ll+lp) < xl) or (lw = xw and (ll+lp) = xl and (ln+lp) > xn)) then ok := false; exit; end if;
      end loop;
      if not ok then return; end if; -- kral henüz belli değil
      ks := array[(t0->>'p')::uuid];
    end if;
  end if;

  select * into old from private.duel_kings where match_id = m.id;
  oldks := coalesce(old.players, case when old.player is not null then array[old.player] end);

  insert into private.duel_kings(match_id, team_id, player, players, top)
    values (m.id, m.team_id, ks[1], ks, top)
  on conflict (match_id) do update set top = excluded.top, player = excluded.player, players = excluded.players,
    notified_at = case when private.duel_kings.players is not distinct from excluded.players then private.duel_kings.notified_at end;

  if ks is not null and (old.match_id is null or oldks is distinct from ks or old.notified_at is null) then
    if not p_quiet then
      begin
        select string_agg(coalesce(nullif(trim(pl.name),''),'Biri'), ' ve ' order by u.ord) into nm
          from unnest(ks) with ordinality u(id, ord) join public.players pl on pl.id = u.id;
        select array_agg(mb.user_id) into us from private.members mb where mb.team_id = m.team_id and mb.status = 'onayli';
        if us is not null then
          perform private.push_send(us,
            case when array_length(ks,1) > 1 then '👑 Haftanın düello kralları: ' else '👑 Haftanın düello kralı: ' end || nm,
            case when array_length(ks,1) > 1 then 'Zirvede eşitlik: ' else '' end || lw || ' kazandı · ' || ll || ' kaybetti. Düello Kralı rozeti ' || case when array_length(ks,1) > 1 then 'onların.' else 'onun.' end,
            private.team_url(m.team_id,'#mac'), 'duellokral-' || m.id);
        end if;
      exception when others then null; end;
    end if;
    update private.duel_kings set notified_at = now() where match_id = m.id;
  end if;
end $function$;

create or replace function private.duel_json()
 returns jsonb
 language sql
 stable security definer
 set search_path to ''
as $function$
  select jsonb_build_object('ok',true,'rows',coalesce((select jsonb_agg(jsonb_build_object('id',d.id,'m',d.match_id,'a',d.a,'b',d.b,'k',d.kind,
      's',case when d.status='bekliyor' and d.expires_at<=now() then 'iptal' else d.status end,
      'e',case when d.status='bekliyor' then floor(extract(epoch from d.expires_at)*1000) end) order by d.id)
    from (select * from private.duels where team_id=private.cur_team() order by id desc limit 600) d),'[]'::jsonb),
    'kings',coalesce((select jsonb_agg(jsonb_build_object('m',k.match_id,'p',k.player,'ps',coalesce(to_jsonb(k.players),'[]'::jsonb),'top',k.top))
      from (select * from private.duel_kings where team_id=private.cur_team() order by decided_at desc limit 80) k),'[]'::jsonb))
$function$;

-- kralı olmayan eski maçlar: bildirimsiz yeniden hesap
do $$
declare mm public.matches;
begin
  for mm in select * from public.matches x where x.state = 'bitti'
      and exists (select 1 from private.duels d where d.match_id = x.id and d.status = 'kabul')
      and not exists (select 1 from private.duel_kings k where k.match_id = x.id and k.player is not null) loop
    perform private.duel_king_set(mm, true);
  end loop;
end $$;
