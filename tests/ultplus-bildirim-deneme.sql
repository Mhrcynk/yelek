-- Ultimate+ akıllı bildirimler (migrations/ultplus/06_bildirim_20261208.sql; 03'ün 05 üzerine yeniden kurulmuşu) yerel denemesi, sahte saatle.
-- İletişim 6.10'daki senaryolar + 20 rastgele senaryo. Tek işlem, sonunda geri alınır; taklit veri.
-- Gönderilen bildirimler yerelde private.push_kayit'e yazılır (canlıda push_send → ikimiz-push).
begin;
set local client_min_messages = notice;

insert into public.settings(id,slug,season_len,season_closed) values(1,'deneme',8,0);
insert into public.players(id,name,team_id)
  select ('00000000-0000-4000-9000-00000000000'||i)::uuid, 'Oyuncu'||i||' Deneme', 1 from generate_series(1,7) i;
insert into private.members(user_id,player_id,role,status,team_id)
  select ('00000000-0000-4000-8000-00000000000'||i)::uuid, ('00000000-0000-4000-9000-00000000000'||i)::uuid, 'oyuncu', 'onayli', 1 from generate_series(1,7) i;
create or replace function pg_temp.p(i int) returns uuid language sql as $$ select ('00000000-0000-4000-9000-00000000000'||i)::uuid $$;
create or replace function pg_temp.u(i int) returns uuid language sql as $$ select ('00000000-0000-4000-8000-00000000000'||i)::uuid $$;
-- İstanbul saatiyle sahte an
create or replace function pg_temp.biz() returns int language sql as $$ select count(*)::int from private.push_kayit k where exists(select 1 from generate_series(1,7) i where pg_temp.u(i)=any(k.users)) $$;
create or replace function pg_temp.an(s text) returns timestamptz language sql as $$ select (s::timestamp) at time zone 'Europe/Istanbul' $$;
create or replace function pg_temp.git(i int) returns int language sql as $$ select count(*)::int from private.push_kayit k where pg_temp.u(i)=any(k.users) $$;
create or replace function pg_temp.dur(i int, k text) returns text language sql as $$
  select durum from private.ult_bildirim_log l where l.user_id=pg_temp.u(i) and l.anahtar=k $$;
create or replace function pg_temp.is(s text) returns void language sql as $$ select private.ult_bildirim_hatirlat(pg_temp.an(s)) $$;

-- deneme haftası: Pazartesi 14 Aralık 2026. Lig: oyuncu 1–4, Çarşamba 21.30 (round 0 bu hafta).
insert into private.ult_cfg(team_id,lig_d,lig_m,lig_since) values(1,2,21*60+30,pg_temp.an('2026-11-01 00:00'));
insert into private.ult_lig(team_id,season,start_wk,players,len)
  values(1,1,floor((extract(epoch from pg_temp.an('2026-12-14 12:00'))/86400.0+3)/7)::int,array[pg_temp.p(1),pg_temp.p(2),pg_temp.p(3),pg_temp.p(4)],7);
-- haftanın açık artırması: oyuncu 6'nın kartı, Çarşamba 12.00 – Perşembe 12.00
insert into private.ult_art(team_id,wk,pid,r,base,ac,kap) values(1,'2026-12-14',pg_temp.p(6),82,80,pg_temp.an('2026-12-16 12:00'),pg_temp.an('2026-12-17 12:00'));
-- oyuncu 7 "Pazar ve artırma" başlığını kapatmış
insert into private.push_prefs(user_id,off) values(pg_temp.u(7),array['ult_pazar']);

-- ---------- 1) Çarşamba 12.00: maç günü + açık artırma tek bildirim ----------
do $$
begin
  perform pg_temp.is('2026-12-16 12:00:30');
  assert pg_temp.biz()=5, 'Çarşamba 12.00 gönderim sayısı '||pg_temp.biz();
  assert (select bool_and(k.body like '%lig maçın var%Açık artırmada yeni kart%') from private.push_kayit k where pg_temp.u(1)=any(k.users) or pg_temp.u(4)=any(k.users)), 'birleşik metin';
  assert pg_temp.git(1)=1 and pg_temp.git(4)=1 and pg_temp.dur(1,'artbasla|2026-12-14')='birlesti', 'lig oyuncusuna tek bildirim';
  assert pg_temp.git(5)=1 and pg_temp.dur(5,'artbasla|2026-12-14')='gitti', 'ligde olmayana artırma başladı';
  assert pg_temp.git(6)=0, 'kartın sahibine artırma başladı gitmez';
  assert pg_temp.git(7)=0 and pg_temp.dur(7,'artbasla|2026-12-14')='kapali', 'başlığı kapalı olana gitmez';
  perform pg_temp.is('2026-12-16 12:01:30'); perform pg_temp.is('2026-12-16 12:05:00');
  assert pg_temp.biz()=5, 'aynı bildirim ikinci kez gitti';
  raise notice '✓ Çarşamba 12.00: lig oyuncusuna maç günü + artırma tek bildirim (4), ligde olmayana artırma (1), kart sahibine ve başlığı kapalıya yok; tekrar yok';
end $$;

-- ---------- 2) 15 dk ve "maç başladı" (genişletilmiş) ----------
do $$
declare n0 int:=pg_temp.biz();
begin
  -- oyuncu 1 odaya girdi (oyuncu 2 ile maçı); 15 dk'ya dokunup dokunmadığına bakılmaz
  insert into private.ult_cm(team_id,kind,k,a,b,t0,ja) values(1,'lig','1|0|'||pg_temp.p(1)||'|'||pg_temp.p(2),pg_temp.p(1),pg_temp.p(2),pg_temp.an('2026-12-16 21:30'),pg_temp.an('2026-12-16 21:10'));
  perform pg_temp.is('2026-12-16 21:16:00');
  assert pg_temp.git(1)=1 and pg_temp.git(2)=2 and pg_temp.git(3)=2 and pg_temp.git(4)=2, '15 dk: odadaki oyuncu 1 hariç';
  perform pg_temp.is('2026-12-16 21:20:00');
  assert pg_temp.biz()=n0+3, '15 dk ikinci kez gitti';
  -- oyuncu 3, 15 dk bildirimine dokunmadı ama odaya girmedi: başladı ona da gider; oyuncu 4 son anda girdi
  insert into private.ult_cm(team_id,kind,k,a,b,t0,ja) values(1,'lig','1|0|'||pg_temp.p(3)||'|'||pg_temp.p(4),pg_temp.p(4),pg_temp.p(3),pg_temp.an('2026-12-16 21:30'),pg_temp.an('2026-12-16 21:29'));
  perform pg_temp.is('2026-12-16 21:30:30');
  assert pg_temp.git(1)=1 and pg_temp.git(2)=3 and pg_temp.git(3)=3 and pg_temp.git(4)=2, 'başladı: odada olmayan herkes (2, 3)';
  assert (select count(*) from private.ult_bildirim_log where tur in ('15dk','basladi') and sayilir)=0, '15 dk ve başladı sınıra sayıldı';
  raise notice '✓ 15 dk: odaya girmiş olana gitmedi, bir kez; maç başladı: odada olmayan herkese (15 dk''ya bakılmadan); ikisi de sınıra sayılmadı';
end $$;

-- ---------- 3) Perşembe 11.30 "30 dk kala" bir kez; uzatmalı bitişte sonuç bir kez ----------
do $$
declare n0 int:=pg_temp.biz();
begin
  insert into private.ult_art_tk(team_id,wk,player_id,n,at) values(1,'2026-12-14',pg_temp.p(2),400,pg_temp.an('2026-12-16 13:00')),(1,'2026-12-14',pg_temp.p(3),500,pg_temp.an('2026-12-16 14:00'));
  update private.ult_art set top=500,kim=pg_temp.p(3),n=2 where wk='2026-12-14';
  perform pg_temp.is('2026-12-17 11:30:30');
  assert pg_temp.biz()=n0+2, '30 dk kala yalnız teklif verenlere';
  assert (select body from private.push_kayit where pg_temp.u(3)=any(users) order by id desc limit 1) like '%en yüksek teklif senin (500 Ter)%', '30 dk metni (önde)';
  assert (select body from private.push_kayit where pg_temp.u(2)=any(users) order by id desc limit 1) like '%seninki 400 Ter%', '30 dk metni (geçilmiş)';
  -- son 5 dakikadaki teklif bitişi 12.04'e uzattı: ikinci "30 dk kala" yok, sonuç 12.04'te bir kez
  update private.ult_art set kap=pg_temp.an('2026-12-17 12:04'),top=550,kim=pg_temp.p(2),n=3 where wk='2026-12-14';
  insert into private.ult_art_tk(team_id,wk,player_id,n,at) values(1,'2026-12-14',pg_temp.p(2),550,pg_temp.an('2026-12-17 11:59'));
  perform pg_temp.is('2026-12-17 11:35:00'); perform pg_temp.is('2026-12-17 12:00:30');
  assert pg_temp.biz()=n0+2, 'uzatmada ikinci bildirim ya da erken sonuç';
  perform pg_temp.is('2026-12-17 12:04:30'); perform pg_temp.is('2026-12-17 12:06:00');
  assert pg_temp.biz()=n0+4, 'sonuç bir kez';
  assert (select body from private.push_kayit where pg_temp.u(2)=any(users) order by id desc limit 1) like 'Kart senin%550 Ter%', 'kazanan metni';
  assert (select body from private.push_kayit where pg_temp.u(3)=any(users) order by id desc limit 1) like '%550 Ter''le başkasına gitti, 500 Ter''in sende%', 'kaybeden metni';
  raise notice '✓ Perşembe: 30 dk kala 11.30''da bir kez (önde / geçilmiş metni), uzatmada ikinci yok; sonuç gerçek bitişte (12.04) bir kez';
end $$;

-- ---------- 4) sessiz saat 23.00–08.00 ve 09.00 toplu bildirim (yalnız hâlâ yapılabilir olanlar) ----------
do $$
declare n0 int:=pg_temp.biz();
begin
  -- 5'e gece 3 şey: Meydan daveti (6 saat, sabaha kadar biter), lig daveti (24 saat), geçilmiş teklif (artırma Perşembe 12.00'ye kadar)
  perform private.ult_bildir(1,array[pg_temp.u(5)],'davet','g1','Sana meydan okundu','Oyuncu1 seni 3 maçlık seriye çağırdı','./','ult-a',pg_temp.an('2026-12-19 05:30'),pg_temp.an('2026-12-18 23:30'));
  perform private.ult_bildir(1,array[pg_temp.u(5)],'davet','g2','Lig maçı daveti','Oyuncu2 seni lig maçına çağırdı','./','ult-b',pg_temp.an('2026-12-19 23:40'),pg_temp.an('2026-12-18 23:40'));
  perform private.ult_bildir(1,array[pg_temp.u(5)],'teklif','g3','Teklifin geçildi','Mehmet için teklifin geçildi · şimdi 1.250 Ter','./','ult-c',pg_temp.an('2026-12-24 12:00'),pg_temp.an('2026-12-19 02:00'));
  -- gece maç başladı: süresi yok, sabaha taşınmaz
  perform private.ult_bildir(1,array[pg_temp.u(5)],'basladi','g4','Maç başladı','x','./','ult-d',null,pg_temp.an('2026-12-19 01:00'));
  assert pg_temp.biz()=n0, 'sessiz saatte telefona gitti';
  assert pg_temp.dur(5,'g1')='sure_doldu' and pg_temp.dur(5,'g2')='sessiz' and pg_temp.dur(5,'g3')='sessiz' and pg_temp.dur(5,'g4')='sure_doldu', 'sessiz saat durumları';
  perform pg_temp.is('2026-12-19 08:30:00');
  assert pg_temp.biz()=n0, '09.00''dan önce gitti';
  perform pg_temp.is('2026-12-19 09:00:30'); perform pg_temp.is('2026-12-19 09:02:00');
  assert pg_temp.biz()=n0+1, '09.00 tek bildirim';
  assert (select title||' | '||body from private.push_kayit order by id desc limit 1) like 'Gece 2 şey oldu | Oyuncu2 seni lig maçına çağırdı · Mehmet için teklifin geçildi%', 'toplu metin: '||(select title||' | '||body from private.push_kayit order by id desc limit 1);
  raise notice '✓ sessiz saat: gece hiçbir şey gitmedi; 09.00''da tek bildirim ("Gece 2 şey oldu"), süresi geceleyin dolan davet ve gece başlayan maç sabaha taşınmadı';
end $$;

-- ---------- 5) günlük 4, 15 dk birleşme, haftalık 5 planlı, gelen kutusu ----------
do $$
declare i int; j jsonb;
begin
  -- 6'ya Cumartesi gündüz 5 davet (aralıklı): 5. sınıra takılır
  for i in 1..5 loop perform private.ult_bildir(1,array[pg_temp.u(6)],'davet','gun'||i,'Davet','davet '||i,'./','ult-x',null,pg_temp.an('2026-12-19 10:00')+make_interval(mins=>20*i)); end loop;
  assert pg_temp.dur(6,'gun4')='gitti' and pg_temp.dur(6,'gun5')='sinir_gun', 'günlük 4';
  -- 15 dk içinde ikinci sayılan bildirim birleşir
  perform private.ult_bildir(1,array[pg_temp.u(4)],'davet','b1','Davet','a','./','ult-y',null,pg_temp.an('2026-12-20 10:00'));
  perform private.ult_bildir(1,array[pg_temp.u(4)],'davet_dusuyor','b2','Davet','b','./','ult-y',null,pg_temp.an('2026-12-20 10:10'));
  assert pg_temp.dur(4,'b1')='gitti' and pg_temp.dur(4,'b2')='birlesti', '15 dk birleşme';
  -- haftalık 5 planlı: 7'ye (Pazar ve artırma kapalı, Haftalık açık) her gün bir planlı (sponsor/kral türü) bildirim; 6. sınıra takılır
  for i in 0..5 loop perform private.ult_bildir(1,array[pg_temp.u(7)],'kral','plan'||i,'Kral yarışı','x','./','ult-z',null,pg_temp.an('2026-12-21 13:00')+make_interval(days=>i)); end loop;
  assert pg_temp.dur(7,'plan4')='gitti' and pg_temp.dur(7,'plan5')='sinir_hafta', 'haftalık 5 planlı';
  -- sınıra takılan gelen kutusunda, nedeniyle
  perform set_config('request.jwt.claims',json_build_object('sub',pg_temp.u(6),'role','authenticated')::text,true);
  perform set_config('request.headers','{"x-team":"1"}',true);
  j:=public.ult_bildirim_kutu();
  assert exists(select 1 from jsonb_array_elements(j->'kayit') k where k->>'govde'='davet 5' and k->>'durum'='sinir_gun'), 'gelen kutusu: '||j::text;
  raise notice '✓ sınırlar: günde 4 (5. gelen kutusunda "sinir_gun"), 15 dk içindeki ikinci bildirim birleşti, haftada 5 planlı (6. "sinir_hafta")';
end $$;

-- ---------- 6) davet reddi ve İkon duyurusu telefona gitmez; uygulama açıkken gitmez; gol bildirimi değişmedi ----------
do $$
declare n0 int:=pg_temp.biz(); j jsonb;
begin
  -- gerçek işlevle: 1, 2'ye meydan okudu; 2 reddetti → 1'e telefona gitmez, gelen kutusuna düşer
  insert into private.ult_davet(team_id,k,season,a,b,ka,created_at) values(1,'ch|x9|'||pg_temp.p(1)||'|'||pg_temp.p(2),0,pg_temp.p(1),pg_temp.p(2),'{}',now());
  perform set_config('request.jwt.claims',json_build_object('sub',pg_temp.u(2),'role','authenticated')::text,true);
  perform set_config('request.headers','{"x-team":"1"}',true);
  j:=public.ult_davet_red('ch|x9|'||pg_temp.p(1)||'|'||pg_temp.p(2));
  assert (j->>'ok')::boolean, 'red: '||j::text;
  assert pg_temp.biz()=n0, 'davet reddi telefona gitti';
  assert exists(select 1 from private.ult_bildirim_log where user_id=pg_temp.u(1) and tur='davet_red' and durum='uygulama_ici'), 'davet reddi gelen kutusunda değil';
  perform private.ult_bildir(1,array[pg_temp.u(3),pg_temp.u(4)],'ikon','ikon1','İkon kart açıldı!','x','./','ult-ikon',null,now());
  assert pg_temp.biz()=n0, 'İkon duyurusu telefona gitti';
  -- Bakım 1 (06): gerçek ult_duyur 05'in kuralını korur (nedensiz duyuru yok) ve gelen kutusuna düşer
  perform set_config('request.jwt.claims',json_build_object('sub',pg_temp.u(5),'role','authenticated')::text,true);
  j:=public.ult_duyur(pg_temp.p(6),'ikon'); assert j->>'error'='neden', 'nedensiz İkon duyurusu: '||j::text;
  insert into private.ult_onur(team_id,k,p,bilgi) values(1,'kp|2026-12',pg_temp.p(5),'{"ad":"Aralık Kupası","sz":1}');
  j:=public.ult_duyur(pg_temp.p(6),'ikon'); assert (j->>'ok')::boolean and j->>'metin' like '%Aralık Kupası şampiyonu%', 'İkon duyurusu: '||j::text;
  assert pg_temp.biz()=n0 and exists(select 1 from private.ult_bildirim_log where user_id=pg_temp.u(1) and tur='ikon'), 'gerçek İkon duyurusu gelen kutusunda değil';
  -- uygulama açıkken telefona gitmez
  insert into private.ult_nabiz(team_id,player_id,at,mac) values(1,pg_temp.p(3),pg_temp.an('2026-12-22 15:00'),false);
  perform private.ult_bildir(1,array[pg_temp.u(3)],'davet','acik1','Davet','x','./','ult-q',null,pg_temp.an('2026-12-22 15:00:30'));
  assert pg_temp.dur(3,'acik1')='uygulamada', 'uygulama açıkken gitti';
  -- gol bildirimi: sunucu kuralı aynen (varsayılan kapalı, "ultgol" açanlara), bu göç dokunmadı
  assert (select prosrc like '%push_send%' and prosrc like '%ultgol%' and prosrc not like '%ult_bildir%' from pg_proc where proname='ult_cm_gol'), 'gol bildirimi değişti';
  raise notice '✓ davet reddi ve İkon duyurusu (ikisi de gerçek işlevle; İkon 05 kuralıyla, nedensiz gitmedi) yalnız gelen kutusunda; uygulama açıkken telefona gitmedi; gol bildirimi aynen (varsayılan kapalı)';
end $$;

-- ---------- 7) Pazar 20.00 sponsor hatırlatması: yalnız tek maçla tamamlanabilecek hedefi olana ----------
do $$
declare n0 int;
begin
  insert into private.ult_plus(team_id,acik_at) values(1,pg_temp.an('2026-12-01 00:00'));
  insert into private.ult_state(team_id,player_id,data,pub,updated_at) select 1,pg_temp.p(i),'{}','{}',now() from generate_series(1,5) i;
  insert into private.ult_sponsor_hafta(team_id,hafta,hedefler) values(1,'2026-12-21','["kazan2","gol10","gun3"]');
  -- 4: Pazartesi ve Salı birer maç, birini kazandı (iki maç kazan: 1/2, ilk 3'te 2 maç; 3 farklı gün: 2/3) → bildirim
  insert into private.ult_events(team_id,kind,a,b,k,payload,created_at) values
    (1,'ch',pg_temp.p(4),pg_temp.p(1),'ch|s1|a|b',jsonb_build_object('h',pg_temp.p(4),'ga',2,'gb',0),pg_temp.an('2026-12-21 18:00')),
    (1,'ch',pg_temp.p(4),pg_temp.p(1),'ch|s2|a|b',jsonb_build_object('h',pg_temp.p(4),'ga',0,'gb',1),pg_temp.an('2026-12-22 18:00')),
  -- 3: aynı gün 3 maç, hepsi yenilgi → tek maçla tamamlanacak hedef yok
    (1,'ch',pg_temp.p(3),pg_temp.p(1),'ch|s3|a|b',jsonb_build_object('h',pg_temp.p(3),'ga',0,'gb',1),pg_temp.an('2026-12-23 18:00')),
    (1,'ch',pg_temp.p(3),pg_temp.p(1),'ch|s4|a|b',jsonb_build_object('h',pg_temp.p(3),'ga',0,'gb',1),pg_temp.an('2026-12-23 18:10')),
    (1,'ch',pg_temp.p(3),pg_temp.p(1),'ch|s5|a|b',jsonb_build_object('h',pg_temp.p(3),'ga',0,'gb',1),pg_temp.an('2026-12-23 18:20'));
  n0:=pg_temp.biz();
  perform pg_temp.is('2026-12-27 20:00:30');
  assert pg_temp.dur(4,'sponsor|2026-12-21')='gitti', 'sponsor: 4';
  assert pg_temp.dur(3,'sponsor|2026-12-21') is null and pg_temp.dur(5,'sponsor|2026-12-21') is null, 'sponsor: 3 ve 5''e gitmemeli';
  assert (select body from private.push_kayit order by id desc limit 1) like 'Bir sponsor hedefin bir maç uzakta%+40 Ter.', 'sponsor metni';
  raise notice '✓ Pazar 20.00: sponsor hatırlatması yalnız tek maçla tamamlanabilecek hedefi olana (1 kişi)';
end $$;

-- ---------- 8) sezon sonu Ter uyarısı: son gerçek maçtan sonraki gün 12.00, bakiyesi 1.000 üstüne, sezonda bir kez ----------
do $$
begin
  insert into public.matches(id,date,state,season,finished_at,team_a,team_b,team_id)
    select gen_random_uuid(),'2026-12-26'::date,'bitti',1,pg_temp.an('2026-12-26 22:00'),'[]','[]',1 from generate_series(1,8);
  insert into private.ult_ter_hesap(team_id,player_id,acilis,sezon,bak) values(1,pg_temp.p(1),'{}',1,1500),(1,pg_temp.p(2),'{}',1,900) on conflict (team_id,player_id) do update set sezon=excluded.sezon, bak=excluded.bak;
  perform pg_temp.is('2026-12-26 23:30:00');
  assert pg_temp.dur(1,'sezonter|1') is null, 'aynı gün gitmemeli';
  perform pg_temp.is('2026-12-27 12:00:30'); perform pg_temp.is('2026-12-27 12:05:00');
  assert pg_temp.dur(1,'sezonter|1')='gitti' and pg_temp.dur(2,'sezonter|1') is null, 'sezon sonu uyarısı';
  assert (select count(*) from private.push_kayit where body like 'Sezon bitiyor%1.500 Ter''in var%')=1, 'sezon sonu metni bir kez';
  raise notice '✓ sezon sonu Ter uyarısı: son maçtan sonraki gün 12.00, yalnız 1.000 üstündekine, bir kez';
end $$;

-- ---------- 9) 20 rastgele senaryo: kurallar hiç bozulmuyor ----------
do $$
declare sc int; i int; tur text; an timestamptz; us int; T text[]:=array['davet','davet_dusuyor','teklif','artirma_basladi','artirma_30','artirma_sonuc','mac_gunu','15dk','basladi','sponsor','kral','sezon_ter','davet_red','ikon'];
  ihlal int; n_git int:=0; n_top int:=0; zs timestamptz[];
begin
  perform setseed(0.42);
  for sc in 1..20 loop
    delete from private.ult_bildirim_log where anahtar like 'r%'; delete from private.ult_bildirim_kuyruk where anahtar like 'r%'; delete from private.ult_nabiz;
    select array_agg(v order by v) into zs from (select pg_temp.an('2027-01-04 00:00')+make_interval(secs=>floor(random()*7*86400)::int) v from generate_series(1,60)) g;
    for i in 1..60 loop
      tur:=T[1+floor(random()*array_length(T,1))::int]; us:=1+floor(random()*7)::int;
      an:=zs[i];
      if random()<0.1 then insert into private.ult_nabiz(team_id,player_id,at,mac) values(1,pg_temp.p(us),an,false) on conflict (team_id,player_id) do update set at=excluded.at; end if;
      perform private.ult_bildir(1,array[pg_temp.u(us)],tur,'r'||sc||'|'||(case when random()<0.15 then 'tekrar' else i::text end),'B','G','./','ult-r',
        case when random()<0.5 then an+make_interval(hours=>1+floor(random()*12)::int) end, an);
    end loop;
    -- kural denetimi (yalnız bu senaryonun "gitti" kayıtları)
    select count(*) into ihlal from (
      select 1 from private.ult_bildirim_log l where l.anahtar like 'r'||sc||'|%' and l.durum='gitti' and private.ult_sessiz(l.at)
      union all select 1 from private.ult_bildirim_log l where l.anahtar like 'r'||sc||'|%' and l.durum='gitti' and l.tur in ('davet_red','ikon')
      union all select 1 from (select l.user_id, (l.at at time zone 'Europe/Istanbul')::date g, count(*) n from private.ult_bildirim_log l
        where l.anahtar like 'r'||sc||'|%' and l.durum='gitti' and l.sayilir group by 1,2) q where q.n>4
      union all select 1 from (select l.user_id, count(*) n from private.ult_bildirim_log l
        where l.anahtar like 'r'||sc||'|%' and l.durum='gitti' and l.planli group by 1) q where q.n>5
      union all select 1 from private.ult_bildirim_log a join private.ult_bildirim_log b on a.user_id=b.user_id and a.id<b.id
        where a.anahtar like 'r'||sc||'|%' and b.anahtar like 'r'||sc||'|%' and a.durum='gitti' and b.durum='gitti' and a.sayilir and b.sayilir and abs(extract(epoch from b.at-a.at))<900
      union all select 1 from private.ult_bildirim_log l where l.anahtar like 'r'||sc||'|%' and l.durum='gitti'
        and exists(select 1 from private.ult_nabiz z where z.player_id=(select m.player_id from private.members m where m.user_id=l.user_id) and z.at>l.at-interval '90 seconds' and z.at<=l.at)
      union all select 1 from private.ult_bildirim_log l where l.anahtar like 'r'||sc||'|%' and l.durum='gitti' and l.user_id=pg_temp.u(7) and l.tur in ('teklif','artirma_basladi','artirma_30','artirma_sonuc')
      union all select 1 from private.ult_bildirim_log l where l.anahtar like 'r'||sc||'|%' and l.durum='sessiz'
        and not exists(select 1 from private.ult_bildirim_kuyruk k where k.user_id=l.user_id and k.anahtar=l.anahtar)) v;
    assert ihlal=0, format('rastgele senaryo %s: %s ihlal', sc, ihlal);
    n_git:=n_git+(select count(*) from private.ult_bildirim_log where anahtar like 'r'||sc||'|%' and durum='gitti');
    n_top:=n_top+(select count(*) from private.ult_bildirim_log where anahtar like 'r'||sc||'|%');
  end loop;
  raise notice '✓ 20 rastgele senaryo (her biri 60 olay, sahte saatle bir hafta): sessiz saatte gönderim, günde 4 ve haftada 5 planlı aşımı, 15 dk içinde iki sayılan, uygulama açıkken gönderim, kapalı başlığa gönderim, telefona gitmemesi gerekenin gitmesi, tekrar: 0 ihlal (% kayıttan % telefona gitti)', n_top, n_git;
end $$;

rollback;
