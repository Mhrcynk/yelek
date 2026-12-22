-- 22 Aralık 2026 · Kadro açıklama zamanını yönetici seçer (Mihraç: "Kadro açıklama tarihini ve saatini yönetici belirlesin")
-- matches.kadro_zaman boşsa eskisi gibi maçtan önceki son çarşamba 12:30. Seçilen gün ve saat sonraki maçlara taşınır.
-- Hatırlatmalar ve hesap seçilen zamana göre çalışır; iş artık dakikada bir bakar. Geri alma: 20261222_kadro_zamani_geri.sql
alter table public.matches add column if not exists kadro_zaman timestamptz;

create or replace function private.kadro_an(m public.matches) returns timestamptz language sql stable set search_path to '' as $$
  select coalesce(m.kadro_zaman, private.kadro_ts(m.date)) $$;

-- seçilen günü ve saati başka bir maç tarihine taşır: o tarihten önceki aynı gün; maç günü seçildiyse yine maç günü olabilir; maça en az 2 saat kalır
create or replace function private.kadro_tasi(p_z timestamptz, p_eski date, p_d date, p_saat text) returns timestamptz language plpgsql immutable set search_path to '' as $$
declare z timestamp:=p_z at time zone 'Europe/Istanbul'; f int;
begin
  if p_z is null or p_d is null then return null; end if;
  f:=(extract(dow from p_d)::int-extract(dow from z)::int+7)%7;
  if f=0 and z::date is distinct from p_eski then f:=7; end if;
  return least(((p_d-f)+z::time) at time zone 'Europe/Istanbul', private.match_ts(p_d,coalesce(p_saat,'21:00'))-interval '2 hours');
end $$;

-- "çarşamba 12:30'da", "perşembe 20:00'de"
create or replace function private.kadro_vakit(p_ts timestamptz) returns text language plpgsql immutable set search_path to '' as $$
declare z timestamp:=p_ts at time zone 'Europe/Istanbul'; n int;
begin
  n:=extract(minute from z)::int; if n=0 then n:=extract(hour from z)::int; end if;
  return (array['pazar','pazartesi','salı','çarşamba','perşembe','cuma','cumartesi'])[extract(dow from z)::int+1]||' '||to_char(z,'HH24:MI')||''''||
    case when n=0 then 'da' when n%10=0 then (array['da','de','da','ta','de'])[n/10] else (array['de','de','te','te','te','da','de','de','da'])[n%10] end;
end $$;

-- hatırlatma vakti mi: önceki akşam 20:00 ve açıklamadan 2,5 saat önce (08:00'den erkense yok), yarım saatlik pencere
create or replace function private.kadro_hatirlat(p_ts timestamptz, p_now timestamptz) returns text language sql immutable set search_path to '' as $$
  select case when p_now>=a and p_now<a+interval '30 minutes' then 'kdhat1'
              when p_now>=b and p_now<b+interval '30 minutes' and (b at time zone 'Europe/Istanbul')::time>=time '08:00' then 'kdhat2' end
  from (select (((p_ts at time zone 'Europe/Istanbul')::date-1)+time '20:00') at time zone 'Europe/Istanbul' a, p_ts-interval '2 hours 30 minutes' b) x $$;

-- yeni maç son maçın gününü ve saatini alır; maçın tarihi değişirse seçilen gün korunur
create or replace function private.kadro_zaman_tg() returns trigger language plpgsql security definer set search_path to '' as $$
declare lm public.matches;
begin
  if coalesce(new.kind,'ic')<>'ic' then return new; end if;
  if tg_op='INSERT' then
    if new.kadro_zaman is null and new.state='kayit' then
      select * into lm from public.matches x where x.team_id=new.team_id and coalesce(x.kind,'ic')='ic' and x.date<=new.date and x.id<>new.id order by x.date desc, x.time desc limit 1;
      if found then new.kadro_zaman:=private.kadro_tasi(lm.kadro_zaman,lm.date,new.date,new.time); end if;
    end if;
  elsif new.state='kayit' and new.kadro_zaman is not null and new.kadro_zaman is not distinct from old.kadro_zaman and (new.date<>old.date or new.time is distinct from old.time) then
    new.kadro_zaman:=private.kadro_tasi(old.kadro_zaman,old.date,new.date,new.time);
    delete from private.push_log where match_id=new.id and kind in ('kdhat1','kdhat2','kdeksik','kdhesap');
  end if;
  return new;
end $$;
drop trigger if exists kadro_zaman_tg on public.matches;
create trigger kadro_zaman_tg before insert or update of date, time on public.matches for each row execute function private.kadro_zaman_tg();

create or replace function public.admin_kadro_zaman(p_pin text, p_id uuid, p_ts timestamptz) returns jsonb language plpgsql security definer set search_path to '' as $$
declare m public.matches;
begin
  if not private.pin_ok(p_pin) then return private.deny(); end if;
  select * into m from public.matches where id=p_id and team_id=private.cur_team() for update;
  if not found or m.state<>'kayit' or m.kadro_sis is not null or coalesce(m.archived,false) or coalesce(m.kind,'ic')<>'ic' then return jsonb_build_object('ok',false,'error','closed'); end if;
  if p_ts is null then return jsonb_build_object('ok',false,'error','value'); end if;
  if p_ts<now() then return jsonb_build_object('ok',false,'error','gecmis'); end if;
  if p_ts>private.match_ts(m.date,m.time)-interval '2 hours' then return jsonb_build_object('ok',false,'error','gec'); end if;
  if p_ts=private.kadro_an(m) then return jsonb_build_object('ok',true); end if;
  update public.matches set kadro_zaman=nullif(p_ts,private.kadro_ts(m.date)) where id=p_id;
  -- yarım kalmış istek geçersiz, hatırlatmalar yeni zamana göre yeniden gider
  update private.kadro_hesap set anahtar=null, istek_at=null, deneme=0, hata=null, degis_at=least(degis_at,now()) where match_id=p_id;
  delete from private.push_log where match_id=p_id and kind in ('kdhat1','kdhat2','kdeksik','kdhesap');
  return jsonb_build_object('ok',true);
end $$;
revoke all on function public.admin_kadro_zaman(text,uuid,timestamptz) from public, anon;
grant execute on function public.admin_kadro_zaman(text,uuid,timestamptz) to authenticated;

create or replace function private.kadro_kur(p_now timestamptz default now()) returns int language plpgsql security definer set search_path to '' as $$
declare r record; m public.matches; pl private.kadro_plan; h private.kadro_hesap; i text[]; ts timestamptz; e text; k text; n int:=0; lm public.matches; d date;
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
      ts:=private.kadro_an(m); e:=private.kadro_eksik(m); i:=case when e is null then private.kadro_isaretli(m) else '{}' end;
      -- 14 oyuncu en son ne zaman değişti: açıklama anındaki ilk bakışta görülen değişiklik zamanında sayılır
      insert into private.kadro_hesap(match_id,ids,degis_at) values(m.id,i,case when p_now<ts+interval '90 seconds' then least(p_now,ts) else p_now end)
      on conflict(match_id) do update set ids=excluded.ids, degis_at=excluded.degis_at, anahtar=null, istek_at=null, deneme=0, hata=null where private.kadro_hesap.ids is distinct from excluded.ids;
      select * into h from private.kadro_hesap where match_id=m.id;
      if p_now<ts then
        k:=private.kadro_hatirlat(ts,p_now);
        if k is not null and e is not null then
          insert into private.push_log(match_id,kind) values(m.id,k) on conflict do nothing;
          if found then perform private.kadro_yonetici_haber(m.team_id,case when e like 'Kupa%' then 'Kupa kaptanı eksik' else 'Kadro için oyuncular eksik' end,e||' Sistem kadroyu '||private.kadro_vakit(ts)||' belirleyecek.','kadro-hat-'||m.id); end if;
        end if;
        continue;
      end if;
      if e is not null then
        if p_now<ts+interval '30 minutes' then
          insert into private.push_log(match_id,kind) values(m.id,'kdeksik') on conflict do nothing;
          if found then perform private.kadro_yonetici_haber(m.team_id,'Kadro açıklanamadı',e||' Tamamlayıp kaydedince sistem kadroyu 15 dakika sonra açıklar.','kadro-hat-'||m.id); end if;
        end if;
        continue;
      end if;
      -- geç tamamlandıysa son değişiklikten 15 dakika sonra
      if h.degis_at>ts and p_now<h.degis_at+interval '15 minutes' then continue; end if;
      if h.istek_at is not null and p_now<h.istek_at+interval '4 minutes' then continue; end if;
      if h.deneme>=2 then
        select * into pl from private.kadro_plan where match_id=m.id;
        if found and private.kadro_yaz(m.id,pl.data,'yedek',true,p_now) is null then n:=n+1; continue; end if;
        insert into private.push_log(match_id,kind) values(m.id,'kdhesap') on conflict do nothing;
        if found then perform private.kadro_yonetici_haber(m.team_id,'Kadro gecikti','Sistem kadroyu hesaplayamadı, denemeye devam ediyor. İstersen kadroyu kendin kurabilirsin.','kadro-hat-'||m.id); end if;
      end if;
      update private.kadro_hesap set anahtar=gen_random_uuid(), istek_at=p_now, deneme=deneme+1 where match_id=m.id returning * into h;
      perform private.kadro_iste(m.id,h.anahtar);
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
      ts:=coalesce(private.kadro_tasi(lm.kadro_zaman,lm.date,d,lm.time),private.kadro_ts(d));
      k:=replace(private.kadro_hatirlat(ts,p_now),'kdhat','kdac')||'-'||d;
      if k is null then continue; end if;
      insert into private.push_log(match_id,kind) values(lm.id,k) on conflict do nothing;
      if found then perform private.kadro_yonetici_haber(r.tid,'Sıradaki maç açılmadı','Maçı açıp oynayacak 14 oyuncuyu seç. Sistem kadroyu '||private.kadro_vakit(ts)||' belirleyecek.','kadro-hat-ac'); end if;
    exception when others then
      raise warning 'kadro_kur ac % %', r.tid, sqlerrm;
    end;
  end loop;
  return n;
end $$;
do $$ begin
  execute (select string_agg(format('revoke all on function %s from public, anon, authenticated',p.oid::regprocedure),';') from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='private' and p.proname in ('kadro_an','kadro_tasi','kadro_vakit','kadro_hatirlat','kadro_zaman_tg','kadro_kur'));
  perform cron.alter_job((select jobid from cron.job where jobname='yelek-kadro'), schedule:='* * * * *');
end $$;
