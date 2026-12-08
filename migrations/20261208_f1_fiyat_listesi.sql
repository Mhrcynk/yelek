-- F1 · Fantezi fiyat listesi ve sunucu denetimi (8 Aralık 2026, rapor-1-butce.md Ö1 A1 + Ö2)
-- 1) private.fantasy_prices: maç başına oyuncu fiyatları ve bütçe. Yönetici kadroyu açıklayınca
--    (ve her değiştirişinde) admin_publish_lineup aynı işlemde yazar; o an donar.
-- 2) public.admin_fantasy_prices: liste yoksa yazar (yayından önce açıklanmış 14 Aralık kadrosu için;
--    yöneticinin uygulaması açılınca kendiliğinden çağırır). Liste varsa dokunmaz.
-- 3) fantasy_save fiyatı ve bütçeyi yalnız listeden alır (p_prices / p_budget yok sayılır, imza aynı kalır).
--    Ek denetimler: yalnız iç maç, yalnız dizilişteki oyuncu, sıraya göre mevki yeri, kaleci şartı.
-- 4) fantasy_json açık maçların listesini 'price' alanında döner (herkes aynı fiyatı görür).
-- Mevcut private.fantasy kayıtları değiştirilmez. 23 kaydın hepsi yeni denetimden geçiyor (8 Aralık 03.00 kontrolü).
-- admin_publish_lineup'ın geri kalanı aynen korunur; fiyat listesi hatalıysa kadro yine kaydedilir (liste yazılmaz).

-- ---------- 1 · tablo ----------
create table if not exists private.fantasy_prices(
  match_id uuid primary key references public.matches(id) on delete cascade,
  team_id integer not null,
  prices jsonb not null,
  budget numeric not null check (budget>0),
  updated_at timestamptz not null default now()
);
alter table private.fantasy_prices enable row level security;
revoke all on private.fantasy_prices from public, anon, authenticated;

-- ---------- 2 · yardımcılar ----------
-- maçta sahaya çıkanlar (uygulamadaki plOf ile aynı): dizilişte olup takımda olanlar; diziliş boşsa takım
create or replace function private.fz_side(m public.matches, sd text)
 returns text[]
 language sql
 immutable
 set search_path to ''
as $function$
  with t as (select case when sd='A' then coalesce(m.team_a,'[]'::jsonb) else coalesce(m.team_b,'[]'::jsonb) end tm,
                    case when sd='A' then coalesce(m.lineup_a,'[]'::jsonb) else coalesce(m.lineup_b,'[]'::jsonb) end ln),
  l as (select array_agg(x.v order by x.i) a from t, jsonb_array_elements_text(t.ln) with ordinality x(v,i) where t.tm ? x.v)
  select case when coalesce(array_length(l.a,1),0)>0 then l.a
              else (select coalesce(array_agg(x.v order by x.i),'{}') from t, jsonb_array_elements_text(t.tm) with ordinality x(v,i)) end
  from l
$function$;

create or replace function private.fz_pool(m public.matches)
 returns text[]
 language sql
 stable
 set search_path to ''
as $function$
  select coalesce(array_agg(v),'{}') from unnest(private.fz_side(m,'A')||private.fz_side(m,'B')) v
  where not exists(select 1 from public.players p where p.id::text=v and coalesce(p.guest,false))
$function$;

-- mevki grubu (uygulamadaki EPOS ve POS)
create or replace function private.fz_grp(c text)
 returns text
 language sql
 immutable
 set search_path to ''
as $function$
  select case when c in ('KL','Kaleci') then 'KL' when c in ('STP','SĞB','SLB','Defans') then 'DF'
              when c in ('DOS','MO','MOO','SĞO','SLO','Orta saha') then 'OS' when c in ('SĞK','SLK','SNT','Forvet') then 'FV' end
$function$;

-- oyuncunun yerleri (uygulamadaki fzRoles): maçın kalecisi yalnız KL; diğerleri maçtaki mevki, kart mevkisi, alternatif mevki
create or replace function private.fz_roles(m public.matches, pid text)
 returns text[]
 language plpgsql
 stable
 set search_path to ''
as $function$
declare sd text; ln jsonb; ps jsonb; i int; r text; p public.players;
begin
  if m.lineup_a->>0=pid or m.lineup_b->>0=pid then return array['KL']; end if;
  sd:=case when coalesce(m.team_a,'[]'::jsonb) ? pid then 'A' when coalesce(m.team_b,'[]'::jsonb) ? pid then 'B' end;
  select * into p from public.players where id::text=pid;
  if sd is not null then
    ln:=case when sd='A' then coalesce(m.lineup_a,'[]'::jsonb) else coalesce(m.lineup_b,'[]'::jsonb) end;
    ps:=case when sd='A' then m.pos_a else m.pos_b end;
    select x.i-1 into i from jsonb_array_elements_text(ln) with ordinality x(v,i) where x.v=pid limit 1;
    if i>0 and jsonb_typeof(ps)='array' and jsonb_array_length(ps)=7 then r:=ps->i->>2; end if;
  end if;
  if r is null then r:=coalesce(private.fz_grp(p.epos),private.fz_grp(p.pos),'OS'); if r='KL' then r:='DF'; end if; end if;
  return array(select distinct v from unnest(array[r,private.fz_grp(p.epos),private.fz_grp(p.alt_pos)]) v where v is not null and v<>'KL');
end $function$;

-- gelen fiyat listesini denetle: {p:{oyuncu:fiyat}, b:bütçe}; yalnız sahaya çıkanlar, 0 < fiyat < 1000
create or replace function private.fz_list_ok(m public.matches, fz jsonb)
 returns boolean
 language sql
 stable
 set search_path to ''
as $function$
  select jsonb_typeof(fz)='object' and jsonb_typeof(fz->'p')='object' and jsonb_typeof(fz->'b')='number'
    and (fz->>'b')::numeric>0 and (fz->>'b')::numeric<5000
    and (select count(*) from jsonb_each(fz->'p'))>0
    and not exists(select 1 from jsonb_each(fz->'p') e where jsonb_typeof(e.value)<>'number' or (e.value#>>'{}')::numeric<=0 or (e.value#>>'{}')::numeric>=1000)
    and not exists(select 1 from jsonb_object_keys(fz->'p') k where not (k = any(private.fz_pool(m))))
$function$;

create or replace function private.fz_list_put(m public.matches, fz jsonb)
 returns boolean
 language plpgsql
 security definer
 set search_path to ''
as $function$
begin
  if m.kind='dis' or m.state<>'takim' or not private.fz_list_ok(m,fz) then return false; end if;
  insert into private.fantasy_prices(match_id,team_id,prices,budget) values(m.id,m.team_id,fz->'p',(fz->>'b')::numeric)
    on conflict (match_id) do update set prices=excluded.prices,budget=excluded.budget,updated_at=now();
  return true;
end $function$;

-- ---------- 3 · kadro açıklama: liste aynı işlemde ----------
create or replace function public.admin_publish_lineup(p_pin text, p_id uuid, p_data jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare m public.matches; ta jsonb; tb jsonb; ca uuid; cb uuid; fz boolean;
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

  -- F1: Fantezi fiyat listesi (p_data->'fz') aynı işlemde yazılır ve donar. Hatalıysa kadro yine kaydedilir.
  fz := false;
  if p_data ? 'fz' then fz := private.fz_list_put(m, p_data->'fz'); end if;

  return jsonb_build_object('ok', true, 'cap_a', ca, 'cap_b', cb, 'fz', fz);
end $function$;

-- ---------- 4 · eksik liste (yayından önce açıklanmış kadro) ----------
create or replace function public.admin_fantasy_prices(p_pin text, p_match uuid, p_fz jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare m public.matches;
begin
  if not private.pin_ok(p_pin) then return private.deny(); end if;
  select * into m from public.matches where id=p_match and team_id=private.cur_team() for update;
  if not found then return jsonb_build_object('ok',false,'error','match'); end if;
  if exists(select 1 from private.fantasy_prices where match_id=m.id) then return jsonb_build_object('ok',true,'set',false); end if;
  if private.match_ts(m.date,m.time)<=now() then return jsonb_build_object('ok',false,'error','closed'); end if;
  if not private.fz_list_put(m,p_fz) then return jsonb_build_object('ok',false,'error','value'); end if;
  return jsonb_build_object('ok',true,'set',true);
end $function$;
revoke all on function public.admin_fantasy_prices(text,uuid,jsonb) from public, anon;
grant execute on function public.admin_fantasy_prices(text,uuid,jsonb) to authenticated;

-- ---------- 5 · listeyi uygulamaya ver ----------
create or replace function private.fantasy_json()
 returns jsonb
 language sql
 stable security definer
 set search_path to ''
as $function$
  select jsonb_build_object('ok',true,
    'rows',coalesce((select jsonb_agg(jsonb_build_object('m',f.match_id,'p',f.player_id,'picks',to_jsonb(f.picks),'cap',f.cap,'prices',to_jsonb(f.prices),'budget',f.budget) order by f.match_id)
      from private.fantasy f join public.matches m on m.id=f.match_id
      where f.team_id=private.cur_team() and (f.player_id=private.my_player() or private.match_ts(m.date,m.time)<=now())),'[]'::jsonb),
    'n',coalesce((select jsonb_object_agg(x.match_id,x.c) from (select f.match_id,count(*) c from private.fantasy f where f.team_id=private.cur_team() group by f.match_id) x),'{}'::jsonb),
    'who',coalesce((select jsonb_object_agg(x.match_id,x.ps) from (select f.match_id,jsonb_agg(f.player_id order by f.created_at) ps from private.fantasy f where f.team_id=private.cur_team() group by f.match_id) x),'{}'::jsonb),
    -- F1: açık maçların fiyat listesi
    'price',coalesce((select jsonb_object_agg(fp.match_id,jsonb_build_object('p',fp.prices,'b',fp.budget))
      from private.fantasy_prices fp join public.matches m on m.id=fp.match_id
      where fp.team_id=private.cur_team() and m.state='takim'),'{}'::jsonb),
    -- turnuva: kura sırası ve başlangıç maçı
    'cup',(select jsonb_build_object('id',c.id,'title',c.title,'draw',to_jsonb(c.draw),'start',c.start_match) from private.fantasy_cup c where c.team_id=private.cur_team() order by c.id desc limit 1))
$function$;

-- ---------- 6 · kayıt ----------
create or replace function public.fantasy_save(p_match uuid, p_picks uuid[], p_cap uuid, p_prices numeric[], p_budget numeric)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare m public.matches; pl uuid:=private.my_player(); pool text[]; gks text[]; ng int; na int; nb int; x uuid; k int;
  n int:=coalesce(array_length(p_picks,1),0); fp private.fantasy_prices; pr numeric[]:='{}'; pv numeric;
  yer text[]:=array['KL','DF','OS','FV','SB'];
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  select * into m from public.matches where id=p_match and team_id=private.cur_team();
  if not found or m.kind='dis' then return jsonb_build_object('ok',false,'error','match'); end if;
  if m.state<>'takim' or coalesce(m.archived,false) or private.match_ts(m.date,m.time)<=now() then return jsonb_build_object('ok',false,'error','closed'); end if;
  if p_picks is null or n not in (4,5) or (select count(distinct v) from unnest(p_picks) v)<>n then return jsonb_build_object('ok',false,'error','sayi'); end if;
  if p_cap is null or not (p_cap = any(p_picks)) then return jsonb_build_object('ok',false,'error','kaptan'); end if;
  -- yalnız sahaya çıkanlar (misafir değil)
  pool:=private.fz_pool(m);
  foreach x in array p_picks loop
    if not (x::text = any(pool)) then return jsonb_build_object('ok',false,'error','kadro'); end if;
  end loop;
  select count(*) into na from unnest(p_picks) v where coalesce(m.team_a,'[]'::jsonb) ? v::text;
  select count(*) into nb from unnest(p_picks) v where coalesce(m.team_b,'[]'::jsonb) ? v::text;
  if na>3 or nb>3 then return jsonb_build_object('ok',false,'error','takim'); end if;
  -- kaleci şartı: dizilişte kaleci olmalı ve kadroda tam bir kaleci
  gks:=array_remove(array[m.lineup_a->>0, m.lineup_b->>0], null);
  if coalesce(array_length(gks,1),0)=0 then return jsonb_build_object('ok',false,'error','kaleci'); end if;
  select count(*) into ng from unnest(p_picks) v where v::text = any(gks);
  if ng<>1 then return jsonb_build_object('ok',false,'error','kaleci'); end if;
  -- yer sırası: kaleci, defans, orta saha, forvet, serbest
  for k in 1..n loop
    if yer[k]='SB' then
      if p_picks[k]::text = any(gks) then return jsonb_build_object('ok',false,'error','yer'); end if;
    elsif not (yer[k] = any(private.fz_roles(m,p_picks[k]::text))) then return jsonb_build_object('ok',false,'error','yer'); end if;
  end loop;
  -- fiyat ve bütçe yalnız listeden
  select * into fp from private.fantasy_prices where match_id=m.id;
  if not found then return jsonb_build_object('ok',false,'error','fiyat'); end if;
  foreach x in array p_picks loop
    pv:=(fp.prices->>x::text)::numeric;
    if pv is null then return jsonb_build_object('ok',false,'error','fiyat'); end if;
    pr:=pr||pv;
  end loop;
  if (select sum(u) from unnest(pr) u)>fp.budget+0.001 then return jsonb_build_object('ok',false,'error','butce'); end if;
  insert into private.fantasy(team_id,match_id,player_id,picks,cap,prices,budget) values(m.team_id,m.id,pl,p_picks,p_cap,pr,fp.budget)
    on conflict (match_id,player_id) do update set picks=excluded.picks,cap=excluded.cap,prices=excluded.prices,budget=excluded.budget,updated_at=now();
  return private.fantasy_json();
end $function$;
