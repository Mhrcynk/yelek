-- Geri alma: 20261222_kadro_sunucuda.sql (kadroyu yine yöneticinin uygulamasının yazdığı plan açıklar)
drop function if exists private.kadro_dene(uuid);
drop function if exists public.kadro_veri(uuid,uuid);
drop function if exists public.kadro_sonuc(uuid,uuid,jsonb,text);
drop function if exists private.kadro_iste(uuid,uuid);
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

create or replace function public.admin_kadro_oto(p_pin text, p_id uuid, p_on boolean) returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  if not private.pin_ok(p_pin) then return private.deny(); end if;
  update public.matches set kadro_oto=coalesce(p_on,true) where id=p_id and team_id=private.cur_team() and state='kayit';
  if not found then return jsonb_build_object('ok',false,'error','closed'); end if;
  if coalesce(p_on,true) then update private.kadro_plan set degis_at=now() where match_id=p_id; end if;
  return jsonb_build_object('ok',true);
end $$;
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
drop function if exists private.kadro_yaz(uuid,jsonb,text,boolean,timestamptz);
drop table if exists private.kadro_hesap;
revoke all on function private.kadro_kur(timestamptz), private.kadro_eksik(public.matches) from public, anon, authenticated;
