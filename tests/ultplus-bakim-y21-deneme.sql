-- Bakım 1 · Y-21, Y-süre ve D-15 (migrations/ultplus/05_bakim_y21_20261208.sql) yerel denemesi.
-- Tek işlem, sonunda geri alınır; taklit veri, gerçek kişi verisi yok.
begin;
set local client_min_messages = notice;
insert into public.settings(id,slug,season_len,season_closed) values(1,'deneme',8,0) on conflict (id) do nothing;
insert into public.players(id,name,team_id,pos)
  select ('00000000-0000-4000-9000-0000000000c'||i)::uuid, 'Bakim '||i, 1, (array['Kaleci','Defans','Defans','Defans','Orta saha','Orta saha','Orta saha','Forvet','Forvet'])[i]
  from generate_series(1,9) i;
insert into private.members(user_id,player_id,role,status,team_id)
  select ('00000000-0000-4000-8000-0000000000c'||i)::uuid, ('00000000-0000-4000-9000-0000000000c'||i)::uuid, 'oyuncu', 'onayli', 1 from generate_series(1,9) i;
insert into private.ult_state(team_id,player_id,data,pub,updated_at)
  select 1, ('00000000-0000-4000-9000-0000000000c'||i)::uuid, '{"ep":1,"ter":{"bak":500}}', '{}', now()-interval '1 day' from generate_series(1,9) i;
insert into private.ult_plus(team_id,acik_at) values(1,now()-interval '20 days') on conflict (team_id) do update set acik_at=excluded.acik_at;
create or replace function pg_temp.p(i int) returns uuid language sql as $$ select ('00000000-0000-4000-9000-0000000000c'||i)::uuid $$;
create or replace function pg_temp.ben(i int) returns void language sql as $$
  select set_config('request.jwt.claims',json_build_object('sub','00000000-0000-4000-8000-0000000000c'||i,'role','authenticated')::text,true),
         set_config('request.headers','{"x-team":"1"}',true) $$;
create or replace function pg_temp.bak(i int) returns int language sql as $$ select x.bak from private.ult_ter_hesap x where x.team_id=1 and x.player_id=pg_temp.p(i) $$;
create or replace function pg_temp.kart(pid uuid, r int, tip text default 'temel') returns jsonb language sql as $$ select jsonb_build_object('pid',pid,'r',r,'type',tip) $$;
create or replace function pg_temp.kadro(r int) returns jsonb language sql as $$
  select jsonb_build_object('c',(select jsonb_agg(pg_temp.kart(pg_temp.p(i),r)) from generate_series(1,7) i)) $$;

-- ---------- B-A-3 / B-A-8: Lig, Kupa, Süper Kupa skoru yalnız sunucuda ----------
do $$
declare r jsonb; c private.ult_cm;
begin
  perform pg_temp.ben(1);
  -- motor sürümü yazılmamış eski tarz Süper Kupa kaydı: girişte sürüm yazılır
  insert into private.ult_cm(team_id,kind,k,a,b,t0) values(1,'sk','sk|9',pg_temp.p(1),pg_temp.p(2),now()-interval '1 hour');
  r:=public.ult_cm_gir('sk','sk|9',null,null);
  select * into c from private.ult_cm where team_id=1 and k='sk|9';
  assert c.mv=23, 'sk girişinde motor sürümü: '||coalesce(c.mv::text,'boş');
  -- sürümsüz Lig kaydı: telefonun skoru reddedilir ("erken"), sürüm yazılır
  insert into private.ult_lig(team_id,season,start_wk,players,len) values(1,9,private.ult_wk(),array[pg_temp.p(1),pg_temp.p(2)],7);
  insert into private.ult_cm(team_id,kind,k,a,b,t0,r2,ka,kb) values(1,'lig','9|0|x|y',pg_temp.p(1),pg_temp.p(2),now()-interval '1 hour',now()-interval '50 minutes',pg_temp.kadro(70),pg_temp.kadro(70));
  r:=public.ult_event('lig',pg_temp.p(2),'9|0|x|y','{"h":"00000000-0000-4000-9000-0000000000c1","ga":9,"gb":0,"v":23}');
  assert r->>'error'='erken', 'sürümsüz lig kaydı: '||r::text;
  assert (select mv from private.ult_cm where k='9|0|x|y')=23, 'lig kaydına sürüm yazılmadı';
  assert not exists(select 1 from private.ult_events where k='9|0|x|y'), 'telefon skoru yazıldı';
  -- sunucu sonucu varsa kayıt sunucunun skoruyla açılır
  update private.ult_cm set sonuc='{"ga":1,"gb":2}' where k='9|0|x|y';
  r:=public.ult_event('lig',pg_temp.p(2),'9|0|x|y','{"h":"00000000-0000-4000-9000-0000000000c1","ga":9,"gb":0,"v":23}');
  assert (r->>'ok')::boolean, 'lig kaydı: '||r::text;
  assert (select (payload->>'ga')::int=1 and (payload->>'gb')::int=2 from private.ult_events where k='9|0|x|y'), 'lig skoru sunucudan değil';
  -- Süper Kupa: telefonun gönderdiği kazanan değil, sunucu sonucu
  update private.ult_cm set r2=now()-interval '30 minutes', ka=pg_temp.kadro(70), kb=pg_temp.kadro(70), sonuc='{"ga":0,"gb":3}' where k='sk|9';
  r:=public.ult_ozel_yaz('sk|9',jsonb_build_object('h',pg_temp.p(1),'aw',pg_temp.p(2),'w',pg_temp.p(1),'ga',5,'gb',0,'v',23));
  assert (r->>'ok')::boolean, 'sk kaydı: '||r::text;
  assert (r->'p'->>'w')=pg_temp.p(2)::text and (r->'p'->>'ga')::int=0 and (r->'p'->>'gb')::int=3, 'sk kazananı sunucudan değil: '||(r->'p')::text;
  -- Ultimate+ Ter'i de sunucunun kazananına (300)
  assert exists(select 1 from private.ult_ter where player_id=pg_temp.p(2) and k='onur|sk|9' and n=300), 'Süper Kupa Ter''i sunucu kazananına gitmedi';
  assert not exists(select 1 from private.ult_ter where player_id=pg_temp.p(1) and k='onur|sk|9'), 'telefonun kazananına Ter gitti';
  -- yeni Süper Kupa kaydı sürümle açılır
  insert into private.ult_cfg(team_id,lig_d,lig_m,lig_since) values(1,2,21*60+30,now()-interval '30 days') on conflict (team_id) do update set lig_d=2, lig_m=21*60+30;
  raise notice '✓ B-A-3/B-A-8: sürümsüz Lig kaydı telefon skoruyla yazılmadı, sürüm yazıldı; kayıt sunucu skoruyla açıldı; Süper Kupa kazananı ve 300 Ter sunucu sonucundan';
end $$;

-- ---------- D-4: Yeni Sezon Desteği yalnız tavana sayılan Ter'e ----------
do $$
begin
  perform private.ult_ter_ac(1,pg_temp.p(3));
  update private.ult_ter_hesap set dst=true, dst_bit=now()+interval '7 days' where player_id=pg_temp.p(3);
  perform private.ult_ter_yaz(1,pg_temp.p(3),'d4|sanal','sanal','Meydan maçı',15,true);
  perform private.ult_ter_yaz(1,pg_temp.p(3),'d4|gal','galibiyet','Galibiyet',15,false);
  assert exists(select 1 from private.ult_ter where player_id=pg_temp.p(3) and k='dst|d4|sanal' and n=8), 'tavana sayılana destek yok';
  assert not exists(select 1 from private.ult_ter where player_id=pg_temp.p(3) and k='dst|d4|gal'), 'tavan dışına destek verildi';
  raise notice '✓ D-4: destek tavana sayılan maç Ter''ine (+8), galibiyete yok';
end $$;

-- ---------- D-5: son haftanın Lig ve Kupa Ter'i kırpmadan sonra ----------
do $$
declare b0 int; sz int;
begin
  -- sezon 1'in son maçı bu hafta; oyuncu 4 bu hafta lig şampiyonu (300) ve bakiye 1.700
  insert into public.matches(id,date,state,season,finished_at,team_a,team_b,team_id)
    select gen_random_uuid(), current_date, 'bitti', 1, now()-interval '2 hours', jsonb_build_array(pg_temp.p(4)::text), '[]', 1 from generate_series(1,8);
  sz:=private.ult_sezon(1);
  perform private.ult_ter_ac(1,pg_temp.p(4));
  update private.ult_ter_hesap set sezon=sz, bak=1400 where player_id=pg_temp.p(4);
  update private.ult_ter set sezon=sz where player_id=pg_temp.p(4);
  perform private.ult_ter_yaz(1,pg_temp.p(4),'onur|lig|s1','lig','Lig şampiyonu',300,false);
  b0:=pg_temp.bak(4);
  assert b0=1700, 'bakiye '||b0;
  -- yeni sezon başlar (oynanmamış maç var ve sezon doldu)
  insert into public.matches(id,date,state,season,team_a,team_b,team_id) values(gen_random_uuid(),current_date+3,'plan',null,'[]','[]',1);
  perform private.ult_ter_ac(1,pg_temp.p(4));
  assert private.ult_sezon(1)=sz+1, 'sezon geçmedi';
  assert pg_temp.bak(4)=1300, 'kırpma sonrası bakiye '||pg_temp.bak(4)||' (beklenen 1.000 + 300)';
  raise notice '✓ D-5: son haftanın lig ödülü (300) kırpmadan sonra eklendi: 1.700 → 1.300 (1.000 + 300)';
end $$;

-- ---------- B-A-5: haftanın takımı ve Rövanş ----------
do $$
declare mid uuid:=gen_random_uuid(); r jsonb;
begin
  insert into public.matches(id,date,state,season,finished_at,team_a,team_b,team_id)
    values(mid,current_date,'bitti',2,now(),
      (select jsonb_agg(pg_temp.p(i)::text) from generate_series(1,5) q(i)),(select jsonb_agg(pg_temp.p(i)::text) from generate_series(6,9) q(i)),1);
  perform pg_temp.ben(8); perform public.ult_ter();
  perform pg_temp.ben(5); perform public.ult_ter();
  -- kayıtlı hesap yok: beyan bekler
  r:=public.ult_ter_beyan('tw',mid::text);
  assert (r->>'bekliyor')::boolean, 'beklemedi: '||r::text;
  -- notlar gelir: 5 en düşük (takıma giremez); en iyi diziliş 3-2-1, 8 forvette
  update public.matches set calc=jsonb_build_object('p',(select jsonb_object_agg(pg_temp.p(i)::text,jsonb_build_object('pts',case when i=5 then 1 else 10-i*0.5 end,'dl',case when i=1 then '{"ref_ref":1}'::jsonb else '{"pas_kis":1}'::jsonb end)) from generate_series(1,9) q(i))) where id=mid;
  perform public.ult_ter();
  assert not exists(select 1 from private.ult_ter where player_id=pg_temp.p(5) and k='tw|'||mid), 'takımda olmayana 30 yazıldı';
  assert not exists(select 1 from private.ult_ter_bekle where player_id=pg_temp.p(5)), 'bekleyen silinmedi';
  perform pg_temp.ben(8);
  r:=public.ult_ter_beyan('tw',mid::text);
  assert (r->>'ok')::boolean and (r->>'ter')::int=30, 'takımdakine yazılmadı: '||r::text;
  -- Rövanş: B takımı kazandı → 8 alır, 5 alamaz
  perform pg_temp.ben(5);
  r:=public.ult_ozel_yaz('rv|'||mid,'{"ga":1,"gb":3,"v":23}');
  assert (r->'p'->>'rw')='B', 'Rövanş kazananı yazılmadı: '||r::text;
  r:=public.ult_ter_beyan('rv',mid::text);
  assert r->>'error'='kazanan', 'kaybeden takıma Rövanş: '||r::text;
  perform pg_temp.ben(8);
  r:=public.ult_ter_beyan('rv',mid::text);
  assert (r->>'ok')::boolean and (r->>'ter')::int=20, 'kazanan takıma Rövanş: '||r::text;
  -- sunucunun haftanın takımı 7 kişi, kaleci dahil
  assert array_length(private.ult_totw(1,mid),1)=7 and pg_temp.p(1)=any(private.ult_totw(1,mid)), 'haftanın takımı: '||private.ult_totw(1,mid)::text;
  raise notice '✓ B-A-5: haftanın takımı sunucuda (7 kişi, kaleci dahil); hesap yokken beyan bekledi, gelince takımda olmayan almadı; Rövanş yalnız kazanan takıma';
end $$;

-- ---------- D-1: tekrar beyanı paket kaydına bağlı ----------
do $$
declare r jsonb; pk text;
begin
  perform pg_temp.ben(6); perform public.ult_ter();
  update private.ult_ter_hesap set bak=2000 where player_id=pg_temp.p(6);
  r:=public.ult_ter_paket('paket'); pk:='tp'||regexp_replace(r->>'k','[^0-9a-zA-Z]','','g');
  assert (public.ult_ter_beyan('tekrar',pk||'|0')->>'ok')::boolean, 'paketin 1. tekrarı';
  assert (public.ult_ter_beyan('tekrar',pk||'|1')->>'ok')::boolean, 'paketin 2. tekrarı';
  assert public.ult_ter_beyan('tekrar',pk||'|2')->>'error'='durdu', 'Paket 2 kartlı: 3. tekrar reddedilmeli';
  assert public.ult_ter_beyan('tekrar',pk||'|0')->>'error'='dup', 'aynı tekrar';
  -- ödül paketleri: haftada 3
  assert (public.ult_ter_beyan('tekrar','tpodul1|0')->>'ok')::boolean and (public.ult_ter_beyan('tekrar','tpodul2|0')->>'ok')::boolean
     and (public.ult_ter_beyan('tekrar','tpodul3|1')->>'ok')::boolean, 'ödül paketi tekrarları';
  assert public.ult_ter_beyan('tekrar','tpodul4|0')->>'error'='durdu', 'haftada 4. ödül tekrarı reddedilmeli';
  raise notice '✓ D-1: tekrar Ter''i Ter''le alınan pakette kart sayısı kadar (Paket 2), ödül paketlerinden haftada 3; fazlası "durdu"';
end $$;

-- ---------- B-A-7: kart satışı haftada 3 ----------
do $$
declare r jsonb; i int; kid text;
begin
  perform pg_temp.ben(7); perform public.ult_ter();
  update private.ult_state set data=data||jsonb_build_object('kulup',(select jsonb_agg('temel-'||pg_temp.p(1)||'-m'||q.i) from generate_series(1,4) q(i))) where player_id=pg_temp.p(7);
  for i in 1..3 loop r:=public.ult_ter_sat('temel-'||pg_temp.p(1)||'-m'||i,'temel',70); assert (r->>'ok')::boolean, 'satış '||i||': '||r::text; end loop;
  r:=public.ult_ter_sat('temel-'||pg_temp.p(1)||'-m4','temel',70);
  assert r->>'error'='hafta', '4. satış: '||r::text;
  raise notice '✓ B-A-7: kart satışı haftada en çok 3 (4. "hafta")';
end $$;

-- ---------- D-7: otomatik Meydan maçında davet edilene maç Ter'i yok ----------
do $$
declare e bigint;
begin
  insert into private.ult_davet(team_id,k,season,a,b,ka,created_at,accepted_at) values(1,'ch|d7|'||pg_temp.p(2)||'|'||pg_temp.p(8),0,pg_temp.p(2),pg_temp.p(8),'{}',now()-interval '7 hours',now()-interval '6 hours');
  insert into private.ult_cm(team_id,kind,k,a,b,t0,ja,mv) values(1,'ch','ch|d7|'||pg_temp.p(2)||'|'||pg_temp.p(8),pg_temp.p(2),pg_temp.p(8),now()-interval '1 hour',now()-interval '1 hour',23);
  insert into private.ult_events(team_id,kind,a,b,k,payload) values(1,'ch',pg_temp.p(2),pg_temp.p(8),'ch|d7|'||pg_temp.p(2)||'|'||pg_temp.p(8),jsonb_build_object('h',pg_temp.p(2),'ga',0,'gb',1,'v',23)) returning id into e;
  assert exists(select 1 from private.ult_ter where player_id=pg_temp.p(2) and k='sm|'||e and n=15), 'davet edene maç Ter''i';
  assert not exists(select 1 from private.ult_ter where player_id=pg_temp.p(8) and k='sm|'||e), 'otomatik maçta davet edilene maç Ter''i yazıldı';
  assert exists(select 1 from private.ult_ter where player_id=pg_temp.p(8) and k='gal|'||e), 'galibiyet Ter''i kalmalı';
  -- maça giren davetli alır
  insert into private.ult_davet(team_id,k,season,a,b,ka,created_at,accepted_at) values(1,'ch|d7b|'||pg_temp.p(2)||'|'||pg_temp.p(8),0,pg_temp.p(2),pg_temp.p(8),'{}',now()-interval '7 hours',now()-interval '6 hours');
  insert into private.ult_cm(team_id,kind,k,a,b,t0,ja,jb,mv) values(1,'ch','ch|d7b|'||pg_temp.p(2)||'|'||pg_temp.p(8),pg_temp.p(2),pg_temp.p(8),now()-interval '1 hour',now()-interval '1 hour',now()-interval '1 hour',23);
  insert into private.ult_events(team_id,kind,a,b,k,payload) values(1,'ch',pg_temp.p(2),pg_temp.p(8),'ch|d7b|'||pg_temp.p(2)||'|'||pg_temp.p(8),jsonb_build_object('h',pg_temp.p(2),'ga',1,'gb',1,'v',23)) returning id into e;
  assert exists(select 1 from private.ult_ter where player_id=pg_temp.p(8) and k='sm|'||e and n=15), 'maça giren davetliye maç Ter''i';
  raise notice '✓ D-7: otomatik maçta davet edilen maç Ter''i almadı (galibiyeti aldı); maça giren davetli aldı';
end $$;

-- ---------- D-3, D-13, D-16: süreli kartların bitişi uzatılamaz ----------
do $$
declare s numeric:=floor(extract(epoch from now())*1000); d jsonb; r jsonb;
begin
  perform pg_temp.ben(1);
  insert into private.ult_art(team_id,wk,pid,r,base,ac,kap) values(1,'2026-12-07',pg_temp.p(3),82,73,now()-interval '2 days',now()-interval '1 day');
  r:=public.ult_save(jsonb_build_object('ep',1,'yz',jsonb_build_array(
      jsonb_build_object('id','yz-ikon-a','lv','ikon','at',s,'bit',s+30*864e5,'left',1),
      jsonb_build_object('id','yz-yildiz-a','lv','yildiz','at',s,'bit',s+10*864e5,'left',1),
      jsonb_build_object('id','yz-yildiz-sy','lv','yildiz','at',s-5*864e5,'bas',s,'bit',s+7*864e5,'left',1),
      jsonb_build_object('id','yz-art-2026-12-07','lv','yildiz','at',s,'bit',s+30*864e5,'left',1),
      jsonb_build_object('id','yz-formda-1','lv','formda','at',s-3600000,'bit',s+10*864e5,'left',1),
      jsonb_build_object('id','yz-formda-2','lv','formda','at',s,'bit',s+10*864e5,'left',1),
      jsonb_build_object('id','yz-ikon-bek','lv','ikon','at',s,'bek',1,'sz','2','left',0))),'{}',null);
  assert (r->>'ok')::boolean, 'kayıt: '||r::text;
  select data->'yz' into d from private.ult_state where player_id=pg_temp.p(1);
  assert (select (e->>'bit')::numeric from jsonb_array_elements(d) e where e->>'id'='yz-ikon-a')=s+14*864e5, 'İkon 14 gün';
  assert (select (e->>'bit')::numeric from jsonb_array_elements(d) e where e->>'id'='yz-yildiz-a')=s+7*864e5, 'Yıldız 7 gün';
  assert (select (e->>'bit')::numeric from jsonb_array_elements(d) e where e->>'id'='yz-yildiz-sy')=s+7*864e5, 'Seviye Yolu Yıldızı başladığı andan 7 gün';
  assert (select (e->>'bit')::numeric from jsonb_array_elements(d) e where e->>'id'='yz-art-2026-12-07')=floor(extract(epoch from now()-interval '1 day')*1000)+14*864e5, 'açık artırma Yıldızı bitişten 14 gün';
  assert (select (e->>'bit')::numeric from jsonb_array_elements(d) e where e->>'id'='yz-formda-1')=s, 'eski Formda yenisi gelince bitmeli';
  assert (select (e->>'bit')::numeric from jsonb_array_elements(d) e where e->>'id'='yz-formda-2')=s+864e5, 'Formda 24 saat';
  assert (select e from jsonb_array_elements(d) e where e->>'id'='yz-ikon-bek') ? 'bek' and not ((select e from jsonb_array_elements(d) e where e->>'id'='yz-ikon-bek') ? 'bit'), 'bekleyen lig İkon''u değişmemeli';
  raise notice '✓ D-3/D-13/D-16: İkon 14 gün, Yıldız 7 gün (Seviye Yolu ilk maçtan), açık artırma Yıldızı 14 gün, Formda 24 saat ve tek; bekleyen lig İkon''u aynen';
end $$;

-- ---------- B-İ-3: İkon duyurusu nedene göre ----------
do $$
declare r jsonb;
begin
  perform pg_temp.ben(2);
  r:=public.ult_duyur(pg_temp.p(3),'ikon');
  assert r->>'error'='neden', 'nedensiz duyuru: '||r::text;
  insert into private.ult_onur(team_id,k,p,bilgi) values(1,'kp|2026-12',pg_temp.p(2),'{"ad":"Aralık Kupası","sz":1}');
  r:=public.ult_duyur(pg_temp.p(3),'ikon');
  assert r->>'metin' like '% Aralık Kupası şampiyonu · Bakim 3 İkon kartını kazandı (14 gün)', 'kupa metni: '||r::text;
  raise notice '✓ B-İ-3: İkon duyurusu nedeni olmadan gitmedi; Kupa metni "… Aralık Kupası şampiyonu · … İkon kartını kazandı (14 gün)"';
end $$;

-- ---------- D-15: tavan ve Takım desteği ----------
do $$
declare r jsonb; i int; tv private.ult_tavan;
begin
  delete from private.ult_cm where team_id=1;
  -- oyuncular 1–6 geçen hafta kadro kurdu: puanlar 7×70 … 7×75; 7–9 hiç oynamadı
  for i in 1..6 loop
    insert into private.ult_cm(team_id,kind,k,a,b,t0,ka,kb,created_at) values(1,'ch','ch|t|'||i,pg_temp.p(i),pg_temp.p(9),now()-interval '3 days',pg_temp.kadro(69+i),null,private.ult_hafta_bas(private.ult_hafta())-interval '2 days');
  end loop;
  perform pg_temp.ben(1);
  r:=public.ult_destek_oku();
  select * into tv from private.ult_tavan where team_id=1 and hafta=private.ult_hafta();
  assert tv.ortanca is not null and tv.tavan is not null, 'tavan: '||r::text;
  assert (r->'destek'->>'taban')::int=tv.ortanca, 'ortancanın altındaki 1''e destek: '||r::text;
  perform pg_temp.ben(6);
  assert public.ult_destek_oku()->'destek'='null'::jsonb, 'ortancanın üstündekine destek';
  perform pg_temp.ben(8);
  assert public.ult_destek_oku()->'destek' is not null and public.ult_destek_oku()->'destek'<>'null'::jsonb, 'maç oynamayana destek';
  raise notice '✓ D-15: tavan % (en iyi 7 temel kartın ortalaması + 1, ×7), ortanca %; ortancanın altındakine ve maç oynamayana 7 günlük destek, üstündekine yok', tv.tavan, tv.ortanca;
end $$;
rollback;
