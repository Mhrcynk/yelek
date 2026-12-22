-- 22 Aralık 2026 · Kadro sunucuda hesaplanır (Mihraç: "12:30 hesaplansın. Yönetici de sistemin kurduğu kadroyu önceden görmesin")
-- Çarşamba 12:30'da private.kadro_kur, Edge Function yelek-kadro'ya tek kullanımlık anahtarla istek atar. Fonksiyon o anki veriyi
-- public.kadro_veri'den alır, uygulamanın denge hesabını (hesap.js, app.js'ten üretilir) çalıştırır, public.kadro_sonuc ile kadroyu açıklar.
-- Yedek: iki denemede cevap gelmezse 12:40'ta yöneticinin uygulamasının yazdığı gizli plan (private.kadro_plan) kullanılır.
-- "Uygulamayı bir kez aç" hatırlatmaları kalktı. Geri alma: 20261222_kadro_sunucuda_geri.sql
create table if not exists private.kadro_hesap(
  match_id uuid primary key references public.matches(id) on delete cascade,
  ids text[] not null default '{}',
  degis_at timestamptz not null default now(),
  anahtar uuid, istek_at timestamptz, deneme int not null default 0, hata text, bitti_at timestamptz, yol text,
  dene_k uuid, dene_at timestamptz, dene_sonuc text);
alter table private.kadro_hesap enable row level security;
revoke all on private.kadro_hesap from public, anon, authenticated;

-- kadro neden kurulamaz: tamamsa null
create or replace function private.kadro_eksik(m public.matches) returns text language plpgsql stable security definer set search_path to '' as $$
declare i text[]:=private.kadro_isaretli(m); n int:=cardinality(private.kadro_isaretli(m)); c jsonb; kn text; k uuid;
begin
  if n<>14 then return n||' / 14 oyuncu seçili.'; end if;
  select cup into c from public.settings where id=m.team_id;
  kn:=case when c is not null then private.kupa_mac_dugum(c,m.id) end;
  if kn is not null then
    foreach k in array array[private.kupa_taraf(c,kn,'a'),private.kupa_taraf(c,kn,'b')] loop
      if k is not null and not (k::text=any(i)) then return 'Kupa kaptanı '||private.ilk_ad(k)||' seçili değil.'; end if;
    end loop;
  end if;
  return null;
end $$;

-- kadroyu doğrular ve açıklar; sorun varsa nedenini döner, yoksa null. p_yaz=false: yalnız doğrular
create or replace function private.kadro_yaz(p_id uuid, d jsonb, p_yol text, p_yaz boolean default true, p_now timestamptz default now()) returns text language plpgsql security definer set search_path to '' as $$
declare m public.matches; a text[]; c jsonb; kn text; ka text; kb text;
begin
  select * into m from public.matches where id=p_id for update;
  if not found or m.state<>'kayit' or not m.kadro_oto or m.kadro_sis is not null or jsonb_array_length(coalesce(m.team_a,'[]'::jsonb))>0 then return 'kapali'; end if;
  if jsonb_typeof(d) is distinct from 'object' or pg_column_size(d)>60000
     or jsonb_typeof(d->'team_a') is distinct from 'array' or jsonb_typeof(d->'team_b') is distinct from 'array'
     or jsonb_typeof(d->'pos_a') is distinct from 'array' or jsonb_typeof(d->'pos_b') is distinct from 'array'
     or jsonb_typeof(d->'lineup_a') is distinct from 'array' or jsonb_typeof(d->'lineup_b') is distinct from 'array' then return 'bicim'; end if;
  if jsonb_array_length(d->'team_a')<>7 or jsonb_array_length(d->'team_b')<>7 or jsonb_array_length(d->'pos_a')<>7 or jsonb_array_length(d->'pos_b')<>7
     or (select array_agg(x order by x) from jsonb_array_elements_text(d->'lineup_a') x) is distinct from (select array_agg(x order by x) from jsonb_array_elements_text(d->'team_a') x)
     or (select array_agg(x order by x) from jsonb_array_elements_text(d->'lineup_b') x) is distinct from (select array_agg(x order by x) from jsonb_array_elements_text(d->'team_b') x) then return 'bicim'; end if;
  select array_agg(x order by x) into a from jsonb_array_elements_text((d->'team_a')||(d->'team_b')) x;
  if a is distinct from private.kadro_isaretli(m) then return 'oyuncular'; end if;
  if not (d->'team_a' ? coalesce(d->>'cap_a','')) or not (d->'team_b' ? coalesce(d->>'cap_b','')) then return 'kaptan'; end if;
  select cup into c from public.settings where id=m.team_id;
  kn:=case when c is not null then private.kupa_mac_dugum(c,m.id) end;
  if kn is not null then
    ka:=private.kupa_taraf(c,kn,'a')::text; kb:=private.kupa_taraf(c,kn,'b')::text;
    if ka is not null and kb is not null and not ((d->>'cap_a'=ka and d->>'cap_b'=kb) or (d->>'cap_a'=kb and d->>'cap_b'=ka)) then return 'kupa'; end if;
  end if;
  if not p_yaz then return null; end if;
  update public.matches set team_a=d->'team_a', team_b=d->'team_b', form_a=d->>'form_a', form_b=d->>'form_b',
    lineup_a=d->'lineup_a', lineup_b=d->'lineup_b', pos_a=d->'pos_a', pos_b=d->'pos_b',
    cap_a=(d->>'cap_a')::uuid, cap_b=(d->>'cap_b')::uuid, kadro_sis=p_now, state='takim' where id=p_id;
  delete from private.kadro_plan where match_id=p_id;
  update private.kadro_hesap set bitti_at=p_now, yol=p_yol, anahtar=null where match_id=p_id;
  return null;
end $$;

-- Edge Function'ın okuduğu veri: uygulamanın yüklediği ayar, oyuncu ve maçlar. Yalnız geçerli, 3 dakikadan yeni anahtarla.
create or replace function public.kadro_veri(p_id uuid, p_k uuid) returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare t int;
begin
  select m.team_id into t from private.kadro_hesap h join public.matches m on m.id=h.match_id
    where h.match_id=p_id and p_k is not null and ((h.anahtar=p_k and h.istek_at>now()-interval '3 minutes') or (h.dene_k=p_k and h.dene_at>now()-interval '3 minutes'));
  if t is null then return null; end if;
  return jsonb_build_object('id',p_id,
    's',(select to_jsonb(s) from public.settings s where s.id=t),
    'p',(select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'pos',p.pos,'no',p.no,'attrs',p.attrs,'status',p.status,'created_at',p.created_at,'archived',p.archived,'photo_v',p.photo_v,'guest',p.guest,'epos',p.epos,'alt_pos',p.alt_pos,'yedek',p.yedek,'rate_epos',p.rate_epos) order by p.created_at),'[]'::jsonb) from public.players p where p.team_id=t),
    'm',(select coalesce(jsonb_agg(z.j order by z.d desc),'[]'::jsonb) from (select to_jsonb(x)-'preds'-'bet_r'-'tac_a'-'tac_b' j, x.date d from public.matches x where x.team_id=t and not coalesce(x.archived,false) order by x.date desc limit 400) z));
end $$;

create or replace function public.kadro_sonuc(p_id uuid, p_k uuid, p_data jsonb, p_hata text default null) returns jsonb language plpgsql security definer set search_path to '' as $$
declare h private.kadro_hesap; e text;
begin
  select * into h from private.kadro_hesap where match_id=p_id for update;
  if not found or p_k is null then return jsonb_build_object('ok',false); end if;
  perform set_config('request.headers','',true);
  if h.dene_k=p_k then
    e:=coalesce(p_hata,private.kadro_yaz(p_id,p_data,'deneme',false));
    update private.kadro_hesap set dene_k=null, dene_sonuc=left(coalesce(e,'tamam'),300)||' · '||round(extract(epoch from clock_timestamp()-dene_at)::numeric,1)||' sn' where match_id=p_id;
    return jsonb_build_object('ok',e is null);
  end if;
  if h.anahtar is distinct from p_k or h.istek_at<now()-interval '3 minutes' then return jsonb_build_object('ok',false); end if;
  e:=coalesce(p_hata,private.kadro_yaz(p_id,p_data,'sunucu'));
  if e is not null then update private.kadro_hesap set hata=left(e,300) where match_id=p_id; end if;
  return jsonb_build_object('ok',e is null);
end $$;
revoke all on function public.kadro_veri(uuid,uuid), public.kadro_sonuc(uuid,uuid,jsonb,text) from public, anon, authenticated;
grant execute on function public.kadro_veri(uuid,uuid), public.kadro_sonuc(uuid,uuid,jsonb,text) to service_role;

create or replace function private.kadro_iste(p_id uuid, p_k uuid) returns void language plpgsql security definer set search_path to '' as $$
begin
  perform net.http_post(url:=(select regexp_replace(fn_url,'/push$','/yelek-kadro') from private.push_cfg where id=1), body:=jsonb_build_object('m',p_id,'k',p_k),
    headers:=jsonb_build_object('Content-Type','application/json'), timeout_milliseconds:=30000);
end $$;

-- canlıda yazmadan deneme: sonucu yalnız "tamam" ya da hata olarak saklar, kadroyu saklamaz
create or replace function private.kadro_dene(p_id uuid) returns void language plpgsql security definer set search_path to '' as $$
declare k uuid:=gen_random_uuid();
begin
  insert into private.kadro_hesap(match_id,dene_k,dene_at) values(p_id,k,now()) on conflict(match_id) do update set dene_k=k, dene_at=now(), dene_sonuc=null;
  perform private.kadro_iste(p_id,k);
end $$;

create or replace function public.admin_kadro_oto(p_pin text, p_id uuid, p_on boolean) returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  if not private.pin_ok(p_pin) then return private.deny(); end if;
  update public.matches set kadro_oto=coalesce(p_on,true) where id=p_id and team_id=private.cur_team() and state='kayit';
  if not found then return jsonb_build_object('ok',false,'error','closed'); end if;
  if coalesce(p_on,true) then update private.kadro_hesap set degis_at=now() where match_id=p_id; end if;
  return jsonb_build_object('ok',true);
end $$;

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
do $$ begin
  execute (select string_agg(format('revoke all on function %s from public, anon, authenticated',p.oid::regprocedure),';') from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='private' and p.proname in ('kadro_yaz','kadro_iste','kadro_dene','kadro_kur'));
end $$;
