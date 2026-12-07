-- Çalıştırma: psql -d <00–05 kurulu yerel veritabanı> -v ON_ERROR_STOP=1 -f tests/ultplus-g1-deneme.sql (depo kökünden)
begin;
insert into public.settings(id,slug,season_len,season_closed) values(1,'d',8,0) on conflict do nothing;
insert into public.players(id,name,team_id) select ('00000000-0000-4000-9000-0000000000d'||i)::uuid,'G'||i,1 from generate_series(1,3) i;
insert into private.members(user_id,player_id,role,status,team_id) select ('00000000-0000-4000-8000-0000000000d'||i)::uuid,('00000000-0000-4000-9000-0000000000d'||i)::uuid,'oyuncu','onayli',1 from generate_series(1,3) i;
-- oyuncu 1: iki eski Formda (28 Kasım, 1 Aralık) + bir eski Yıldız; oyuncu 2: tarihli Yıldız (dokunulmaz) + bekleyen İkon; oyuncu 3: hiç yok
insert into private.ult_state(team_id,player_id,data,pub,updated_at) values
 (1,'00000000-0000-4000-9000-0000000000d1',jsonb_build_object('ep',1,'yz',jsonb_build_array(
   jsonb_build_object('id','f1','lv','formda','at',1795900000000,'left',3),
   jsonb_build_object('id','f2','lv','formda','at',1796100000000,'left',2),
   jsonb_build_object('id','y1','lv','yildiz','at',1796000000000,'left',10))),'{}',now()-interval '1 day'),
 (1,'00000000-0000-4000-9000-0000000000d2',jsonb_build_object('ep',1,'yz',jsonb_build_array(
   jsonb_build_object('id','y2','lv','yildiz','at',1796500000000,'bit',1796500000000+7*864e5,'left',1),
   jsonb_build_object('id','i2','lv','ikon','at',1796500000000,'bek',1,'sz','2','left',0))),'{}',now()-interval '1 day'),
 (1,'00000000-0000-4000-9000-0000000000d3','{"ep":1}','{}',now()-interval '1 day');
\i tests/ultplus-g1-ic.sql
\i tests/ultplus-g1-ic.sql
do $$ declare d jsonb; g numeric; r jsonb; begin
  select data->'yz' into d from private.ult_state where player_id='00000000-0000-4000-9000-0000000000d1';
  g:=(select (e->>'bas')::numeric from jsonb_array_elements(d) e where e->>'id'='y1');
  assert abs(g-floor(extract(epoch from now())*1000))<5000, 'bas geçiş anı değil';
  assert (select (e->>'bit')::numeric from jsonb_array_elements(d) e where e->>'id'='y1')=g+7*864e5, 'Yıldız 7 gün';
  assert (select (e->>'bit')::numeric from jsonb_array_elements(d) e where e->>'id'='f2')=g+864e5, 'yeni Formda 24 saat';
  assert (select (e->>'bitti')::int=1 and (e->>'bit')::numeric=g from jsonb_array_elements(d) e where e->>'id'='f1'), 'eski Formda bitmeli';
  assert (select data from private.ult_state where player_id='00000000-0000-4000-9000-0000000000d2')->'yz'->0->>'g1' is null, 'tarihli karta dokunuldu';
  assert not ((select data from private.ult_state where player_id='00000000-0000-4000-9000-0000000000d2')->'yz'->1 ? 'bit'), 'bekleyen İkon değişti';
  assert (select count(*) from private.ult_g1_yedek)=1, 'yedek: '||(select count(*) from private.ult_g1_yedek);
  -- telefon aynı veriyle kaydeder: 05'in sınırı yeni süreyi kesmez
  perform set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-0000000000d1","role":"authenticated"}',true);
  perform set_config('request.headers','{"x-team":"1"}',true);
  r:=public.ult_save((select data from private.ult_state where player_id='00000000-0000-4000-9000-0000000000d1'),'{}',null);
  assert (r->>'ok')::boolean, 'kayıt '||r::text;
  assert (select jsonb_agg(e order by e->>'id') from jsonb_array_elements((select data->'yz' from private.ult_state where player_id='00000000-0000-4000-9000-0000000000d1')) e where e->>'id' in ('f2','y1'))
       =(select jsonb_agg(e order by e->>'id') from jsonb_array_elements(d) e where e->>'id' in ('f2','y1')), 'kayıtta süre değişti';
  assert (select (e->>'bit')::numeric<=g from jsonb_array_elements((select data->'yz' from private.ult_state where player_id='00000000-0000-4000-9000-0000000000d1')) e where e->>'id'='f1'), 'eski Formda yeniden açıldı';
  raise notice '✓ G-1: Yıldız 7 gün ve en yeni Formda 24 saat geçiş anından; eski Formda bitti (D-13); tarihli ve bekleyen kartlara dokunulmadı; ikinci çalıştırma bir şey yapmadı; telefonun kaydı süreyi kesmedi';
end $$;
rollback;
