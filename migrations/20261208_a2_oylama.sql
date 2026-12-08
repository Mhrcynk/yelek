-- A2 · Oylama, maç notu ve kart motoru (8 Aralık 2026, 12.25 kararları)
--  Ö3 A : 6 oydan az ise Maçın Adamı ve Fiyasko oylamadan çıkmaz.
--  Ö4 A : oy sayısı eşitse notu yüksek olan Maçın Adamı, notu düşük olan Fiyasko; not da eşitse çıkmaz.
--         Not, kapanışta uygulamanın gönderdiği "ödülsüz maç notu"dur (p_note); gelmezse kayıtlı maç notu kullanılır.
--  Ö9   : oylama yeniden açılınca oylamadan gelen Maçın Adamı ve Fiyasko silinir (yöneticinin elle seçtiği kalır).
--  Ö1   : elle verilen maç notu (notes.*.el) değişince o maçın ve sonraki maçların donmuş hesabı çözülür,
--         kart yeni notla yeniden hesaplanır. Otomatik not yazımı (yalnız n değişir) hesabı çözmez.
-- Bildirim göndermez. Tablo yapısı değişmez.

-- Ö3 + Ö4: oylamadan Maçın Adamı / Fiyasko seçimi
create or replace function private.vote_pick(p_match uuid, p_pl text[], p_fiy boolean, p_nt jsonb)
returns table(pid uuid, c int)
language sql stable
set search_path to ''
as $$
  with x as (
    select case when p_fiy then k.fiy else k.motm end as pid, count(*)::int as c
    from private.match_picks k where k.match_id = p_match
    group by 1),
  y as (
    select x.pid, x.c,
      case when jsonb_typeof(p_nt -> x.pid::text) = 'number' then round((p_nt ->> x.pid::text)::numeric, 1) end as nt
    from x where x.pid is not null and x.pid::text = any(p_pl)),
  o as (
    select y.*, row_number() over (order by y.c desc,
      case when p_fiy then y.nt end asc nulls last,
      case when not p_fiy then y.nt end desc nulls last, y.pid) as rn
    from y)
  select o.pid, o.c from o
  where o.rn = 1
    and not exists (select 1 from o o2 where o2.rn > 1 and o2.c = o.c and o2.nt is not distinct from o.nt);
$$;
revoke all on function private.vote_pick(uuid, text[], boolean, jsonb) from public, anon, authenticated;

-- imza değişiyor (p_note eklendi): eski sürüm kaldırılır ki aynı adla iki işlev kalmasın
drop function if exists public.admin_vote_close(text, uuid, jsonb, jsonb);
create or replace function public.admin_vote_close(p_pin text, p_match uuid, p_perf jsonb, p_sum jsonb, p_note jsonb default null)
returns jsonb
language plpgsql security definer
set search_path to ''
as $function$
declare m public.matches; pl text[]; st jsonb; k text; n int; mo uuid; mon int; fy uuid; fyn int; ex jsonb; nt jsonb;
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
  -- eşitlik için not: uygulamanın gönderdiği, yoksa kayıtlı maç notu
  nt := p_note;
  if nt is null and jsonb_typeof(m.notes) = 'object' then
    select jsonb_object_agg(e.key, e.value->'n') into nt from jsonb_each(m.notes) e where jsonb_typeof(e.value) = 'object';
  end if;
  nt := coalesce(nt, '{}'::jsonb);
  -- Ö3 A: 6 oydan az ise oylamadan Maçın Adamı ve Fiyasko çıkmaz
  if n >= 6 then
    select x.pid, x.c into mo, mon from private.vote_pick(p_match, pl, false, nt) x;
    select x.pid, x.c into fy, fyn from private.vote_pick(p_match, pl, true, nt) x;
  end if;
  ex := jsonb_build_object('_n', n);
  if mo is not null then ex := ex || jsonb_build_object('_motm', mo, '_motmN', mon); end if;
  if fy is not null then ex := ex || jsonb_build_object('_fiy', fy, '_fiyN', fyn); end if;
  update public.matches set stats = st, vsum = coalesce(p_sum,'{}'::jsonb) || ex, vote_closed_at = now(),
    motm = case when state = 'bitti' then coalesce(mo, motm) else motm end,
    fiy_id = case when state = 'bitti' then coalesce(fy, fiy_id) else fiy_id end where id = p_match;
  return jsonb_build_object('ok', true, 'n', n, 'motm', mo, 'fiy', fy);
end $function$;
revoke all on function public.admin_vote_close(text, uuid, jsonb, jsonb, jsonb) from public, anon;
grant execute on function public.admin_vote_close(text, uuid, jsonb, jsonb, jsonb) to authenticated, service_role;

-- Ö9: yeniden açılınca oylamadan gelen Maçın Adamı / Fiyasko silinir
create or replace function public.admin_vote_reopen(p_pin text, p_match uuid)
returns jsonb
language plpgsql security definer
set search_path to ''
as $function$
begin
  if not private.pin_ok(p_pin) then return private.deny(); end if;
  update public.matches set vote_closed_at = null, vsum = null,
    motm = case when vsum ? '_motm' and motm::text = vsum->>'_motm' then null else motm end,
    fiy_id = case when vsum ? '_fiy' and fiy_id::text = vsum->>'_fiy' then null else fiy_id end
  where id = p_match and team_id = private.cur_team() and vote_on;
  return jsonb_build_object('ok', found);
end $function$;

-- Ö1: elle not değişince donmuş hesap çözülür
create or replace function private.notes_el(x jsonb)
returns jsonb
language sql immutable
set search_path to ''
as $$
  select case when jsonb_typeof(x) = 'object' then
    (select jsonb_object_agg(e.key, e.value->'el') from jsonb_each(x) e
      where jsonb_typeof(e.value) = 'object' and e.value ? 'el' and e.value->'el' <> 'null'::jsonb) end
$$;
revoke all on function private.notes_el(jsonb) from public, anon, authenticated;

create or replace function private.tr_calc_thaw()
returns trigger
language plpgsql security definer
set search_path to ''
as $function$
declare o jsonb; n jsonb; skip text[] := array['calc','notes','rsvp','rsvp_at','late','preds','name_a','name_b','tac_a','tac_b','cap_a','cap_b','created_at']; d date; t int;
begin
  if tg_op = 'UPDATE' then
    if new.calc is distinct from old.calc then return null; end if;
    if old.state <> 'bitti' and new.state <> 'bitti' then return null; end if;
    o := to_jsonb(old); n := to_jsonb(new);
    if not exists(select 1 from jsonb_object_keys(n) k where not (k = any(skip)) and n->k is distinct from o->k)
       and private.notes_el(old.notes) is not distinct from private.notes_el(new.notes) then return null; end if;
    d := least(old.date, new.date); t := new.team_id;
  elsif tg_op = 'INSERT' then
    if new.state <> 'bitti' then return null; end if; d := new.date; t := new.team_id;
  else
    if old.state <> 'bitti' then return null; end if; d := old.date; t := old.team_id;
  end if;
  update public.matches set calc = null where team_id = t and calc is not null and date >= d;
  return null;
end $function$;
