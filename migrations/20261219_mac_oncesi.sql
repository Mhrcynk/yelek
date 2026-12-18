-- Maç öncesi kontrol düzeltmeleri (19 Aralık 2026) · tek paket
-- Liste: Projede claude/mac-oncesi-kontrol/0-toplu-liste.md · Geri alma: 20261219_mac_oncesi_geri.sql

-- 51 · bildirim metinleri: binlik nokta (+15.066 sikke), "A, B ve C", ek uyumu (Ozan’ın)
create or replace function private.sikke_fmt(n numeric)
 returns text language sql immutable set search_path to '' as $function$
  select case when n < 0 then '-' else '' end || regexp_replace(abs(round(coalesce(n,0)))::bigint::text, '(\d)(?=(\d{3})+$)', '\1.', 'g') $function$;
create or replace function private.liste_ve(a text[])
 returns text language sql immutable set search_path to '' as $function$
  select case when coalesce(cardinality(a),0) < 2 then a[1]
    else array_to_string(a[1:cardinality(a)-1], ', ') || ' ve ' || a[cardinality(a)] end $function$;
create or replace function private.iyelik(w text)
 returns text language plpgsql immutable set search_path to '' as $function$
declare k text := coalesce(w,''); h text; lw text; v text := 'e'; c text;
begin
  h := substring(k from '(?:^|\s)([[:alpha:]])\.$');
  if h is not null then
    k := coalesce(('{"b":"be","c":"ce","ç":"çe","d":"de","f":"fe","g":"ge","ğ":"ge","h":"he","j":"je","k":"ka","l":"le","m":"me","n":"ne","p":"pe","r":"re","s":"se","ş":"şe","t":"te","v":"ve","y":"ye","z":"ze"}'::jsonb)->>lower(h), lower(h));
  end if;
  lw := lower(replace(replace(k,'I','ı'),'İ','i'));
  for i in reverse length(lw)..1 loop c := substr(lw,i,1); if position(c in 'aeıioöuü') > 0 then v := c; exit; end if; end loop;
  return coalesce(w,'') || '’' || case when position(right(lw,1) in 'aeıioöuü') > 0 then 'n' else '' end
    || case v when 'a' then 'ın' when 'ı' then 'ın' when 'e' then 'in' when 'i' then 'in' when 'o' then 'un' when 'u' then 'un' when 'ö' then 'ün' else 'ün' end;
end $function$;


CREATE OR REPLACE FUNCTION private.tr_bet_reset()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u record; s int;
begin
  if old.state='takim' and new.state='kayit' then
    s:=coalesce(new.season,private.bet_season(new.team_id));
    for u in
      with v as (
        update private.coupons cp set void_at=now(), status='iade', payout=cp.stake, settled_at=now(), season=s
        where cp.match_id=new.id and cp.status='acik' and cp.void_at is null
        returning cp.id, cp.user_id, cp.player_id, cp.stake)
      select v.user_id, (array_agg(v.player_id))[1] pid, count(*) n, sum(v.stake) st, array_agg(v.id) ids from v group by v.user_id
    loop
      update private.bets set status='iade' where coupon_id=any(u.ids);
      if not private.bet_off(u.pid) then
        begin perform private.push_send(array[u.user_id],case when u.n>1 then 'Tahminlerin iade edildi' else 'Tahminin iade edildi' end,
          'Maçın kadrosu yeniden kurulacak; bu maça yaptığın '||case when u.n>1 then u.n||' tahmin' else 'tahmin' end
            ||' iade edildi, '||private.sikke_fmt(u.st)||' sikke hesabına geri geçti.',
          private.team_url(new.team_id,'#iddia'),'tahmin-iade-'||new.id);
        exception when others then null; end;
      end if;
    end loop;
  end if;
  return new;
end $function$
;


CREATE OR REPLACE FUNCTION private.bet_settle(m matches)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; pw uuid[]; s int; vk date; k record; z record; nm text; u uuid[]; tie boolean; tp jsonb;
begin
  select coalesce(array_agg(cp.id),'{}') into pw from private.coupons cp where cp.match_id=m.id and cp.status='kazandi' and cp.notified;
  update private.bets bb set status=case when cp.void_at is not null then 'iade' else private.bet_leg(bb.market,bb.sel,m) end
    from private.coupons cp where cp.id=bb.coupon_id and bb.match_id=m.id;
  for c in select cp.id, cp.stake,
      bool_or(b.status='kaybetti') l, bool_or(b.status='acik') o, bool_and(b.status='iade') i,
      exp(sum(ln(b.odds)) filter (where b.status='kazandi')) od
    from private.coupons cp join private.bets b on b.coupon_id=cp.id where cp.match_id=m.id group by cp.id, cp.stake loop
    if c.l then update private.coupons set status='kaybetti', payout=0, settled_at=now(), season=coalesce(m.season,private.bet_season(m.team_id)) where id=c.id;
    elsif c.o then update private.coupons set status='acik', payout=0, settled_at=null, season=null where id=c.id;
    elsif c.i then update private.coupons set status='iade', payout=stake, settled_at=coalesce(settled_at,now()), season=coalesce(m.season,season,private.bet_season(m.team_id)) where id=c.id;
    else update private.coupons set status='kazandi', payout=round(c.stake*least(999,round(coalesce(c.od,1),2)))::int, settled_at=now(), season=coalesce(m.season,private.bet_season(m.team_id)) where id=c.id;
    end if;
  end loop;
  for c in select cp.id, cp.user_id, cp.player_id, cp.status from private.coupons cp where cp.id=any(pw) and cp.status<>'kazandi' loop
    if c.status<>'acik' and not private.bet_off(c.player_id) then
      begin perform private.push_send(array[c.user_id],'Tahmin sonucu düzeltildi',
        case when c.status='iade' then 'Maç sonucu düzeltildi; bu tahmin artık iade sayılıyor.' else 'Maç sonucu düzeltildi; bu tahmin artık tutmuyor.' end,
        private.team_url(m.team_id,'#iddia/kupon/'||c.id),'tahmin-'||c.id);
      exception when others then null; end;
    end if;
    update private.coupons set notified=false where id=c.id;
  end loop;
  for c in select cp.id, cp.user_id, cp.payout, cp.stake, cp.player_id from private.coupons cp where cp.match_id=m.id and cp.status='kazandi' and not cp.notified loop
    if not private.is_minor(c.player_id) then
      begin perform private.push_send(array[c.user_id],'Tahminin tuttu! 🎉','+'||private.sikke_fmt(c.payout-c.stake)||' sikke kazandın. Toplam '||private.sikke_fmt(c.payout)||' sikke hesabına geçti.',private.team_url(m.team_id,'#iddia/kupon/'||c.id),'tahmin-'||c.id);
      exception when others then null; end;
    end if;
    update private.coupons set notified=true where id=c.id;
  end loop;
  vk:=private.bet_wk(m.date); s:=coalesce(m.season,private.bet_season(m.team_id));
  select * into k from private.bet_kral bk where bk.team_id=m.team_id and bk.wk=vk;
  if found and not exists(select 1 from private.coupons c2 join public.matches m2 on m2.id=c2.match_id
      where c2.team_id=m.team_id and c2.status='acik' and private.bet_wk(m2.date)=vk) then
    select * into z from private.bet_wwins(m.team_id, s) ww where ww.wk=vk;
    if not found then
      delete from private.bet_kral bk where bk.team_id=m.team_id and bk.wk=vk;
      if vk >= (now() at time zone 'Europe/Istanbul')::date - 14 then
        begin perform private.push_send(private.bet_adults(m.team_id),'Tahmin kralı düzeltildi',
          'Maç sonucu düzeltildi; bu hafta artıda bitiren olmadığı için tahmin kralı çıkmadı.',
          private.team_url(m.team_id,'#iddia/kral'),'tkral-'||vk||'-d');
        exception when others then null; end;
      end if;
    elsif z.pid<>k.player_id or z.net<>k.net or array_remove(z.co,z.pid)::uuid[] is distinct from k.co then
      tp:=private.bet_wtop(m.team_id, vk);
      update private.bet_kral bk set player_id=z.pid, net=z.net, top=tp, co=array_remove(z.co,z.pid) where bk.team_id=m.team_id and bk.wk=vk;
      if (z.pid||array_remove(z.co,z.pid)) @> (k.player_id||k.co) and (k.player_id||k.co) @> (z.pid||array_remove(z.co,z.pid)) then
        null;
      elsif vk >= (now() at time zone 'Europe/Istanbul')::date - 14 then
        u:=private.bet_adults(m.team_id); tie:=cardinality(array_remove(z.co,z.pid))>0;
        select private.liste_ve(array_agg(coalesce(p.name,'Biri') order by x.o)) into nm
          from unnest(z.pid||array_remove(z.co,z.pid)) with ordinality x(id,o) left join public.players p on p.id=x.id;
        begin perform private.push_send(u,'Tahmin kralı düzeltildi 👑',
          'Maç sonucu düzeltildi. Haftanın tahmin '||case when tie then 'kralları: ' else 'kralı: ' end||nm||' (+'||private.sikke_fmt(z.net)||' sikke).',
          private.team_url(m.team_id,'#iddia/kral'),'tkral-'||vk||'-d');
        exception when others then null; end;
      end if;
    end if;
  end if;
  begin perform private.bet_announce(m.team_id); exception when others then null; end;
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
          case when tie then '+'||private.sikke_fmt(z.net)||' sikkeyle haftayı birlikte kazandılar. Ödül: gelecek maçta takımları yelek giymiyor. Töreni izle.'
               else '+'||private.sikke_fmt(z.net)||' sikke ile haftayı kazandı. Ödülü: gelecek maçta takımı yelek giymiyor. Töreni izle.' end,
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


CREATE OR REPLACE FUNCTION private.bet_skral_push()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare k record; nm text; tie boolean;
begin
  for k in select * from private.bet_skral where not pushed for update skip locked loop
    if k.created_at > now()-interval '3 days' then
      tie:=cardinality(k.co)>0;
      select private.liste_ve(array_agg(coalesce(p.name,'Biri') order by x.o)) into nm
        from unnest(k.player_id||k.co) with ordinality x(id,o) left join public.players p on p.id=x.id;
      begin perform private.push_send(private.bet_adults(k.team_id),
        k.season||(case when tie then '. Sezonun tahmin kralları: ' else '. Sezonun tahmin kralı: ' end)||nm||' 👑',
        case when tie then '+'||private.sikke_fmt(k.net)||' sikkeyle sezonu birlikte zirvede bitirdiler. Unvan ikisinin; yeni sezonda herkes yine 5.000 sikkeyle başlıyor.'
             else '+'||private.sikke_fmt(k.net)||' sikke ile sezonu zirvede bitirdi. Unvan onun; yeni sezonda herkes yine 5.000 sikkeyle başlıyor.' end,
        private.team_url(k.team_id,'#iddia/skral'),'tkral-s'||k.season);
      exception when others then null; end;
    end if;
    update private.bet_skral set pushed=true where team_id=k.team_id and season=k.season;
  end loop;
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
    where f.team_id=c.team_id and f.target=c.player_id and not private.is_minor(f.follower);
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
      case when new.status='kazandi' then '+'||private.sikke_fmt(new.payout-new.stake)||' sikke' else private.sikke_fmt(new.stake)||' sikke gitti' end);
    if new.status='kazandi' then
      insert into private.bet_notes(team_id,target,actor,kind,coupon_id,body) values(new.team_id,null,new.player_id,'tuttu',new.id,'+'||private.sikke_fmt(new.payout-new.stake)||' sikke');
    end if;
  end if;
  return new;
end $function$
;
-- Maç öncesi kontrol düzeltmeleri (19 Aralık 2026)
-- Kaynak: claude/mac-oncesi-kontrol/0-toplu-liste.md
-- Geri alma: 20261219_mac_oncesi_geri.sql (önceki tanımlar)

-- 1 · Düello konu kısıtı: yeni iddialar (kl1, kk, df0) kaydedilebilsin, "not" çıksın (canlıda 'not' konulu düello yok)
alter table private.duels drop constraint duels_kind_check;
alter table private.duels add constraint duels_kind_check check (kind = any (array['gol','asist','ga','km','pa','tk','pas','isa','tm','kl2','kl0','kl1','kk','df0']));


-- 3 · Mevki: sahadaki yerin adı esas (uygulamadaki duGrp ile birebir). Yükseklik yalnız ad yoksa.
create or replace function private.duel_grp(m public.matches, pid text)
 returns text language plpgsql stable security definer set search_path to '' as $function$
declare sd text; L jsonb; P jsonb; F text; i int := -1; lab text; ep text; pp text; c text;
  yp constant jsonb := '{"KL":"KL","SLB":"DF","STP":"DF","SĞB":"DF","DOS":"DF","MO":"OS","MOO":"OS","SLO":"OS","SĞO":"OS","SLK":"FV","SNT":"FV","SĞK":"FV"}';
  ef constant jsonb := '{"KL":"KL","STP":"DF","SĞB":"DF","SLB":"DF","DOS":"OS","MO":"OS","MOO":"OS","SĞO":"OS","SLO":"OS","SĞK":"FV","SLK":"FV","SNT":"FV"}';
  fs constant jsonb := '{"2-3-1":["KL","DF","DF","OS","OS","OS","FV"],"3-2-1":["KL","DF","DF","DF","OS","OS","FV"],"2-1-2-1":["KL","DF","DF","OS","OS","OS","FV"],"2-1-1-2":["KL","DF","DF","OS","OS","FV","FV"],"3-1-1-1":["KL","DF","DF","DF","OS","OS","FV"],"2-2-2":["KL","DF","DF","OS","OS","FV","FV"],"3-1-2":["KL","DF","DF","DF","OS","FV","FV"],"2-1-3":["KL","DF","DF","OS","FV","FV","FV"],"2-4":["KL","DF","DF","OS","OS","OS","OS"],"3-3":["KL","DF","DF","DF","OS","OS","OS"],"2-1-2-1 S9":["KL","DF","DF","OS","OS","OS","OS"]}';
begin
  sd := case when coalesce(m.team_a,'[]'::jsonb) ? pid then 'A' when coalesce(m.team_b,'[]'::jsonb) ? pid then 'B' end;
  select pl.epos, pl.pos into ep, pp from public.players pl where pl.id::text = pid;
  if sd is null then return coalesce(yp->>ep,'OS'); end if;
  L := coalesce(case when sd='A' then m.lineup_a else m.lineup_b end,'[]'::jsonb); P := case when sd='A' then m.pos_a else m.pos_b end; F := case when sd='A' then m.form_a else m.form_b end;
  if jsonb_typeof(L)='array' then
    for j in 0..jsonb_array_length(L)-1 loop if L->>j = pid then i := j; exit; end if; end loop;
  end if;
  if i = 0 then return 'KL'; end if;
  if i > 0 and jsonb_typeof(P)='array' and jsonb_array_length(P)=7 and jsonb_typeof(P->i) is not null and jsonb_typeof(P->i) <> 'null' then
    lab := case when jsonb_typeof(P->i)='array' then P->i->>2 end;
    if lab in ('KL','DF','OS','FV') then return lab; end if;
    return coalesce(yp->>lab, yp->>ep, 'OS');
  end if;
  if i > 0 and fs ? F then return coalesce(fs->F->>i,'OS'); end if;
  c := coalesce(ef->>ep, case pp when 'Kaleci' then 'KL' when 'Defans' then 'DF' when 'Forvet' then 'FV' else 'OS' end);
  return case when c='KL' then 'DF' else c end;
end $function$;

-- uygulamadaki duKinds ile birebir: iki oyuncu arasında açılabilecek iddialar
create or replace function private.duel_kinds(m public.matches, me text, ot text)
 returns text[] language plpgsql stable security definer set search_path to '' as $function$
declare sa text; sb text; ga text; gb text; k text[];
begin
  sa := case when coalesce(m.team_a,'[]'::jsonb) ? me then 'A' when coalesce(m.team_b,'[]'::jsonb) ? me then 'B' end;
  sb := case when coalesce(m.team_a,'[]'::jsonb) ? ot then 'A' when coalesce(m.team_b,'[]'::jsonb) ? ot then 'B' end;
  ga := private.duel_grp(m, me); gb := private.duel_grp(m, ot);
  if ga = 'KL' or gb = 'KL' then
    if sa is not null and sb is not null and sa <> sb then
      if ga = 'KL' and gb = 'KL' then return array['kk','isa','pas']; end if;
      if gb = 'KL' then return array['kl1','kl2','tm']; end if;
      return array['kl0','tm'];
    end if;
    return array['isa','pas'];
  end if;
  k := array['gol','asist','ga','km','pa','tk','pas','isa'];
  if sa is not null and sb is not null and sa <> sb then
    k := array['tm'] || k;
    if ga = 'DF' and gb = 'FV' then k := array['df0'] || k; end if;
  end if;
  return k;
end $function$;


-- 3 · Tahmin mevkisi de yerin adına baksın (düello ile aynı)
CREATE OR REPLACE FUNCTION private.bet_role(m matches, pid text, side text)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare L jsonb; P jsonb; sl jsonb; y numeric; ep text; pp text;
begin
  L:=case when side='A' then m.lineup_a else m.lineup_b end; P:=case when side='A' then m.pos_a else m.pos_b end;
  if jsonb_typeof(L)='array' then
    for i in 0..jsonb_array_length(L)-1 loop
      if L->>i=pid then
        if i=0 then return 'KL'; end if;
        if jsonb_typeof(P)='array' and jsonb_array_length(P)=7 and jsonb_typeof(P->i)='array' then
          sl:=P->i;
          if sl->>2='KL' then return 'KL'; end if;
          -- sahadaki yerin adı esas (düello ile aynı); yükseklik yalnız ad yoksa
          if sl->>2 in ('DF','OS','FV') then return sl->>2; end if;
          y:=(sl->>1)::numeric;
          if y is not null then
            return case when y<45 then 'DF' when y<74 then 'OS' else 'FV' end;
          end if;
        end if;
        exit;
      end if;
    end loop;
  end if;
  select pl.epos, pl.pos into ep, pp from public.players pl where pl.id::text=pid;
  if ep='KL' then return 'KL';
  elsif ep in ('SLB','STP','SĞB','DOS') then return 'DF';
  elsif ep in ('MO','MOO','SLO','SĞO') then return 'OS';
  elsif ep in ('SLK','SNT','SĞK') then return 'FV';
  end if;
  return case pp when 'Kaleci' then 'KL' when 'Defans' then 'DF' when 'Forvet' then 'FV' else 'OS' end;
end $function$
;


-- 3 · Düello: uygulamanın iddia listesi sunucuda da uygulanır; 14 · bildirim Düello sayfasını açar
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
  if exists(select 1 from private.duels d where d.match_id=m.id and d.kind=p_kind and ((d.a=pl and d.b=p_rival) or (d.a=p_rival and d.b=pl))) then return jsonb_build_object('ok',false,'error','var'); end if;
  insert into private.duels(team_id,match_id,a,b,kind) values(m.team_id,m.id,pl,p_rival,p_kind) returning id into nid;
  select coalesce(nullif(trim(name),''),'Biri') into nm from public.players where id=pl;
  begin perform private.push_send(us,'⚔️ '||nm||' sana meydan okudu','“'||case p_kind when 'gol' then 'Senden çok gol atarım.' when 'asist' then 'Senden çok asist yaparım.' when 'ga' then 'Senden çok skora katkı yaparım.' when 'km' then 'Senden çok koşarım.' when 'pa' then 'Senden çok pas arası yaparım.' when 'tk' then 'Senden çok top kaparım.' when 'pas' then 'Senden çok pas yaparım.' when 'isa' then 'Paslarım seninkinden isabetli olur.' when 'tm' then 'Bu maçı biz alırız.' when 'kl2' then 'Sana en az 2 gol atarım.' when 'kl1' then 'Sana gol atarım.' when 'kk' then 'Senden az gol yerim.' when 'df0' then 'Sana gol attırmam.' else 'Bana gol atamazsın.' end||'” Var mısın?',private.team_url(m.team_id,'#duello'),'duello-'||nid); exception when others then null; end;
  return private.duel_json();
end $function$
;


-- 14 · düello bildirimi Düello sayfasını açar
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
  else
    update private.duels set status='red', answered_at=now() where id=d.id;
  end if;
  select coalesce(nullif(trim(name),''),'Biri') into nm from public.players where id=pl;
  select array_agg(mb.user_id) into us from private.members mb where mb.team_id=d.team_id and mb.status='onayli' and mb.player_id=d.a;
  begin if us is not null then perform private.push_send(us,case when coalesce(p_ok,false) then '⚔️ '||nm||' “Varım” dedi' else nm||' “Yokum” dedi' end,case when coalesce(p_ok,false) then 'Söz verildi. Gerisini saha söyler.' else 'Teklif hakkın geri geldi; başka birine meydan okuyabilirsin.' end,private.team_url(d.team_id,'#duello'),'duello-'||d.id); end if; exception when others then null; end;
  return private.duel_json();
end $function$
;


-- 14 · düello bildirimi Düello sayfasını açar
CREATE OR REPLACE FUNCTION public.duel_cancel(p_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare pl uuid:=private.my_player(); d private.duels; nm text; us uuid[];
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  perform private.duel_expire();
  delete from private.duels where id=p_id and team_id=private.cur_team() and a=pl and status='bekliyor' returning * into d;
  if d.id is null then return jsonb_build_object('ok',false,'error','yok'); end if;
  select coalesce(nullif(trim(name),''),'Biri') into nm from public.players where id=pl;
  select array_agg(user_id) into us from private.members where team_id=d.team_id and status='onayli' and player_id=d.b;
  begin if us is not null then perform private.push_send(us,nm||' meydan okumayı geri çekti','Bu düello iptal oldu.',private.team_url(d.team_id,'#duello'),'duello-'||d.id); end if; exception when others then null; end;
  return private.duel_json();
end $function$
;


-- 14 · düello bildirimi Düello sayfasını açar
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
        elsif d.kind in ('tm','kk') then
          mv := case when coalesce(m.team_a,'[]'::jsonb) ? pid::text then m.score_a else m.score_b end;
          ov := case when coalesce(m.team_a,'[]'::jsonb) ? ot::text then m.score_a else m.score_b end;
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
          else 'saha verisi eksik olduğu için sonuç çıkmadı.' end;
      else
        tt := case when nw = 1 then '⚔️ Haklı çıktın' when nl = 1 then '⚔️ Bu sefer olmadı' else '⚔️ Düello berabere' end;
        bd := lab || case when mv is not null and ov is not null then ': sen ' || private.duel_num(mv) || ', ' || onm || ' ' || private.duel_num(ov) else '' end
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


-- 14 · düello bildirimi Düello sayfasını açar
CREATE OR REPLACE FUNCTION private.duel_king_set(m matches, p_quiet boolean DEFAULT false)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  d private.duels; w text; T jsonb := '{}'::jsonb; pend jsonb := '{}'::jsonb;
  n int := 0; np int := 0; trk boolean; top jsonb; ks uuid[]; old private.duel_kings;
  t0 jsonb; lw int; ll int; ln int; lp int; xw int; xl int; xn int; e record; ok boolean;
  nm text; us uuid[]; oldks uuid[];
begin
  if m.state <> 'bitti' or m.score_a is null or m.score_b is null then return; end if;
  trk := m.track is not null and jsonb_typeof(m.track) = 'object' and m.track <> '{}'::jsonb;

  for d in select * from private.duels where match_id = m.id and status = 'kabul'
      and (coalesce(m.team_a,'[]'::jsonb)||coalesce(m.team_b,'[]'::jsonb)) ? a::text
      and (coalesce(m.team_a,'[]'::jsonb)||coalesce(m.team_b,'[]'::jsonb)) ? b::text loop
    w := private.duel_win(d, m);
    if w is null then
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
      select array_agg((x->>'p')::uuid order by ord) into ks
        from jsonb_array_elements(top) with ordinality as a(x, ord)
        where (x->>'w')::int = lw and (x->>'l')::int = ll and (x->>'n')::int = ln;
      if array_length(ks,1) > 3 then ks := null; end if;
    else
      lp := coalesce((pend->>(t0->>'p'))::int, 0);
      ok := true;
      for e in select k as p from (select jsonb_object_keys(T) k union select jsonb_object_keys(pend)) z where k <> t0->>'p' loop
        xw := coalesce((T->(e.p)->>'w')::int,0) + coalesce((pend->>(e.p))::int,0);
        xl := coalesce((T->(e.p)->>'l')::int,0);
        xn := coalesce((T->(e.p)->>'n')::int,0) + coalesce((pend->>(e.p))::int,0);
        if not (lw > xw or (lw = xw and (ll+lp) < xl) or (lw = xw and (ll+lp) = xl and (ln+lp) > xn)) then ok := false; exit; end if;
      end loop;
      if not ok then return; end if;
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
        select private.liste_ve(array_agg(coalesce(nullif(trim(pl.name),''),'Biri') order by u.ord)) into nm
          from unnest(ks) with ordinality u(id, ord) join public.players pl on pl.id = u.id;
        select array_agg(mb.user_id) into us from private.members mb where mb.team_id = m.team_id and mb.status = 'onayli';
        if us is not null then
          perform private.push_send(us,
            case when array_length(ks,1) > 1 then '👑 Haftanın düello kralları: ' else '👑 Haftanın düello kralı: ' end || nm,
            case when array_length(ks,1) > 1 then 'Zirvede eşitlik: ' else '' end || lw || ' kazandı · ' || ll || ' kaybetti. +500 sikke ve taç ' || case when array_length(ks,1) > 1 then 'onların.' else 'onun.' end,
            private.team_url(m.team_id,'#duello'), 'duellokral-' || m.id);
        end if;
      exception when others then null; end;
    end if;
    update private.duel_kings set notified_at = now() where match_id = m.id;
  end if;
end $function$
;


CREATE OR REPLACE FUNCTION private.duel_expire()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare n int := 0; d record; us uuid[]; nm text;
begin
  for d in update private.duels set status = 'iptal', answered_at = now()
     where status = 'bekliyor' and expires_at <= now() returning id, team_id, a, b, kind loop
    n := n + 1;
    -- 18 · cevap gelmeyen teklifte teklif edene haber (hak geri gelir)
    begin
      select array_agg(mb.user_id) into us from private.members mb where mb.team_id=d.team_id and mb.status='onayli' and mb.player_id=d.a;
      select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakibin') into nm from public.players where id=d.b;
      if us is not null then perform private.push_send(us,'Cevap gelmedi',nm||' 1 saat içinde cevap vermedi. Teklif hakkın geri geldi.',private.team_url(d.team_id,'#duello'),'duellokap-'||d.id); end if;
    exception when others then null; end;
  end loop;
  begin perform private.duel_void_old(); exception when others then null; end;
  return n;
end $function$
;


-- 4 · "Geçen maçtakileri ekle": döngü değişkeni id, matches.id ile çakışıyordu
CREATE OR REPLACE FUNCTION public.admin_set_roster(p_pin text, p_match uuid, p_ids uuid[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare m public.matches; r jsonb := '{}'; a jsonb := '{}'; i int := 0; pid uuid; t bigint := (extract(epoch from now())*1000)::bigint;
begin
  if not private.pin_ok(p_pin) then return private.deny(); end if;
  select * into m from public.matches where id = p_match and team_id = private.cur_team() for update;
  if not found or m.state <> 'kayit' then return jsonb_build_object('ok',false,'error','closed'); end if;
  if coalesce(array_length(p_ids,1),0) > 40 then return jsonb_build_object('ok',false,'error','value'); end if;
  foreach pid in array coalesce(p_ids,'{}') loop
    if exists(select 1 from public.players where players.id = pid and team_id = m.team_id and not archived) then
      r := r || jsonb_build_object(pid::text,'g'); a := a || jsonb_build_object(pid::text, t + i); i := i + 1;
    end if;
  end loop;
  update public.matches set rsvp = r, rsvp_at = a, late = '{}' where id = p_match;
  return jsonb_build_object('ok', true, 'n', i);
end $function$
;


CREATE OR REPLACE FUNCTION private.kadro_guncel(o matches, n matches)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.settings; na text; nb text; ids text[]; pid text; so text; sn text; lo boolean; ln boolean;
  msg jsonb := '{}'::jsonb; t text; r record; c int := 0; opool text[]; npool text[];
begin
  if n.state <> 'takim' or coalesce(n.archived,false) or coalesce(n.kind,'ic') <> 'ic' then return 0; end if;
  if not exists(select 1 from private.push_log where match_id = n.id and kind = 'kadro') then return 0; end if;
  -- 9 · kadro ilk kez açıklanırken (bu işlemde "Kadro açıklandı" gitti) "Kadro güncellendi" gönderilmez
  if o.state is distinct from 'takim' and exists(select 1 from private.push_log where match_id = n.id and kind = 'kadro' and sent_at = now()) then return 0; end if;
  if now() >= private.match_ts(n.date,n.time) then return 0; end if;
  select * into s from public.settings where id = n.team_id;
  na := coalesce(nullif(n.name_a,''),s.team_a_name,'A takımı'); nb := coalesce(nullif(n.name_b,''),s.team_b_name,'B takımı');
  opool := private.fz_side(o,'A')||private.fz_side(o,'B'); npool := private.fz_side(n,'A')||private.fz_side(n,'B');

  select array_agg(distinct x) into ids from (
    select jsonb_array_elements_text(coalesce(o.team_a,'[]'::jsonb)||coalesce(o.team_b,'[]'::jsonb)) x
    union select jsonb_array_elements_text(coalesce(n.team_a,'[]'::jsonb)||coalesce(n.team_b,'[]'::jsonb))) z;
  foreach pid in array coalesce(ids,'{}') loop
    so := case when coalesce(o.team_a,'[]'::jsonb) ? pid then 'A' when coalesce(o.team_b,'[]'::jsonb) ? pid then 'B' end;
    sn := case when coalesce(n.team_a,'[]'::jsonb) ? pid then 'A' when coalesce(n.team_b,'[]'::jsonb) ? pid then 'B' end;
    lo := pid = any(opool); ln := pid = any(npool);
    t := case
      when so is null and sn is not null then 'Kadroya alındın · takımın '||case sn when 'A' then na else nb end||case when ln then '.' else ', yedek.' end
      when so is not null and sn is null then 'Bu hafta kadroda değilsin artık.'
      when so <> sn then 'Takımın değişti · artık '||case sn when 'A' then na else nb end||case when ln then '.' else ', yedek.' end
      when lo and not ln then 'Yedeğe alındın.'
      when ln and not lo then 'İlk dizilişe alındın.'
      end;
    if t is not null then msg := msg || jsonb_build_object(pid, jsonb_build_array(t)); end if;
  end loop;

  for r in select mb.user_id, mb.player_id from private.members mb
            where mb.team_id = n.team_id and mb.status = 'onayli' and mb.player_id is not null and msg ? mb.player_id::text loop
    perform private.push_send(array[r.user_id], 'Kadro güncellendi',
      (select string_agg(v,' ') from jsonb_array_elements_text(msg->(r.player_id::text)) v),
      private.team_url(n.team_id,'#mac/kadrolar'), 'kadro-guncel-'||n.id);
    c := c + 1;
  end loop;
  return c;
end $function$
;


CREATE OR REPLACE FUNCTION private.push_sonuc_fallback()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare m public.matches;
begin
  for m in select * from public.matches x where x.state='bitti' and not coalesce(x.archived,false) and coalesce(x.kind,'') not in ('ext','dis')
    and not (x.vote_on and x.vote_closed_at is null)
    and not private.trk_bekliyor(x)
    and greatest(x.finished_at, coalesce(x.vote_closed_at, x.finished_at)) between now()-interval '1 day' and now()-interval '5 minutes'
    and x.notes is not null -- 6 · notlar hesaplanmadan "Maç bitti" gitmez
    and not exists(select 1 from private.push_log l where l.match_id=x.id and l.kind='sonuc') loop
    perform private.push_sonuc(m);
  end loop;
end $function$
;

-- 7 · Kadro yeniden kurulurken (erteleme, kadroyu yeniden aç) o maçın düelloları iptal olur, iki tarafa haber gider (kuponlardaki gibi).
-- Kayıt silinir: yeni kadro kurulunca aynı rakiple aynı iddia yeniden açılabilir.
create or replace function private.tr_duel_reset()
 returns trigger language plpgsql security definer set search_path to '' as $function$
declare d record; us uuid[]; na text; nb text;
begin
  if old.state='takim' and new.state='kayit' then
    for d in delete from private.duels x where x.match_id=new.id and x.status in ('bekliyor','kabul') returning x.id, x.team_id, x.a, x.b loop
      begin
        select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakibin') into na from public.players where id=d.a;
        select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakibin') into nb from public.players where id=d.b;
        select array_agg(mb.user_id) into us from private.members mb where mb.team_id=d.team_id and mb.status='onayli' and mb.player_id=d.a;
        if us is not null then perform private.push_send(us,'Düello iptal',nb||' ile düellon iptal oldu: maçın kadrosu yeniden kurulacak. Hakkın geri geldi.',private.team_url(d.team_id,'#duello'),'duellokap-'||d.id); end if;
        select array_agg(mb.user_id) into us from private.members mb where mb.team_id=d.team_id and mb.status='onayli' and mb.player_id=d.b;
        if us is not null then perform private.push_send(us,'Düello iptal',na||' ile düellon iptal oldu: maçın kadrosu yeniden kurulacak.',private.team_url(d.team_id,'#duello'),'duellokap-'||d.id||'-b'); end if;
      exception when others then null; end;
    end loop;
  end if;
  return new;
end $function$;
drop trigger if exists duel_reset on public.matches;
create trigger duel_reset after update of state on public.matches for each row when ((old.state = 'takim'::text) and (new.state = 'kayit'::text)) execute function private.tr_duel_reset();

-- geri alma için bildirim ayarlarının yedeği
create table if not exists backup.push_prefs_20261219 as select * from private.push_prefs;

-- 15 · Sessiz saat: herkes için varsayılan açık, 00.00–08.00; gece düşen her bildirim 08.00'e ertelenir (hiçbiri kaybolmaz)
alter table private.push_prefs alter column quiet set default true;
update private.push_prefs set quiet = true where quiet = false;
create or replace function private.push_sessiz_an()
 returns boolean language sql stable set search_path to '' as $function$ select (now() at time zone 'Europe/Istanbul')::time < time '08:00' $function$;
create or replace function private.push_sessiz(u uuid)
 returns boolean language sql stable set search_path to '' as $function$ select coalesce((select quiet from private.push_prefs where user_id=u),true) $function$;


CREATE OR REPLACE FUNCTION private.push_send(p_users uuid[], p_title text, p_body text, p_url text, p_tag text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; cat text:=private.push_cat(coalesce(p_tag,'')); u uuid;
begin
  if p_users is null or cardinality(p_users)=0 then return; end if;
  if cat is not null then
    select array_agg(x) into p_users from unnest(p_users) x
      where x is not null and not exists(select 1 from private.push_prefs pp where pp.user_id=x and cat=any(pp.off));
    if p_users is null then return; end if;
  end if;
  if private.push_sessiz_an() then
    -- sessiz saat (00.00–08.00, varsayılan açık): her bildirim sabah 08.00'e ertelenir, hiçbiri düşmez (18 Aralık kararı)
    for u in select x from unnest(p_users) x
        where x is not null and private.push_sessiz(x)
          and exists(select 1 from private.push_subs s where s.user_id=x) loop
      perform private.push_kuyruga(u,coalesce(p_tag,'genel-'||md5(coalesce(p_title,'')||coalesce(p_body,''))),p_title,p_body,p_url,null,null,private.push_sabah8());
    end loop;
    select array_agg(x) into p_users from unnest(p_users) x
      where x is not null and not private.push_sessiz(x);
    if p_users is null then return; end if;
  end if;
  if not exists(select 1 from private.push_subs where user_id=any(p_users)) then return; end if;
  p_title:=private.push_baslik(p_tag,p_title);
  select * into c from private.push_cfg where id=1;
  perform net.http_post(url:=c.fn_url,body:=jsonb_build_object('users',to_jsonb(p_users),'title',p_title,'body',p_body,'url',p_url,'tag',p_tag),
    headers:=jsonb_build_object('Content-Type','application/json','x-push-key',c.push_key));
end $function$
;


CREATE OR REPLACE FUNCTION private.push_flush()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare q private.push_queue; mid uuid;
begin
  for q in delete from private.push_queue where due<=now() returning * loop
    begin
      -- sabaha ertelenen "Oylama açıldı": oylama kapandıysa gönderilmez
      if q.tag ~ '^oylama-' then
        mid:=nullif(substring(q.tag from '^oylama-(.*)$'),'')::uuid;
        if exists(select 1 from public.matches x where x.id=mid and x.vote_closed_at is not null) then continue; end if;
      end if;
      -- sabaha ertelenen düello teklifi: teklif artık beklemiyorsa (süresi doldu, geri çekildi) gönderilmez
      if q.tag ~ '^duello-[0-9]+$' and q.title like '%meydan okudu%'
         and not exists(select 1 from private.duels d where d.id=substring(q.tag from '^duello-([0-9]+)$')::bigint and d.status='bekliyor') then continue; end if;
      perform private.push_send(array[q.user_id],
        case when q.n>1 and q.stitle is not null then replace(q.stitle,'{n}',q.n::text) else q.title end,
        case when q.n>1 and q.sbody is not null then q.sbody else q.body end,
        q.url,q.tag);
      insert into private.push_recent(user_id,tag,sent_at) values(q.user_id,q.tag,now())
        on conflict(user_id,tag) do update set sent_at=now();
    exception when others then null; end;
  end loop;
  delete from private.push_recent where sent_at<now()-interval '2 days';
end $function$
;


CREATE OR REPLACE FUNCTION public.push_prefs_get()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select jsonb_build_object('ok',true,
  'off',coalesce((select to_jsonb(off) from private.push_prefs where user_id=auth.uid()),'[]'::jsonb),
  'quiet',coalesce((select quiet from private.push_prefs where user_id=auth.uid()),true)) $function$
;

-- 17 · Ayarlar'a Kupa ve Sezon anahtarları
CREATE OR REPLACE FUNCTION public.push_prefs_set(p_off text[], p_quiet boolean DEFAULT NULL::boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o text[]; q boolean;
begin
  if auth.uid() is null then return jsonb_build_object('ok',false,'error','auth'); end if;
  select coalesce(array_agg(distinct x),'{}') into o from unnest(coalesce(p_off,'{}')) x where x in ('mac','kupa','sezon','duello','kupon','arkadas','yaris','sohbet','oda');
  insert into private.push_prefs(user_id,off,quiet) values (auth.uid(),o,coalesce(p_quiet,true))
    on conflict (user_id) do update set off=excluded.off, quiet=coalesce(p_quiet,private.push_prefs.quiet), updated_at=now()
    returning quiet into q;
  return jsonb_build_object('ok',true,'off',to_jsonb(o),'quiet',q);
end $function$
;


CREATE OR REPLACE FUNCTION private.push_cat(p_tag text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$ select case
  when p_tag ~ '^kupa-' then 'kupa'
  when p_tag ~ '^(sezon|odul|sampiyon)-' then 'sezon'
  when p_tag ~ '^(kadro|fkadro|sonuc|fsonuc|oylama|oylamakapat)-' then 'mac'
  when p_tag ~ '^(duello|duellos|duellokral|duellokap)-' then 'duello'
  when p_tag ~ '^(tahmin|tyorum|ttepki)-' then 'kupon'
  when p_tag ~ '^(tkupon|tbuyuk|ttuttu)-' then 'arkadas'
  when p_tag ~ '^tkral-' then 'yaris'
  when p_tag ~ '^(oda|odah)-' then 'sohbet'
  when p_tag ~ '^(odad|odan|odam|odagorev|odamark)-' then 'oda'
  else null end $function$
;
-- Maç bildirimini kapatmış olanlar kupa ve sezon bildirimini de kapalı bulsun (seçimleri korunur)
update private.push_prefs set off = (select array_agg(distinct x) from unnest(off || array['kupa','sezon']) x), updated_at=now() where 'mac' = any(off);


CREATE OR REPLACE FUNCTION private.push_bulten()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare m public.matches; r record; na text; nb text; base text; nt text; ek text; nloc timestamp:=now() at time zone 'Europe/Istanbul'; sl int; nd int;
  c jsonb; kn text; kw uuid; kup text; sx text;
begin
  if extract(hour from nloc)<9 or extract(hour from nloc)>=22 then return; end if;
  for m in select * from public.matches x where x.state='bitti' and not coalesce(x.archived,false) and coalesce(x.kind,'ic')='ic'
      and not (x.vote_on and x.vote_closed_at is null)
      and not private.trk_bekliyor(x)
      and x.date::date < nloc::date and x.date::date >= nloc::date-6
      and not exists(select 1 from private.push_log l where l.match_id=x.id and l.kind='bulten') loop
    insert into private.push_log(match_id,kind) values(m.id,'bulten') on conflict do nothing;
    if not found then continue; end if;
    select coalesce(nullif(m.name_a,''),st.team_a_name,'A takımı'),coalesce(nullif(m.name_b,''),st.team_b_name,'B takımı'),coalesce(st.season_len,8),st.cup into na,nb,sl,c from public.settings st where st.id=m.team_id;
    base := case when coalesce(m.score_a,0)>coalesce(m.score_b,0) then na||' '||coalesce(m.score_a,0)||'–'||coalesce(m.score_b,0)||' kazandı.'
                 when coalesce(m.score_a,0)<coalesce(m.score_b,0) then nb||' '||coalesce(m.score_b,0)||'–'||coalesce(m.score_a,0)||' kazandı.'
                 else na||' – '||nb||' '||coalesce(m.score_a,0)||'–'||coalesce(m.score_b,0)||' berabere bitti.' end;
    kup := '';
    begin
      kn := case when c is not null then private.kupa_mac_dugum(c,m.id) end;
      if kn is not null then
        kw := private.kupa_galip(c,kn);
        if kw is null then kup := ' Kupa '||private.kupa_tur_ad((private.kupa_dugum(c,kn)->>'r')::int)||': penaltı sonucu bekleniyor.';
        elsif (private.kupa_dugum(c,kn)->>'r')::int=4 then kup := ' Yelek Kupası şampiyonu: '||private.ilk_ad(kw)||'.';
        else
          kup := ' Kupa '||private.kupa_tur_ad((private.kupa_dugum(c,kn)->>'r')::int)||': '||private.ilk_ad(kw)||' tur atladı'
                 ||case when nullif(c->'res'->kn->>'pen','') is not null and m.score_a=m.score_b then ' (pen.)' else '' end||'.';
          sx := private.kupa_sonraki(c);
          if sx is not null then kup := kup||' Sıradaki kupa maçı: '||private.ilk_ad(private.kupa_taraf(c,sx,'a'))||' – '||private.ilk_ad(private.kupa_taraf(c,sx,'b'))||'.'; end if;
        end if;
      end if;
    exception when others then kup := ''; end;
    for r in select user_id, player_id from private.members where status='onayli' and team_id=m.team_id loop
      nt := '';
      begin
        if r.player_id is not null and coalesce(m.notes->(r.player_id::text)->>'n', m.calc->'p'->(r.player_id::text)->>'pts') is not null then
          nt := ' Notun '||replace(to_char(round(coalesce(m.notes->(r.player_id::text)->>'n', m.calc->'p'->(r.player_id::text)->>'pts')::numeric,1),'FM990.0'),'.',',')||'.';
        end if;
      exception when others then nt := ''; end;
      select coalesce(' '||string_agg(b.txt,' ' order by b.kind),'') into ek from private.bulten_satir b where b.match_id=m.id and b.player_id=r.player_id;
      continue; -- 16 · haftanın bülteni kaldırıldı; bildirim gitmez (sezon bitti bildirimi aşağıda kalır)
      perform private.push_send(array[r.user_id],'Haftanın bülteni hazır',base||nt||kup||ek||' Haftanın yedisi, seriler ve tablodaki yerin bültende.',private.team_url(m.team_id,'#m/'||m.id||'/bulten'),'bulten-'||m.id);
    end loop;
    delete from private.bulten_satir where match_id=m.id;
    if m.season is not null then
      select count(*) into nd from public.matches y where y.team_id=m.team_id and y.season=m.season and y.state='bitti' and not coalesce(y.archived,false) and coalesce(y.kind,'ic')='ic';
      if nd>=greatest(2,sl) and not exists(select 1 from private.push_log l join public.matches y on y.id=l.match_id where l.kind='odul' and y.team_id=m.team_id and y.season=m.season) then
        insert into private.push_log(match_id,kind) values(m.id,'odul') on conflict do nothing;
        perform private.push_send(array(select user_id from private.members where status='onayli' and team_id=m.team_id), m.season||'. sezon bitti','Ödül töreni hazır: şampiyon, sezonun oyuncusu ve mevkilerin en iyileri.',private.team_url(m.team_id,'#lig'),'odul-'||m.team_id||'-'||m.season);
      end if;
    end if;
  end loop;
  delete from private.bulten_satir where created_at<now()-interval '8 days';
end $function$
;


-- 19 · katılma isteği: yeni kart isteyenin adı ve mevkisi yazsın
CREATE OR REPLACE FUNCTION private.tr_push_join()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid[]; nm text; cl text;
begin
  if new.status='bekliyor' and (tg_op='INSERT' or old.status is distinct from 'bekliyor') then
    select array_agg(user_id) into u from private.members where status='onayli' and role='yonetici' and team_id=new.team_id;
    nm:=coalesce(nullif(new.name,''),new.email,'Biri');
    cl:=(select name from public.players where id=new.claim_player);
    perform private.push_send(u,'Katılma isteği',
      nm||' takıma katılmak istiyor. '||case when cl is not null then 'Kendini '||cl||' olarak tanıttı. '
        when new.new_card is not null then 'Yeni kart istiyor: '||coalesce(nullif(new.new_card->>'name',''),nm)
          ||coalesce(', '||case new.new_card->>'epos' when 'KL' then 'kaleci' when 'STP' then 'stoper' when 'SĞB' then 'sağ bek' when 'SLB' then 'sol bek' when 'DOS' then 'defansif orta saha' when 'MO' then 'merkez orta saha' when 'MOO' then 'ofansif orta saha' when 'SĞO' then 'sağ orta saha' when 'SLO' then 'sol orta saha' when 'SĞK' then 'sağ kanat' when 'SLK' then 'sol kanat' when 'SNT' then 'santrafor' end,'')||'. '
        else 'Kart seçmedi. ' end||'Onaylamak için dokun.',private.team_url(new.team_id,'#uyeler'),'join-'||new.user_id);
  elsif tg_op='UPDATE' and new.status='onayli' and old.status is distinct from 'onayli' then
    cl:=(select name from public.players where id=new.player_id);
    perform private.push_send(array[new.user_id],'Takıma alındın',
      'Artık uygulamanın tamamını görebilirsin.'||coalesce(' Kartın: '||cl||'.','')||' Açmak için dokun.',private.team_url(new.team_id,''),'ok-'||new.user_id);
  end if;
  return new;
end $function$
;


-- 26 · katılma ekranında başka hesaba bağlı kartlar gizlensin: bağlı kartların listesi
CREATE OR REPLACE FUNCTION public.vitrin()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with t as (select private.cur_team() id), s as (select * from public.settings where id=(select id from t))
  select jsonb_build_object(
    'gate',(select gate from s),'team',(select jsonb_build_object('name',group_name,'ig',ig,'slug',slug) from s),
    'anon',auth.uid() is null,
    'players',case when auth.uid() is null then '[]'::jsonb else (select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'n',split_part(p.name,' ',1)||case when position(' ' in p.name)>0 then ' '||left(reverse(split_part(reverse(p.name),' ',1)),1)||'.' else '' end)),'[]') from public.players p where p.team_id=(select id from t) and not p.guest and not p.archived) end,
    'bagli',case when auth.uid() is null then '[]'::jsonb else (select coalesce(jsonb_agg(mb.player_id),'[]') from private.members mb where mb.team_id=(select id from t) and mb.status='onayli' and mb.player_id is not null and mb.user_id<>auth.uid()) end,
    'next',(select jsonb_build_object('date',m.date,'time',m.time) from public.matches m where m.team_id=(select id from t) and m.state<>'bitti' and not m.archived order by m.date limit 1)) $function$
;
