-- T2 · Tahmin'in tek migration'ı (8 Aralık 2026)
-- 1) T1 kuralı (rapor-1-oran.md Ö1): Maçın Adamı / Fiyasko seçilmediyse oylama kapandıysa kaybeder;
--    oylama hiç açılmadıysa maçtan 3 gün sonra kaybeder (eski "3 gün sonra iade" kalktı). Son tarih 10 Aralık 22.30.
--    7 Aralık'ta açık kalan 9 kupon sonuçlanır; sonra o haftanın kralı yeniden denenir.
-- 2) T2 Ö1 A: 18 yaş altının eski kuponları silinmez; sıralama, sezon yarışı, haftalık kral,
--    sezon kralı, haftanın en iyileri ve Arkadaşlar akışında sayılmaz.
-- 3) T2 Ö2: haftalık kral ilanı kuponun kendi sezonuna bakar (final haftası da ilan edilir).
-- 4) T2 Ö3 A: sezonun tahmin kralı private.bet_skral'a yazılır (yalnız unvan); bildirimi
--    saatlik işte (:41) gider, sezon finali ve şampiyon bildirimleriyle aynı dakikaya düşmez.
-- 5) T3 Ö2 (sunucu): 18 yaş altına Tahmin bildirimi, zil kaydı ve kral ilanı gitmez.
-- coupons, bets, bet_comments kayıtları silinmez; bet_kral'da yalnız ilk 3 listesi (top) yeniden yazılır.

-- ---------- 1 · oylamasız maç ----------
create or replace function private.bet_leg(k text, sel text, m public.matches)
 returns text
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
declare a int:=m.score_a; b int:=m.score_b; pid text; t text; g int; asi int; mx int; w boolean; opp int;
begin
  if coalesce(m.archived,false) then return 'iade'; end if;
  if m.state<>'bitti' or a is null or b is null then return 'acik'; end if;
  if position(':' in k)>0 then
    t:=split_part(k,':',1); pid:=split_part(k,':',2);
    if not (pid = any(private.match_pl(m))) then return 'iade'; end if;
    g:=coalesce((m.stats->pid->>'g')::int,0); asi:=coalesce((m.stats->pid->>'a')::int,0);
    opp:=case when coalesce(m.team_a,'[]'::jsonb) ? pid then b else a end;
    if t in ('motm','fiy') and (case when t='motm' then m.motm else m.fiy_id end) is null then
      -- T1 kuralı: seçilmediyse oylama kapandıysa kaybeder; oylama hiç açılmadıysa 3 gün sonra kaybeder (iade yok)
      if m.vote_closed_at is not null then return 'kaybetti'; end if;
      if not coalesce(m.vote_on,false) and coalesce(m.finished_at,now())<now()-interval '3 days' then return 'kaybetti'; end if;
      return 'acik';
    elsif t='motm' then w:=m.motm::text=pid;
    elsif t='fiy' then w:=m.fiy_id::text=pid;
    elsif t='top' then select coalesce(max((x.value->>'g')::int),0) into mx from jsonb_each(coalesce(m.stats,'{}'::jsonb)) x where jsonb_typeof(x.value)='object'; w:=g>0 and g=mx;
    elsif t='g1' then w:=g>=1; elsif t='g2' then w:=g>=2; elsif t='g3' then w:=g>=3; elsif t='g5' then w:=g>=5;
    elsif t='a1' then w:=asi>=1; elsif t='a2' then w:=asi>=2; elsif t='ga3' then w:=g+asi>=3;
    elsif t='kk5' then w:=opp<=5; elsif t='kk69' then w:=opp between 6 and 9; elsif t='kk10' then w:=opp>=10;
    else w:=false; end if;
  else
    w:=case k
      when 'sonuc' then (sel='1' and a>b) or (sel='X' and a=b) or (sel='2' and a<b)
      when 'aralik' then (sel='a' and a+b<=9) or (sel='b' and a+b between 10 and 12) or (sel='c' and a+b between 13 and 15) or (sel='d' and a+b>=16)
      when 't95' then (sel='alt') = (a+b<=9) when 't125' then (sel='alt') = (a+b<=12) when 't155' then (sel='alt') = (a+b<=15)
      when 'ta55' then (sel='alt') = (a<=5) when 'tb55' then (sel='alt') = (b<=5)
      when 'iki6' then (sel='var') = (a>=6 and b>=6)
      when 'fark' then (sel='0' and a=b) or (sel='12' and abs(a-b) between 1 and 2) or (sel='34' and abs(a-b) between 3 and 4) or (sel='5' and abs(a-b)>=5)
      when 'hnd' then case sel when 'am15' then a-b>=2 when 'bp15' then a-b<=1 when 'ap15' then a-b>=-1 when 'bm15' then a-b<=-2
        when 'am25' then a-b>=3 when 'bp25' then a-b<=2 when 'ap25' then a-b>=-2 when 'bm25' then a-b<=-3 else false end
      when 'skor' then sel=a||'-'||b
      else false end;
  end if;
  return case when w then 'kazandi' else 'kaybetti' end;
end $function$;

-- ---------- 5 · 18 yaş altına bildirim yok ----------
create or replace function private.bet_users(t integer, except_pl uuid)
 returns uuid[]
 language sql
 stable security definer
 set search_path to ''
as $function$
  select array_agg(distinct m.user_id) from private.members m where m.team_id=t and m.status='onayli' and m.player_id is not null
    and m.player_id is distinct from except_pl and not private.is_minor(m.player_id) $function$;

-- Tahmin bildirimi alabilecek üyeler (yetişkin, onaylı)
create or replace function private.bet_adults(t integer)
 returns uuid[]
 language sql
 stable security definer
 set search_path to ''
as $function$
  select array_agg(distinct m.user_id) from private.members m where m.team_id=t and m.status='onayli' and m.user_id is not null
    and m.player_id is not null and not private.is_minor(m.player_id) $function$;

create or replace function public.bet_notes()
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
declare pl uuid:=private.my_player(); t int:=private.cur_team();
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if private.is_minor(pl) then return jsonb_build_object('ok',true,'rows','[]'::jsonb); end if;
  return jsonb_build_object('ok',true,'rows',coalesce((select jsonb_agg(jsonb_build_object('id',n.id,'k',n.kind,'a',n.actor,'c',n.coupon_id,'e',n.emoji,'b',n.body,'t',n.created_at,'me',n.target=pl) order by n.id desc)
    from (select * from private.bet_notes x where x.team_id=t and x.created_at>now()-interval '21 days'
      and ((x.target=pl and x.kind<>'tuttu') or (x.target is null and x.actor is distinct from pl))
      and (x.actor is null or not private.is_minor(x.actor)) order by x.id desc limit 50) n),'[]'::jsonb));
end $function$;

create or replace function private.bet_notify_followers(c private.coupons, kind text)
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare u uuid[]; nm text;
begin
  if private.is_minor(c.player_id) then return; end if;
  select array_agg(distinct m.user_id) into u from private.bet_follows f join private.members m on m.player_id=f.follower and m.team_id=f.team_id and m.status='onayli'
    where f.team_id=c.team_id and f.target=c.player_id and not private.is_minor(f.follower);
  if u is null then return; end if;
  select coalesce(name,'Arkadaşın') into nm from public.players where id=c.player_id;
  begin
    if kind='buyuk' then perform private.push_send(u,nm||' büyük oynadı 🎟️',c.stake||' sikke, oran '||c.odds||'. Tahminine bak, istersen sen de oyna.',private.team_url(c.team_id,'#iddia/herkes/'||c.id),'tbuyuk-'||c.id);
    else perform private.push_send(u,nm||'''in tahmini tuttu 🎉','+'||(c.payout-c.stake)||' sikke kazandı.',private.team_url(c.team_id,'#iddia/herkes/'||c.id),'ttuttu-'||c.id); end if;
  exception when others then null; end;
end $function$;

create or replace function private.tr_bet_note_coupon()
 returns trigger
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare nm text; n int; mn boolean:=private.is_minor(new.player_id);
begin
  select coalesce(name,'Biri') into nm from public.players where id=new.player_id;
  if tg_op='INSERT' then
    if mn then return new; end if;
    select count(*) into n from private.bets where coupon_id=new.id;
    insert into private.bet_notes(team_id,target,actor,kind,coupon_id,body) values(new.team_id,null,new.player_id,'kupon',new.id,
      new.stake||' sikke · oran '||replace(new.odds::text,'.',','));
    begin perform private.push_send(private.bet_users(new.team_id,new.player_id),nm||' tahmin yaptı 🎟️',new.stake||' sikke, oran '||replace(new.odds::text,'.',',')||'. Bak bakalım ne oynamış.',private.team_url(new.team_id,'#iddia/herkes/'||new.id),'tkupon-'||new.match_id);
    exception when others then null; end;
  elsif old.status='acik' and new.status in ('kazandi','kaybetti') and not mn then
    insert into private.bet_notes(team_id,target,actor,kind,coupon_id,body) values(new.team_id,new.player_id,new.player_id,new.status,new.id,
      case when new.status='kazandi' then '+'||(new.payout-new.stake)||' sikke' else new.stake||' sikke gitti' end);
    if new.status='kazandi' then
      insert into private.bet_notes(team_id,target,actor,kind,coupon_id,body) values(new.team_id,null,new.player_id,'tuttu',new.id,'+'||(new.payout-new.stake)||' sikke');
    end if;
  end if;
  return new;
end $function$;

create or replace function private.tr_bet_note_react()
 returns trigger
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare c private.coupons; nm text;
begin
  if tg_op='DELETE' then
    delete from private.bet_notes where kind='tepki' and coupon_id=old.coupon_id and actor=old.player_id and emoji=old.emoji; return old;
  end if;
  select * into c from private.coupons where id=new.coupon_id;
  if c.player_id=new.player_id or private.is_minor(c.player_id) then return new; end if;
  insert into private.bet_notes(team_id,target,actor,kind,coupon_id,emoji) values(c.team_id,c.player_id,new.player_id,'tepki',c.id,new.emoji);
  select coalesce(name,'Biri') into nm from public.players where id=new.player_id;
  begin perform private.push_send(array[c.user_id],nm||case when new.emoji='down' then ' tahminini beğenmedi 👎' else ' tahminini beğendi 👍' end,'Tepkilere bak.',private.team_url(c.team_id,'#iddia/kupon/'||c.id),'ttepki-'||c.id);
  exception when others then null; end;
  return new;
end $function$;

create or replace function private.tr_bet_note_com()
 returns trigger
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare c private.coupons; nm text; u uuid[]; t uuid;
begin
  select * into c from private.coupons where id=new.coupon_id;
  if c.player_id<>new.player_id and not private.is_minor(c.player_id) then
    insert into private.bet_notes(team_id,target,actor,kind,coupon_id,body) values(c.team_id,c.player_id,new.player_id,'yorum',c.id,left(new.body,120));
  end if;
  -- kupona daha önce yorum yazanlar (18 yaş altı hariç)
  for t in select distinct x.player_id from private.bet_comments x where x.coupon_id=c.id and x.player_id<>new.player_id and x.player_id<>c.player_id and not private.is_minor(x.player_id) loop
    insert into private.bet_notes(team_id,target,actor,kind,coupon_id,body) values(c.team_id,t,new.player_id,'yorum2',c.id,left(new.body,120));
  end loop;
  select array_agg(distinct m.user_id) into u from private.bet_comments x join private.members m on m.player_id=x.player_id and m.team_id=c.team_id and m.status='onayli'
    where x.coupon_id=c.id and x.player_id<>new.player_id and x.player_id<>c.player_id and not private.is_minor(x.player_id);
  if u is not null then
    select coalesce(name,'Biri') into nm from public.players where id=new.player_id;
    begin perform private.push_send(u,nm||' yorumladığın tahmine yazdı',left(new.body,120),private.team_url(c.team_id,'#iddia/yorum/'||c.id),'tyorum-'||c.id);
    exception when others then null; end;
  end if;
  return new;
end $function$;

create or replace function public.bet_comment(p_coupon uuid, p_body text, p_reply uuid default null::uuid)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare pl uuid:=private.my_player(); c private.coupons; nm text; rp uuid; hk boolean:=false;
begin
  if auth.uid() is null or pl is null then return jsonb_build_object('ok',false,'error','auth'); end if;
  -- Tahmin 18 yaş altına kapalı
  if private.is_minor(pl) then return jsonb_build_object('ok',false,'error','age'); end if;
  p_body:=trim(coalesce(p_body,'')); if char_length(p_body) not between 1 and 140 then return jsonb_build_object('ok',false,'error','value'); end if;
  select * into c from private.coupons where id=p_coupon and team_id=private.cur_team(); if not found then return jsonb_build_object('ok',false,'error','coupon'); end if;
  if p_reply is not null then select k.player_id into rp from private.bet_comments k where k.id=p_reply and k.coupon_id=p_coupon; if not found then p_reply:=null; end if; end if;
  insert into private.bet_comments(coupon_id,team_id,player_id,body,reply_to) values(p_coupon,c.team_id,pl,p_body,p_reply);
  insert into private.bet_read(coupon_id,player_id,at) values(p_coupon,pl,now()) on conflict (coupon_id,player_id) do update set at=now();
  select coalesce(name,'Biri') into nm from public.players where id=pl;
  if c.player_id<>pl and not private.is_minor(c.player_id) then
    begin perform private.push_send(array[c.user_id],nm||' tahminine yorum yaptı',left(p_body,120),private.team_url(c.team_id,'#iddia/yorum/'||c.id),'tyorum-'||c.id); exception when others then null; end;
  end if;
  -- yanıtlanan kişiye bildirim (kupon sahibi zaten yukarıda haber aldı)
  if rp is not null and rp<>pl and rp<>c.player_id and not private.is_minor(rp) then
    begin perform private.push_send((select array_agg(mb.user_id) from private.members mb where mb.team_id=c.team_id and mb.status='onayli' and mb.player_id=rp),nm||' yorumuna yanıt verdi',left(p_body,120),private.team_url(c.team_id,'#iddia/yorum/'||c.id),'tyorum-'||c.id); exception when others then null; end;
  end if;
  -- @ad ile bahsedilenler ve @herkes: bildirim zili ve anlık bildirim (18 yaş altı hariç)
  declare r record; mu uuid[]:='{}';
  begin
    hk:=position('@herkes' in lower(p_body))>0 and (select count(*) from private.bet_comments k where k.team_id=c.team_id and k.player_id=pl and lower(k.body) like '%@herkes%' and k.created_at>now()-interval '10 minutes')<=3;
    for r in select p.id pid, mb.user_id uid from private.members mb join public.players p on p.id=mb.player_id
        where mb.team_id=c.team_id and mb.status='onayli' and p.id<>pl and not private.is_minor(p.id)
          and (hk or position(lower('@'||split_part(trim(p.name),' ',1)) in lower(p_body))>0) loop
      insert into private.bet_notes(team_id,target,actor,kind,coupon_id,body) values(c.team_id,r.pid,pl,'bahset',c.id,left(p_body,120));
      if r.uid is not null then mu:=mu||r.uid; end if;
    end loop;
    if cardinality(mu)>0 then perform private.push_send(mu,nm||case when hk then ' bir yorumda herkesi etiketledi' else ' bir yorumda senden bahsetti' end,left(p_body,120),private.team_url(c.team_id,'#iddia/yorum/'||c.id),'tyorum-'||c.id); end if;
  exception when others then raise warning 'bahset: %', sqlerrm; end;
  return public.bet_comments(p_coupon);
end $function$;

create or replace function private.bet_settle(m public.matches)
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare c record;
begin
  update private.bets set status=private.bet_leg(market,sel,m) where match_id=m.id;
  for c in select cp.id, cp.stake,
      bool_or(b.status='kaybetti') l, bool_or(b.status='acik') o, bool_and(b.status='iade') i,
      exp(sum(ln(b.odds)) filter (where b.status='kazandi')) od
    from private.coupons cp join private.bets b on b.coupon_id=cp.id where cp.match_id=m.id group by cp.id, cp.stake loop
    if c.l then update private.coupons set status='kaybetti', payout=0, settled_at=now(), season=coalesce(m.season,private.bet_season(m.team_id)) where id=c.id;
    elsif c.o then update private.coupons set status='acik', payout=0, settled_at=null, season=null where id=c.id;
    elsif c.i then update private.coupons set status='iade', payout=stake, settled_at=now(), season=coalesce(m.season,private.bet_season(m.team_id)) where id=c.id;
    else update private.coupons set status='kazandi', payout=round(c.stake*coalesce(c.od,1))::int, settled_at=now(), season=coalesce(m.season,private.bet_season(m.team_id)) where id=c.id;
    end if;
  end loop;
  -- tutan kuponlar için bildirim (bir kez; 18 yaş altına gitmez)
  for c in select cp.id, cp.user_id, cp.payout, cp.stake, cp.player_id from private.coupons cp where cp.match_id=m.id and cp.status='kazandi' and not cp.notified loop
    if not private.is_minor(c.player_id) then
      begin perform private.push_send(array[c.user_id],'Tahminin tuttu! 🎉','+'||(c.payout-c.stake)||' sikke kazandın. Toplam '||c.payout||' sikke hesabına geçti.',private.team_url(m.team_id,'#iddia/kupon/'||c.id),'tahmin-'||c.id);
      exception when others then null; end;
    end if;
    update private.coupons set notified=true where id=c.id;
  end loop;
  begin perform private.bet_announce(m.team_id); exception when others then null; end;
end $function$;

-- ---------- 2 · 18 yaş altı sıralama ve kral hesabına girmez ----------
create or replace function private.bet_wwins(t integer, s integer)
 returns table(wk date, pid uuid, net integer)
 language sql
 stable security definer
 set search_path to ''
as $function$
  select distinct on (x.wk) x.wk, x.pid, x.net from (
    select private.bet_wk(mm.date) wk, c.player_id pid, sum(c.payout-c.stake)::int net, count(*) filter (where c.status='kazandi') w
    from private.coupons c join public.matches mm on mm.id=c.match_id
    where c.team_id=t and c.season=s and c.status in ('kazandi','kaybetti') and not private.is_minor(c.player_id)
    group by 1,2) x
  where x.net>0
    and not exists(select 1 from private.coupons c2 join public.matches m2 on m2.id=c2.match_id where c2.team_id=t and c2.status='acik' and private.bet_wk(m2.date)=x.wk)
  order by x.wk, x.net desc, x.w desc $function$;

-- haftanın ilk 3'ü (kral penceresi ve paylaşım için)
create or replace function private.bet_wtop(t integer, w date)
 returns jsonb
 language sql
 stable security definer
 set search_path to ''
as $function$
  select coalesce(jsonb_agg(jsonb_build_object('p',q.pid,'net',q.net,'n',q.n,'won',q.w) order by q.net desc, q.w desc),'[]'::jsonb) from (
    select c.player_id pid, sum(c.payout-c.stake)::int net, count(*) n, count(*) filter (where c.status='kazandi') w
    from private.coupons c join public.matches mm on mm.id=c.match_id
    where c.team_id=t and private.bet_wk(mm.date)=w and c.status in ('kazandi','kaybetti') and not private.is_minor(c.player_id)
    group by 1 order by 2 desc, 4 desc limit 3) q $function$;

-- sezonun ilk 3'ü
create or replace function private.bet_stop(t integer, s integer)
 returns jsonb
 language sql
 stable security definer
 set search_path to ''
as $function$
  select coalesce(jsonb_agg(jsonb_build_object('p',q.pid,'net',q.net,'n',q.n,'won',q.w) order by q.net desc, q.w desc, q.best desc, q.pid),'[]'::jsonb) from (
    select c.player_id pid, sum(c.payout-c.stake)::int net, count(*) n, count(*) filter (where c.status='kazandi') w,
           coalesce(max(c.payout-c.stake) filter (where c.status='kazandi'),0) best
    from private.coupons c
    where c.team_id=t and c.season=s and c.status in ('kazandi','kaybetti') and not private.is_minor(c.player_id)
    group by 1 order by 2 desc, 4 desc, 5 desc, 1 limit 3) q $function$;

-- ---------- 4 · sezonun tahmin kralı ----------
create table if not exists private.bet_skral (
  team_id integer not null,
  season integer not null,
  player_id uuid not null,
  net integer not null,
  n integer not null default 0,
  won integer not null default 0,
  top jsonb not null default '[]'::jsonb,
  pushed boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (team_id, season)
);
alter table private.bet_skral enable row level security;

-- ---------- 3 + 4 · kral ilanı ----------
create or replace function private.bet_announce(t integer)
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare z record; tp jsonb; nm text; u uuid[]; s int; cur int; ld jsonb;
begin
  cur:=private.bet_season(t);
  -- haftalık kral: her sezonun kendi haftaları (final haftası sezon geçtikten sonra da ilan edilir)
  for s in select distinct c.season from private.coupons c where c.team_id=t and c.season is not null order by 1 loop
    for z in select * from private.bet_wwins(t, s) ww
        where not exists(select 1 from private.bet_kral k where k.team_id=t and k.wk=ww.wk) loop
      tp:=private.bet_wtop(t, z.wk);
      insert into private.bet_kral(team_id,wk,player_id,net,top) values (t,z.wk,z.pid,z.net,tp) on conflict do nothing;
      if not found then continue; end if;
      if z.wk >= (now() at time zone 'Europe/Istanbul')::date - 14 then
        select coalesce(name,'Biri') into nm from public.players where id=z.pid;
        u:=private.bet_adults(t);
        begin perform private.push_send(u,'Haftanın tahmin kralı: '||nm||' 👑','+'||z.net||' sikke ile haftayı kazandı. Ödülü: gelecek maçta takımı yelek giymiyor. Töreni izle.',private.team_url(t,'#iddia/kral'),'tkral-'||z.wk);
        exception when others then null; end;
      end if;
    end loop;
  end loop;
  -- sezonun tahmin kralı: sezon bitti ve o sezonun bütün tahminleri sonuçlandıysa (bildirimi bet_skral_push gönderir)
  for s in select distinct c.season from private.coupons c where c.team_id=t and c.season is not null and c.season<cur
      and not exists(select 1 from private.bet_skral k where k.team_id=t and k.season=c.season) order by 1 loop
    if exists(select 1 from private.coupons c2 join public.matches m2 on m2.id=c2.match_id
        where c2.team_id=t and c2.status='acik' and m2.season=s) then continue; end if;
    tp:=private.bet_stop(t, s); ld:=tp->0;
    if ld is null or (ld->>'net')::int<=0 then continue; end if;
    insert into private.bet_skral(team_id,season,player_id,net,n,won,top)
      values (t,s,(ld->>'p')::uuid,(ld->>'net')::int,(ld->>'n')::int,(ld->>'won')::int,tp) on conflict do nothing;
  end loop;
end $function$;

create or replace function private.bet_skral_push()
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare k record; nm text;
begin
  for k in select * from private.bet_skral where not pushed for update skip locked loop
    if k.created_at > now()-interval '3 days' then
      select coalesce(name,'Biri') into nm from public.players where id=k.player_id;
      begin perform private.push_send(private.bet_adults(k.team_id),k.season||'. Sezonun tahmin kralı: '||nm||' 👑',
        '+'||k.net||' sikke ile sezonu zirvede bitirdi. Unvan onun; yeni sezonda herkes yine 5.000 sikkeyle başlıyor.',
        private.team_url(k.team_id,'#iddia/skral'),'tkral-s'||k.season);
      exception when others then null; end;
    end if;
    update private.bet_skral set pushed=true where team_id=k.team_id and season=k.season;
  end loop;
end $function$;

create or replace function private.bet_settle_stale()
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare m public.matches; t int;
begin
  for m in select x.* from public.matches x where x.state='bitti' and exists(select 1 from private.coupons c where c.match_id=x.id and c.status='acik') loop
    perform private.bet_settle(m);
  end loop;
  -- sezon kralı ilanı kaçmasın (son açık tahmin sonuçlanmadan önce sezon bittiyse)
  for t in select distinct c.team_id from private.coupons c loop
    begin perform private.bet_announce(t); exception when others then null; end;
  end loop;
  perform private.bet_skral_push();
end $function$;

create or replace function public.bet_kings()
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
declare t int:=private.cur_team();
begin
  if not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  return jsonb_build_object('ok',true,'rows',coalesce((select jsonb_agg(jsonb_build_object('s',k.season,'p',k.player_id,'net',k.net,'n',k.n,'won',k.won,'top',k.top) order by k.season)
    from private.bet_skral k where k.team_id=t),'[]'::jsonb));
end $function$;

create or replace function private.bet_table_calc(t integer, s integer, wk date)
 returns jsonb
 language sql
 stable security definer
 set search_path to ''
as $function$
  select jsonb_build_object('ok',true,'season',s,'cur',private.bet_season(t),'wk',wk,
    'rows',coalesce((select jsonb_agg(jsonb_build_object('p',pid,'ww',(select count(*) from private.bet_wwins(t,s) z where z.pid=x.pid))||(private.bet_sum(t,pid,s)-'bal'-'harc'-'oyn'-'oy'-'kurt'-'start')) from
      (select distinct mm.player_id pid from private.members mm where mm.team_id=t and mm.status='onayli' and mm.player_id is not null
       union select distinct c.player_id from private.coupons c where c.team_id=t) x where not private.is_minor(x.pid)),'[]'::jsonb),
    'wrows',coalesce((select jsonb_agg(jsonb_build_object('p',pid)||private.bet_wsum(t,pid,wk)) from
      (select distinct mm.player_id pid from private.members mm where mm.team_id=t and mm.status='onayli' and mm.player_id is not null
       union select distinct c.player_id from private.coupons c join public.matches m2 on m2.id=c.match_id where c.team_id=t and m2.date>=wk and m2.date<wk+7) x where not private.is_minor(x.pid)),'[]'::jsonb),
    'wins',coalesce((select jsonb_agg(jsonb_build_object('wk',z.wk,'p',z.pid,'net',z.net) order by z.wk desc) from private.bet_wwins(t,s) z),'[]'::jsonb),
    'king',(select jsonb_build_object('p',k.player_id,'net',k.net,'n',k.n,'won',k.won) from private.bet_skral k where k.team_id=t and k.season=s)) $function$;

create or replace function public.bet_feed()
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
declare t int:=private.cur_team(); me uuid:=private.my_player(); s int;
begin
  if not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if private.is_minor(me) then return jsonb_build_object('ok',true,'me',me,'f','[]'::jsonb,'rows','[]'::jsonb,'hidden',0,'hp',0); end if;
  s:=private.bet_season(t);
  return jsonb_build_object('ok',true,'me',me,
    'f',coalesce((select jsonb_agg(target) from private.bet_follows where team_id=t and follower=me),'[]'::jsonb),
    'rows',coalesce((select jsonb_agg(private.bet_cj(c) order by m.date desc, c.created_at desc) from (select c.* from private.coupons c join public.matches m on m.id=c.match_id
      where c.team_id=t and (c.season=s or c.season is null) and not private.is_minor(c.player_id) order by m.date desc, c.created_at desc limit 200) c join public.matches m on m.id=c.match_id),'[]'::jsonb),
    'hidden',0,'hp',0);
end $function$;

create or replace function public.bet_list(p_player uuid, p_season integer default null::integer)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
declare t int:=private.cur_team(); me uuid:=private.my_player(); s int; cur int;
begin
  if not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_player is distinct from me and private.is_minor(p_player) then return jsonb_build_object('ok',true,'me',me,'rows','[]'::jsonb,'hidden',0); end if;
  cur:=private.bet_season(t); s:=coalesce(p_season,cur);
  return jsonb_build_object('ok',true,'me',me,'rows',coalesce((select jsonb_agg(private.bet_cj(c) order by m.date desc, c.created_at desc)
    from private.coupons c join public.matches m on m.id=c.match_id
    where c.team_id=t and c.player_id=p_player and (c.season=s or (s=cur and c.season is null))),'[]'::jsonb),
    'hidden',0);
end $function$;

create or replace function public.bet_week(p_match uuid)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
declare t int:=private.cur_team(); m public.matches;
begin
  if not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  select * into m from public.matches where id=p_match and team_id=t;
  if not found then return jsonb_build_object('ok',true,'rows','[]'::jsonb); end if;
  return jsonb_build_object('ok',true,
    'n',(select count(*) from private.coupons where match_id=m.id and not private.is_minor(player_id)),
    'won',(select count(*) from private.coupons where match_id=m.id and status='kazandi' and not private.is_minor(player_id)),
    'rows',coalesce((select jsonb_agg(x order by (x->>'py')::int-(x->>'st')::int desc) from (select private.bet_cj(c) x from private.coupons c
      where c.match_id=m.id and c.status='kazandi' and not private.is_minor(c.player_id) order by c.payout-c.stake desc limit 3) q),'[]'::jsonb));
end $function$;

-- ---------- veri ----------
-- kayıtlı haftalık kralların ilk 3 listesi 18 yaş altı olmadan yeniden yazılır (kral değişmez)
update private.bet_kral k set top = private.bet_wtop(k.team_id, k.wk);

-- 7 Aralık: oylama kapandı, maçın adamı / fiyasko yok → 9 açık kupon kaybeder, kral ilanı yeniden denenir (kral çıkmaz, bildirim gitmez)
select private.bet_settle(m) from public.matches m where m.team_id=1 and m.date='2026-12-07' and m.state='bitti' and coalesce(m.kind,'ic')<>'dis';
select private.bet_settle_stale();
