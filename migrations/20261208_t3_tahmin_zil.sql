-- Tahmin T3 · Ekranlar, yorumlar ve bildirimler (8 Aralık kararları, claude/kararlar-8-aralik.md satır 10)
-- Temel: canlıdaki T2 (t2_tahmin, t2b_tahmin_kararlar) + T1 (t1_oran_sonuc) sürümü. Sıra: T2 → T1 → T3.
-- Bildirim yöntemi A4'ün (a4_bildirim_kuyrugu): private.push_kuyruga + 'yelek-bildirim-kuyruk' işi.
-- Canlıya UYGULANMADI. Kontrol Merkezi apply_migration ile uygular.
-- Gerçek kupon, yorum, tepki ve zil kaydı silinmez; yalnız işlevler değişir. Bu dosya bildirim göndermez.
--
-- Ö1 A: zil yalnız kişiye ait (liste 50'den 80 kayda): sana yorum, yanıt, bahsedilme, tepki, tahminin tuttu/yattı
--       + takip ettiğin kişinin tahmini ve tutan tahmini. Başkalarının tahminleri Arkadaşlar'da.
-- Ö3 B: arkadaş tahmini anlık bildirimi kalkar; maç başına günde en çok bir toplu bildirim
--       (19.00, "Bugün 4 kişi tahmin yaptı"). Tahminler kapandıktan sonraya düşecekse gönderilmez.
-- Ö4 A: beğenmeme yalnız zilde (telefona gitmez). @etiket: listeden seçilen kişi (p_men) ya da
--       elle yazılan ad yalnız tek kişiye tam uyuyorsa; önek eşleşmesi kalkar.
-- Ö6:   bildirim metinleri sadeleşir ("büyük oynadı" → "iddialı bir tahmin yaptı").
-- Ö7:   zilin "son gördüğüm" değeri sunucuda (private.bet_seen); bet_notes 'seen' döner,
--       public.bet_notes_seen yazar. Cihaz değişince zil 9+ açılmaz.
-- Ö8:   kendi tahminine tepki verilemez.
--
-- Dokunulan: public.bet_notes, public.bet_comment (yeni p_men parametresi; eski 3 parametreli
-- hali silinir, uygulama adla çağırıyor), public.bet_react, private.tr_bet_note_coupon,
-- private.tr_bet_note_react, private.bet_notify_followers.
-- Yeni: private.bet_seen (tablo), public.bet_notes_seen, private.bet_mentions.

-- ---------------------------------------------------------------- Ö7 tablo
create table if not exists private.bet_seen(
  team_id int not null,
  player_id uuid not null,
  seen bigint not null default 0,
  at timestamptz not null default now(),
  primary key(team_id, player_id));
alter table private.bet_seen enable row level security;
revoke all on private.bet_seen from public, anon, authenticated;

-- ---------------------------------------------------------------- Ö1 A + Ö7
create or replace function public.bet_notes()
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
declare pl uuid:=private.my_player(); t int:=private.cur_team();
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if private.is_minor(pl) then return jsonb_build_object('ok',true,'rows','[]'::jsonb,'seen',0); end if;
  return jsonb_build_object('ok',true,
    'seen',coalesce((select s.seen from private.bet_seen s where s.team_id=t and s.player_id=pl),0),
    'rows',coalesce((select jsonb_agg(jsonb_build_object('id',n.id,'k',n.kind,'a',n.actor,'c',n.coupon_id,'e',n.emoji,'b',n.body,'t',n.created_at,'me',n.target=pl) order by n.id desc)
    from (select * from private.bet_notes x where x.team_id=t and x.created_at>now()-interval '21 days'
      and ((x.target=pl and x.kind<>'tuttu')
        -- Ö1 A: başkalarının tahmini yalnız takip edilenden
        or (x.target is null and x.actor is distinct from pl
            and exists(select 1 from private.bet_follows f where f.team_id=t and f.follower=pl and f.target=x.actor)))
      and (x.actor is null or not private.is_minor(x.actor)) order by x.id desc limit 80) n),'[]'::jsonb));
end $function$;

create or replace function public.bet_notes_seen(p_id bigint)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare pl uuid:=private.my_player(); t int:=private.cur_team(); v bigint;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  -- ileri bir kimlik yazılamaz
  v:=least(coalesce(p_id,0),coalesce((select max(id) from private.bet_notes),0));
  insert into private.bet_seen(team_id,player_id,seen,at) values(t,pl,v,now())
    on conflict(team_id,player_id) do update set seen=greatest(private.bet_seen.seen,excluded.seen), at=now();
  return jsonb_build_object('ok',true,'seen',(select s.seen from private.bet_seen s where s.team_id=t and s.player_id=pl));
end $function$;
revoke all on function public.bet_notes_seen(bigint) from public, anon;
grant execute on function public.bet_notes_seen(bigint) to authenticated, service_role;

-- ---------------------------------------------------------------- Ö3 B + Ö6
-- kupon: zil kaydı (takip edenlerin zili için) kalır; anlık bildirim günde bir toplu
create or replace function private.tr_bet_note_coupon()
 returns trigger
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare nm text; mn boolean:=private.is_minor(new.player_id); m public.matches; due timestamptz; kap timestamptz; r record; k int; adl text;
begin
  select coalesce(name,'Biri') into nm from public.players where id=new.player_id;
  if tg_op='INSERT' then
    if mn then return new; end if;
    insert into private.bet_notes(team_id,target,actor,kind,coupon_id,body) values(new.team_id,null,new.player_id,'kupon',new.id,
      new.stake||' sikke · oran '||replace(new.odds::text,'.',','));
    -- Ö3 B: maç başına günde en çok bir toplu bildirim, 19.00'da (İstanbul)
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
          -- o günün tahmincileri (alıcının kendisi ve 18 yaş altı hariç)
          select count(distinct c.player_id), string_agg(distinct split_part(trim(p.name),' ',1),', ')
            into k, adl
            from private.coupons c join public.players p on p.id=c.player_id
            where c.match_id=new.match_id and c.player_id<>r.pid and not private.is_minor(c.player_id)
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
      case when new.status='kazandi' then '+'||(new.payout-new.stake)||' sikke' else new.stake||' sikke gitti' end);
    if new.status='kazandi' then
      insert into private.bet_notes(team_id,target,actor,kind,coupon_id,body) values(new.team_id,null,new.player_id,'tuttu',new.id,'+'||(new.payout-new.stake)||' sikke');
    end if;
  end if;
  return new;
end $function$;

-- Ö6: takip edilen kişinin bildirim metni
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
    if kind='buyuk' then perform private.push_send(u,nm||' iddialı bir tahmin yaptı ⚽',c.stake||' sikke, oran '||replace(c.odds::text,'.',',')||'. Tahminine bak.',private.team_url(c.team_id,'#iddia/herkes/'||c.id),'tbuyuk-'||c.id);
    else perform private.push_send(u,nm||'''in tahmini tuttu 🎉','+'||(c.payout-c.stake)||' sikke kazandı.',private.team_url(c.team_id,'#iddia/herkes/'||c.id),'ttuttu-'||c.id); end if;
  exception when others then null; end;
end $function$;

-- ---------------------------------------------------------------- Ö4 A beğenmeme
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
  -- beğenmeme yalnız zilde; telefona yalnız beğeni gider
  if new.emoji='down' then return new; end if;
  select coalesce(name,'Biri') into nm from public.players where id=new.player_id;
  begin perform private.push_send(array[c.user_id],nm||' tahminini beğendi 👍','Tepkilere bak.',private.team_url(c.team_id,'#iddia/kupon/'||c.id),'ttepki-'||c.id);
  exception when others then null; end;
  return new;
end $function$;

-- ---------------------------------------------------------------- Ö8 kendi tahminine tepki yok
create or replace function public.bet_react(p_coupon uuid, p_emoji text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare pl uuid:=private.my_player(); ow uuid;
begin
  if auth.uid() is null or pl is null then return jsonb_build_object('ok',false,'error','auth'); end if;
  -- Tahmin 18 yaş altına kapalı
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
end $function$;

-- ---------------------------------------------------------------- Ö4 A etiket
-- Etiketlenecek oyuncular: listeden seçilenler (metinde hâlâ "@Ad" duruyorsa) + elle yazılan
-- "@Ad" yalnız takımda tek kişiye tam uyuyorsa. Önek eşleşmesi yok ("@ali" Alican'ı etiketlemez).
create or replace function private.bet_mentions(t int, me uuid, p_body text, p_men uuid[])
 returns table(pid uuid, uid uuid)
 language sql
 stable security definer
 set search_path to ''
as $function$
  with mb as (
    select p.id pid, m.user_id uid, lower(split_part(trim(p.name),' ',1)) fn
    from private.members m join public.players p on p.id=m.player_id
    where m.team_id=t and m.status='onayli' and p.id<>me and not private.is_minor(p.id)),
  sayi as (select fn, count(*) k from mb group by fn),
  -- metindeki @ad sözcükleri (küçük harf)
  tok as (select distinct lower(x[1]) w from regexp_matches(coalesce(p_body,''),'(?:^|\s)@([^\s@.,!?;:]+)','g') x)
  select distinct mb.pid, mb.uid from mb
  where (p_men is not null and mb.pid=any(p_men) and exists(select 1 from tok where tok.w=mb.fn))
     or exists(select 1 from tok join sayi on sayi.fn=tok.w and sayi.k=1 where tok.w=mb.fn)
$function$;

drop function if exists public.bet_comment(uuid, text, uuid);
create or replace function public.bet_comment(p_coupon uuid, p_body text, p_reply uuid DEFAULT NULL::uuid, p_men uuid[] DEFAULT NULL::uuid[])
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare pl uuid:=private.my_player(); c private.coupons; nm text; rp uuid; hk boolean:=false;
begin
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
end $function$;
revoke all on function public.bet_comment(uuid, text, uuid, uuid[]) from public, anon;
grant execute on function public.bet_comment(uuid, text, uuid, uuid[]) to authenticated, service_role;
