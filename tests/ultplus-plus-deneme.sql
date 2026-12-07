-- Ultimate+ sunucu tarafı (migrations/ultplus/02_plus_20261207.sql) yerel denemesi.
-- Yalnız yerel Postgres'te, tek işlem içinde çalışır ve sonunda geri alınır. Taklit veri; gerçek kişi verisi yok.
-- Başarısız olan her denetim hata verir; geçenler "✓" ile başlayan bilgi satırı yazar.
-- İşlem içinde now() sabittir; olayların sırası created_at ile saniye farkla verilir.
begin;
set local client_min_messages = notice;

-- ---------- taklit takım: 6 oyuncu takım 1'de (6. yönetici), 1 oyuncu takım 2'de ----------
insert into public.settings(id,slug,season_len,season_closed) values(1,'deneme',8,0),(2,'iki',8,0);
insert into public.players(id,name,team_id)
  select ('00000000-0000-4000-9000-00000000000'||i)::uuid, 'Deneme '||i, case when i=9 then 2 else 1 end from generate_series(1,9) i where i<=6 or i=9;
insert into private.members(user_id,player_id,role,status,team_id)
  select ('00000000-0000-4000-8000-00000000000'||i)::uuid, ('00000000-0000-4000-9000-00000000000'||i)::uuid,
         case when i=6 then 'yonetici' else 'oyuncu' end, 'onayli', case when i=9 then 2 else 1 end from generate_series(1,9) i where i<=6 or i=9;
-- üye olmayan giriş: kullanıcı 7
create or replace function pg_temp.p(i int) returns uuid language sql as $$ select ('00000000-0000-4000-9000-00000000000'||i)::uuid $$;
create or replace function pg_temp.ben(i int) returns void language sql as $$
  select set_config('request.jwt.claims',json_build_object('sub','00000000-0000-4000-8000-00000000000'||i,'role','authenticated')::text,true),
         set_config('request.headers','{"x-team":"1"}',true) $$;
create or replace function pg_temp.n(i int, p_k text) returns int language sql as $$
  select x.n from private.ult_ter x where x.team_id=1 and x.player_id=pg_temp.p(i) and x.k=p_k $$;
create or replace function pg_temp.bak(i int) returns int language sql as $$
  select x.bak from private.ult_ter_hesap x where x.team_id=1 and x.player_id=pg_temp.p(i) $$;
create or replace function pg_temp.toplam(i int) returns int language sql as $$
  select coalesce(sum(x.n),0)::int from private.ult_ter x where x.team_id=1 and x.player_id=pg_temp.p(i) $$;
create or replace function pg_temp.ev(a int, b int, ga int, gb int, k text, kind text default 'ch', sn int default 0) returns bigint language sql as $$
  insert into private.ult_events(team_id,kind,a,b,k,payload,created_at)
  values(1,kind,pg_temp.p(a),pg_temp.p(b),k,jsonb_build_object('h',pg_temp.p(a),'ga',ga,'gb',gb,'w',case when ga>gb then pg_temp.p(a) when gb>ga then pg_temp.p(b) end,'v',23),now()-make_interval(secs=>sn))
  returning id $$;

do $$ begin
  if now() at time zone 'Europe/Istanbul' < date_trunc('week', now() at time zone 'Europe/Istanbul') + interval '15 minutes' then
    raise exception 'deneme Pazartesi 00.00–00.15 arasında çalıştırılamaz (olaylar geçen haftaya düşer)'; end if;
end $$;

-- ---------- eski kayıtlar (Ultimate+ açılmadan önce) ----------
-- sezon 2: 3 bitmiş gerçek maç (10 gün önce); bu hafta oyuncu 1'in kadrosunda olduğu oynanmamış maç
insert into public.matches(id,date,state,kind,season,finished_at,team_a,team_b,team_id)
  select gen_random_uuid(), current_date-10, 'bitti', null, 2, now()-interval '10 days', jsonb_build_array(pg_temp.p(1)::text), jsonb_build_array(pg_temp.p(2)::text), 1 from generate_series(1,3);
insert into public.matches(id,date,state,kind,season,team_a,team_b,team_id)
  values('00000000-0000-4000-a000-000000000001',(now() at time zone 'Europe/Istanbul')::date,'kayit',null,null,jsonb_build_array(pg_temp.p(1)::text),jsonb_build_array(pg_temp.p(6)::text),1);
-- telefondaki bakiyeler: 1 → 3.000 (bu sezon), 2 → 1.680 (kayıt eski sezonda), 3 → 200, 4 → Ter kaydı yok, 5 → 4.000, 6 → 900
insert into private.ult_state(team_id,player_id,data,pub,updated_at) values
  (1,pg_temp.p(1),jsonb_build_object('ep',1,'ter',jsonb_build_object('bak',3000),'sy',jsonb_build_object('sz',2),
     'kulup',jsonb_build_array('temel-'||pg_temp.p(2)||'-m1-0','temel-'||pg_temp.p(1)||'-m1-1','yildiz-'||pg_temp.p(3)||'-m2-2'),
     'kadro',jsonb_build_array('yildiz-'||pg_temp.p(3)||'-m2-2'),'yd','[]'::jsonb),'{}',now()),
  (1,pg_temp.p(2),'{"ep":1,"ter":{"bak":1680},"sy":{"sz":1}}','{}',now()),
  (1,pg_temp.p(3),'{"ep":1,"ter":{"bak":200},"sy":{"sz":2}}','{}',now()),
  (1,pg_temp.p(4),'{"ep":1,"pl":{"t":"H"},"yd":["temel-x"]}','{}',now()),
  (1,pg_temp.p(5),'{"ep":1,"ter":{"bak":4000},"sy":{"sz":2}}','{}',now()),
  (1,pg_temp.p(6),'{"ep":1,"ter":{"bak":900,"dis":100},"sy":{"sz":2,"xp":300}}','{}',now());
-- eski maç olayları, Draft, onur, özel maç, canlı maç kaydı
select pg_temp.ev(1,2,3,1,'ch|eski|x|y','ch',864000);
insert into private.ult_draft(team_id,player_id,wk,pick,ms) values(1,pg_temp.p(2),'2026-40','[]','[{"ga":1,"gb":0},{"ga":1,"gb":0},{"ga":1,"gb":0},{"ga":0,"gb":1}]');
insert into private.ult_onur(team_id,k,p,bilgi) values(1,'mk|2026-10',pg_temp.p(3),'{}');
insert into private.ult_ozel(team_id,k,payload,created_by) values(1,'sk|1','{"w":"00000000-0000-4000-9000-000000000001","ga":1,"gb":0}',pg_temp.p(1));
insert into private.ult_cm(team_id,kind,k,a,b,t0,c1a) values(1,'ch','ch|eski-cm|a|b',pg_temp.p(2),pg_temp.p(3),now()-interval '20 days','{"t":"H"}');
-- haftanın açık artırması (oyuncu 5'in kartı): şimdi sürüyor
insert into private.ult_art(team_id,wk,pid,r,base,ac,kap) values(1,private.ult_hafta()::text,pg_temp.p(5),80,75,now()-interval '1 hour',now()+interval '5 hours');

-- ---------- 0) Ultimate+ kapalıyken hiçbir şey değişmez ----------
do $$
declare j jsonb; e bigint;
begin
  perform pg_temp.ben(1);
  j:=public.ult_ter(); assert j->>'error'='kapali', 'kapalı: ult_ter '||j::text;
  j:=public.ult_tesis_yukselt('stadyum',400); assert j->>'error'='kapali', 'kapalı: yükselt '||j::text;
  e:=pg_temp.ev(1,2,2,0,'ch|kapali|1|2','ch',500);
  assert not exists(select 1 from private.ult_ter) and not exists(select 1 from private.ult_ter_hesap), 'kapalıyken defter yazıldı';
  -- açık artırma bugünkü gibi telefonun bakiyesine bakar: oyuncu 2 (telefonda 1.680) 450 verebilir
  perform pg_temp.ben(2);
  j:=public.ult_art_teklif(private.ult_hafta()::text,450); assert (j->>'ok')::boolean, 'kapalı: teklif '||j::text;
  delete from private.ult_events where id=e;
  raise notice '✓ kapalı: yeni işlevler "kapali" döner, maç kaydı Ter yazmaz, açık artırma telefonun bakiyesine bakar';
end $$;

-- eski kayıtların izi (Ultimate+ açılınca değişmemeli). Açık artırma hariç (teklifle değişmesi olağan).
create temp table iz on commit drop as
  select 'ult_events' tb, id::text k, md5(x::text) h from private.ult_events x union all
  select 'ult_state', player_id::text, md5(x::text) from private.ult_state x union all
  select 'ult_draft', player_id::text||wk, md5(x::text) from private.ult_draft x union all
  select 'ult_onur', k, md5(x::text) from private.ult_onur x union all
  select 'ult_ozel', k, md5(x::text) from private.ult_ozel x union all
  select 'ult_cm', k, md5(x::text) from private.ult_cm x union all
  select 'matches', id::text, md5(x::text) from public.matches x where x.state='bitti';

-- ---------- Ultimate+ açılır ----------
insert into private.ult_plus(team_id,acik_at,ter_acilis_sinir) values(1,now(),2500);

-- ---------- 1) açılış sınırı ----------
do $$
declare j jsonb;
begin
  perform pg_temp.ben(1); j:=public.ult_ter();
  assert (j->>'bak')::int=2500 and (j->'acilis'->>'kesilen')::int=500 and not (j->'acilis'->>'sezon_kurali')::boolean, 'açılış 1: '||j::text;
  perform pg_temp.ben(2); j:=public.ult_ter();
  assert (j->>'bak')::int=1000 and (j->'acilis'->>'sezon_kurali')::boolean and (j->'acilis'->>'kayittaki')::int=1680, 'açılış 2 (eski sezon): '||j::text;
  perform pg_temp.ben(3); j:=public.ult_ter(); assert (j->>'bak')::int=200, 'açılış 3: '||j::text;
  perform pg_temp.ben(4); j:=public.ult_ter(); assert (j->>'bak')::int=0, 'açılış 4: '||j::text;
  -- sınır ayardan okunur: 3.500'e çıkarılınca oyuncu 5 (4.000) 3.500 ile açılır
  update private.ult_plus set ter_acilis_sinir=3500 where team_id=1;
  perform pg_temp.ben(5); j:=public.ult_ter(); assert (j->>'bak')::int=3500 and (j->'acilis'->>'sinir')::int=3500, 'açılış 5 (ayar): '||j::text;
  update private.ult_plus set ter_acilis_sinir=2500 where team_id=1;
  perform pg_temp.ben(6); j:=public.ult_ter(); assert (j->>'bak')::int=900, 'açılış 6: '||j::text;
  -- E1 · Seviye Yolu puanı açılışta telefondan bir kez. Kontrol 15 sınırı: sunucunun bu sezon için kendi kayıtlarından
  -- hesaplayabildiği en yüksek puanı aşamaz. Oyuncu 6'nın telefonda 400 puanı var ama sunucuda bu sezon hiç maçı yok → 0, 400 kesildi
  assert (j->'seviye'->>'puan')::int=0 and (j->'acilis'->>'seviye_kayittaki')::int=400 and (j->'acilis'->>'seviye_kesilen')::int=400
     and (j->'acilis'->>'seviye_ust')::int=0, 'seviye 6 (sınır): '||j::text;
  -- kayıttaki puan yok, bu sezon 3 gerçek maç (açılıştan önce bitmiş) → 450, 3. seviye; sınırın (3 × (150 + 30) + haftalık görevler) altında, kesilmedi
  perform pg_temp.ben(1); j:=public.ult_ter(); assert (j->'seviye'->>'puan')::int=450 and (j->'seviye'->>'seviye')::int=3
     and (j->'acilis'->>'seviye_kesilen')::int=0 and (j->'acilis'->>'seviye_ust')::int>=540, 'seviye 1: '||j::text;
  -- kayıt eski sezonda → sıfırdan
  perform pg_temp.ben(2); j:=public.ult_ter(); assert (j->'seviye'->>'puan')::int=0 and (j->'seviye'->>'seviye')::int=0, 'seviye 2: '||j::text;
  -- ikinci okuma açılışı tekrarlamaz; sonradan telefondaki sayı değişse de defter değişmez
  update private.ult_state set data=jsonb_set(data,'{ter,bak}','99999') where player_id=pg_temp.p(1);
  perform pg_temp.ben(1); j:=public.ult_ter(); assert (j->>'bak')::int=2500 and (select count(*) from private.ult_ter where k='acilis' and player_id=pg_temp.p(1))=1, 'açılış tekrar: '||j::text;
  update private.ult_state set data=jsonb_set(data,'{ter,bak}','3000') where player_id=pg_temp.p(1);
  raise notice '✓ açılış: 3.000 → 2.500 (500 kesildi), eski sezondaki 1.680 → önce 400–1.000 → 1.000, 200 → 200, kaydı yok → 0; sınır ayardan (3.500); bir kez; Seviye Yolu puanı telefondan: 450 (sınırın altında, kesilmedi), kayıtsız 400 → 0 (sınır), eski sezondaki 0';
end $$;

-- ---------- 2) haftalık 400 tavanı ----------
do $$
declare j jsonb; i int; s int; g int;
begin
  -- oyuncu 3 (bu hafta gerçek maçı yok): 30 Meydan maçı başlatıp kazanır
  for i in 1..30 loop perform pg_temp.ev(3,2,2,1,'ch|t'||i||'|3|2','ch',400-i); end loop;
  select sum(n) into s from private.ult_ter where player_id=pg_temp.p(3) and tur='sanal';
  select sum(n) into g from private.ult_ter where player_id=pg_temp.p(3) and tur='galibiyet';
  assert s=400 and g=450, format('tavan oyuncu 3: sanal %s galibiyet %s', s, g);
  perform pg_temp.ben(3); j:=public.ult_ter();
  assert (j->'tavan'->>'sayilan')::int=400 and (j->'tavan'->>'kalan')::int=0 and (j->>'bak')::int=200+400+450, 'tavan 3: '||j::text;
  -- E1 · Seviye Yolu bugünkü telefon kuralıyla: tavana sayılan 400 + tavan dışı galibiyet 450 = 850 → 5. seviye (açılış bakiyesi sayılmaz)
  assert (j->'seviye'->>'puan')::int=850 and (j->'seviye'->>'seviye')::int=5, 'seviye 3: '||j::text;
  -- oyuncu 1: bu hafta oynanacak gerçek maçın kadrosunda → 150 baştan ayrılır
  for i in 1..30 loop perform pg_temp.ev(1,2,0,1,'ch|g'||i||'|1|2','ch',300-i); end loop;
  select sum(n) into s from private.ult_ter where player_id=pg_temp.p(1) and tur='sanal';
  assert s=250, 'gerçek maç ayrılmadı: '||s;
  -- gerçek maç biter, oyuncu 1 maçın adamı: 150 tam yazılır (tavana sayılır), 50 tavan dışı
  update public.matches set state='bitti', finished_at=now(), motm=pg_temp.p(1), season=2 where id='00000000-0000-4000-a000-000000000001';
  perform pg_temp.ben(1); j:=public.ult_ter();
  assert (j->'tavan'->>'sayilan')::int=400 and pg_temp.n(1,'gm|00000000-0000-4000-a000-000000000001')=150
     and pg_temp.n(1,'motm|00000000-0000-4000-a000-000000000001')=50, 'gerçek maç: '||j::text;
  perform pg_temp.ben(1); j:=public.ult_ter();
  assert (select count(*) from private.ult_ter where player_id=pg_temp.p(1) and tur in ('gm','motm'))=2, 'gerçek maç iki kez yazıldı';
  raise notice '✓ tavan: 30 maçta sanal 400 + galibiyet 450 (tavan dışı), Seviye Yolu 850 → 5. seviye; gerçek maçı olana 250 + 150 = 400; maçın adamı 50 bir kez';
end $$;

-- ---------- 3) ilk 3 maç ve sponsor ödülünün bir kez verilmesi ----------
do $$
declare j jsonb; j2 jsonb; b0 int; b1 int; h date:=private.ult_hafta();
begin
  -- AÇ-a: Ultimate+ hafta ortasında açıldı → bu hafta sponsor yok (bugünkü görevler sürer); Pazartesi işi de bu haftayı atlar, sonraki Pazartesi seçer
  perform pg_temp.ben(4); j:=public.ult_sponsor_say(); assert not (j->>'hazir')::boolean and jsonb_array_length(j->'hedefler')=0, 'açılış haftasında sponsor: '||j::text;
  perform private.ult_sponsor_hepsi();
  assert not exists(select 1 from private.ult_sponsor_hafta where team_id=1 and hafta=h), 'Pazartesi işi açılış haftasını seçti';
  perform private.ult_sponsor_hazirla(1,h+7);
  assert jsonb_array_length((select hedefler from private.ult_sponsor_hafta where team_id=1 and hafta=h+7))=3, 'sonraki Pazartesi hedef seçilmedi';
  -- o hafta bugünkü görevler sürer: görev 15 (haftada en çok 6), hepsi 40, bir kez; Ter'i sunucu yazar
  for i in 1..6 loop j2:=public.ult_ter_beyan('gorev','g'||i); assert (j2->>'ter')::int=15, 'görev: '||j2::text; end loop;
  j2:=public.ult_ter_beyan('gorev','g7'); assert j2->>'error'='hafta', '7. görev: '||j2::text;
  j2:=public.ult_ter_beyan('gorev','g1'); assert j2->>'error' in ('dup','hafta'), 'görev iki kez: '||j2::text;
  j2:=public.ult_ter_beyan('gorevh','x'); assert (j2->>'ter')::int=40, 'bütün görevler: '||j2::text;
  j2:=public.ult_ter_beyan('gorevh','y'); assert j2->>'error'='dup', 'bütün görevler iki kez: '||j2::text;
  -- denemenin geri kalanı için bu haftaya elle hedef konur
  insert into private.ult_sponsor_hafta(team_id,hafta,hedefler) values(1,h,'["kazan1","kazan2","gun3"]');
  perform pg_temp.ben(3); j2:=public.ult_ter_beyan('gorev','g1'); assert j2->>'error'='hafta', 'sponsor haftasında görev: '||j2::text; perform pg_temp.ben(4);
  -- oyuncu 4: kendi başlattığı 1. maç yenilgi, 2. yenilgi, araya gelen meydan okuma (oyuncu 6 başlattı, 4 kazandı) ve hazırlık galibiyeti sayılmaz,
  -- 3. kendi maçı 3-0 galibiyet, 4. kendi maçı galibiyet (ilk 3'ün dışında)
  perform pg_temp.ev(4,6,0,1,'ch|s1|4|6','ch',90);
  perform pg_temp.ev(4,6,1,2,'ch|s2|4|6','ch',80);
  perform pg_temp.ev(6,4,0,4,'ch|s3|6|4','ch',70);
  perform pg_temp.ev(4,6,5,0,'hz|s4','hz',65);
  perform pg_temp.ev(4,6,3,0,'ch|s5|4|6','ch',60);
  perform pg_temp.ev(4,6,2,0,'ch|s6|4|6','ch',50);
  perform pg_temp.ben(4); b0:=pg_temp.bak(4); j:=public.ult_sponsor_say();
  assert jsonb_array_length(j->'ilk3')=3 and j->'ilk3'->0->>'sonuc'='M' and j->'ilk3'->1->>'sonuc'='M' and j->'ilk3'->2->>'sonuc'='G', 'ilk 3: '||j::text;
  assert (j->'hedefler'->0->>'tuttu')::boolean and not (j->'hedefler'->1->>'tuttu')::boolean and (j->'hedefler'->1->>'ilerleme')::int=1, 'hedefler: '||j::text;
  assert (j->'hedefler'->2->>'ilerleme')::int=1 and (j->>'toplam_ter')::int=40, 'gün / ödül: '||j::text;
  b1:=pg_temp.bak(4);
  j2:=public.ult_sponsor_say(); j2:=public.ult_sponsor_say();
  assert pg_temp.bak(4)=b1 and b1=b0+40 and (select count(*) from private.ult_ter where player_id=pg_temp.p(4) and tur='sponsor')=1, 'ödül bir kez değil';
  -- tavanı dolu oyuncu 3 için sponsor ödülü yazılmaz (tavana sayılır), ama kayıt bir kez düşer
  perform pg_temp.ben(3); j:=public.ult_sponsor_say();
  assert (j->'hedefler'->0->>'tuttu')::boolean and (j->'hedefler'->0->>'ter_yazilan')::int=0, 'tavan doluyken sponsor: '||j::text;
  raise notice '✓ sponsor: açılış haftasında hedef yok, Pazartesi işi o haftayı atladı, sonraki Pazartesi 3 hedef; o hafta görevler sürdü (6 × 15 + 40, bir kez; sponsor haftasında reddedildi); ilk 3 = kendi başlattığı ilk 3 maç (gelen meydan okuma ve hazırlık sayılmadı; 4. galibiyet "iki maç kazan"ı tutturmadı); 40 Ter üç çağrıda bir kez; tavan doluysa 0';
end $$;

-- ---------- 4) tesis: sezon hakkı, Kampüs desteği, fiyatlar, stadyum geliri, ad ----------
do $$
declare j jsonb; f int; e bigint;
begin
  -- takım (Ultimate kaydı olan 7 oyuncu; biri araçtaki taklit üye): 1–4'ün stadyumu 3. seviye (toplam 4), diğerleri toplam 2 → ortanca 4: 4 tam fiyat, altı yarı fiyat
  insert into private.ult_tesis(team_id,player_id,tesis,seviye) select 1,pg_temp.p(i),'stadyum',3 from generate_series(1,4) i;
  perform pg_temp.ben(1); j:=public.ult_tesis_oku();
  assert (j->'sonraki'->'stadyum'->>'fiyat')::int=1200 and not (j->'destek'->>'var')::boolean and (j->'sonraki'->'antrenman'->>'fiyat')::int=400, 'fiyat 1: '||j::text;
  perform pg_temp.ben(5); j:=public.ult_tesis_oku();
  assert (j->'destek'->>'var')::boolean and (j->'sonraki'->'stadyum'->>'fiyat')::int=200 and (j->'sonraki'->'stadyum'->>'tam_fiyat')::int=400, 'destek: '||j::text;
  j:=public.ult_tesis_yukselt('stadyum',400); assert j->>'error'='fiyat' and (j->>'fiyat')::int=200, 'eski fiyat reddi: '||j::text;
  j:=public.ult_tesis_yukselt('stadyum',200); assert (j->>'ok')::boolean and (j->>'seviye')::int=2 and (j->>'odenen')::int=200, 'yükselt 1: '||j::text;
  j:=public.ult_tesis_oku(); f:=(j->'sonraki'->'stadyum'->>'fiyat')::int;
  assert f=400 and (j->'sonraki'->'stadyum'->>'tam_fiyat')::int=800, 'yükselt 2 fiyatı (toplam 3 < ortanca → yarı): '||j::text;
  j:=public.ult_tesis_yukselt('stadyum',f); assert (j->>'ok')::boolean and (j->'sezon_hakki'->>'kalan')::int=0, 'yükselt 2: '||j::text;
  j:=public.ult_tesis_oku(); f:=(j->'sonraki'->'antrenman'->>'fiyat')::int;
  j:=public.ult_tesis_yukselt('antrenman',f); assert j->>'error'='hak', 'sezon hakkı: '||j::text;
  assert pg_temp.bak(5)=3500-200-400, 'bakiye: '||pg_temp.bak(5);
  -- bakiye yetmezse
  perform pg_temp.ben(4); j:=public.ult_tesis_oku(); j:=public.ult_tesis_yukselt('stadyum',(j->'sonraki'->'stadyum'->>'fiyat')::int);
  assert j->>'error'='ter' and (j->>'eksik')::int>0, 'bakiye yetmedi: '||j::text;
  -- stadyum geliri: oyuncu 5'in (3. seviye, 30) haftadaki ilk Meydan maçıyla bir kez, tavana sayılır
  e:=pg_temp.ev(5,6,1,1,'ch|st1|5|6','ch',20); e:=pg_temp.ev(5,6,1,1,'ch|st2|5|6','ch',10);
  assert (select count(*) from private.ult_ter where player_id=pg_temp.p(5) and tur='stadyum')=1 and pg_temp.n(5,'st|'||private.ult_hafta())=30, 'stadyum geliri';
  assert not exists(select 1 from private.ult_ter where player_id=pg_temp.p(6) and tur='stadyum'), '1. seviye stadyuma gelir yazıldı';
  -- ad: 2. seviye ve üstü, en çok 20 harf; yönetici başkasının adını siler
  perform pg_temp.ben(5);
  j:=public.ult_stadyum_ad('  Kartal Arena  '); assert j->>'ad'='Kartal Arena', 'ad: '||j::text;
  j:=public.ult_stadyum_ad(repeat('ş',21)); assert j->>'error'='bad', 'uzun ad: '||j::text;
  j:=public.ult_stadyum_ad(repeat('ş',20)); assert (j->>'ok')::boolean, '20 harf: '||j::text;
  perform pg_temp.ben(6); j:=public.ult_stadyum_ad('Saha'); assert j->>'error'='seviye', '1. seviye ad: '||j::text;
  perform pg_temp.ben(4); j:=public.ult_stadyum_ad(null,pg_temp.p(5)); assert j->>'error'='yonetici', 'yönetici olmayan silme: '||j::text;
  perform pg_temp.ben(6); j:=public.ult_stadyum_ad(null,pg_temp.p(5)); assert (j->>'ad_silindi')::boolean, 'yönetici silme: '||j::text;
  j:=public.ult_stadyum_ad(null,pg_temp.p(9)); assert j->>'error'='player', 'başka takım: '||j::text;
  perform pg_temp.ben(1); j:=public.ult_tesis_oku(pg_temp.p(5));
  assert not (j->>'kendi')::boolean and (j->'stadyum'->>'seviye')::int=3 and not (j ? 'bak'), 'başkasının tesisi: '||j::text;
  raise notice '✓ tesis: destekte yarı fiyat (200, 400), tam fiyat 1.200; eski fiyat reddedildi; sezonda 2 seviye sonra "hak"; bakiye yetmezse "ter"; gelir 30 bir kez; ad 20 harf; yönetici siler';
end $$;

-- ---------- 5) maç kayıtlarından Ter: Draft, kupa, lig, Meydan Kralı, Süper Kupa, seri ----------
do $$
begin
  insert into private.ult_draft(team_id,player_id,wk,pick,ms) values(1,pg_temp.p(1),private.ult_dr_wk(),'[]','[]');
  update private.ult_draft set ms='[{"ga":2,"gb":0},{"ga":0,"gb":1},{"ga":1,"gb":1}]' where player_id=pg_temp.p(1) and wk=private.ult_dr_wk();
  assert pg_temp.n(1,'dr|'||private.ult_dr_wk()) is null, 'Draft 3 maçta ödül';
  update private.ult_draft set ms=ms||'[{"ga":3,"gb":1}]' where player_id=pg_temp.p(1) and wk=private.ult_dr_wk();
  update private.ult_draft set updated_at=now(), ms=ms where player_id=pg_temp.p(1) and wk=private.ult_dr_wk();
  assert pg_temp.n(1,'dr|'||private.ult_dr_wk())=90 and (select count(*) from private.ult_ter where player_id=pg_temp.p(1) and tur='draft')=1, 'Draft';
  -- kupa: yarı finaller (1>3, 2>4), final (1>2)
  perform pg_temp.ev(1,3,2,0,'kp|K1|3|0','kp',40); perform pg_temp.ev(2,4,1,0,'kp|K1|3|1','kp',39); perform pg_temp.ev(1,2,2,1,'kp|K1|4|0','kp',38);
  assert pg_temp.n(1,'kps|K1')=300 and pg_temp.n(2,'kpf|K1')=150 and pg_temp.n(3,'kpy|K1')=100 and pg_temp.n(4,'kpy|K1')=100, 'kupa sıraları';
  assert (select count(*) from private.ult_ter where player_id=pg_temp.p(1) and tur='kupa' and ad='Kupa maçı')=2, 'kupa maç başına 30';
  -- lig sonu: sıra 1, 2, 3
  insert into private.ult_lig(team_id,season,start_wk,players,len) values(1,5,private.ult_wk()-10,array[pg_temp.p(1),pg_temp.p(2),pg_temp.p(3),pg_temp.p(4)],4);
  insert into private.ult_onur(team_id,k,p,bilgi) values(1,'lig|s5',pg_temp.p(1),jsonb_build_object('iki',pg_temp.p(2)));
  assert pg_temp.n(1,'onur|lig|s5')=300 and pg_temp.n(2,'onur|lig|s5')=150 and pg_temp.n(3,'onur|lig|s5')=100, 'lig sıraları';
  insert into private.ult_onur(team_id,k,p,bilgi) values(1,'mk|2026-12',pg_temp.p(6),'{}');
  insert into private.ult_ozel(team_id,k,payload,created_by) values(1,'sk|9',jsonb_build_object('w',pg_temp.p(5),'ga',2,'gb',1),pg_temp.p(5));
  assert pg_temp.n(6,'onur|mk|2026-12')=150 and pg_temp.n(5,'onur|sk|9')=300, 'Meydan Kralı / Süper Kupa';
  -- D1: sunucudaki haftalık sıralama ilk 3'ü onur kaydına yazar (ult-skor: bilgi.uc); 2. 100, 3. 50, bir kez, tavan dışı
  insert into private.ult_onur(team_id,k,p,bilgi) values(1,'mk|2026-13',pg_temp.p(6),jsonb_build_object('uc',jsonb_build_array(pg_temp.p(6),pg_temp.p(4),pg_temp.p(3))));
  insert into private.ult_onur(team_id,k,p,bilgi) values(1,'mk|2026-13',pg_temp.p(6),jsonb_build_object('uc',jsonb_build_array(pg_temp.p(6),pg_temp.p(4),pg_temp.p(3)))) on conflict do nothing;
  assert pg_temp.n(6,'onur|mk|2026-13')=150 and pg_temp.n(4,'onur|mk|2026-13')=100 and pg_temp.n(3,'onur|mk|2026-13')=50
     and (select count(*) from private.ult_ter where k='onur|mk|2026-13')=3 and not (select bool_or(tavan) from private.ult_ter where k='onur|mk|2026-13'), 'Meydan Kralı 2. ve 3.';
  assert (select count(*) from private.ult_ter where k='onur|mk|2026-12')=1, 'sıralaması olmayan haftada 2. ve 3. yazıldı';
  -- Meydan serisi: 6 başlatır, 1. maç 6, 2. maç 2, 3. maç 6 → seri 6'nın (30, bir kez)
  perform pg_temp.ev(6,2,2,0,'ch|sr|6|2','ch',30); perform pg_temp.ev(2,6,2,0,'ch|sr|6|2|2','ch',29); perform pg_temp.ev(6,2,3,1,'ch|sr|6|2|3','ch',28);
  assert pg_temp.n(6,'seri|ch|sr|6|2')=30 and pg_temp.n(2,'seri|ch|sr|6|2') is null, 'seri';
  -- lig maçı galibiyeti +20
  perform pg_temp.ev(3,4,2,0,'5|1|3|4','lig',27);
  assert pg_temp.n(3,'lg|'||(select id from private.ult_events where k='5|1|3|4'))=20, 'lig galibiyeti';
  raise notice '✓ maç kayıtları: Draft 4. maçta bir kez (2 galibiyet → 90), kupa 300/150/100/100 + maç başına 30, lig 300/150/100, Meydan Kralı 150 / 100 / 50 (sunucu sıralamasından, bir kez), Süper Kupa 300, seri 30, lig galibiyeti 20';
end $$;

-- ---------- 6) ilk adımlar ve "bir maçı canlı yönet" ----------
do $$
declare j jsonb;
begin
  insert into private.ult_cm(team_id,kind,k,a,b,t0,c1a,c1b) values(1,'ch','ch|cy|4|6',pg_temp.p(4),pg_temp.p(6),now()-interval '1 hour','{"t":"H"}','{}');
  perform pg_temp.ben(4); j:=public.ult_ilk_adim(); j:=public.ult_ilk_adim();
  assert (j->'plan'->>'tamam')::boolean and (j->'canli'->>'tamam')::boolean
     and (select count(*) from private.ult_ter where player_id=pg_temp.p(4) and tur='ilk')=2, 'ilk adım 4: '||j::text;
  perform pg_temp.ben(6); j:=public.ult_ilk_adim();
  assert not (j->'plan'->>'tamam')::boolean and not (j->'canli'->>'tamam')::boolean, 'boş karar sayıldı: '||j::text;
  -- Motor 20 girdisi (taktik) karar sayılır; "ai" sayılmaz
  insert into private.ult_cm(team_id,kind,k,a,b,t0,gi) values(1,'ch','ch|cy2|6|1',pg_temp.p(6),pg_temp.p(1),now()-interval '1 hour','[{"s":"b","tip":"ai"},{"s":"a","tip":"tak","h":"H"}]');
  j:=public.ult_ilk_adim(); assert (j->'canli'->>'tamam')::boolean, 'taktik girdisi: '||j::text;
  raise notice '✓ ilk adımlar: plan + yedek ve canlı karar 40''ar Ter, iki çağrıda bir kez; boş karar ({}) ve otomatik girdi sayılmaz';
end $$;

-- ---------- 7) paket, açık artırma (bakiye defterden), kart satışı, beyan ----------
do $$
declare j jsonb; w text:=private.ult_hafta()::text; lv0 int;
begin
  -- oyuncu 2 kapalıyken 450 teklif vermişti, defterde 1.000 (+ maç Ter'i) var; 450 ayrılmış durur
  perform pg_temp.ben(2); j:=public.ult_ter(); assert (j->>'ayrilan')::int=450, 'ayrılan: '||j::text;
  update private.ult_ter_hesap set bak=1000 where player_id=pg_temp.p(2);
  j:=public.ult_ter_paket('paket'); assert (j->>'ok')::boolean and (j->>'bak')::int=600, 'paket 1: '||j::text;
  j:=public.ult_ter_paket('paket'); assert j->>'error'='ter' and (j->>'eksik')::int=250, 'ayrılan harcanamaz: '||j::text;
  -- oyuncu 3: telefonda 5.000 yazsa da defterde yetmez
  update private.ult_state set data=jsonb_set(data,'{ter,bak}','5000') where player_id=pg_temp.p(3);
  update private.ult_ter_hesap set bak=460 where player_id=pg_temp.p(3);
  perform pg_temp.ben(3); j:=public.ult_art_teklif(w,500); assert j->>'error'='ter', 'teklif defterden: '||j::text;
  -- oyuncu 1 geçer; artırma kapanınca kazanılan teklif bir kez düşer
  perform pg_temp.ben(1); j:=public.ult_art_teklif(w,600); assert (j->>'ok')::boolean, 'teklif: '||j::text;
  update private.ult_art set kap=now() where wk=w;
  j:=public.ult_ter(); j:=public.ult_ter();
  assert pg_temp.n(1,'art|'||w)=-600 and (select count(*) from private.ult_ter where player_id=pg_temp.p(1) and tur='artirma')=1, 'artırma düşmesi';
  -- paket haftada 2
  j:=public.ult_ter_paket('buyuk'); assert (j->>'ok')::boolean, 'büyük paket: '||j::text;
  j:=public.ult_ter_paket('paket'); assert (j->>'ok')::boolean and (j->>'bu_hafta')::int=2, 'paket 2: '||j::text;
  j:=public.ult_ter_paket('paket'); assert j->>'error'='hafta', 'haftada 2: '||j::text;
  -- kart satışı: temel 75 → (100 + 10×15) / 2 = 125; yıldız kartı kadroda; kendi kartı satılamaz; ikinci satış "dup"
  j:=public.ult_ter(); lv0:=(j->'seviye'->>'puan')::int;
  j:=public.ult_ter_sat('temel-'||pg_temp.p(2)||'-m1-0','temel',75); assert (j->>'ter')::int=125, 'satış: '||j::text;
  j:=public.ult_ter(); assert (j->'seviye'->>'puan')::int=lv0, 'kart satışı Seviye Yolu''na sayıldı: '||j::text;
  j:=public.ult_ter_sat('temel-'||pg_temp.p(2)||'-m1-0','temel',75); assert j->>'error'='dup', 'satış iki kez: '||j::text;
  j:=public.ult_ter_sat('temel-'||pg_temp.p(1)||'-m1-1','temel',75); assert j->>'error'='kart', 'kendi kartı: '||j::text;
  j:=public.ult_ter_sat('yildiz-'||pg_temp.p(3)||'-m2-2','yildiz',80); assert j->>'error'='kart', 'kadrodaki kart: '||j::text;
  j:=public.ult_ter_sat('temel-'||pg_temp.p(4)||'-m9-9','temel',75); assert j->>'error'='kart', 'kulüpte olmayan kart: '||j::text;
  -- beyan: haftanın takımı yalnız oynanan gerçek maç için, bir kez
  -- Bakım 1 (05): maçın kayıtlı hesabı yokken haftanın takımı beyanı bekler (ayrıntılı deneme: ultplus-bakim-y21-deneme.sql)
  j:=public.ult_ter_beyan('tw','00000000-0000-4000-a000-000000000001'); assert (j->>'bekliyor')::boolean, 'beyan: '||j::text;
  j:=public.ult_ter_beyan('tw','00000000-0000-4000-a000-000000000001'); assert (j->>'bekliyor')::boolean or j->>'error'='dup', 'beyan iki kez: '||j::text;
  assert (select count(*) from private.ult_ter_bekle where tur='tw')=1, 'bekleyen beyan bir kez';
  perform pg_temp.ben(4); j:=public.ult_ter_beyan('tw','00000000-0000-4000-a000-000000000001'); assert j->>'error'='mac', 'oynamadığı maç: '||j::text;
  j:=public.ult_ter_beyan('xx','1'); assert j->>'error'='bad', 'bilinmeyen beyan: '||j::text;
  j:=public.ult_ter_beyan('mk2','2026-13'); assert j->>'error'='bad', 'Meydan Kralı beyanı kalktı: '||j::text;
  raise notice '✓ harcama: açık artırmada ayrılan harcanamaz; teklif defterden (telefondaki 5.000 değil); kazanılan teklif bir kez düşer; paket haftada 2; satış 125, kendi kartı ve kadrodaki kart satılamaz; beyan bir kez';
end $$;

-- ---------- 8) defter tutarlılığı: bakiye = hareketlerin toplamı ----------
do $$
declare r record;
begin
  -- yukarıda denemeyi kısaltmak için iki bakiyeye doğrudan dokunuldu; onlar hariç
  for r in select h.player_id, h.bak, (select sum(x.n) from private.ult_ter x where x.team_id=h.team_id and x.player_id=h.player_id) top
           from private.ult_ter_hesap h where h.player_id not in (pg_temp.p(2),pg_temp.p(3)) loop
    assert r.bak=r.top, format('bakiye %s ≠ hareketler %s', r.bak, r.top);
  end loop;
  raise notice '✓ defter: her oyuncuda bakiye = hareketlerin toplamı';
end $$;

-- ---------- 9) yeni sezon: hak yenilenir, bakiye 400–1.000 ----------
do $$
declare j jsonb; b int;
begin
  update public.settings set season_closed=2 where id=1;
  insert into public.matches(date,state,team_id) values(current_date+3,'kayit',1);
  assert private.ult_sezon(1)=3, 'sezon: '||private.ult_sezon(1);
  perform pg_temp.ben(5); b:=pg_temp.bak(5); j:=public.ult_ter();
  assert (j->>'bak')::int=least(1000,greatest(400,b-private.ult_sezon_tasinan(1,pg_temp.p(5),2)))+private.ult_sezon_tasinan(1,pg_temp.p(5),2) and j->'sezon'->>'no'='3', 'sezon sonu: '||j::text;
  assert (j->'seviye'->>'puan')::int=0, 'yeni sezonda Seviye Yolu sıfırlanmadı: '||j::text;
  -- AÇ-a: sıfırlamadan önce 2.500 sınırıyla açılan oyuncu 1, sezon değişiminde ayrıca 400–1.000'e çekilir; bir kez
  perform pg_temp.ben(1); j:=public.ult_ter(); j:=public.ult_ter();
  -- Bakım 1 (05) · D-5: sezonun son haftasında yazılan Lig ve Kupa Ter'i kırpmanın dışında kalır (yeni sezona geçer)
  assert (j->>'bak')::int-private.ult_sezon_tasinan(1,pg_temp.p(1),2) between 400 and 1000 and (j->'seviye'->>'puan')::int=0
     and (select count(*) from private.ult_ter where player_id=pg_temp.p(1) and tur='sezon')=1, 'açılış 2.500 + sıfırlama: '||j::text;
  perform pg_temp.ben(5);
  j:=public.ult_tesis_oku(); assert (j->'sezon_hakki'->>'kalan')::int=2, 'hak yenilenmedi: '||j::text;
  raise notice '✓ yeni sezon: bakiye % → %, tesis hakkı 2 yenilendi, Seviye Yolu 0''dan; 2.500 ile açılan oyuncu da 400–1.000''e bir kez çekildi', b, (j->>'bak');
end $$;

-- ---------- 9b) D2 · Yeni Sezon Desteği (geçen sezon takımın alt yarısı, yeni sezonun ilk 2 haftası, kazancın +%50'si) ----------
do $$
declare lo int; hi int; e bigint; j jsonb; m uuid:=gen_random_uuid(); s0 int;
begin
  select i into lo from generate_series(1,6) i order by private.ult_ter_sezon_top(1,pg_temp.p(i),2), i limit 1;
  select i into hi from generate_series(1,6) i where i<>5 order by private.ult_ter_sezon_top(1,pg_temp.p(i),2) desc, i limit 1;
  perform pg_temp.ben(lo); j:=public.ult_ter(); perform pg_temp.ben(hi); j:=public.ult_ter();
  assert (select dst and dst_bit>now()+interval '13 days' from private.ult_ter_hesap where player_id=pg_temp.p(lo)), 'alt yarıdaki oyuncuya destek yok';
  assert not (select dst from private.ult_ter_hesap where player_id=pg_temp.p(hi)), 'üst yarıdaki oyuncuya destek verildi';
  -- kazanç: sanal maç 15 (tavana sayılır) → +8, tavan dışı; Bakım 1 (05) · D-4: galibiyete destek yok; rakibe destek yok
  e:=pg_temp.ev(lo,hi,2,0,'ch|dst|'||lo||'|'||hi,'ch',3);
  assert pg_temp.n(lo,'dst|sm|'||e)=round(pg_temp.n(lo,'sm|'||e)*0.5) and pg_temp.n(lo,'dst|gal|'||e) is null and pg_temp.n(hi,'dst|sm|'||e) is null, 'destek miktarı';
  assert not (select bool_or(tavan) from private.ult_ter where player_id=pg_temp.p(lo) and tur='destek'), 'destek tavana sayıldı';
  -- gerçek maçın 150'sine destek yok (bugünkü gibi)
  insert into public.matches(id,date,state,team_a,team_b,team_id,finished_at,season) values(m,(now() at time zone 'Europe/Istanbul')::date,'bitti',jsonb_build_array(pg_temp.p(lo)::text),'[]',1,now(),3);
  perform pg_temp.ben(lo); j:=public.ult_ter();
  assert pg_temp.n(lo,'gm|'||m)=150 and pg_temp.n(lo,'dst|gm|'||m) is null, 'gerçek maça destek';
  -- 2 hafta bitince destek durur
  update private.ult_ter_hesap set dst_bit=now()-interval '1 second' where player_id=pg_temp.p(lo);
  e:=pg_temp.ev(lo,hi,1,0,'ch|dst2|'||lo||'|'||hi,'ch',2);
  assert pg_temp.n(lo,'dst|gal|'||e) is null, 'süre bitince destek';
  select count(*) into s0 from private.ult_ter where tur='destek';
  raise notice '✓ Yeni Sezon Desteği: geçen sezonun en azı (oyuncu %) aldı, en çoğu (oyuncu %) almadı; sanal maç ve galibiyete +%%50 tavan dışı; gerçek maça yok; 2 hafta sonra durdu (% destek satırı)', lo, hi, s0;
end $$;

-- ---------- 10) yetkisiz çağrı ----------
do $$
declare j jsonb; f text; n int:=0;
begin
  perform set_config('request.jwt.claims',json_build_object('sub','00000000-0000-4000-8000-000000000007','role','authenticated')::text,true);
  foreach f in array array['ult_ter()','ult_tesis_oku()','ult_tesis_yukselt(''stadyum'',400)','ult_stadyum_ad(''x'')','ult_ter_paket(''paket'')',
                           'ult_ter_sat(''a'',''b'',70)','ult_ter_beyan(''tw'',''x'')','ult_sponsor_say()','ult_ilk_adim()','ult_kampus_durum()'] loop
    execute 'select public.'||f into j;
    assert j->>'error'='auth', 'üye olmayan: '||f||' '||j::text; n:=n+1;
  end loop;
  perform pg_temp.ben(1); j:=public.ult_kampus_durum();
  assert (j->>'ok')::boolean and j ? 'stadyum' and j ? 'sponsor' and j->'pazar'->'artirma'->>'durum'='bitti', 'kampüs: '||j::text;
  raise notice '✓ yetkisiz: üye olmayan giriş 10 işlevde "auth" aldı; kampüs durumu tek okumada';
end $$;
do $$
declare f regprocedure; n int:=0;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace s on s.oid=p.pronamespace where s.nspname='public'
     and p.proname in ('ult_ter','ult_tesis_oku','ult_tesis_yukselt','ult_stadyum_ad','ult_ter_paket','ult_ter_sat','ult_ter_beyan','ult_sponsor_say','ult_ilk_adim','ult_kampus_durum') loop
    assert not has_function_privilege('anon',f,'execute') and has_function_privilege('authenticated',f,'execute'), 'yetki: '||f; n:=n+1;
  end loop;
  assert n=10;
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace s on s.oid=p.pronamespace where s.nspname='private'
     and p.proname in ('ult_ter_yaz','ult_ter_ac','ult_sponsor_odul','ult_stadyum_gelir') loop
    assert not has_function_privilege('authenticated',f,'execute') and not has_function_privilege('anon',f,'execute'), 'özel yardımcı açık: '||f;
  end loop;
  raise notice '✓ yetki: 10 yeni işlev misafire kapalı, üyeye açık; defter yazan yardımcılar dışarıya kapalı';
end $$;
set local role anon;
do $$ begin
  begin perform public.ult_ter(); raise exception 'misafir ult_ter çağırabildi'; exception when insufficient_privilege then null; end;
  begin perform public.ult_tesis_yukselt('stadyum',400); raise exception 'misafir yükseltebildi'; exception when insufficient_privilege then null; end;
end $$;
reset role;

-- ---------- 10b) Ter yazılamasa da maç kaydı yazılır ----------
set local client_min_messages = error;  -- tetikleyicinin uyarısı beklenen
do $$
declare e bigint;
begin
  alter table private.ult_ter_hesap rename to ult_ter_hesap_gecici;
  e:=pg_temp.ev(5,6,4,0,'ch|bozuk|5|6','ch',5);
  alter table private.ult_ter_hesap_gecici rename to ult_ter_hesap;
  assert exists(select 1 from private.ult_events where id=e) and not exists(select 1 from private.ult_ter where k='sm|'||e), 'bozuk defterde maç kaydı';
end $$;
set local client_min_messages = notice;
do $$ begin raise notice '✓ güvenlik: defter yazılamasa da maç kaydı yazıldı (tetikleyici yalnız kendi işini geri aldı)'; end $$;

-- ---------- 11) eski kayıtlar değişmedi ----------
do $$
declare n int; d int;
begin
  select count(*), count(*) filter (where y.h is distinct from i.h) into n, d from iz i left join (
    select 'ult_events' tb, id::text k, md5(x::text) h from private.ult_events x union all
    select 'ult_state', player_id::text, md5(x::text) from private.ult_state x union all
    select 'ult_draft', player_id::text||wk, md5(x::text) from private.ult_draft x union all
    select 'ult_onur', k, md5(x::text) from private.ult_onur x union all
    select 'ult_ozel', k, md5(x::text) from private.ult_ozel x union all
    select 'ult_cm', k, md5(x::text) from private.ult_cm x union all
    select 'matches', id::text, md5(x::text) from public.matches x) y on y.tb=i.tb and y.k=i.k
  where not (i.tb='ult_state' and i.k in (pg_temp.p(1)::text,pg_temp.p(3)::text));  -- bu ikisini deneme kendisi değiştirdi
  assert d=0, d||' eski kayıt değişti';
  raise notice '✓ eski kayıtlar: Ultimate+ açılmadan önceki % satır (maç olayları, Draft, onur, özel maç, canlı maç, bitmiş gerçek maç, durum) değişmedi', n;
end $$;

rollback;
