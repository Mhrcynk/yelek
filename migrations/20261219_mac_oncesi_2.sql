-- Maç öncesi kontrol, 2. tur (19 Aralık 2026). Geri alma: 20261219_mac_oncesi_2_geri.sql

drop trigger if exists bet_note_com on private.bet_comments;

drop trigger if exists bet_note_react on private.bet_reacts;

CREATE OR REPLACE FUNCTION public.bet_comment(p_coupon uuid, p_body text, p_reply uuid DEFAULT NULL::uuid, p_men uuid[] DEFAULT NULL::uuid[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare pl uuid:=private.my_player(); c private.coupons; nm text; rp uuid; hk boolean:=false;
begin
  return jsonb_build_object('ok',false,'error','kapali'); -- yorum ve beğeni kaldırıldı (19 Aralık kararı)
  if auth.uid() is null or pl is null then return jsonb_build_object('ok',false,'error','auth'); end if;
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
  if rp is not null and rp<>pl and rp<>c.player_id and not private.is_minor(rp) then
    begin perform private.push_send((select array_agg(mb.user_id) from private.members mb where mb.team_id=c.team_id and mb.status='onayli' and mb.player_id=rp),nm||' yorumuna yanıt verdi',left(p_body,120),private.team_url(c.team_id,'#iddia/yorum/'||c.id),'tyorum-'||c.id); exception when others then null; end;
  end if;
  declare r record; mu uuid[]:='{}';
  begin
    hk:=position('@herkes' in lower(p_body))>0 and (select count(*) from private.bet_comments k where k.team_id=c.team_id and k.player_id=pl and lower(k.body) like '%@herkes%' and k.created_at>now()-interval '10 minutes')<=3;
    for r in (select mb.player_id pid, mb.user_id uid from private.members mb
                where hk and mb.team_id=c.team_id and mb.status='onayli' and mb.player_id is not null and mb.player_id<>pl and not private.is_minor(mb.player_id)
              union
              select x.pid, x.uid from private.bet_mentions(c.team_id,pl,p_body,p_men) x where not hk) loop
      insert into private.bet_notes(team_id,target,actor,kind,coupon_id,body) values(c.team_id,r.pid,pl,'bahset',c.id,left(p_body,120));
      if r.uid is not null then mu:=mu||r.uid; end if;
    end loop;
    if cardinality(mu)>0 then perform private.push_send(mu,nm||case when hk then ' bir yorumda herkesi etiketledi' else ' bir yorumda senden bahsetti' end,left(p_body,120),private.team_url(c.team_id,'#iddia/yorum/'||c.id),'tyorum-'||c.id); end if;
  exception when others then raise warning 'bahset: %', sqlerrm; end;
  return public.bet_comments(p_coupon);
end $function$
;

CREATE OR REPLACE FUNCTION public.bet_react(p_coupon uuid, p_emoji text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare pl uuid:=private.my_player(); ow uuid;
begin
  return jsonb_build_object('ok',false,'error','kapali'); -- yorum ve beğeni kaldırıldı (19 Aralık kararı)
  if auth.uid() is null or pl is null then return jsonb_build_object('ok',false,'error','auth'); end if;
  if private.is_minor(pl) then return jsonb_build_object('ok',false,'error','age'); end if;
  if p_emoji not in ('up','down') then return jsonb_build_object('ok',false,'error','value'); end if;
  select player_id into ow from private.coupons where id=p_coupon and team_id=private.cur_team();
  if not found then return jsonb_build_object('ok',false,'error','coupon'); end if;
  if ow=pl then return jsonb_build_object('ok',false,'error','own'); end if;
  if exists(select 1 from private.bet_reacts where coupon_id=p_coupon and player_id=pl and emoji=p_emoji) then
    delete from private.bet_reacts where coupon_id=p_coupon and player_id=pl and emoji=p_emoji;
  else
    delete from private.bet_reacts where coupon_id=p_coupon and player_id=pl;
    insert into private.bet_reacts(coupon_id,player_id,emoji) values(p_coupon,pl,p_emoji);
  end if;
  return jsonb_build_object('ok',true,'c',(select private.bet_cj(c) from private.coupons c where c.id=p_coupon));
end $function$
;

CREATE OR REPLACE FUNCTION public.bet_feed()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); me uuid:=private.my_player(); s int;
begin
  if not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if private.bet_off(me) then return jsonb_build_object('ok',true,'me',me,'f','[]'::jsonb,'rows','[]'::jsonb,'hidden',0,'hp',0); end if;
  s:=private.bet_season(t);
  return jsonb_build_object('ok',true,'me',me,
    'f',coalesce((select jsonb_agg(target) from private.bet_follows where team_id=t and follower=me),'[]'::jsonb),
    'rows',coalesce((select jsonb_agg(private.bet_cj(c) order by m.date desc, c.created_at desc) from (select c.* from private.coupons c join public.matches m on m.id=c.match_id
      where c.team_id=t and (c.season=s or c.season is null) and not private.is_minor(c.player_id) order by m.date desc, c.created_at desc limit 200) c join public.matches m on m.id=c.match_id),'[]'::jsonb),
    'hidden',0,'hp',0);
end $function$
;

CREATE OR REPLACE FUNCTION public.bet_notes()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare pl uuid:=private.my_player(); t int:=private.cur_team();
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if private.bet_off(pl) then return jsonb_build_object('ok',true,'rows','[]'::jsonb,'seen',0); end if;
  return jsonb_build_object('ok',true,
    'seen',coalesce((select s.seen from private.bet_seen s where s.team_id=t and s.player_id=pl),0),
    'rows',coalesce((select jsonb_agg(jsonb_build_object('id',n.id,'k',n.kind,'a',n.actor,'c',n.coupon_id,'e',n.emoji,'b',n.body,'t',n.created_at,'me',n.target=pl) order by n.id desc)
    from (select * from private.bet_notes x where x.team_id=t and x.created_at>now()-interval '21 days'
      and ((x.target=pl and x.kind<>'tuttu')
        or (x.target is null and x.actor is distinct from pl
            and exists(select 1 from private.bet_follows f where f.team_id=t and f.follower=pl and f.target=x.actor)))
      and (x.actor is null or not private.is_minor(x.actor)) order by x.id desc limit 80) n),'[]'::jsonb));
end $function$
;

CREATE OR REPLACE FUNCTION private.bet_notify_followers(c private.coupons, kind text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid[]; nm text;
begin
  if private.is_minor(c.player_id) then return; end if;
  select array_agg(distinct m.user_id) into u from private.bet_follows f join private.members m on m.player_id=f.follower and m.team_id=f.team_id and m.status='onayli'
    where f.team_id=c.team_id and f.target=c.player_id and not private.bet_off(f.follower);
  if u is null then return; end if;
  select coalesce(name,'Arkadaşın') into nm from public.players where id=c.player_id;
  begin
    if kind='buyuk' then perform private.push_send(u,nm||' iddialı bir tahmin yaptı ⚽',private.sikke_fmt(c.stake)||' sikke, oran '||replace(c.odds::text,'.',',')||'. Tahminine bak.',private.team_url(c.team_id,'#iddia/herkes/'||c.id),'tbuyuk-'||c.id);
    else perform private.push_send(u,private.iyelik(nm)||' tahmini tuttu 🎉','+'||private.sikke_fmt(c.payout-c.stake)||' sikke kazandı.',private.team_url(c.team_id,'#iddia/herkes/'||c.id),'ttuttu-'||c.id); end if;
  exception when others then null; end;
end $function$
;

CREATE OR REPLACE FUNCTION private.tr_bet_note_coupon()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare nm text; mn boolean:=private.is_minor(new.player_id); m public.matches; due timestamptz; kap timestamptz; r record; k int; adl text;
begin
  select coalesce(name,'Biri') into nm from public.players where id=new.player_id;
  if tg_op='INSERT' then
    if mn then return new; end if;
    insert into private.bet_notes(team_id,target,actor,kind,coupon_id,body) values(new.team_id,null,new.player_id,'kupon',new.id,
      private.sikke_fmt(new.stake)||' sikke · oran '||replace(new.odds::text,'.',','));
    begin
      select * into m from public.matches where id=new.match_id;
      due:=(((now() at time zone 'Europe/Istanbul')::date
             + case when (now() at time zone 'Europe/Istanbul')::time >= time '19:00' then 1 else 0 end)
            + time '19:00') at time zone 'Europe/Istanbul';
      kap:=private.match_ts(m.date,m.time)-interval '1 hour';
      if due < kap then
        for r in select distinct mb.user_id uid, mb.player_id pid from private.members mb
            where mb.team_id=new.team_id and mb.status='onayli' and mb.player_id is not null and mb.user_id is not null
              and mb.player_id<>new.player_id and not private.bet_off(mb.player_id)
              and exists(select 1 from private.push_subs s where s.user_id=mb.user_id) loop
          select count(distinct c.player_id), string_agg(distinct split_part(trim(p.name),' ',1),', ')
            into k, adl
            from private.coupons c join public.players p on p.id=c.player_id
            where c.match_id=new.match_id and c.player_id<>r.pid and not private.bet_off(c.player_id)
              and c.created_at>due-interval '1 day';
          if k>0 then
            perform private.push_kuyruga(r.uid,'tkupon-'||new.match_id||'-'||to_char(due at time zone 'Europe/Istanbul','YYYYMMDD'),
              case when k=1 then nm||' tahmin yaptı ⚽' else 'Bugün '||k||' kişi tahmin yaptı ⚽' end,
              case when k=1 then 'Tahminine bak.' else left(adl,90)||'. Tahminlere bak.' end,
              private.team_url(new.team_id,'#iddia/herkes'),null,null,due);
          end if;
        end loop;
      end if;
    exception when others then null; end;
  elsif old.status='acik' and new.status in ('kazandi','kaybetti') and not mn then
    insert into private.bet_notes(team_id,target,actor,kind,coupon_id,body) values(new.team_id,new.player_id,new.player_id,new.status,new.id,
      case when new.status='kazandi' then '+'||private.sikke_fmt(new.payout-new.stake)||' sikke' else private.sikke_fmt(new.stake)||' sikke gitti' end);
    if new.status='kazandi' then
      insert into private.bet_notes(team_id,target,actor,kind,coupon_id,body) values(new.team_id,null,new.player_id,'tuttu',new.id,'+'||private.sikke_fmt(new.payout-new.stake)||' sikke');
    end if;
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_cancel_match(p_pin text, p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare m public.matches; u uuid[]; iade boolean; nd int;
begin
  if not private.pin_ok(p_pin) then return private.deny(); end if;
  select * into m from public.matches where id = p_id and team_id = private.cur_team() for update;
  if not found or m.state = 'bitti' or coalesce(m.archived,false) or coalesce(m.kind,'ic') <> 'ic' then
    return jsonb_build_object('ok',false,'error','closed'); end if;
  iade := exists(select 1 from private.coupons where match_id = p_id);
  update private.duels set status = 'iptal' where match_id = p_id and status in ('bekliyor','kabul');
  get diagnostics nd = row_count;
  update public.matches set archived = true, cancelled_at = now() where id = p_id;
  -- iptal edilen maç kupa kaydından çıkar: eşleşme sonraki maça bağlanabilir
  update public.settings s set cup = jsonb_set(s.cup,'{res}',(select coalesce(jsonb_object_agg(e.key,e.value),'{}'::jsonb) from jsonb_each(s.cup->'res') e where e.value->>'mid' is distinct from p_id::text))
   where s.id = m.team_id and s.cup ? 'res' and exists(select 1 from jsonb_each(s.cup->'res') e where e.value->>'mid' = p_id::text);
  -- "Tahminler iade edildi" yalnız tahmin oynayabilenlere (18 yaş altı ve yaşı boş olanlara gitmez)
  select array_agg(user_id) into u from private.members where team_id = m.team_id and status = 'onayli' and (not iade or player_id is null or not private.bet_off(player_id));
  perform private.push_send(u, 'Maç iptal',
    private.mac_gun(m.date,m.time)||' maçı oynanmayacak.'||case when iade then ' Tahminler iade edildi.' else '' end,
    private.team_url(m.team_id,'#gecmis'), 'kadro-iptal-'||p_id);
  if iade then
    select array_agg(user_id) into u from private.members where team_id = m.team_id and status = 'onayli' and player_id is not null and private.bet_off(player_id);
    perform private.push_send(u, 'Maç iptal', private.mac_gun(m.date,m.time)||' maçı oynanmayacak.', private.team_url(m.team_id,'#gecmis'), 'kadro-iptal-'||p_id);
  end if;
  return jsonb_build_object('ok', true, 'iade', iade, 'duello', nd);
end $function$
;

CREATE OR REPLACE FUNCTION private.bet_announce(t integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
        select private.liste_ve(array_agg(coalesce(p.name,'Biri') order by x.o)) into nm
          from unnest(z.pid||cs) with ordinality x(id,o) left join public.players p on p.id=x.id;
        begin perform private.push_send(u,
          case when tie then 'Haftanın tahmin kralları: ' else 'Haftanın tahmin kralı: ' end||nm||' 👑',
          case when tie then '+'||private.sikke_fmt(z.net)||' sikkeyle haftayı birlikte kazandılar. Ödül: gelecek maçta takımları yelek giymiyor.'
               else '+'||private.sikke_fmt(z.net)||' sikke ile haftayı kazandı. Ödülü: gelecek maçta takımı yelek giymiyor.' end,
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
end $function$
;

CREATE OR REPLACE FUNCTION private.duel_notify(m matches)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  d private.duels; trk boolean; ros jsonb; pid uuid; us uuid[];
  w text; me_a boolean; nd private.duels;
  nw int; nl int; nx int; nv int; nn int; lab text; ot uuid; onm text; tt text; bd text; mv numeric; ov numeric; bz text;
begin
  if m.state <> 'bitti' or m.score_a is null or m.score_b is null then return; end if;
  trk := m.track is not null and jsonb_typeof(m.track) = 'object' and m.track <> '{}'::jsonb;
  ros := coalesce(m.team_a,'[]'::jsonb) || coalesce(m.team_b,'[]'::jsonb);

  update private.duels x set status = 'gecersiz'
   where x.match_id = m.id and x.status = 'kabul' and (not (ros ? x.a::text) or not (ros ? x.b::text));
  update private.duels x set status = 'gecersiz'
   where x.match_id = m.id and x.status = 'kabul' and x.kind in ('tm','kl2','kl0','kl1','kk','df0') and private.duel_kadro_bozuk(x, m) is not null;
  if trk then
    update private.duels x set status = 'gecersiz'
     where x.match_id = m.id and x.status = 'kabul' and x.kind in ('km','pa','tk','pas','isa')
       and (not (m.track ? x.a::text) or not (m.track ? x.b::text));
  end if;

  if exists (select 1 from private.duels x where x.match_id = m.id and x.status = 'kabul' and private.duel_win(x, m) is null) then return; end if;
  if not exists (select 1 from private.duels x where x.match_id = m.id and x.status in ('kabul','gecersiz') and x.notified_at is null) then return; end if;

  for pid in select p from (
      select x.a p from private.duels x where x.match_id = m.id and x.status in ('kabul','gecersiz') and x.notified_at is null
      union select x.b from private.duels x where x.match_id = m.id and x.status in ('kabul','gecersiz') and x.notified_at is null) z loop
    nw := 0; nl := 0; nx := 0; nv := 0; nn := 0;
    for d in select * from private.duels x where x.match_id = m.id and x.status in ('kabul','gecersiz') and x.notified_at is null and (x.a = pid or x.b = pid) loop
      nn := nn + 1; me_a := d.a = pid; nd := d;
      if d.status = 'gecersiz' then nv := nv + 1; w := 'v';
      else
        w := private.duel_win(d, m);
        if w = 'x' then nx := nx + 1; elsif (w = 'a') = me_a then nw := nw + 1; else nl := nl + 1; end if;
      end if;
      lab := case d.kind when 'gol' then 'Gol düellosu' when 'asist' then 'Asist düellosu' when 'ga' then 'Skor katkısı düellosu' when 'km' then 'Koşu düellosu' when 'pa' then 'Pas arası düellosu' when 'tk' then 'Top kapma düellosu' when 'pas' then 'Pas düellosu' when 'isa' then 'İsabet düellosu' when 'tm' then 'Takım düellosu' when 'df0' then 'Savunma düellosu' else 'Kaleci düellosu' end;
      ot := case when me_a then d.b else d.a end;
      mv := null; ov := null;
      if d.status = 'kabul' and d.kind in ('gol','asist','ga','km','pa','tk','pas','isa','tm','kk') then
        if d.kind in ('gol','asist','ga') then
          mv := coalesce(case when d.kind in ('gol','ga') then (m.stats->(pid::text)->>'g')::numeric end,0) + coalesce(case when d.kind in ('asist','ga') then (m.stats->(pid::text)->>'a')::numeric end,0);
          ov := coalesce(case when d.kind in ('gol','ga') then (m.stats->(ot::text)->>'g')::numeric end,0) + coalesce(case when d.kind in ('asist','ga') then (m.stats->(ot::text)->>'a')::numeric end,0);
        elsif d.kind = 'tm' then
          mv := case when coalesce(m.team_a,'[]'::jsonb) ? pid::text then m.score_a else m.score_b end;
          ov := case when coalesce(m.team_a,'[]'::jsonb) ? ot::text then m.score_a else m.score_b end;
        elsif d.kind = 'kk' then -- az gol yerim: yenilen gol yazılır
          mv := case when coalesce(m.team_a,'[]'::jsonb) ? pid::text then m.score_b else m.score_a end;
          ov := case when coalesce(m.team_a,'[]'::jsonb) ? ot::text then m.score_b else m.score_a end;
        else
          begin mv := (m.track->(pid::text)->>d.kind)::numeric; ov := (m.track->(ot::text)->>d.kind)::numeric; exception when others then mv := null; ov := null; end;
        end if;
      end if;
    end loop;
    if nn = 0 then continue; end if;
    select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakibin') into onm from public.players where id = ot;
    if nn = 1 then
      if nv = 1 then
        tt := '⚔️ Düello sayılmadı';
        bz := case when nd.kind in ('tm','kl2','kl0','kl1','kk','df0') and (ros ? pid::text and ros ? ot::text) then private.duel_kadro_bozuk(nd, m) end;
        bd := lab || ': ' || case
          when not (ros ? pid::text and ros ? ot::text) then 'oyunculardan biri kadroda değildi.'
          when bz = 'takim' then 'kadro değişti, ikiniz aynı takımda oynadınız.'
          when bz = 'kaleci' then 'kadro değişti, kaleci değişti.'
          when bz = 'mevki' then 'kadro değişti, mevkiler değişti.'
          else 'saha verisi eksik olduğu için sonuç çıkmadı.' end;
      else
        tt := case when nw = 1 then '⚔️ Haklı çıktın' when nl = 1 then '⚔️ Bu sefer olmadı' else '⚔️ Düello berabere' end;
        bd := lab || case when mv is not null and ov is not null then ': sen ' || private.duel_num(mv) || ', ' || onm || ' ' || private.duel_num(ov) || case when nd.kind = 'kk' then ' gol yedi' else '' end else '' end
           || case when nw = 1 then '. ' || onm || ' çok konuştu, sen yaptın.' when nl = 1 then '. Bu sefer ' || onm || ' haklı çıktı.' else '. Kimse haklı çıkmadı.' end;
      end if;
    else
      tt := case when nw > nl then '⚔️ Düellolarda öndesin' when nl > nw then '⚔️ Bu hafta düellolar olmadı' else '⚔️ Düello sonuçların' end;
      bd := nn || ' düello · ' || nw || ' kazandın · ' || nl || ' kaybettin'
         || case when nx > 0 then ' · ' || nx || ' berabere' else '' end
         || case when nv > 0 then ' · ' || nv || ' sayılmadı' else '' end || '.';
    end if;
    select array_agg(mb.user_id) into us from private.members mb where mb.team_id = m.team_id and mb.status = 'onayli' and mb.player_id = pid;
    begin
      if us is not null then perform private.push_send(us, tt, bd, private.team_url(m.team_id,'#duello'), 'duellos-' || m.id); end if;
    exception when others then null; end;
  end loop;

  update private.duels x set notified_at = now()
   where x.match_id = m.id and x.status in ('kabul','gecersiz') and x.notified_at is null;
end $function$
;

CREATE OR REPLACE FUNCTION private.duel_kadro_bozuk(d private.duels, m matches)
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select case
    when d.kind = 'tm' and ((coalesce(m.team_a,'[]'::jsonb) ? d.a::text) = (coalesce(m.team_a,'[]'::jsonb) ? d.b::text)) then 'takim'
    when d.kind in ('kl2','kl1','kk') and (case when coalesce(m.team_a,'[]'::jsonb) ? d.b::text then m.lineup_a else m.lineup_b end)->>0 is distinct from d.b::text then 'kaleci'
    when d.kind in ('kl0','kk') and (case when coalesce(m.team_a,'[]'::jsonb) ? d.a::text then m.lineup_a else m.lineup_b end)->>0 is distinct from d.a::text then 'kaleci'
    when d.kind in ('kl2','kl0','kl1','kk','df0') and ((coalesce(m.team_a,'[]'::jsonb) ? d.a::text) = (coalesce(m.team_a,'[]'::jsonb) ? d.b::text)) then 'takim'
    when d.kind = 'df0' and (private.duel_grp(m, d.a::text) <> 'DF' or private.duel_grp(m, d.b::text) <> 'FV') then 'mevki'
  end
$function$
;

CREATE OR REPLACE FUNCTION private.bet_wsum(t integer, pl uuid, wk date)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare m public.matches; bal int:=5000; oyn int:=0; oy int:=0; kral int:=0; kurt int:=0; st int; py int; pw date;
  net int:=0; op int:=0; n int:=0; w int:=0; best int:=0;
begin
  select max(private.bet_wk(x.date)) into pw from public.matches x
    where x.team_id=t and x.date<wk and x.state='bitti' and coalesce(x.kind,'ic')<>'dis' and not coalesce(x.archived,false);
  if pw is not null then
    for m in select mm.* from public.matches mm where mm.team_id=t and mm.date>=pw and mm.date<pw+7
        and mm.state='bitti' and coalesce(mm.kind,'ic')<>'dis' and not coalesce(mm.archived,false) loop
      oyn:=oyn+private.bet_prim(m,pl);
      if exists(select 1 from private.match_votes v where v.match_id=m.id and v.voter=pl and not coalesce(v.by_admin,false)) then oy:=oy+200; end if;
      -- düello kralı ödülü (18 Aralık 2026'dan sonraki maçlar): +500, prim tavanına girmez
      if m.date>=date '2026-12-18' and exists(select 1 from private.duel_kings k where k.match_id=m.id
           and pl = any(coalesce(k.players, case when k.player is not null then array[k.player] end))) then kral:=500; end if; -- haftada en çok +500
    end loop;
    if oyn>1000 then oyn:=1000; end if; if oyn+oy>1000 then oy:=1000-oyn; end if;
    bal:=bal+oyn+oy+kral;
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
  return jsonb_build_object('wk',wk,'start',5000,'harc',0,'oyn',oyn,'oy',oy,'kral',kral,'kurt',kurt,'bal',bal,'open',op,'net',net,'n',n,'won',w,'best',best);
end $function$
;

CREATE OR REPLACE FUNCTION public.duel_send(p_match uuid, p_rival uuid, p_kind text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare m public.matches; pl uuid:=private.my_player(); ids jsonb; nm text; us uuid[]; nid bigint;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  perform private.duel_expire();
  select * into m from public.matches where id=p_match and team_id=private.cur_team() for update;
  if not found then return jsonb_build_object('ok',false,'error','match'); end if;
  if m.state<>'takim' or coalesce(m.archived,false) or private.match_ts(m.date,m.time)<=now() then return jsonb_build_object('ok',false,'error','closed'); end if;
  if p_kind is null or p_kind not in ('gol','asist','ga','km','pa','tk','pas','isa','tm','kl2','kl0','kl1','kk','df0') or p_rival is null or p_rival=pl then return jsonb_build_object('ok',false,'error','value'); end if;
  ids:=private.room_ids(m,'H');
  if not (ids ? pl::text) or not (ids ? p_rival::text) then return jsonb_build_object('ok',false,'error','kadro'); end if;
  if p_kind in ('tm','kl2','kl0','kl1','kk','df0') and ((coalesce(m.team_a,'[]'::jsonb) ? pl::text)=(coalesce(m.team_a,'[]'::jsonb) ? p_rival::text)) then return jsonb_build_object('ok',false,'error','takim'); end if;
  if p_kind in ('kl2','kl1','kk') and (case when coalesce(m.team_a,'[]'::jsonb) ? p_rival::text then m.lineup_a else m.lineup_b end)->>0 is distinct from p_rival::text then return jsonb_build_object('ok',false,'error','kaleci'); end if;
  if p_kind in ('kl0','kk') and (case when coalesce(m.team_a,'[]'::jsonb) ? pl::text then m.lineup_a else m.lineup_b end)->>0 is distinct from pl::text then return jsonb_build_object('ok',false,'error','kaleci'); end if;
  -- kaleci olan düellolarda yalnız kaleciye uygun iddialar; liste uygulamadakiyle birebir (18 Aralık kararı)
  if not (p_kind = any(private.duel_kinds(m,pl::text,p_rival::text))) then return jsonb_build_object('ok',false,'error','mevki'); end if;
  select array_agg(mb.user_id) into us from private.members mb where mb.team_id=m.team_id and mb.status='onayli' and mb.player_id=p_rival;
  if us is null then return jsonb_build_object('ok',false,'error','uye'); end if;
  if (select count(*) from private.duels d where d.match_id=m.id and d.a=pl and d.status in ('bekliyor','kabul'))>=3 then return jsonb_build_object('ok',false,'error','dolu'); end if;
  if (select count(*) from private.duels d where d.match_id=m.id and d.b=p_rival and d.status='kabul')>=3 then return jsonb_build_object('ok',false,'error','rdolu'); end if;
  if exists(select 1 from private.duels d where d.match_id=m.id and d.kind=p_kind and d.status in ('bekliyor','kabul') and ((d.a=pl and d.b=p_rival) or (d.a=p_rival and d.b=pl))) then return jsonb_build_object('ok',false,'error','var'); end if;
  insert into private.duels(team_id,match_id,a,b,kind) values(m.team_id,m.id,pl,p_rival,p_kind) returning id into nid;
  select coalesce(nullif(trim(name),''),'Biri') into nm from public.players where id=pl;
  begin perform private.push_send(us,'⚔️ '||nm||' sana meydan okudu','“'||case p_kind when 'gol' then 'Senden çok gol atarım.' when 'asist' then 'Senden çok asist yaparım.' when 'ga' then 'Senden çok skora katkı yaparım.' when 'km' then 'Senden çok koşarım.' when 'pa' then 'Senden çok pas arası yaparım.' when 'tk' then 'Senden çok top kaparım.' when 'pas' then 'Senden çok pas yaparım.' when 'isa' then 'Paslarım seninkinden isabetli olur.' when 'tm' then 'Bu maçı biz alırız.' when 'kl2' then 'Sana en az 2 gol atarım.' when 'kl1' then 'Sana gol atarım.' when 'kk' then 'Senden az gol yerim.' when 'df0' then 'Sana gol attırmam.' else 'Bana gol atamazsın.' end||'” Var mısın?',private.team_url(m.team_id,'#duello'),'duello-'||nid); exception when others then null; end;
  return private.duel_json();
end $function$
;

CREATE OR REPLACE FUNCTION public.duel_answer(p_id bigint, p_ok boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare d private.duels; m public.matches; pl uuid:=private.my_player(); nm text; us uuid[];
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  perform private.duel_expire();
  select * into d from private.duels where id=p_id and team_id=private.cur_team() and b=pl and status='bekliyor' for update;
  if not found then return jsonb_build_object('ok',false,'error','yok'); end if;
  select * into m from public.matches where id=d.match_id;
  if coalesce(p_ok,false) then
    if m.state='kayit' and private.match_ts(m.date,m.time)>now() then return jsonb_build_object('ok',false,'error','kuruluyor'); end if;
    if m.state<>'takim' or private.match_ts(m.date,m.time)<=now() then return jsonb_build_object('ok',false,'error','closed'); end if;
    if (select count(*) from private.duels x where x.match_id=d.match_id and x.b=pl and x.status='kabul')>=3 then return jsonb_build_object('ok',false,'error','kdolu'); end if;
    update private.duels set status='kabul', answered_at=now() where id=d.id;
    -- 3. kabulden sonra bekleyen teklifler hemen düşer, gönderenin hakkı geri gelir
    if (select count(*) from private.duels x where x.match_id=d.match_id and x.b=pl and x.status='kabul')>=3 then
      declare r record; u2 uuid[]; n2 text; begin
        select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakibin') into n2 from public.players where id=pl;
        for r in update private.duels x set status='iptal', answered_at=now() where x.match_id=d.match_id and x.b=pl and x.status='bekliyor' returning x.id, x.a loop
          select array_agg(mb.user_id) into u2 from private.members mb where mb.team_id=d.team_id and mb.status='onayli' and mb.player_id=r.a;
          if u2 is not null then perform private.push_send(u2,'Teklif düştü',n2||' bu hafta kabul hakkını doldurdu. Teklif hakkın geri geldi.',private.team_url(d.team_id,'#duello'),'duellokap-'||r.id); end if;
        end loop;
      exception when others then null; end;
    end if;
  else
    update private.duels set status='red', answered_at=now() where id=d.id;
  end if;
  select coalesce(nullif(trim(name),''),'Biri') into nm from public.players where id=pl;
  select array_agg(mb.user_id) into us from private.members mb where mb.team_id=d.team_id and mb.status='onayli' and mb.player_id=d.a;
  begin if us is not null then perform private.push_send(us,case when coalesce(p_ok,false) then '⚔️ '||nm||' “Varım” dedi' else nm||' “Yokum” dedi' end,case when coalesce(p_ok,false) then 'Söz verildi. Gerisini saha söyler.' else 'Teklif hakkın geri geldi; başka birine meydan okuyabilirsin.' end,private.team_url(d.team_id,'#duello'),'duello-'||d.id); end if; exception when others then null; end;
  return private.duel_json();
end $function$
;
