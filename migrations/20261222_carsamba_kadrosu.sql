-- 22 Aralık 2026 · Çarşamba kadrosu (Mihraç): kadroyu maçtan önceki çarşamba 12:30'da sistem kurar.
-- Denge hesabı yöneticinin uygulamasında yapılır, gizli plana (private.kadro_plan) yazılır; saati gelince sunucu açıklar.
-- 14 oyuncu tamam değilse, kupa kaptanı yoksa ya da plan güncel değilse kurmaz, yöneticiye haber verir.
-- Yönetici kendisi kurduysa ya da "Sistem Kursun" kapalıysa dokunmaz.
-- Geri alma: 20261222_carsamba_kadrosu_geri.sql
alter table public.matches add column if not exists kadro_oto boolean not null default true;
alter table public.matches add column if not exists kadro_sis timestamptz;

create table if not exists private.kadro_plan(
  match_id uuid primary key references public.matches(id) on delete cascade,
  team_id int not null,
  ids text[] not null,
  data jsonb not null,
  degis_at timestamptz not null default now(),
  updated_at timestamptz not null default now());
alter table private.kadro_plan enable row level security;
revoke all on private.kadro_plan from public, anon, authenticated;

-- maçtan önceki son çarşamba 12:30 (maç çarşambaysa bir hafta öncesi)
create or replace function private.kadro_ts(d date) returns timestamptz language sql immutable set search_path to '' as $$
  select ((d - case when (extract(dow from d)::int+4)%7=0 then 7 else (extract(dow from d)::int+4)%7 end) + time '12:30') at time zone 'Europe/Istanbul' $$;

create or replace function private.kadro_isaretli(m public.matches) returns text[] language sql stable security definer set search_path to '' as $$
  select coalesce(array_agg(p.id::text order by p.id::text),'{}') from public.players p
   where p.team_id=m.team_id and not coalesce(p.archived,false) and not coalesce(p.guest,false)
     and coalesce(m.rsvp,'{}'::jsonb)->>(p.id::text)='g'
     and coalesce(p.status->>'type','hazir') not in ('sakat','hasta','izinli','yogun') $$;

-- kadro neden kurulamaz: tamamsa null
create or replace function private.kadro_eksik(m public.matches) returns text language plpgsql stable security definer set search_path to '' as $$
declare i text[]:=private.kadro_isaretli(m); n int:=cardinality(private.kadro_isaretli(m)); c jsonb; kn text; k uuid;
begin
  if n<>14 then return n||' / 14 oyuncu işaretli.'; end if;
  select cup into c from public.settings where id=m.team_id;
  kn:=case when c is not null then private.kupa_mac_dugum(c,m.id) end;
  if kn is not null then
    foreach k in array array[private.kupa_taraf(c,kn,'a'),private.kupa_taraf(c,kn,'b')] loop
      if k is not null and not (k::text=any(i)) then return 'Kupa kaptanı '||private.ilk_ad(k)||' işaretli değil.'; end if;
    end loop;
  end if;
  return null;
end $$;

create or replace function private.kadro_yonetici_haber(t int, p_title text, p_body text, p_tag text) returns void language plpgsql security definer set search_path to '' as $$
begin
  perform private.push_send((select array_agg(user_id) from private.members where team_id=t and status='onayli' and role='yonetici'),p_title,p_body,private.team_url(t,'#yonet'),p_tag);
end $$;

create or replace function public.admin_kadro_plan(p_pin text, p_id uuid, p_data jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare m public.matches; i text[]; a text[];
begin
  if not private.pin_ok(p_pin) then return private.deny(); end if;
  select * into m from public.matches where id=p_id and team_id=private.cur_team();
  if not found or m.state<>'kayit' then return jsonb_build_object('ok',false,'error','closed'); end if;
  if jsonb_typeof(p_data) is distinct from 'object' or pg_column_size(p_data)>60000 then return jsonb_build_object('ok',false,'error','value'); end if;
  if jsonb_typeof(p_data->'team_a') is distinct from 'array' or jsonb_typeof(p_data->'team_b') is distinct from 'array'
     or jsonb_typeof(p_data->'pos_a') is distinct from 'array' or jsonb_typeof(p_data->'pos_b') is distinct from 'array'
     or jsonb_typeof(p_data->'lineup_a') is distinct from 'array' or jsonb_typeof(p_data->'lineup_b') is distinct from 'array'
     or jsonb_array_length(p_data->'team_a')<>7 or jsonb_array_length(p_data->'team_b')<>7
     or coalesce(p_data->'lineup_a'->>0,'')='' or coalesce(p_data->'lineup_b'->>0,'')='' then return jsonb_build_object('ok',false,'error','value'); end if;
  i:=private.kadro_isaretli(m);
  select array_agg(x order by x) into a from (select jsonb_array_elements_text((p_data->'team_a')||(p_data->'team_b')) x) z;
  if a is distinct from i then return jsonb_build_object('ok',false,'error','ids'); end if;
  insert into private.kadro_plan(match_id,team_id,ids,data) values(p_id,m.team_id,i,p_data)
  on conflict(match_id) do update set data=excluded.data, updated_at=now(), ids=excluded.ids,
    degis_at=case when private.kadro_plan.ids is distinct from excluded.ids then now() else private.kadro_plan.degis_at end;
  return jsonb_build_object('ok',true);
end $$;
revoke all on function public.admin_kadro_plan(text,uuid,jsonb) from public, anon;
grant execute on function public.admin_kadro_plan(text,uuid,jsonb) to authenticated, service_role;

create or replace function public.admin_kadro_oto(p_pin text, p_id uuid, p_on boolean) returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  if not private.pin_ok(p_pin) then return private.deny(); end if;
  update public.matches set kadro_oto=coalesce(p_on,true) where id=p_id and team_id=private.cur_team() and state='kayit';
  if not found then return jsonb_build_object('ok',false,'error','closed'); end if;
  if coalesce(p_on,true) then update private.kadro_plan set degis_at=now() where match_id=p_id; end if;
  return jsonb_build_object('ok',true);
end $$;
revoke all on function public.admin_kadro_oto(text,uuid,boolean) from public, anon;
grant execute on function public.admin_kadro_oto(text,uuid,boolean) to authenticated, service_role;

create or replace function private.kadro_kur(p_now timestamptz default now()) returns int language plpgsql security definer set search_path to '' as $$
declare r record; m public.matches; pl private.kadro_plan; ts timestamptz; e text; k text; c jsonb; kn text; ka uuid; kb uuid; n int:=0; lm public.matches; d date;
begin
  for r in select distinct on (x.team_id) x.id from public.matches x
      where x.state<>'bitti' and coalesce(x.kind,'ic')='ic' and not coalesce(x.archived,false) and x.cancelled_at is null
        and private.match_ts(x.date,x.time)>p_now
      order by x.team_id, x.date, x.time loop
    begin
      select * into m from public.matches where id=r.id for update skip locked;
      if not found or m.state<>'kayit' or not m.kadro_oto or m.kadro_sis is not null
         or jsonb_array_length(coalesce(m.team_a,'[]'::jsonb))>0
         or exists(select 1 from private.push_log l where l.match_id=m.id and l.kind='kadro') then continue; end if;
      ts:=private.kadro_ts(m.date); e:=private.kadro_eksik(m);
      select * into pl from private.kadro_plan where match_id=m.id;
      if e is null and (pl.match_id is null or pl.ids is distinct from private.kadro_isaretli(m)) then e:='Oyuncular tamam. Kadronun hazırlanması için uygulamayı bir kez aç.'; end if;
      if p_now<ts then
        k:=case when p_now>=ts-interval '16 hours 30 minutes' and p_now<ts-interval '16 hours' then 'kdhat1'
                when p_now>=ts-interval '2 hours 30 minutes' and p_now<ts-interval '2 hours' then 'kdhat2' end;
        if k is not null and e is not null then
          insert into private.push_log(match_id,kind) values(m.id,k) on conflict do nothing;
          if found then perform private.kadro_yonetici_haber(m.team_id,case when e like 'Oyuncular tamam%' then 'Kadro henüz hazır değil' when e like 'Kupa%' then 'Kupa kaptanı eksik' else 'Kadro için oyuncular eksik' end,e||' Sistem kadroyu çarşamba 12:30''da kuracak.','kadro-hat-'||m.id); end if;
        end if;
        continue;
      end if;
      if e is null then
        select cup into c from public.settings where id=m.team_id;
        kn:=case when c is not null then private.kupa_mac_dugum(c,m.id) end; ka:=null; kb:=null;
        if kn is not null then
          ka:=private.kupa_taraf(c,kn,'a'); kb:=private.kupa_taraf(c,kn,'b');
          if ka is not null and kb is not null and ((pl.data->'team_a' ? ka::text)=(pl.data->'team_a' ? kb::text)
              or not (coalesce(pl.data->>'cap_a','') in (ka::text,kb::text)) or not (coalesce(pl.data->>'cap_b','') in (ka::text,kb::text))) then
            e:='Kupa eşleşmesi değişmiş. Kadronun yenilenmesi için uygulamayı bir kez aç.'; end if;
        end if;
      end if;
      if e is not null then
        if p_now<ts+interval '30 minutes' then
          insert into private.push_log(match_id,kind) values(m.id,'kdeksik') on conflict do nothing;
          if found then perform private.kadro_yonetici_haber(m.team_id,'Kadro kurulamadı',e||case when e like 'Oyuncular tamam%' or e like 'Kupa eş%' then '' else ' Tamamlayınca sistem 15 dakika sonra kurar.' end,'kadro-hat-'||m.id); end if;
        end if;
        continue;
      end if;
      -- geç tamamlandıysa son değişiklikten 15 dakika sonra
      if pl.degis_at>ts and p_now<pl.degis_at+interval '15 minutes' then continue; end if;
      update public.matches set team_a=pl.data->'team_a', team_b=pl.data->'team_b', form_a=pl.data->>'form_a', form_b=pl.data->>'form_b',
        lineup_a=pl.data->'lineup_a', lineup_b=pl.data->'lineup_b', pos_a=pl.data->'pos_a', pos_b=pl.data->'pos_b',
        cap_a=nullif(pl.data->>'cap_a','')::uuid, cap_b=nullif(pl.data->>'cap_b','')::uuid, kadro_sis=p_now, state='takim' where id=m.id;
      delete from private.kadro_plan where match_id=m.id;
      n:=n+1;
    exception when others then
      raise warning 'kadro_kur % %', r.id, sqlerrm;
    end;
  end loop;

  -- maç açılmadıysa hatırlat: son iki haftada maç oynamış, sezonu bitmemiş takım
  for r in select s.id tid, s.day gun, s.season_closed sk from public.settings s where s.active and s.day is not null
      and not exists(select 1 from public.matches x where x.team_id=s.id and x.state<>'bitti' and not coalesce(x.archived,false) and x.cancelled_at is null and coalesce(x.kind,'ic')='ic' and private.match_ts(x.date,x.time)>p_now) loop
    begin
      select * into lm from public.matches x where x.team_id=r.tid and x.state='bitti' and not coalesce(x.archived,false) and coalesce(x.kind,'ic')='ic' order by x.date desc limit 1;
      if not found or lm.date<(p_now at time zone 'Europe/Istanbul')::date-13 or coalesce(r.sk,0)>=coalesce(lm.season,1) then continue; end if;
      d:=(p_now at time zone 'Europe/Istanbul')::date; d:=d+case when (r.gun-extract(dow from d)::int+7)%7=0 then 7 else (r.gun-extract(dow from d)::int+7)%7 end;
      ts:=private.kadro_ts(d);
      k:=case when p_now>=ts-interval '16 hours 30 minutes' and p_now<ts-interval '16 hours' then 'kdac1-'||d
              when p_now>=ts-interval '2 hours 30 minutes' and p_now<ts-interval '2 hours' then 'kdac2-'||d end;
      if k is null then continue; end if;
      insert into private.push_log(match_id,kind) values(lm.id,k) on conflict do nothing;
      if found then perform private.kadro_yonetici_haber(r.tid,'Sıradaki maç açılmadı','Maçı açıp 14 oyuncuyu işaretle. Sistem kadroyu çarşamba 12:30''da kuracak.','kadro-hat-ac'); end if;
    exception when others then
      raise warning 'kadro_kur ac % %', r.tid, sqlerrm;
    end;
  end loop;
  return n;
end $$;
do $$ begin
  execute (select string_agg(format('revoke all on function %s from public, anon, authenticated',p.oid::regprocedure),';') from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='private' and p.proname in ('kadro_ts','kadro_isaretli','kadro_eksik','kadro_yonetici_haber','kadro_kur'));
end $$;

select cron.schedule('yelek-kadro','*/5 * * * *','select private.kadro_kur()');
