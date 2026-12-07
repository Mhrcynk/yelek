-- Ultimate+ onarım 1 yerel denemesi. Yalnız yerel Postgres'te, tek işlem içinde çalışır ve sonunda geri alınır.
-- Taklit veri: 6 oyuncu, 6 üye (biri onaysız). Gerçek kişi verisi yok. Bildirim göndericisi yerelde yalnız kaydeder.
-- Başarısız olan her denetim hata verir; geçenler "✓" ile başlayan bilgi satırı yazar.
begin;
set local client_min_messages = notice;

-- ---------- taklit takım ----------
insert into public.players(id,name,team_id)
  select ('00000000-0000-4000-9000-00000000000'||i)::uuid, 'Deneme '||i, 1 from generate_series(1,6) i;
insert into private.members(user_id,player_id,role,status,team_id)
  select ('00000000-0000-4000-8000-00000000000'||i)::uuid, ('00000000-0000-4000-9000-00000000000'||i)::uuid, 'oyuncu',
         case when i=4 then 'bekliyor' else 'onayli' end, 1 from generate_series(1,6) i;

create temp table d(ad text primary key, v jsonb) on commit drop;
create or replace function pg_temp.p(i int) returns uuid language sql as $$ select ('00000000-0000-4000-9000-00000000000'||i)::uuid $$;
create or replace function pg_temp.u(i int) returns uuid language sql as $$ select ('00000000-0000-4000-8000-00000000000'||i)::uuid $$;

-- ---------- Hata 1: 15 dakika hatırlatması ----------
-- Lig: oyuncular 1–4 (4'ün üyeliği onaysız), 5 ve 6 ligde değil. Bu haftanın 1. turu.
-- Kupa: ağaçta 1–2 ve 3–5 eşleşmesi; 3–5 maçı oynanmış (hatırlatma gitmemeli). Diğer yerler boş.
-- Süper Kupa: 1 ile 5.
-- Zamanlanmış iş 5 dakikada bir çalışır; maç saati "17, 12, 7 dakika sonra" olacak biçimde üç ardışık çalışma taklit edilir.
do $$
declare yerel timestamp := now() at time zone 'Europe/Istanbul'; gun int := extract(isodow from yerel)::int-1;
  dk int := extract(hour from yerel)::int*60+extract(minute from yerel)::int; ws timestamptz := to_timestamp((private.ult_wk()*7-3)*86400.0);
  x int; n int; kayit jsonb;
begin
  if dk > 1380 then raise exception 'deneme gece yarısına yakın çalıştırılamaz (yerel saat %)', yerel; end if;
  insert into private.ult_cfg(team_id,lig_d,lig_m,lig_since,kp_d,kp_m,kp_since) values(1,gun,dk,ws-interval '1 day',gun,dk,now()-interval '3 days');
  insert into private.ult_lig(team_id,season,start_wk,players,len,tur2) values(1,1,private.ult_wk(),array[pg_temp.p(1),pg_temp.p(2),pg_temp.p(3),pg_temp.p(4)],4,null);
  insert into private.ult_kupa(team_id,id,start_at,players) values(1,'deneme',now()-interval '2 hours',
    array[pg_temp.p(1),pg_temp.p(2),pg_temp.p(3),pg_temp.p(5)]||array_fill(null::uuid,array[12]));
  insert into private.ult_events(team_id,kind,a,b,k,payload) values(1,'kp',pg_temp.p(3),pg_temp.p(5),'kp|deneme|1|1',jsonb_build_object('w',pg_temp.p(3)));
  insert into private.ult_cm(team_id,kind,k,a,b,t0) values(1,'sk','sk|1',pg_temp.p(1),pg_temp.p(5),now()+interval '17 minutes');
  delete from private.push_kayit;
  foreach x in array array[17,12,7] loop
    update private.ult_cfg set lig_m=dk+x, kp_m=dk+x where team_id=1;
    update private.ult_cm set t0=now()+make_interval(mins=>x) where kind='sk';
    -- kupa: ilk tur akşamı kupa başlangıcından en az 1 saat sonra olmalı; başlangıç 2 saat önce
    perform private.ult_cm_hatirlat();
    select count(*) into n from private.push_kayit;
    raise notice '  çalışma: maç % dk sonra → bu ana kadar gönderilen bildirim: %', x, n;
  end loop;
  select jsonb_agg(jsonb_build_object('tag',tag,'baslik',title,'kisi',(select array_agg(u order by u) from unnest(users) u)) order by tag) into kayit from private.push_kayit;
  if (select count(*) from private.push_kayit) <> 3 then raise exception 'üç bildirim bekleniyordu: %', kayit; end if;
  if (select count(*) from private.push_kayit where tag like 'ult-cm-lig-%') <> 1
     or (select array_agg(u order by u) from private.push_kayit, unnest(users) u where tag like 'ult-cm-lig-%') <> array[pg_temp.u(1),pg_temp.u(2),pg_temp.u(3)]
  then raise exception 'lig hatırlatması yanlış: %', kayit; end if;
  if (select array_agg(u order by u) from private.push_kayit, unnest(users) u where tag like 'ult-cm-kp-%') <> array[pg_temp.u(1),pg_temp.u(2)]
  then raise exception 'kupa hatırlatması yanlış: %', kayit; end if;
  if (select array_agg(u order by u) from private.push_kayit, unnest(users) u where tag like 'ult-cm-sk-%') <> array[pg_temp.u(1),pg_temp.u(5)]
  then raise exception 'süper kupa hatırlatması yanlış: %', kayit; end if;
  raise notice '✓ hatırlatma: 3 çalışmada her maç için bir kez; lig → ligdeki onaylı 3 üye (onaysız ve ligde olmayan almadı), kupa → yalnız oynanmamış maçın 2 oyuncusu, süper kupa → 2 oyuncu';
  -- temizlik satırı da çalışır: 1 günden eski, başlamamış çağrı silinir, başlamış maç kalır
  insert into private.ult_cm(team_id,kind,k,a,b,cg) values(1,'ch','ch|eski',pg_temp.p(1),pg_temp.p(2),now()-interval '2 days');
  insert into private.ult_cm(team_id,kind,k,a,b,t0,cg) values(1,'ch','ch|oynandi',pg_temp.p(1),pg_temp.p(2),now()-interval '2 days',now()-interval '2 days');
  perform private.ult_cm_hatirlat();
  if exists(select 1 from private.ult_cm where k='ch|eski') or not exists(select 1 from private.ult_cm where k='ch|oynandi') then raise exception 'temizlik satırı yanlış çalıştı'; end if;
  raise notice '✓ temizlik: 1 günden eski başlamamış çağrı silindi, oynanmış maç kaydı kaldı';
end $$;

-- ---------- Hata 3 + Y3: satır güvenliği açıkken sahibin yazması ve Draft'ın okuması çalışır ----------
-- Canlıda tabloların ve işlevlerin sahibi aynı roldür. Yerelde "postgres" her kuralı aştığı için burada süper yetkisiz
-- bir sahip rolü açılır, tablolar ve ult_dr() ona verilir (canlıdaki durum taklit edilir).
do $$ begin if not exists (select 1 from pg_roles where rolname='ultplus_sahip') then create role ultplus_sahip nologin nosuperuser nobypassrls; end if; end $$;
grant usage on schema private, public, auth to ultplus_sahip;
do $$ declare t record; begin
  for t in select c.oid::regclass r from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='private' and c.relname like 'ult\_%' and c.relkind='r' loop
    execute format('alter table %s owner to ultplus_sahip', t.r); end loop;
end $$;
alter function public.ult_dr() owner to ultplus_sahip;
grant select, references on public.players to ultplus_sahip;
do $$ begin
  if exists(select 1 from pg_class where oid in ('private.ult_events_bak_20261126'::regclass,'private.ult_lig_bak_20261126'::regclass,'private.ult_state_bak_20261126'::regclass,'private.ult_state_bak_20261129'::regclass,'private.ult_sir'::regclass) and not relrowsecurity)
  then raise exception 'satır güvenliği kapalı tablo kaldı'; end if;
  insert into private.ult_state(team_id,player_id,data) values(1,pg_temp.p(1),'{"ep":1}');
  insert into private.ult_sir(k,v) values('dr','yerel-deneme-degeri');
end $$;
-- sahip, ult_reset()'in yaptığı gibi yedek tablolara yazar ve okur
set local role ultplus_sahip;
do $$ declare n int; begin
  insert into private.ult_state_bak_20261126 select * from private.ult_state where team_id=1;
  insert into private.ult_events_bak_20261126 select * from private.ult_events where team_id=1;
  insert into private.ult_lig_bak_20261126(team_id,season,start_wk,players,created_at) select team_id,season,start_wk,players,created_at from private.ult_lig where team_id=1;
  select count(*) into n from private.ult_state_bak_20261126 where player_id=pg_temp.p(1);
  if n<>1 then raise exception 'sahip yedek tabloya yazamadı'; end if;
  raise notice '✓ yedek tablolar: satır güvenliği açıkken sahibi yazıp okuyabiliyor (ult_reset()''in kullandığı yol)';
end $$;
reset role;
-- Draft: ult_dr() (sahibi tablolarla aynı) ult_sir'deki değeri satır güvenliği açıkken de okur
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
select set_config('ultplus.beklenen', substr(md5('yerel-deneme-degeri|1|'||private.ult_dr_wk()||'|00000000-0000-4000-9000-000000000001'),1,10), true);
set local role authenticated;
do $$ declare j jsonb := public.ult_dr(); beklenen text := current_setting('ultplus.beklenen'); begin
  if not (j->>'ok')::boolean or j->>'tz' is distinct from beklenen then raise exception 'ult_dr ult_sir okuyamadı: %', j; end if;
  raise notice '✓ Draft: ult_dr() satır güvenliği açıkken ult_sir''i okuyup aynı tuzu üretiyor';
end $$;
reset role;
-- ikinci kapı: okuma yetkisi yanlışlıkla verilmiş başka bir rol bile satır görmez
grant usage on schema private to authenticated;
grant select on private.ult_sir, private.ult_state_bak_20261126 to authenticated;
set local role authenticated;
do $$ begin if (select count(*) from private.ult_sir)<>0 or (select count(*) from private.ult_state_bak_20261126)<>0 then raise exception 'satır güvenliği çalışmıyor'; end if;
  raise notice '✓ ikinci kapı: okuma yetkisi verilse bile başka rol ult_sir ve yedek tablolarda satır görmüyor'; end $$;
reset role;
-- önceden var olan durum (Y4, düzeltilmedi): ult_reset() lig yedeğinin sütun sayısı tutmadığı için çalışmıyor
do $$ begin perform private.ult_reset(1); raise notice '  bilgi: ult_reset() çalıştı';
exception when others then raise notice '  bilgi (Y4, önceden var): ult_reset() çalışmıyor · %', sqlerrm; end $$;

-- ---------- Y1: 8 işlev misafire kapalı, üyeye açık ----------
do $$ declare f text; kapali int := 0; begin
  foreach f in array array['public.ult_cm_oto(text,uuid,jsonb,jsonb,integer)','public.ult_davet_gonder(text,uuid,jsonb)','public.ult_davet_kabul(text,jsonb)','public.ult_davet_red(text)',
    'public.ult_dr_basla(uuid,integer)','public.ult_dr_cm(integer,uuid,jsonb,jsonb,integer)','public.ult_duyur(uuid,text)','public.ult_imza()'] loop
    if has_function_privilege('anon', f, 'execute') then raise exception '% misafire açık', f; end if;
    if not has_function_privilege('authenticated', f, 'execute') or not has_function_privilege('service_role', f, 'execute') then raise exception '% üyeye kapalı', f; end if;
    kapali := kapali+1;
  end loop;
  if exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'ult\_%' and has_function_privilege('anon', p.oid, 'execute'))
  then raise exception 'misafire açık başka ult_ işlevi var'; end if;
  raise notice '✓ yetki: % işlev misafire kapandı, üyeye ve sunucuya açık; misafire açık ult_ işlevi kalmadı', kapali;
end $$;
-- üye gibi çağrı: ult_imza hâlâ çalışır
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
do $$ begin if not (public.ult_imza()->>'ok')::boolean then raise exception 'üye ult_imza çağıramadı'; end if;
  raise notice '✓ üye olarak ult_imza() çalışıyor'; end $$;
reset role;

rollback;
