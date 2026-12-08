-- Tahmin T2 · 8 Aralık kararları (Ö4 A, Ö5, Ö6 A, Ö7 A, Ö8)
-- Temel: canlıdaki 20261208_t2_tahmin (t2_tahmin) sürümü. Sıra: T2 → T1 → T3.
-- Gerçek kupon, yorum, düello kaydı silinmez; bu dosya bildirim göndermez.
--
-- Ö4 A: yaşı boş oyuncuya Tahmin kapalı (yeni tahmin yok, Tahmin bildirimi yok); uygulamaya 'noage' bilgisi.
-- Ö5:   bet_kral son haftaların durumunu da döner (kral / sonuç bekleniyor / kimse artıda değil / tahmin yok).
-- Ö6 A: eşitlikte çok tutan, sonra az tahmin yapan; yine eşitse ortak kral (haftalık ve sezon).
-- Ö7 A: bakiye 100'ün altına düşüp açık tahmin kalmayınca hemen 100'e tamamlanır.
-- Ö8:   bet_place'teki kullanılmayan sınır hesabı ve bet_sum'daki eski prim hesabı silinir.

-- Ö6 A: ortak krallar (birinciyle tam eşit olan diğer oyuncular)
alter table private.bet_kral add column if not exists co uuid[] not null default '{}';
alter table private.bet_skral add column if not exists co uuid[] not null default '{}';

-- Ö4 A: Tahmin kimlere kapalı (18 yaş altı ya da yaşı boş)
create or replace function private.bet_off(pl uuid)
 returns boolean
 language sql
 stable security definer
 set search_path to ''
as $function$
  select coalesce((select p.birth_year is null or extract(year from (now() at time zone 'Europe/Istanbul'))::int - p.birth_year < 18
    from public.players p where p.id=pl), true) $function$;

create or replace function private.bet_users(t integer, except_pl uuid)
 returns uuid[]
 language sql
 stable security definer
 set search_path to ''
as $function$
  select array_agg(distinct m.user_id) from private.members m where m.team_id=t and m.status='onayli' and m.player_id is not null
    and m.player_id is distinct from except_pl and not private.bet_off(m.player_id) $function$;

create or replace function private.bet_adults(t integer)
 returns uuid[]
 language sql
 stable security definer
 set search_path to ''
as $function$
  select array_agg(distinct m.user_id) from private.members m where m.team_id=t and m.status='onayli' and m.user_id is not null
    and m.player_id is not null and not private.bet_off(m.player_id) $function$;

create or replace function public.my_membership()
 returns jsonb
 language sql
 stable security definer
 set search_path to ''
as $function$
  select coalesce((select jsonb_build_object('status',m.status,'role',m.role,'player_id',m.player_id,'claim',m.claim_player,'new_card',m.new_card,'minor',private.is_minor(m.player_id),
    'noage',m.player_id is not null and not private.is_minor(m.player_id) and private.bet_off(m.player_id),
    'blocks',coalesce((select jsonb_agg(b.player_id) from private.blocks b where b.user_id=m.user_id and b.team_id=m.team_id),'[]'::jsonb),
    'reports',case when m.role='yonetici' and m.status='onayli' then (select count(*) from private.reports r where r.team_id=m.team_id and r.closed_at is null) else 0 end)
    from private.members m where m.user_id=auth.uid() and m.team_id=private.cur_team()), jsonb_build_object('status','yok')) $function$;

-- Ö4 A + Ö8: yaşı boşsa 'noage'; kullanılmayan "bakiyenin yarısı" sınırı silindi
create or replace function public.bet_place(p_match uuid, p_legs jsonb, p_stake integer)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare m public.matches; pl uuid; mk jsonb; pm jsonb; lg jsonb; e jsonb; o jsonb; k text; s text; p numeric; od numeric:=1; L jsonb:='[]'::jsonb; grps text[]:='{}'; g text; sm jsonb; bal int; cid uuid; nm text;
begin
  pl:=private.my_player();
  if auth.uid() is null or pl is null then return jsonb_build_object('ok',false,'error','auth'); end if;
  -- Tahmin 18 yaş altına ve yaşı girilmemiş oyuncuya kapalı
  if private.is_minor(pl) then return jsonb_build_object('ok',false,'error','age'); end if;
  if private.bet_off(pl) then return jsonb_build_object('ok',false,'error','noage'); end if;
  if jsonb_typeof(p_legs)<>'array' or jsonb_array_length(p_legs) not between 1 and 4 then return jsonb_build_object('ok',false,'error','legs'); end if;
  select * into m from public.matches where id=p_match and team_id=private.cur_team() for update;
  if not found or coalesce(m.kind,'ic')='dis' or m.state<>'takim' or coalesce(m.archived,false) or now()>=private.match_ts(m.date,m.time)-interval '1 hour' then
    return jsonb_build_object('ok',false,'error','closed'); end if;
  mk:=private.bet_markets(m); pm:=private.bet_pmarkets(m);
  for lg in select * from jsonb_array_elements(p_legs) loop
    k:=lg->>'k'; s:=coalesce(lg->>'s','e'); p:=null;
    g:=private.bet_grp(k); if g=any(grps) then return jsonb_build_object('ok',false,'error','grp'); end if; grps:=grps||g;
    if position(':' in k)>0 then
      if split_part(k,':',2)=pl::text then return jsonb_build_object('ok',false,'error','own'); end if;
      select x into e from jsonb_array_elements(pm) x where x->>'p'=split_part(k,':',2);
      select x into o from jsonb_array_elements(coalesce(e->'o','[]'::jsonb)) x where x->>'k'=k;
      if o is null then return jsonb_build_object('ok',false,'error','market'); end if;
      select coalesce(nullif(trim(name),''),'Oyuncu') into nm from public.players where id::text=split_part(k,':',2);
      p:=(o->>'p')::numeric; L:=L||jsonb_build_object('k',k,'s','e','l',nm||' · '||(o->>'l'),'odd',private.bet_odd(p));
    elsif k='skor' then
      if s !~ '^[0-9]{1,2}-[0-9]{1,2}$' or split_part(s,'-',1)::int>20 or split_part(s,'-',2)::int>20 then return jsonb_build_object('ok',false,'error','market'); end if;
      s:=split_part(s,'-',1)::int||'-'||split_part(s,'-',2)::int;
      p:=(mk->'pa'->>(split_part(s,'-',1)::int))::numeric*(mk->'pb'->>(split_part(s,'-',2)::int))::numeric;
      L:=L||jsonb_build_object('k',k,'s',s,'l','Skor tahmini · '||replace(s,'-','–'),'odd',private.bet_odd_sk(p));
    else
      select x into e from jsonb_array_elements(mk->'m') x where x->>'k'=k;
      select x into o from jsonb_array_elements(coalesce(e->'o','[]'::jsonb)) x where x->>'s'=s;
      if o is null then return jsonb_build_object('ok',false,'error','market'); end if;
      p:=(o->>'p')::numeric; L:=L||jsonb_build_object('k',k,'s',s,'l',(e->>'t')||' · '||(o->>'l'),'odd',private.bet_odd(p));
    end if;
    od:=od*case when k='skor' then private.bet_odd_sk(p) else private.bet_odd(p) end;
  end loop;
  if 'skor'=any(grps) and exists(select 1 from unnest(grps) x where x<>'skor' and x not like 'p:%') then return jsonb_build_object('ok',false,'error','grp'); end if;
  od:=least(round(od,2),999);
  perform pg_advisory_xact_lock(hashtext('bet'||pl::text));
  sm:=private.bet_wsum(m.team_id,pl,private.bet_wk(m.date)); bal:=(sm->>'bal')::int;
  if p_stake is null or p_stake<10 then return jsonb_build_object('ok',false,'error','min'); end if;
  if p_stake>bal then return jsonb_build_object('ok',false,'error','bal'); end if;
  insert into private.coupons(team_id,user_id,player_id,match_id,stake,odds) values(m.team_id,auth.uid(),pl,m.id,p_stake,od) returning id into cid;
  insert into private.bets(coupon_id,team_id,match_id,market,sel,label,odds)
    select cid,m.team_id,m.id,x->>'k',x->>'s',x->>'l',(x->>'odd')::numeric from jsonb_array_elements(L) x;
  return jsonb_build_object('ok',true,'odd',od,'sum',private.bet_wsum(m.team_id,pl,private.bet_wk(m.date)));
end $function$;

-- Ö7 A: bakiye 100'ün altına düşüp açık tahmin kalmayınca hemen 100'e tamamlanır
-- (açık tahmin varken tamamlanmaz: hepsini oynayıp bedava 100 alınamasın)
create or replace function private.bet_wsum(t integer, pl uuid, wk date)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
declare m public.matches; bal int:=5000; oyn int:=0; oy int:=0; kurt int:=0; st int; py int; pw date;
  net int:=0; op int:=0; n int:=0; w int:=0; best int:=0;
begin
  select max(private.bet_wk(x.date)) into pw from public.matches x
    where x.team_id=t and x.date<wk and x.state='bitti' and coalesce(x.kind,'ic')<>'dis' and not coalesce(x.archived,false);
  if pw is not null then
    for m in select mm.* from public.matches mm where mm.team_id=t and mm.date>=pw and mm.date<pw+7
        and mm.state='bitti' and coalesce(mm.kind,'ic')<>'dis' and not coalesce(mm.archived,false) loop
      oyn:=oyn+private.bet_prim(m,pl);
      if exists(select 1 from private.match_votes v where v.match_id=m.id and v.voter=pl and not coalesce(v.by_admin,false)) then oy:=oy+200; end if;
    end loop;
    if oyn>1000 then oyn:=1000; end if; if oyn+oy>1000 then oy:=1000-oyn; end if;
    bal:=bal+oyn+oy;
  end if;
  for m in select mm.* from public.matches mm where mm.team_id=t and mm.date>=wk and mm.date<wk+7
      and mm.id in (select c.match_id from private.coupons c where c.team_id=t and c.player_id=pl)
    order by mm.date, mm.time loop
    if bal<100 then kurt:=kurt+(100-bal); bal:=100; end if;
    select coalesce(sum(stake),0), coalesce(sum(payout) filter (where status<>'acik'),0) into st, py
      from private.coupons where team_id=t and player_id=pl and match_id=m.id;
    bal:=bal-st+py;
  end loop;
  select coalesce(sum(c.stake) filter (where c.status='acik'),0), coalesce(sum(c.payout-c.stake) filter (where c.status in('kazandi','kaybetti')),0),
         count(*) filter (where c.status in('kazandi','kaybetti')), count(*) filter (where c.status='kazandi'), coalesce(max(c.payout-c.stake) filter (where c.status='kazandi'),0)
    into op, net, n, w, best from private.coupons c join public.matches mm on mm.id=c.match_id
    where c.team_id=t and c.player_id=pl and mm.date>=wk and mm.date<wk+7;
  if bal<100 and op=0 then kurt:=kurt+(100-bal); bal:=100; end if;
  return jsonb_build_object('wk',wk,'start',5000,'harc',0,'oyn',oyn,'oy',oy,'kurt',kurt,'bal',bal,'open',op,'net',net,'n',n,'won',w,'best',best);
end $function$;

-- Ö8: sezon özeti yalnız tahmin sonuçlarından (eski maç başı 100 / oy 50 bakiye hesabı kaldırıldı; kimse kullanmıyordu)
create or replace function private.bet_sum(t integer, pl uuid, p_s integer default null::integer)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
declare cur int; s int; net int:=0; op int:=0; n int:=0; w int:=0; best int:=0;
begin
  cur:=private.bet_season(t); s:=coalesce(p_s,cur);
  select coalesce(sum(stake) filter (where status='acik'),0), coalesce(sum(payout-stake) filter (where status in('kazandi','kaybetti')),0),
         count(*) filter (where status in('kazandi','kaybetti')), count(*) filter (where status='kazandi'), coalesce(max(payout-stake) filter (where status='kazandi'),0)
    into op, net, n, w, best from private.coupons where team_id=t and player_id=pl and (season=s or (s=cur and status='acik' and season is null));
  return jsonb_build_object('season',s,'open',op,'net',net,'n',n,'won',w,'best',best);
end $function$;

-- Ö6 A: haftanın kralı; eşitlikte çok tutan, sonra az tahmin yapan; yine eşitse ortak kral (co: bütün eşitler)
drop function if exists private.bet_wwins(integer, integer);
create function private.bet_wwins(t integer, s integer)
 returns table(wk date, pid uuid, net integer, co uuid[])
 language sql
 stable security definer
 set search_path to ''
as $function$
  with x as (
    select private.bet_wk(mm.date) wk, c.player_id pid, sum(c.payout-c.stake)::int net,
           count(*) filter (where c.status='kazandi')::int w, count(*)::int n
    from private.coupons c join public.matches mm on mm.id=c.match_id
    where c.team_id=t and c.season=s and c.status in ('kazandi','kaybetti') and not private.is_minor(c.player_id)
    group by 1,2),
  b as (
    select distinct on (x.wk) x.wk, x.net, x.w, x.n from x
    where x.net>0
      and not exists(select 1 from private.coupons c2 join public.matches m2 on m2.id=c2.match_id where c2.team_id=t and c2.status='acik' and private.bet_wk(m2.date)=x.wk)
    order by x.wk, x.net desc, x.w desc, x.n)
  select b.wk, (array_agg(x.pid order by x.pid))[1], b.net, array_agg(x.pid order by x.pid)
  from b join x on x.wk=b.wk and x.net=b.net and x.w=b.w and x.n=b.n
  group by b.wk, b.net order by b.wk $function$;

create or replace function private.bet_wtop(t integer, w date)
 returns jsonb
 language sql
 stable security definer
 set search_path to ''
as $function$
  select coalesce(jsonb_agg(jsonb_build_object('p',q.pid,'net',q.net,'n',q.n,'won',q.w) order by q.net desc, q.w desc, q.n),'[]'::jsonb) from (
    select c.player_id pid, sum(c.payout-c.stake)::int net, count(*) n, count(*) filter (where c.status='kazandi') w
    from private.coupons c join public.matches mm on mm.id=c.match_id
    where c.team_id=t and private.bet_wk(mm.date)=w and c.status in ('kazandi','kaybetti') and not private.is_minor(c.player_id)
    group by 1 order by 2 desc, 4 desc, 3 limit 3) q $function$;

create or replace function private.bet_stop(t integer, s integer)
 returns jsonb
 language sql
 stable security definer
 set search_path to ''
as $function$
  select coalesce(jsonb_agg(jsonb_build_object('p',q.pid,'net',q.net,'n',q.n,'won',q.w) order by q.net desc, q.w desc, q.n, q.pid),'[]'::jsonb) from (
    select c.player_id pid, sum(c.payout-c.stake)::int net, count(*) n, count(*) filter (where c.status='kazandi') w
    from private.coupons c
    where c.team_id=t and c.season=s and c.status in ('kazandi','kaybetti') and not private.is_minor(c.player_id)
    group by 1 order by 2 desc, 4 desc, 3, 1 limit 3) q $function$;

create or replace function private.bet_announce(t integer)
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare z record; tp jsonb; nm text; u uuid[]; s int; cur int; ld jsonb; cs uuid[]; tie boolean;
begin
  cur:=private.bet_season(t);
  for s in select distinct c.season from private.coupons c where c.team_id=t and c.season is not null order by 1 loop
    for z in select * from private.bet_wwins(t, s) ww
        where not exists(select 1 from private.bet_kral k where k.team_id=t and k.wk=ww.wk) loop
      tp:=private.bet_wtop(t, z.wk); cs:=array_remove(z.co, z.pid);
      insert into private.bet_kral(team_id,wk,player_id,net,top,co) values (t,z.wk,z.pid,z.net,tp,cs) on conflict do nothing;
      if not found then continue; end if;
      if z.wk >= (now() at time zone 'Europe/Istanbul')::date - 14 then
        u:=private.bet_adults(t); tie:=cardinality(cs)>0;
        select string_agg(coalesce(p.name,'Biri'),' ve ' order by x.o) into nm
          from unnest(z.pid||cs) with ordinality x(id,o) left join public.players p on p.id=x.id;
        begin perform private.push_send(u,
          case when tie then 'Haftanın tahmin kralları: ' else 'Haftanın tahmin kralı: ' end||nm||' 👑',
          case when tie then '+'||z.net||' sikkeyle haftayı birlikte kazandılar. Ödül: gelecek maçta takımları yelek giymiyor. Töreni izle.'
               else '+'||z.net||' sikke ile haftayı kazandı. Ödülü: gelecek maçta takımı yelek giymiyor. Töreni izle.' end,
          private.team_url(t,'#iddia/kral'),'tkral-'||z.wk);
        exception when others then null; end;
      end if;
    end loop;
  end loop;
  for s in select distinct c.season from private.coupons c where c.team_id=t and c.season is not null and c.season<cur
      and not exists(select 1 from private.bet_skral k where k.team_id=t and k.season=c.season) order by 1 loop
    if exists(select 1 from private.coupons c2 join public.matches m2 on m2.id=c2.match_id
        where c2.team_id=t and c2.status='acik' and m2.season=s) then continue; end if;
    tp:=private.bet_stop(t, s); ld:=tp->0;
    if ld is null or (ld->>'net')::int<=0 then continue; end if;
    select coalesce(array_agg((e->>'p')::uuid),'{}') into cs from jsonb_array_elements(tp) e
      where e->>'p'<>ld->>'p' and e->'net'=ld->'net' and e->'won'=ld->'won' and e->'n'=ld->'n';
    insert into private.bet_skral(team_id,season,player_id,net,n,won,top,co)
      values (t,s,(ld->>'p')::uuid,(ld->>'net')::int,(ld->>'n')::int,(ld->>'won')::int,tp,cs) on conflict do nothing;
  end loop;
end $function$;

create or replace function private.bet_skral_push()
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare k record; nm text; tie boolean;
begin
  for k in select * from private.bet_skral where not pushed for update skip locked loop
    if k.created_at > now()-interval '3 days' then
      tie:=cardinality(k.co)>0;
      select string_agg(coalesce(p.name,'Biri'),' ve ' order by x.o) into nm
        from unnest(k.player_id||k.co) with ordinality x(id,o) left join public.players p on p.id=x.id;
      begin perform private.push_send(private.bet_adults(k.team_id),
        k.season||(case when tie then '. Sezonun tahmin kralları: ' else '. Sezonun tahmin kralı: ' end)||nm||' 👑',
        case when tie then '+'||k.net||' sikkeyle sezonu birlikte zirvede bitirdiler. Unvan ikisinin; yeni sezonda herkes yine 5.000 sikkeyle başlıyor.'
             else '+'||k.net||' sikke ile sezonu zirvede bitirdi. Unvan onun; yeni sezonda herkes yine 5.000 sikkeyle başlıyor.' end,
        private.team_url(k.team_id,'#iddia/skral'),'tkral-s'||k.season);
      exception when others then null; end;
    end if;
    update private.bet_skral set pushed=true where team_id=k.team_id and season=k.season;
  end loop;
end $function$;

-- Ö5 + Ö6: son kral ve ortakları; son haftaların durumu ('kral' | 'bekliyor' | 'yok' | 'bos')
create or replace function public.bet_kral()
 returns jsonb
 language sql
 stable security definer
 set search_path to ''
as $function$
  select case when not private.is_member() then jsonb_build_object('ok',false)
    else coalesce((select jsonb_build_object('ok',true,'wk',k.wk,'p',k.player_id,'net',k.net,'top',k.top,'co',to_jsonb(k.co),
        'hist',(select coalesce(jsonb_agg(jsonb_build_object('wk',h.wk,'p',h.player_id,'net',h.net,'co',to_jsonb(h.co)) order by h.wk),'[]'::jsonb) from private.bet_kral h where h.team_id=k.team_id))
      from private.bet_kral k where k.team_id=private.cur_team() order by k.wk desc limit 1), jsonb_build_object('ok',true))
    || jsonb_build_object('wks',(select coalesce(jsonb_agg(jsonb_build_object('wk',w.wk,'st',
        case when exists(select 1 from private.bet_kral k where k.team_id=w.t and k.wk=w.wk) then 'kral'
             when exists(select 1 from private.coupons c join public.matches m on m.id=c.match_id where c.team_id=w.t and c.status='acik' and private.bet_wk(m.date)=w.wk) then 'bekliyor'
             when exists(select 1 from private.coupons c join public.matches m on m.id=c.match_id where c.team_id=w.t and c.status in('kazandi','kaybetti') and private.bet_wk(m.date)=w.wk and not private.is_minor(c.player_id)) then 'yok'
             else 'bos' end) order by w.wk),'[]'::jsonb)
      from (select distinct private.cur_team() t, private.bet_wk(m.date) wk from public.matches m
        where m.team_id=private.cur_team() and m.state='bitti' and coalesce(m.kind,'ic')<>'dis' and not coalesce(m.archived,false)
          and m.date >= (now() at time zone 'Europe/Istanbul')::date - 70) w)) end $function$;

create or replace function public.bet_kings()
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
declare t int:=private.cur_team();
begin
  if not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  return jsonb_build_object('ok',true,'rows',coalesce((select jsonb_agg(jsonb_build_object('s',k.season,'p',k.player_id,'net',k.net,'n',k.n,'won',k.won,'top',k.top,'co',to_jsonb(k.co)) order by k.season)
    from private.bet_skral k where k.team_id=t),'[]'::jsonb));
end $function$;

create or replace function private.bet_table_calc(t integer, s integer, wk date)
 returns jsonb
 language sql
 stable security definer
 set search_path to ''
as $function$
  select jsonb_build_object('ok',true,'season',s,'cur',private.bet_season(t),'wk',wk,
    'rows',coalesce((select jsonb_agg(jsonb_build_object('p',pid,'ww',(select count(*) from private.bet_wwins(t,s) z where x.pid=any(z.co)))||private.bet_sum(t,pid,s)) from
      (select distinct mm.player_id pid from private.members mm where mm.team_id=t and mm.status='onayli' and mm.player_id is not null
       union select distinct c.player_id from private.coupons c where c.team_id=t) x where not private.is_minor(x.pid)),'[]'::jsonb),
    'wrows',coalesce((select jsonb_agg(jsonb_build_object('p',pid)||private.bet_wsum(t,pid,wk)) from
      (select distinct mm.player_id pid from private.members mm where mm.team_id=t and mm.status='onayli' and mm.player_id is not null
       union select distinct c.player_id from private.coupons c join public.matches m2 on m2.id=c.match_id where c.team_id=t and m2.date>=wk and m2.date<wk+7) x where not private.is_minor(x.pid)),'[]'::jsonb),
    'wins',coalesce((select jsonb_agg(jsonb_build_object('wk',z.wk,'p',z.pid,'net',z.net,'co',to_jsonb(array_remove(z.co,z.pid))) order by z.wk desc) from private.bet_wwins(t,s) z),'[]'::jsonb),
    'king',(select jsonb_build_object('p',k.player_id,'net',k.net,'n',k.n,'won',k.won,'co',to_jsonb(k.co)) from private.bet_skral k where k.team_id=t and k.season=s)) $function$;
