-- A6 · Hesap, takımlar (8 Aralık 2026 kararları, öneri 1–9)
-- Canlıya Kontrol Merkezi uygular. Geri dönüş: canlıdaki eski işlev tanımları ilk uygulamadan önce pg_get_functiondef ile saklanmalı.

-- Öneri 1 (şikâyet bağı): private.reports.reporter zaten ON DELETE SET NULL. Değişiklik yok.

-- ── Öneri 5: yaş alt sınırı 13 ──────────────────────────────────────────────
create or replace function public.admin_set_age(p_pin text, p_id uuid, p_age integer)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
begin
  if not private.pin_ok(p_pin) then return private.deny(); end if;
  if p_age is not null and (p_age < 13 or p_age > 80) then return jsonb_build_object('ok',false,'error','value'); end if;
  update public.players set birth_year = case when p_age is null then null else extract(year from now())::int - p_age end
    where id = p_id and team_id = private.cur_team();
  return jsonb_build_object('ok', found);
end $function$;

create or replace function public.request_join(p_code text default null::text, p_player uuid default null::uuid, p_card jsonb default null::jsonb)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); t int := private.cur_team(); m private.members; meta jsonb; card jsonb := null; nm text; ep text; alt text; age int;
  okpos text[] := array['KL','STP','SĞB','SLB','DOS','MO','MOO','SĞO','SLO','SĞK','SLK','SNT'];
begin
  if u is null then return jsonb_build_object('ok',false,'error','login'); end if;
  if not exists(select 1 from public.settings where id=t and active) then return jsonb_build_object('ok',false,'error','team'); end if;
  if p_player is not null and not exists(select 1 from public.players where id=p_player and team_id=t and not archived and not coalesce(guest,false)) then return jsonb_build_object('ok',false,'error','player'); end if;
  if p_card is not null then
    if jsonb_typeof(p_card) <> 'object' then return jsonb_build_object('ok',false,'error','card'); end if;
    nm := left(regexp_replace(trim(coalesce(p_card->>'name','')),'\s+',' ','g'),40);
    ep := p_card->>'epos'; alt := nullif(p_card->>'alt','');
    age := case when (p_card->>'age') ~ '^[0-9]{1,2}$' then (p_card->>'age')::int else null end;
    if length(nm) < 3 or position(' ' in nm) = 0 then return jsonb_build_object('ok',false,'error','card_name'); end if;
    if not (ep = any(okpos)) or (alt is not null and (not (alt = any(okpos)) or alt = ep)) then return jsonb_build_object('ok',false,'error','card_pos'); end if;
    if age is null or age < 13 or age > 80 then return jsonb_build_object('ok',false,'error','card_age'); end if;
    card := jsonb_build_object('name',nm,'epos',ep,'alt',alt,'age',age);
    p_player := null;
  end if;
  select * into m from private.members where user_id=u and team_id=t;
  if found and m.status='onayli' then return jsonb_build_object('ok',true,'status','onayli'); end if;
  if found and m.status='reddedildi' and coalesce(m.decided_at,m.created_at)>now()-interval '7 days' then return jsonb_build_object('ok',false,'error','reddedildi'); end if;
  if found and m.status='bekliyor' and m.created_at>now()-interval '10 minutes' then
    update private.members set claim_player=case when card is not null then null else coalesce(p_player,claim_player) end,
      new_card=case when card is not null then card when p_player is not null then null else new_card end
      where user_id=u and team_id=t;
    return jsonb_build_object('ok',true,'status','bekliyor'); end if;
  select raw_user_meta_data into meta from auth.users where id=u;
  insert into private.members(user_id,team_id,email,name,avatar,invite_code,claim_player,new_card,status)
    values (u,t,(select email from auth.users where id=u),coalesce(meta->>'full_name',meta->>'name',card->>'name'),meta->>'avatar_url',p_code,p_player,card,'bekliyor')
    on conflict (user_id,team_id) do update set status='bekliyor', claim_player=case when excluded.new_card is not null then null else coalesce(excluded.claim_player,private.members.claim_player) end,
      new_card=coalesce(excluded.new_card, case when excluded.claim_player is not null then null else private.members.new_card end), created_at=now(), decided_at=null;
  return jsonb_build_object('ok',true,'status','bekliyor');
end $function$;

-- ── Öneri 9: takım kurulurken kurucunun kartı (ad, mevki, yaş) ───────────────
-- Eski 5 parametreli sürüm kalkar; yeni sürümde p_card isteğe bağlı (eski istemci de çalışır).
drop function if exists public.create_team(text,text,integer,text,text);
create or replace function public.create_team(p_name text, p_field text, p_day integer, p_time text, p_ig text, p_card jsonb default null)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare u uuid:=auth.uid(); t int; sl text; base text; meta jsonb; pid uuid; nm text; ep text; alt text; age int; pos text;
  att jsonb := '{"hiz":70,"sut":70,"pas":70,"dri":70,"def":70,"fiz":70}'::jsonb;
  okpos text[] := array['KL','STP','SĞB','SLB','DOS','MO','MOO','SĞO','SLO','SĞK','SLK','SNT'];
begin
  if u is null then return jsonb_build_object('ok',false,'error','login'); end if;
  if coalesce(trim(p_name),'')='' then return jsonb_build_object('ok',false,'error','name'); end if;
  if (select count(*) from public.settings where created_by=u)>=3 then return jsonb_build_object('ok',false,'error','limit'); end if;
  select raw_user_meta_data into meta from auth.users where id=u;
  nm:=left(coalesce(nullif(meta->>'full_name',''),meta->>'name','Kaptan'),40); pos:='Orta saha'; ep:=null; alt:=null; age:=null;
  if p_card is not null then
    if jsonb_typeof(p_card) <> 'object' then return jsonb_build_object('ok',false,'error','card'); end if;
    nm := left(regexp_replace(trim(coalesce(p_card->>'name','')),'\s+',' ','g'),40);
    ep := p_card->>'epos'; alt := nullif(p_card->>'alt','');
    age := case when (p_card->>'age') ~ '^[0-9]{1,2}$' then (p_card->>'age')::int else null end;
    if length(nm) < 3 or position(' ' in nm) = 0 then return jsonb_build_object('ok',false,'error','card_name'); end if;
    if not (ep = any(okpos)) or (alt is not null and (not (alt = any(okpos)) or alt = ep)) then return jsonb_build_object('ok',false,'error','card_pos'); end if;
    if age is null or age < 13 or age > 80 then return jsonb_build_object('ok',false,'error','card_age'); end if;
    pos := case when ep='KL' then 'Kaleci' when ep in ('STP','SĞB','SLB') then 'Defans' when ep in ('DOS','MO','MOO','SĞO','SLO') then 'Orta saha' else 'Forvet' end;
    if jsonb_typeof(p_card->'attrs')='object' and pg_column_size(p_card->'attrs')<=2000 then att := p_card->'attrs'; end if;
  end if;
  base:=trim(both '-' from regexp_replace(translate(lower(trim(p_name)),'çğıöşüâîû','cgiosuaiu'),'[^a-z0-9]+','-','g'));
  if base='' then base:='takim'; end if; base:=left(base,24); sl:=base;
  while exists(select 1 from public.settings where slug=sl) loop sl:=base||'-'||substr(md5(random()::text),1,3); end loop;
  insert into public.settings(group_name,field_name,day,time,team_a_name,team_b_name,season_len,season_closed,gate,slug,ig,created_by,active,pending)
    values(left(trim(p_name),40),left(coalesce(trim(p_field),''),60),coalesce(p_day,1),coalesce(nullif(p_time,''),'21:00'),'Yelekliler','Yeleksizler',8,0,true,sl,nullif(regexp_replace(coalesce(p_ig,''),'^@',''),''),u,false,true)
    returning id into t;
  perform set_config('request.headers',json_build_object('x-team',t::text)::text,true);
  insert into public.players(name,pos,attrs,team_id,epos,alt_pos,birth_year)
    values(nm,pos,att,t,ep,alt,case when age is null then null else extract(year from now())::int-age end) returning id into pid;
  insert into private.members(user_id,team_id,email,name,avatar,player_id,role,status,decided_at)
    values(u,t,(select email from auth.users where id=u),left(coalesce(nullif(meta->>'full_name',''),meta->>'name',nm),40),meta->>'avatar_url',pid,'yonetici','onayli',now());
  perform private.push_send(array['d8bac3ce-40c8-4ef7-babe-0732872cd273'::uuid],'Yeni takım isteği',nm||', '||left(trim(p_name),40)||' takımını kurmak istiyor. Onaylamak için dokun.','./#platform','team-'||t);
  return jsonb_build_object('ok',true,'id',t,'slug',sl,'pending',true);
end $function$;
grant execute on function public.create_team(text,text,integer,text,text,jsonb) to authenticated;
revoke execute on function public.create_team(text,text,integer,text,text,jsonb) from anon, public;

-- ── Öneri 7 B: vitrin maç ve gol bilgisi vermez; kart listesi yalnız giriş yapmışa ──
create or replace function public.vitrin()
 returns jsonb language sql stable security definer set search_path to ''
as $function$
  with t as (select private.cur_team() id), s as (select * from public.settings where id=(select id from t))
  select jsonb_build_object(
    'gate',(select gate from s),'team',(select jsonb_build_object('name',group_name,'ig',ig,'slug',slug) from s),
    'anon',auth.uid() is null,
    'players',case when auth.uid() is null then '[]'::jsonb else (select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'n',split_part(p.name,' ',1)||case when position(' ' in p.name)>0 then ' '||left(reverse(split_part(reverse(p.name),' ',1)),1)||'.' else '' end)),'[]') from public.players p where p.team_id=(select id from t) and not p.guest and not p.archived) end,
    'next',(select jsonb_build_object('date',m.date,'time',m.time) from public.matches m where m.team_id=(select id from t) and m.state<>'bitti' and not m.archived order by m.date limit 1)) $function$;

-- ── Öneri 3: takım silme takıma ait her şeyi siler (önce yedek) ─────────────
-- Ultimate (ult_*) tabloları yedeğe alınır ama silinmez: "ult_* tablolarına dokunacaksa önce sor" kuralı. ult_state oyuncu silinince zaten zincirleme silinir (eskisi gibi).
create or replace function private.delete_team(t integer)
 returns void language plpgsql security definer set search_path to ''
as $function$
declare r record; d jsonb; x jsonb;
begin
  if t is null or t=1 then raise exception 'korunan takım'; end if;
  perform set_config('request.headers',json_build_object('x-team',t::text)::text,true);
  d := jsonb_build_object('settings',(select to_jsonb(s) from public.settings s where s.id=t));
  -- team_id sütunu olan bütün tablolar
  for r in select c.table_schema sch, c.table_name tb from information_schema.columns c
      join information_schema.tables b on b.table_schema=c.table_schema and b.table_name=c.table_name and b.table_type='BASE TABLE'
      where c.column_name='team_id' and c.table_schema in ('public','private') and c.table_name not like '%\_bak\_%' order by 1,2 loop
    execute format('select jsonb_agg(to_jsonb(z)) from %I.%I z where z.team_id=$1', r.sch, r.tb) into x using t;
    if x is not null then d := d || jsonb_build_object(r.sch||'.'||r.tb, x); end if;
  end loop;
  -- team_id'si olmayıp maç, kupon ya da oda mesajına bağlı tablolar (bunlar zincirleme silinir)
  for r in select c.conrelid::regclass::text src, a.attname col, c.confrelid::regclass::text dst from pg_constraint c
      join pg_attribute a on a.attrelid=c.conrelid and a.attnum=c.conkey[1]
      where c.contype='f' and c.confrelid in ('public.matches'::regclass,'private.coupons'::regclass,'private.room_msgs'::regclass)
        and not exists(select 1 from pg_attribute b where b.attrelid=c.conrelid and b.attname='team_id' and not b.attisdropped) loop
    execute format('select jsonb_agg(to_jsonb(z)) from %s z where z.%I in (select id from %s where team_id=$1)', r.src, r.col, r.dst) into x using t;
    if x is not null then d := d || jsonb_build_object(r.src, x); end if;
  end loop;
  insert into backup.deleted_teams(id,name,deleted_by,data) select s.id,s.group_name,auth.uid(),d from public.settings s where s.id=t;
  delete from private.push_log where match_id in (select id from public.matches where team_id=t);
  for r in select c.table_schema sch, c.table_name tb from information_schema.columns c
      join information_schema.tables b on b.table_schema=c.table_schema and b.table_name=c.table_name and b.table_type='BASE TABLE'
      where c.column_name='team_id' and c.table_schema in ('public','private') and c.table_name not like '%\_bak\_%'
        and (c.table_schema||'.'||c.table_name) not in ('public.players','public.matches','private.members','public.settings')
        and c.table_name not like 'ult\_%' loop  -- Ultimate tabloları Kontrol Merkezi onayına kadar silinmez (yedeğe alınır); onaylanırsa bu satır kalkar
    execute format('delete from %I.%I where team_id=$1', r.sch, r.tb) using t;
  end loop;
  delete from private.members where team_id=t;
  delete from public.matches where team_id=t;
  delete from public.players where team_id=t;
  delete from public.settings where id=t;
end $function$;

-- ── Öneri 2: onay bekleyen takım hesap silmeyi engellemez ───────────────────
create or replace function public.my_account_check()
 returns jsonb language sql stable security definer set search_path to ''
as $function$
  select jsonb_build_object('solo_admin',coalesce((select jsonb_agg(s.group_name) from private.members m join public.settings s on s.id=m.team_id
    where m.user_id=auth.uid() and m.role='yonetici' and m.status='onayli' and s.active and not s.pending
      and not exists(select 1 from private.members o where o.team_id=m.team_id and o.user_id<>m.user_id and o.role='yonetici' and o.status='onayli')),'[]'::jsonb)) $function$;

-- Hesap silinirken: kişinin tek yöneticisi olduğu onay bekleyen takımlar (yedekli) silinir.
-- Üyelikler takım takım silinir (team_guard tetikleyicisi başka takımın satırını silmeye izin vermez;
-- eski sürüm birden çok takımda üye olan kişide bu yüzden hata veriyordu).
create or replace function public.delete_my_account(p_confirm text)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare u uuid:=auth.uid(); solo jsonb; r record;
begin
  if u is null then return jsonb_build_object('ok',false,'error','auth'); end if;
  if upper(trim(p_confirm)) not in ('SİL','SIL') then return jsonb_build_object('ok',false,'error','onay'); end if;
  if u='d8bac3ce-40c8-4ef7-babe-0732872cd273'::uuid then return jsonb_build_object('ok',false,'error','sahip'); end if;
  solo:=public.my_account_check()->'solo_admin';
  if jsonb_array_length(solo)>0 then return jsonb_build_object('ok',false,'error','tek_yonetici','teams',solo); end if;
  insert into backup.deleted_accounts(user_id,email,members,follows)
    select u,(select email from auth.users where id=u),
      (select coalesce(jsonb_agg(to_jsonb(m)),'[]') from private.members m where m.user_id=u),
      (select coalesce(jsonb_agg(to_jsonb(f)),'[]') from private.follows f where f.user_id=u);
  for r in select s.id from public.settings s join private.members m on m.team_id=s.id and m.user_id=u
      where s.pending and not s.active and s.id<>1 and m.role='yonetici' and m.status='onayli'
        and not exists(select 1 from private.members o where o.team_id=s.id and o.user_id<>u and o.status='onayli') loop
    perform private.delete_team(r.id);
  end loop;
  delete from private.push_subs where user_id=u;
  delete from private.follows where user_id=u;
  for r in select team_id from private.members where user_id=u loop
    perform set_config('request.headers',json_build_object('x-team',r.team_id::text)::text,true);
    delete from private.members where user_id=u and team_id=r.team_id;
  end loop;
  delete from auth.users where id=u;
  return jsonb_build_object('ok',true);
end $function$;

-- ── Öneri 4: kullanım sayımı 180 gün ───────────────────────────────────────
create or replace function private.retention_cleanup()
 returns void language plpgsql security definer set search_path to ''
as $function$
begin
  delete from private.client_errors where last_at < now()-interval '90 days';
  delete from private.usage where day < (now() at time zone 'Europe/Istanbul')::date - 180;
  delete from backup.deleted_accounts where deleted_at < now()-interval '30 days';
  delete from backup.deleted_teams where deleted_at < now()-interval '90 days';
end $function$;

-- Not: backup.deleted_teams.data anahtarları artık tablo adıyla ('public.players', 'private.room_msgs' …);
-- eski kayıtlarda 'players','matches','photos','members' vardı.
