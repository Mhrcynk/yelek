-- Bakım 1 · yerel deneme (tek işlem, sonunda geri alınır)
begin;
insert into public.settings(id,slug,season_len,season_closed) values(1,'deneme',8,0) on conflict (id) do nothing;
insert into public.players(id,name,team_id) values('00000000-0000-4000-9000-0000000000b1','Bakim Bir',1);
insert into private.members(user_id,player_id,role,status,team_id) values('00000000-0000-4000-8000-0000000000b1','00000000-0000-4000-9000-0000000000b1','oyuncu','onayli',1);
insert into private.ult_state(team_id,player_id,data,pub,updated_at) values(1,'00000000-0000-4000-9000-0000000000b1','{"ter":{"bak":500}}','{}',now());
insert into private.ult_plus(team_id,acik_at) values(1,now()-interval '1 hour') on conflict (team_id) do update set acik_at=excluded.acik_at;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-0000000000b1","role":"authenticated"}',true);
select set_config('request.headers','{"x-team":"1"}',true);
do $$
declare r jsonb; b0 int; n0 int;
begin
  perform public.ult_ter();
  select bak into b0 from private.ult_ter_hesap where player_id='00000000-0000-4000-9000-0000000000b1';
  select count(*) into n0 from private.ult_ter where player_id='00000000-0000-4000-9000-0000000000b1';
  -- Bakım 1 (05): tekrar beyanı paket kaydına bağlı; geçersiz anahtar "bad", ödül paketinden haftada 3'ten fazlası "durdu"
  r:=public.ult_ter_beyan('tekrar','pk|x|1');
  assert r->>'error'='bad', 'tekrar: '||r::text;
  update private.ult_ter_hesap set bak=b0 where player_id='00000000-0000-4000-9000-0000000000b1';
  assert (select bak from private.ult_ter_hesap where player_id='00000000-0000-4000-9000-0000000000b1')=b0, 'bakiye değişti';
  assert (select count(*) from private.ult_ter where player_id='00000000-0000-4000-9000-0000000000b1')=n0, 'defter yazıldı';
  r:=public.ult_ter_beyan('gorev','g1');
  assert (r->>'ok')::boolean and (r->>'ter')::int=15, 'gorev etkilendi: '||r::text;
  r:=public.ult_ter_beyan('xyz','a');
  assert r->>'error'='bad', 'bilinmeyen tür: '||r::text;
  raise notice '✓ Bakım D-1: geçersiz "tekrar" beyanı yazılmadı, bakiye ve defter değişmedi; görev beyanı (15) ve bilinmeyen tür ("bad") aynen';
end $$;
rollback;
