-- 20261222_kadro_zamani.sql geri alma: açıklama yine her hafta çarşamba 12:30
drop trigger if exists kadro_zaman_tg on public.matches;
drop function if exists public.admin_kadro_zaman(text,uuid,timestamptz);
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
      ts:=private.kadro_ts(m.date); e:=private.kadro_eksik(m); i:=case when e is null then private.kadro_isaretli(m) else '{}' end;
      -- 14 oyuncu en son ne zaman değişti: 12:30'daki ilk bakışta görülen değişiklik zamanında sayılır
      insert into private.kadro_hesap(match_id,ids,degis_at) values(m.id,i,case when p_now<ts+interval '4 minutes' then least(p_now,ts) else p_now end)
      on conflict(match_id) do update set ids=excluded.ids, degis_at=excluded.degis_at, anahtar=null, istek_at=null, deneme=0, hata=null where private.kadro_hesap.ids is distinct from excluded.ids;
      select * into h from private.kadro_hesap where match_id=m.id;
      if p_now<ts then
        k:=case when p_now>=ts-interval '16 hours 30 minutes' and p_now<ts-interval '16 hours' then 'kdhat1'
                when p_now>=ts-interval '2 hours 30 minutes' and p_now<ts-interval '2 hours' then 'kdhat2' end;
        if k is not null and e is not null then
          insert into private.push_log(match_id,kind) values(m.id,k) on conflict do nothing;
          if found then perform private.kadro_yonetici_haber(m.team_id,case when e like 'Kupa%' then 'Kupa kaptanı eksik' else 'Kadro için oyuncular eksik' end,e||' Sistem kadroyu çarşamba 12:30''da belirleyecek.','kadro-hat-'||m.id); end if;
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
      ts:=private.kadro_ts(d);
      k:=case when p_now>=ts-interval '16 hours 30 minutes' and p_now<ts-interval '16 hours' then 'kdac1-'||d
              when p_now>=ts-interval '2 hours 30 minutes' and p_now<ts-interval '2 hours' then 'kdac2-'||d end;
      if k is null then continue; end if;
      insert into private.push_log(match_id,kind) values(lm.id,k) on conflict do nothing;
      if found then perform private.kadro_yonetici_haber(r.tid,'Sıradaki maç açılmadı','Maçı açıp oynayacak 14 oyuncuyu seç. Sistem kadroyu çarşamba 12:30''da belirleyecek.','kadro-hat-ac'); end if;
    exception when others then
      raise warning 'kadro_kur ac % %', r.tid, sqlerrm;
    end;
  end loop;
  return n;
end $$;
do $$ begin perform cron.alter_job((select jobid from cron.job where jobname='yelek-kadro'), schedule:='*/5 * * * *'); end $$;
drop function if exists private.kadro_zaman_tg();
drop function if exists private.kadro_hatirlat(timestamptz,timestamptz);
drop function if exists private.kadro_vakit(timestamptz);
drop function if exists private.kadro_tasi(timestamptz,date,date,text);
drop function if exists private.kadro_an(public.matches);
alter table public.matches drop column if exists kadro_zaman;
