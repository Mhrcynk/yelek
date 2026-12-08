-- Bakım 1 · D-18 yerel denemesi (tek işlem, geri alınır; taklit veri).
begin;
insert into public.settings(id,slug,season_len,season_closed) values(1,'d',8,0) on conflict do nothing;
insert into public.players(id,name,team_id) select ('00000000-0000-4000-9000-0000000000e'||i)::uuid,'D'||i,1 from generate_series(1,3) i;
create or replace function pg_temp.p(i int) returns uuid language sql as $$ select ('00000000-0000-4000-9000-0000000000e'||i)::uuid $$;
create or replace function pg_temp.kad(r int, ds numeric, s numeric) returns jsonb language sql as $$
  select jsonb_build_object('c',(select jsonb_agg(jsonb_build_object('pid',pg_temp.p(1),'r',r,'type','temel')) from generate_series(1,7)),'x',jsonb_build_object('s',s,'ds',ds)) $$;
do $$
declare c private.ult_cm; h date:=private.ult_hafta();
begin
  -- bu hafta: tavan satırı var; oyuncu 1 destekli (taban 539), oyuncu 2 desteksiz
  insert into private.ult_tavan(team_id,hafta,g,tavan,ortanca,n) values(1,h,77,546,539,3);
  insert into private.ult_destek(team_id,player_id,hafta,puan,taban,bit) values(1,pg_temp.p(1),h,525,539,private.ult_hafta_bas(h)+interval '7 days');
  -- 1) izin kadar: kadro 7×75=525, taban 539 → en çok 14; telefon 14 yazdı → aynen
  insert into private.ult_cm(team_id,kind,k,a,b,t0,ka,kb) values(1,'ch','ch|d1',pg_temp.p(1),pg_temp.p(2),now(),pg_temp.kad(75,14,77),pg_temp.kad(75,14,77));
  select * into c from private.ult_cm where k='ch|d1';
  assert (c.ka->'x'->>'ds')::numeric=14 and (c.ka->'x'->>'s')::numeric=77, 'izinli destek değişti: '||(c.ka->'x')::text;
  -- 2) desteksiz oyuncu: 14'ün hepsi geri alındı, güç 2 düştü
  assert (c.kb->'x'->>'ds')::numeric=0 and (c.kb->'x'->>'s')::numeric=75, 'desteksizde kalmadı: '||(c.kb->'x')::text;
  -- 3) fazlası: 35 yazdı → 14'e indi, güç 3 düştü (21/7)
  update private.ult_cm set ka=pg_temp.kad(75,35,80) where k='ch|d1';
  select * into c from private.ult_cm where k='ch|d1';
  assert (c.ka->'x'->>'ds')::numeric=14 and (c.ka->'x'->>'s')::numeric=77, 'fazlası kesilmedi: '||(c.ka->'x')::text;
  -- 4) Draft kadrosunda destek yok
  insert into private.ult_cm(team_id,kind,k,a,b,t0,ka) values(1,'dr','dr|d1',pg_temp.p(1),pg_temp.p(2),now(),pg_temp.kad(75,14,77));
  assert (select (ka->'x'->>'ds')::numeric=0 and (ka->'x'->>'s')::numeric=75 from private.ult_cm where k='dr|d1'), 'Draft desteği kalmadı';
  -- 5) süresi bitmiş destek
  update private.ult_destek set bit=now()-interval '1 minute' where player_id=pg_temp.p(1);
  update private.ult_cm set ka=pg_temp.kad(75,14,78) where k='ch|d1';
  assert (select (ka->'x'->>'ds')::numeric=0 from private.ult_cm where k='ch|d1'), 'süresi bitmiş destek kaldı';
  -- 6) ds alanı olmayan kadroya dokunulmaz; başka alan değişince eski kadro yeniden denetlenmez
  insert into private.ult_cm(team_id,kind,k,a,b,t0,ka) values(1,'ch','ch|d2',pg_temp.p(2),pg_temp.p(3),now(),'{"c":[],"x":{"s":81}}');
  assert (select ka from private.ult_cm where k='ch|d2')='{"c":[],"x":{"s":81}}'::jsonb, 'eski biçim kadro değişti';
  update private.ult_cm set sonuc='{"ga":1,"gb":0}' where k='ch|d1';
  raise notice '✓ D-18: destek izin kadar kaldı (14), desteksiz oyuncuda ve Draft''ta sıfırlandı, fazlası kesildi (35 → 14, güç 80 → 77), süresi biten destek düştü; destek alanı olmayan kadroya dokunulmadı';
end $$;
rollback;
