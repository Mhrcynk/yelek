-- A2 oylama denetimi (migrations/20261208_a2_oylama.sql canlıdayken çalıştırılır).
-- Hiçbir şeyi kalıcı değiştirmez: her şey tek bir DO bloğunda olur ve sonda hata fırlatılarak geri alınır.
-- Beklenen çıktı ("SONUC" iletisi): 30K yeniden aç motm=NULL; 14 oyla kapanışta aynı Maçın Adamı/Fiyasko;
-- A true/true; A reopen NULL; B NULL/NULL; C true/NULL; D NULL/NULL ve vsum {"_n": 5};
-- n degisti true/true; el eklendi false/false; el silindi false; degisiklik yok true.
do $T$
declare M7 uuid; M30 uuid; adm uuid;
  pl text[]; r jsonb; out text:=''; m public.matches; x text; c30 jsonb; c7 jsonb; p30 text;
begin
  select id into M30 from public.matches where team_id=1 and vote_on and coalesce((vsum->>'_n')::int,0)>=6 and state='bitti' and not archived order by date desc limit 1;
  select id into M7 from public.matches where team_id=1 and vote_on and state='bitti' and not archived and date>(select date from public.matches where id=M30) order by date limit 1;
  select user_id into adm from private.members where team_id=1 and role='yonetici' and status='onayli' limit 1;
  if M30 is null or M7 is null then raise exception 'uygun maç yok'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub',adm,'role','authenticated')::text, true);
  out := out || 'admin=' || private.pin_ok('') || E'\n';
  -- 1) 30 Kasım: yeniden aç -> oylamadan gelen ödüller silinir
  select * into m from public.matches where id=M30;
  out := out || '30K once motm=' || coalesce(m.motm::text,'-') || ' vsum_motm=' || coalesce(m.vsum->>'_motm','-') || E'\n';
  r := public.admin_vote_reopen('', M30);
  select * into m from public.matches where id=M30;
  out := out || '30K reopen ok=' || (r->>'ok') || ' motm=' || coalesce(m.motm::text,'NULL') || ' fiy=' || coalesce(m.fiy_id::text,'NULL') || E'\n';
  r := public.admin_vote_close('', M30, '{}'::jsonb, '{}'::jsonb);
  out := out || '30K kapat (14 oy) ' || r::text || E'\n';
  -- 2) 7 Aralık sahte oylar
  select private.match_pl(mm) into pl from public.matches mm where id=M7;
  -- 6 oy veren: pl[1..6]; motm: pl[7] 3 oy, pl[8] 3 oy; fiyasko: pl[9] 3, pl[10] 3
  for i in 1..6 loop
    insert into private.match_votes(match_id,voter,target,v,by_admin) values (M7, pl[i]::uuid, pl[14]::uuid, 2, true);
    insert into private.match_picks(match_id,voter,motm,fiy,by_admin) values (M7, pl[i]::uuid, (case when i<=3 then pl[7] else pl[8] end)::uuid, (case when i<=3 then pl[9] else pl[10] end)::uuid, true);
  end loop;
  r := public.admin_vote_reopen('', M7);
  r := public.admin_vote_close('', M7, '{}'::jsonb, '{}'::jsonb, jsonb_build_object(pl[7],8.1,pl[8],7.9,pl[9],6.0,pl[10],6.4));
  out := out || 'A esit oy, not farkli: motm=pl7? ' || ((r->>'motm')=pl[7]) || ' fiy=pl9? ' || ((r->>'fiy')=pl[9]) || ' n=' || (r->>'n') || E'\n';
  r := public.admin_vote_reopen('', M7);
  select * into m from public.matches where id=M7;
  out := out || 'A reopen: motm=' || coalesce(m.motm::text,'NULL') || ' fiy=' || coalesce(m.fiy_id::text,'NULL') || E'\n';
  r := public.admin_vote_close('', M7, '{}'::jsonb, '{}'::jsonb, jsonb_build_object(pl[7],8.04,pl[8],7.96,pl[9],6.4,pl[10],6.4));
  out := out || 'B not de esit: motm=' || coalesce(r->>'motm','NULL') || ' fiy=' || coalesce(r->>'fiy','NULL') || E'\n';
  r := public.admin_vote_reopen('', M7);
  update private.match_picks set motm=pl[7]::uuid where match_id=M7 and voter=pl[4]::uuid;
  r := public.admin_vote_close('', M7, '{}'::jsonb, '{}'::jsonb, null);
  out := out || 'C 4-2 oy, not yok: motm=pl7? ' || ((r->>'motm')=pl[7]) || ' fiy=' || coalesce(r->>'fiy','NULL') || E'\n';
  r := public.admin_vote_reopen('', M7);
  delete from private.match_votes where match_id=M7 and voter=pl[6]::uuid;
  r := public.admin_vote_close('', M7, '{}'::jsonb, '{}'::jsonb, null);
  select * into m from public.matches where id=M7;
  out := out || 'D 5 oy: n=' || (r->>'n') || ' motm=' || coalesce(r->>'motm','NULL') || ' fiy=' || coalesce(r->>'fiy','NULL') || ' kayit motm=' || coalesce(m.motm::text,'NULL') || ' vsum=' || m.vsum::text || E'\n';
  select min(k) into p30 from public.matches mm, jsonb_object_keys(mm.notes) k where mm.id=M30;
  -- 3) donmuş hesap: yalnız n değişirse çözülmez, el değişirse çözülür
  update public.matches set calc = '{"v":"t","p":{}}'::jsonb where id in (M30, M7);
  update public.matches set notes = jsonb_set(notes, array[p30,'n'], '5.5'::jsonb) where id=M30;
  select calc into c30 from public.matches where id=M30; select calc into c7 from public.matches where id=M7;
  out := out || 'n degisti: 30K calc var=' || (c30 is not null) || ' 7A calc var=' || (c7 is not null) || E'\n';
  update public.matches set notes = jsonb_set(notes, array[p30], (notes->p30) || '{"el":9}'::jsonb) where id=M30;
  select calc into c30 from public.matches where id=M30; select calc into c7 from public.matches where id=M7;
  out := out || 'el eklendi: 30K calc var=' || (c30 is not null) || ' 7A calc var=' || (c7 is not null) || E'\n';
  update public.matches set calc = '{"v":"t","p":{}}'::jsonb where id in (M30, M7);
  update public.matches set notes = jsonb_set(notes, array[p30], (notes->p30) - 'el') where id=M30;
  select calc into c30 from public.matches where id=M30;
  out := out || 'el silindi: 30K calc var=' || (c30 is not null) || E'\n';
  update public.matches set calc = '{"v":"t","p":{}}'::jsonb where id in (M30, M7);
  update public.matches set stats = stats where id=M7;
  select calc into c7 from public.matches where id=M7;
  out := out || 'degisiklik yok: 7A calc var=' || (c7 is not null) || E'\n';
  raise exception 'SONUC%', E'\n' || out;
end $T$;
