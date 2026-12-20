-- 20 Aralık · Oylama herkes oyunu kullanınca kendiliğinden kapanır (Mihraç'ın kararı).
-- Kural: maçta oynayan bütün kayıtlı oyuncular (misafirler hariç) oy verdiyse ve Maçın adamı, Fiyasko ve
-- (oy alan varsa) Haftanın golü tek kişide netleşiyorsa, son oy kaydedildiği anda oylama kapanır.
-- Eşitlik varsa kapanmaz; yönetici "Oylamayı kapat" ile kapatır (orada notlar eşitliği bozar).
-- Kapanış hesabı uygulamadaki voteClose ile aynı: puan = (3·çok iyi + 2·iyi + orta) / oy, sıralama puan, çok iyi, az kötü;
-- kotalar 14 kişide 3-4-4-3 (perfQuota), eşit olanlar aynı gruba girer. Güncelleme admin_vote_close ile birebir aynı.
-- Geri alma: 20261220_oylama_otomatik_kapanis_geri.sql

create or replace function private.vote_autoclose(p_match uuid)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
declare m public.matches; pl text[]; el text[]; n int; sm jsonb; pf jsonb := '{}'::jsonb; st jsonb; k text;
  mo uuid; mon int; fy uuid; fyn int; go uuid; gon int; ex jsonb;
  qa int[]; b int[] := array[3,4,4,3]; t int := 14; r int; ord int[] := array[2,3,1,4]; i int;
  g int := 0; used int := 0; rec record; prev record; ilk boolean := true; tie boolean; L int;
begin
  select * into m from public.matches where id = p_match;
  if not found or not private.vote_is_open(m) then return false; end if;
  pl := private.match_pl(m);
  el := array(select x from unnest(pl) x join public.players p on p.id::text = x where not coalesce(p.guest,false));
  if cardinality(el) = 0 then return false; end if;
  -- herkes oy verdi mi
  if exists (select 1 from unnest(el) e where not exists (select 1 from private.match_votes v where v.match_id = p_match and v.voter::text = e)) then return false; end if;
  n := (select count(distinct voter) from private.match_votes where match_id = p_match);
  st := coalesce(m.stats, '{}'::jsonb);
  if n >= 6 then
    select x.pid, x.c into mo, mon from private.vote_pick(p_match, pl, false, '{}'::jsonb) x;
    select x.pid, x.c into fy, fyn from private.vote_pick(p_match, pl, true, '{}'::jsonb) x;
    -- eşitlik: ödül çıkmıyorsa yöneticiye bırak
    if mo is null and exists (select 1 from private.match_picks where match_id = p_match and motm is not null) then return false; end if;
    if fy is null and exists (select 1 from private.match_picks where match_id = p_match and fiy is not null) then return false; end if;
    select x.pid, x.c into go, gon from private.vote_pick_gol(p_match, pl, st, '{}'::jsonb) x;
    if go is null and exists (select 1 from private.match_picks k2 where k2.match_id = p_match and k2.gol is not null
        and coalesce((st -> k2.gol::text ->> 'g')::int, 0) > 0 and k2.gol::text = any(pl)) then return false; end if;
  end if;
  -- oy dağılımı (p_sum): her oyuncu için [çok iyi, iyi, orta, kötü]
  select coalesce(jsonb_object_agg(x, jsonb_build_array(
      (select count(*) from private.match_votes v where v.match_id = p_match and v.target::text = x and v.v = 1),
      (select count(*) from private.match_votes v where v.match_id = p_match and v.target::text = x and v.v = 2),
      (select count(*) from private.match_votes v where v.match_id = p_match and v.target::text = x and v.v = 3),
      (select count(*) from private.match_votes v where v.match_id = p_match and v.target::text = x and v.v = 4))), '{}'::jsonb)
    into sm from unnest(pl) x;
  -- değerlendirme grupları (6 oydan azsa verilmez)
  if n >= 6 then
    L := (select count(*) from jsonb_each(sm) e where (e.value->>0)::int + (e.value->>1)::int + (e.value->>2)::int + (e.value->>3)::int > 0);
    qa := array[floor(b[1]*L/t)::int, floor(b[2]*L/t)::int, floor(b[3]*L/t)::int, floor(b[4]*L/t)::int];
    r := L - (qa[1]+qa[2]+qa[3]+qa[4]);
    foreach i in array ord loop exit when r <= 0; qa[i] := qa[i] + 1; r := r - 1; end loop;
    for rec in
      select e.key pid, (e.value->>0)::int c1, (e.value->>3)::int c4,
        ((e.value->>0)::int*3 + (e.value->>1)::int*2 + (e.value->>2)::int)::numeric
          / ((e.value->>0)::int + (e.value->>1)::int + (e.value->>2)::int + (e.value->>3)::int) sc
      from jsonb_each(sm) e
      where (e.value->>0)::int + (e.value->>1)::int + (e.value->>2)::int + (e.value->>3)::int > 0
      order by 4 desc, 2 desc, 3 asc
    loop
      if ilk then tie := false; else tie := rec.sc = prev.sc and rec.c1 = prev.c1 and rec.c4 = prev.c4; end if;
      if not tie then while g < 3 and used >= qa[g+1] loop g := g + 1; used := 0; end loop; end if;
      pf := pf || jsonb_build_object(rec.pid, g + 1); used := used + 1; prev := rec; ilk := false;
    end loop;
  end if;
  foreach k in array pl loop
    st := jsonb_set(st, array[k], (coalesce(st->k, '{}'::jsonb) - 'k') ||
      case when pf ? k then jsonb_build_object('k', (pf->>k)::int) else '{}'::jsonb end);
  end loop;
  ex := jsonb_build_object('_n', n);
  if mo is not null then ex := ex || jsonb_build_object('_motm', mo, '_motmN', mon); end if;
  if fy is not null then ex := ex || jsonb_build_object('_fiy', fy, '_fiyN', fyn); end if;
  if go is not null then ex := ex || jsonb_build_object('_gol', go, '_golN', gon); end if;
  update public.matches set stats = st, vsum = sm || ex, vote_closed_at = now(),
    motm = case when state = 'bitti' then coalesce(mo, motm) else motm end,
    fiy_id = case when state = 'bitti' then coalesce(fy, fiy_id) else fiy_id end,
    gol_id = case when state = 'bitti' then coalesce(go, gol_id) else gol_id end where id = p_match;
  return true;
end $function$;
revoke all on function private.vote_autoclose(uuid) from public, anon, authenticated;

-- vote_submit: kayıttan sonra kapanışı dener; kapanış hata verirse oy yine kaydedilir
create or replace function public.vote_submit(p_match uuid, p_voter uuid, p_votes jsonb, p_motm uuid default null, p_fiy uuid default null, p_gol uuid default null)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare m public.matches; pl text[]; k text; v jsonb; n1 int := 0; n4 int := 0; cnt int := 0; kp boolean := false;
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
  begin kp := private.vote_autoclose(p_match); exception when others then kp := false; end;
  return jsonb_build_object('ok', true, 'closed', kp);
end $function$;
