-- Bakım 1: 06_bildirim_20261208.sql'in geri alınışı; 05 sonrasına döner (03'ün geri alma dosyasından türetildi).
begin;
do $cron$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    execute 'select cron.unschedule(jobid) from cron.job where jobname=''yelek-ult-hatirlat''';
    perform cron.schedule('yelek-ult-saat', '*/5 * * * *', 'select private.ult_cm_hatirlat()');
    perform cron.schedule('yelek-ult-artirma', '*/5 * * * *', 'select private.ult_art_hatirlat()');
  end if;
end $cron$;
CREATE OR REPLACE FUNCTION public.ult_davet_gonder(p_k text, p_b uuid, p_ka jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); h record; d private.ult_davet; bz private.ult_davet; nm text; ub uuid[]; ch boolean:=p_k like 'ch|%'; gun date; ayak text:=split_part(p_k,'|',5); baz text;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if not exists(select 1 from private.ult_state s where s.team_id=t and s.player_id=pl and s.data->>'ep'=private.ult_ep(t)::text) then return jsonb_build_object('ok',false,'error','surum'); end if;
  if p_k is null or p_b is null or p_b=pl or position(pl::text in p_k)=0 or position(p_b::text in p_k)=0 or octet_length(coalesce(p_ka,'{}'::jsonb)::text)>3000 then return jsonb_build_object('ok',false,'error','bad'); end if;
  if not (p_b=any(private.ult_aktif(t))) then return jsonb_build_object('ok',false,'error','uye'); end if;
  if ch and ayak='' and not (pl=any(private.ult_aktif(t))) then return jsonb_build_object('ok',false,'error','aktif'); end if;
  if ch and ayak<>'' then
    if ayak not in ('2','3') or split_part(p_k,'|',6)<>'' then return jsonb_build_object('ok',false,'error','bad'); end if;
    baz:=split_part(p_k,'|',1)||'|'||split_part(p_k,'|',2)||'|'||split_part(p_k,'|',3)||'|'||split_part(p_k,'|',4);
    select * into bz from private.ult_davet where team_id=t and k=baz;
    if not found or bz.accepted_at is null then return jsonb_build_object('ok',false,'error','bad'); end if;
    if pl<>(case when ayak='2' then bz.b else bz.a end) then return jsonb_build_object('ok',false,'error','sira'); end if;
    if not exists(select 1 from private.ult_events e where e.team_id=t and e.kind='ch' and e.k=(case when ayak='2' then baz else baz||'|2' end)) then return jsonb_build_object('ok',false,'error','erken'); end if;
  elsif ch then
    begin gun:=split_part(p_k,'|',2)::date; exception when others then return jsonb_build_object('ok',false,'error','bad'); end;
    if gun<(now() at time zone 'utc')::date-1 or gun>(now() at time zone 'utc')::date+1 then return jsonb_build_object('ok',false,'error','gun'); end if;
  else
    select * into h from private.ult_k_hafta(t,p_k);
    if h.w is null or h.w<>h.cw then return jsonb_build_object('ok',false,'error','hafta'); end if;
  end if;
  if exists(select 1 from private.ult_events e where e.team_id=t and e.kind=(case when ch then 'ch' else 'lig' end) and e.k=p_k) then return jsonb_build_object('ok',false,'error','oynandi'); end if;
  select * into d from private.ult_davet where team_id=t and k=p_k;
  -- reddedilmiş ya da süresi dolmuş (kabul edilmemiş) meydan okuma o günün hakkını yakmaz: eskisi silinir, yenisi gönderilir
  if found and ch and ayak='' and d.accepted_at is null and (d.red_at is not null or d.created_at<=now()-interval '6 hours') then
    delete from private.ult_cm c where c.team_id=t and c.kind='ch' and c.k=p_k;
    delete from private.ult_davet x where x.team_id=t and x.k=p_k;
    found:=false;
  end if;
  if found then return jsonb_build_object('ok',true,'dup',true,'dv',to_jsonb(d)); end if;
  if ch and ayak='' and private.ult_ch_bugun(t,pl,gun)>=3 then return jsonb_build_object('ok',false,'error','limit'); end if;
  -- rakibin bugünkü kabul hakkı dolduysa ona yeni meydan okuma gönderilemez
  if ch and ayak='' and private.ult_ch_kabul(t,p_b,(now() at time zone 'utc')::date)>=3 then return jsonb_build_object('ok',false,'error','dolu'); end if;
  insert into private.ult_davet(team_id,k,season,a,b,ka) values(t,p_k,case when ch then 0 else split_part(p_k,'|',1)::int end,pl,p_b,p_ka) returning * into d;
  begin
    select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakibin') into nm from public.players where id=pl;
    select array_agg(user_id) into ub from private.members where team_id=t and status='onayli' and player_id=p_b;
    if ub is not null then
      perform private.push_send(ub,
        case when ch and ayak='2' then 'Rövanş daveti' when ch and ayak='3' then 'Serinin 3. maçı' when ch then 'Sana meydan okundu' else 'Lig maçı daveti' end,
        nm||case when ch and ayak='2' then ' seni rövanşa çağırdı' when ch and ayak='3' then ' seni 3. maça çağırdı' when ch then ' seni 3 maçlık seriye çağırdı' else ' seni bu haftanın lig maçına çağırdı' end
          ||' · son saat '||private.ult_saat(d.created_at+(case when ch then interval '6 hours' else interval '24 hours' end)),
        private.ult_url(t,p_k),private.ult_tag(p_k));
    end if;
  exception when others then null; end;
  return jsonb_build_object('ok',true,'dv',to_jsonb(d));
end $function$
;

CREATE OR REPLACE FUNCTION public.ult_davet_kabul(p_k text, p_kb jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); d private.ult_davet; nm text; ua uuid[]; baz boolean:=p_k like 'ch|%' and split_part(p_k,'|',5)='';
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if octet_length(coalesce(p_kb,'{}'::jsonb)::text)>3000 then return jsonb_build_object('ok',false,'error','bad'); end if;
  select * into d from private.ult_davet where team_id=t and k=p_k for update;
  if not found or d.b<>pl then return jsonb_build_object('ok',false,'error','yok'); end if;
  if d.accepted_at is not null then return jsonb_build_object('ok',true,'dup',true,'dv',to_jsonb(d)); end if;
  if d.red_at is not null then return jsonb_build_object('ok',false,'error','red'); end if;
  if p_k like 'ch|%' and d.created_at<now()-interval '6 hours' then return jsonb_build_object('ok',false,'error','sure'); end if;
  if baz and private.ult_ch_kabul(t,pl,(now() at time zone 'utc')::date)>=3 then return jsonb_build_object('ok',false,'error','limit'); end if;
  update private.ult_davet set kb=p_kb,accepted_at=now() where team_id=t and k=p_k returning * into d;
  begin
    select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakibin') into nm from public.players where id=pl;
    select array_agg(user_id) into ua from private.members where team_id=t and status='onayli' and player_id=d.a;
    if ua is not null then perform private.push_send(ua,case when p_k like 'ch|%' then 'Davetin kabul edildi' else 'Lig davetin kabul edildi' end,
      nm||' kabul etti, maç başladı · izlemek için dokun',private.ult_url(t,p_k),private.ult_tag(p_k)); end if;
  exception when others then null; end;
  return jsonb_build_object('ok',true,'dv',to_jsonb(d));
end $function$
;

CREATE OR REPLACE FUNCTION public.ult_davet_red(p_k text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); d private.ult_davet; nm text; ua uuid[];
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_k not like 'ch|%' or split_part(p_k,'|',5)<>'' then return jsonb_build_object('ok',false,'error','bad'); end if;
  select * into d from private.ult_davet where team_id=t and k=p_k for update;
  if not found or d.b<>pl then return jsonb_build_object('ok',false,'error','yok'); end if;
  if d.accepted_at is not null or d.red_at is not null then return jsonb_build_object('ok',true,'dup',true,'dv',to_jsonb(d)); end if;
  update private.ult_davet set red_at=now() where team_id=t and k=p_k returning * into d;
  begin
    select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakibin') into nm from public.players where id=pl;
    select array_agg(user_id) into ua from private.members where team_id=t and status='onayli' and player_id=d.a;
    if ua is not null then perform private.push_send(ua,'Meydan okuma reddedildi',nm||' kabul etmedi · davet hakkın geri geldi',private.ult_url(t,p_k),private.ult_tag(p_k)); end if;
  exception when others then null; end;
  return jsonb_build_object('ok',true,'dv',to_jsonb(d));
end $function$
;

CREATE OR REPLACE FUNCTION public.ult_duyur(p_pid uuid, p_lv text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); nm text; kim text; ub uuid[]; o private.ult_onur; govde text;
begin
  if auth.uid() is null or pl is null or not private.is_member() or p_lv<>'ikon' then return jsonb_build_object('ok',false); end if;
  if (select count(*) from private.ult_duyuru where team_id=t and player_id=pl and at>now()-interval '24 hours')>=2 then return jsonb_build_object('ok',false,'error','limit'); end if;
  if not exists(select 1 from public.players where id=p_pid and team_id=t) then return jsonb_build_object('ok',false); end if;
  select * into o from private.ult_onur x where x.team_id=t and x.p=pl and (x.k like 'kp|%' or x.k like 'lig|%') and x.created_at>now()-interval '3 days' order by x.created_at desc limit 1;
  if o.k is null then return jsonb_build_object('ok',false,'error','neden'); end if;
  insert into private.ult_duyuru(team_id,player_id) values(t,pl);
  select coalesce(nullif(split_part(trim(name),' ',1),''),'Biri') into nm from public.players where id=pl;
  select trim(name) into kim from public.players where id=p_pid;
  govde:=case when o.k like 'kp|%' then nm||' '||coalesce(o.bilgi->>'ad','Kupa')||' şampiyonu · '||kim||' İkon kartını kazandı (14 gün)'
              else nm||' Lig şampiyonu · '||kim||' İkon kartını kazandı · yeni sezonda 14 gün' end;
  select array_agg(m.user_id) into ub from private.members m where m.team_id=t and m.status='onayli' and m.player_id=any(private.ult_aktif(t)) and m.player_id<>pl;
  begin
    if ub is not null then perform private.push_send(ub,'İkon kart',govde,private.team_url(t,'#mac/ultimate'),'ult-ikon-'||pl::text||'-'||extract(epoch from now())::bigint); end if;
  exception when others then null; end;
  return jsonb_build_object('ok',true,'metin',govde);
end $function$
;

CREATE OR REPLACE FUNCTION public.ult_event(p_kind text, p_b uuid, p_k text, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); ex private.ult_events; onc private.ult_events; nid bigint; h record; d private.ult_davet; ub uuid[]; ayak text:=split_part(p_k,'|',5); baz text; kim uuid; nm text; kp private.ult_kupa; kc record; cm private.ult_cm; kr int; ks int; wn text;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if not exists(select 1 from private.ult_state s where s.team_id=t and s.player_id=pl and s.data->>'ep'=private.ult_ep(t)::text) then return jsonb_build_object('ok',false,'error','surum'); end if;
  if p_kind not in ('ch','lig','hz','kp') or p_k is null or octet_length(coalesce(p_payload,'{}'::jsonb)::text)>6000 or length(p_k)>140 then return jsonb_build_object('ok',false,'error','bad'); end if;
  -- eski maç motoruyla hesaplanan sonuç kabul edilmez: uygulama güncellenir
  if coalesce(case when p_payload->>'v' ~ '^\d+$' then (p_payload->>'v')::int end,1)<2 then return jsonb_build_object('ok',false,'error','guncelle'); end if;
  if (p_kind='hz') <> (p_k like 'hz|%') or (p_kind='kp') <> (p_k like 'kp|%') then return jsonb_build_object('ok',false,'error','bad'); end if;
  if p_b is not null and not exists(select 1 from public.players p where p.id=p_b and p.team_id=t) then return jsonb_build_object('ok',false,'error','player'); end if;
  select * into ex from private.ult_events e where e.team_id=t and e.kind=p_kind and e.k=p_k;
  if found then return jsonb_build_object('ok',true,'dup',true,'ev',jsonb_build_object('id',ex.id,'a',ex.a,'b',ex.b,'k',ex.k,'p',ex.payload)); end if;
  select * into d from private.ult_davet where team_id=t and k=p_k;
  select * into cm from private.ult_cm x where x.team_id=t and x.kind=p_kind and x.k=p_k and x.t0 is not null;
  if cm.k is null and p_kind in ('lig','kp') and (select z.t0 from private.ult_cm_t0(t,p_kind,p_k) z) is not null then return jsonb_build_object('ok',false,'error','erken'); end if;
  -- Bakım 1 · B-A-3: motor sürümü yazılmamış Lig ve Kupa kaydı telefonun skoruyla yazılmaz; sürüm yazılır, skor sunucuda hesaplanınca kayıt açılır
  if cm.k is not null and p_kind in ('lig','kp') and cm.mv is null then
    update private.ult_cm set mv=private.ult_motor_v() where team_id=t and kind=p_kind and k=p_k and mv is null;
    return jsonb_build_object('ok',false,'error','erken');
  end if;
  if cm.k is not null then
    if cm.r2 is null or cm.ka is null or cm.kb is null or (coalesce(cm.mv,0)>=20 and cm.sonuc is null) then return jsonb_build_object('ok',false,'error','erken'); end if;
    p_payload:=(coalesce(p_payload,'{}'::jsonb)-'kr'-'ht')||jsonb_build_object('ka',cm.ka,'kb',cm.kb,'h',cm.a,'cm',1)
      ||private.ult_cm_krj(cm);
    if cm.sonuc is not null then
      p_payload:=p_payload||jsonb_strip_nulls(jsonb_build_object('ga',cm.sonuc->'ga','gb',cm.sonuc->'gb','w',cm.sonuc->'w','pa',cm.sonuc->'pa','pb',cm.sonuc->'pb'));
    end if;
  end if;
  -- Motor 20 ve sonrası: Meydan, lig ve kupa skoru yalnız sunucuda hesaplanır (maç kaydı olmadan yazılamaz)
  if cm.k is null and p_kind in ('ch','lig','kp','hz') and coalesce(case when p_payload->>'v' ~ '^\d+$' then (p_payload->>'v')::int end,1)>=20 then
    return jsonb_build_object('ok',false,'error','sunucu'); end if;
  if p_kind='kp' then
    select * into kp from private.ult_kupa where team_id=t and id=split_part(p_k,'|',2);
    begin kr:=split_part(p_k,'|',3)::int; ks:=split_part(p_k,'|',4)::int; exception when others then return jsonb_build_object('ok',false,'error','bad'); end;
    if kp.id is null or kr<1 or kr>4 or ks<0 or ks>=(16>>kr) or split_part(p_k,'|',5)<>'' then return jsonb_build_object('ok',false,'error','bad'); end if;
    select * into kc from private.ult_kp_cift(t,kp.id,kp.players,kr,ks);
    if not kc.ok or kc.a is null or kc.b is null then return jsonb_build_object('ok',false,'error','erken'); end if;
    if coalesce(p_payload->>'w','') not in (kc.a::text,kc.b::text) or coalesce(p_payload->>'h','') not in (kc.a::text,kc.b::text) then return jsonb_build_object('ok',false,'error','bad'); end if;
    if not (cm.k is not null or (d.k is not null and d.accepted_at is not null and pl in (d.a,d.b)) or (d.k is not null and d.created_at<now()-interval '24 hours') or now()>kp.start_at+private.ult_kp_son(kr)) then return jsonb_build_object('ok',false,'error','erken'); end if;
  elsif p_kind='lig' then
    select * into h from private.ult_k_hafta(t,p_k);
    if h.w is null then return jsonb_build_object('ok',false,'error','bad'); end if;
    if not (cm.k is not null or h.w<h.cw or (d.k is not null and (d.accepted_at is not null or d.created_at<now()-interval '24 hours'))) then return jsonb_build_object('ok',false,'error','erken'); end if;
  elsif p_kind='ch' and ayak<>'' then
    if ayak not in ('2','3') or pl::text not in (split_part(p_k,'|',3),split_part(p_k,'|',4)) then return jsonb_build_object('ok',false,'error','bad'); end if;
    baz:=split_part(p_k,'|',1)||'|'||split_part(p_k,'|',2)||'|'||split_part(p_k,'|',3)||'|'||split_part(p_k,'|',4);
    select * into onc from private.ult_events e where e.team_id=t and e.kind='ch' and e.k=(case when ayak='2' then baz else baz||'|2' end);
    if onc.id is null then return jsonb_build_object('ok',false,'error','erken'); end if;
    if not ((d.k is not null and (d.accepted_at is not null or d.created_at<now()-interval '6 hours')) or (d.k is null and onc.created_at<now()-interval '6 hours')) then return jsonb_build_object('ok',false,'error','erken'); end if;
  else
    if d.k is null or pl not in (d.a,d.b) or d.accepted_at is null then return jsonb_build_object('ok',false,'error','erken'); end if;
  end if;
  insert into private.ult_events(team_id,kind,a,b,k,payload) values(t,p_kind,case when cm.k is not null then cm.a else pl end,case when cm.k is not null then cm.b else p_b end,p_k,coalesce(p_payload,'{}'::jsonb))
    on conflict do nothing returning id into nid;
  if nid is null then
    select * into ex from private.ult_events e where e.team_id=t and e.kind=p_kind and e.k=p_k;
    return jsonb_build_object('ok',true,'dup',true,'ev',jsonb_build_object('id',ex.id,'a',ex.a,'b',ex.b,'k',ex.k,'p',ex.payload));
  end if;
  -- karşı tarafa bildirim: skor yazılmaz, maçı izlerken sonuç bozulmasın
  if cm.k is null and ((d.k is not null and p_kind in ('lig','kp')) or (p_kind='ch' and ayak<>'') or p_kind='hz') then
    begin
      kim:=(case when p_kind='ch' then (case when split_part(p_k,'|',3)=pl::text then split_part(p_k,'|',4) else split_part(p_k,'|',3) end)::uuid when d.a=pl then d.b else d.a end);
      if kim<>pl then
        select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakibin') into nm from public.players where id=pl;
        select array_agg(user_id) into ub from private.members where team_id=t and status='onayli' and player_id=kim;
        if ub is not null then perform private.push_send(ub,case when p_kind='hz' then 'Hazırlık maçın başladı' when p_kind='kp' then 'Kupa maçın başladı' when p_kind='ch' then (case when ayak='3' then 'Serinin 3. maçı başladı' else 'Rövanş başladı' end) else 'Lig maçın başladı' end,
          nm||' maçı başlattı · izlemek için dokun',private.ult_url(t,p_k),private.ult_tag(p_k)); end if;
      end if;
    exception when others then null; end;
  end if;
  -- kupa finali: herkese duyuru
  if p_kind='kp' and kr=4 then
    begin
      select coalesce(nullif(split_part(trim(name),' ',1),''),'Biri') into wn from public.players where id=(p_payload->>'w')::uuid;
      select array_agg(m.user_id) into ub from private.members m where m.team_id=t and m.status='onayli';
      if ub is not null then perform private.push_send(ub,private.ult_kp_ay(split_part(kp.id,'-',2)::int)||' bitti',wn||' kupayı kazandı · tur ağacını görmek için dokun',private.team_url(t,'#mac/ultimate/kupa'),'ult-kp-'||kp.id||'-son'); end if;
    exception when others then null; end;
  end if;
  return jsonb_build_object('ok',true,'id',nid);
end $function$
;

CREATE OR REPLACE FUNCTION public.ult_hz_gonder(p_b uuid, p_ka jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); d private.ult_davet; nm text; ub uuid[]; k text;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if not exists(select 1 from private.ult_state s where s.team_id=t and s.player_id=pl and s.data->>'ep'=private.ult_ep(t)::text) then return jsonb_build_object('ok',false,'error','surum'); end if;
  if p_b is null or p_b=pl or octet_length(coalesce(p_ka,'{}'::jsonb)::text)>3000 then return jsonb_build_object('ok',false,'error','bad'); end if;
  if not (p_b=any(private.ult_aktif(t))) then return jsonb_build_object('ok',false,'error','uye'); end if;
  if not (pl=any(private.ult_aktif(t))) then return jsonb_build_object('ok',false,'error','aktif'); end if;
  select * into d from private.ult_davet x where x.team_id=t and x.k like 'hz|%' and x.a=pl and x.accepted_at is null and x.red_at is null and x.created_at>now()-interval '24 hours' limit 1;
  if found then return jsonb_build_object('ok',false,'error','bekleyen','dv',to_jsonb(d)); end if;
  k:='hz|'||pl::text||'|'||p_b::text||'|'||floor(extract(epoch from clock_timestamp())*1000)::bigint::text;
  insert into private.ult_davet(team_id,k,season,a,b,ka) values(t,k,0,pl,p_b,p_ka) returning * into d;
  begin
    select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakibin') into nm from public.players where id=pl;
    select array_agg(user_id) into ub from private.members where team_id=t and status='onayli' and player_id=p_b;
    if ub is not null then perform private.push_send(ub,'Hazırlık maçı daveti',nm||' seni hazırlık maçına çağırdı · puansız',private.ult_url(t,k),private.ult_tag(k)); end if;
  exception when others then null; end;
  return jsonb_build_object('ok',true,'dv',to_jsonb(d));
end $function$
;

CREATE OR REPLACE FUNCTION public.ult_hz_red(p_k text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); d private.ult_davet; nm text; ua uuid[];
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_k is null or p_k not like 'hz|%' then return jsonb_build_object('ok',false,'error','bad'); end if;
  select * into d from private.ult_davet where team_id=t and k=p_k for update;
  if not found or d.b<>pl then return jsonb_build_object('ok',false,'error','yok'); end if;
  if d.accepted_at is not null or d.red_at is not null then return jsonb_build_object('ok',true,'dup',true,'dv',to_jsonb(d)); end if;
  update private.ult_davet set red_at=now() where team_id=t and k=p_k returning * into d;
  begin
    select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakibin') into nm from public.players where id=pl;
    select array_agg(user_id) into ua from private.members where team_id=t and status='onayli' and player_id=d.a;
    if ua is not null then perform private.push_send(ua,'Hazırlık daveti reddedildi',nm||' şu an oynamak istemedi · başkasını davet edebilirsin',private.ult_url(t,p_k),private.ult_tag(p_k)); end if;
  exception when others then null; end;
  return jsonb_build_object('ok',true,'dv',to_jsonb(d));
end $function$
;

CREATE OR REPLACE FUNCTION public.ult_kp_gonder(p_k text, p_ka jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); kid text:=split_part(p_k,'|',2); r int; s int; kk private.ult_kupa; c record; op uuid; d private.ult_davet; nm text; ub uuid[];
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if not exists(select 1 from private.ult_state x where x.team_id=t and x.player_id=pl and x.data->>'ep'=private.ult_ep(t)::text) then return jsonb_build_object('ok',false,'error','surum'); end if;
  if p_k not like 'kp|%' or split_part(p_k,'|',5)<>'' or octet_length(coalesce(p_ka,'{}'::jsonb)::text)>3000 then return jsonb_build_object('ok',false,'error','bad'); end if;
  begin r:=split_part(p_k,'|',3)::int; s:=split_part(p_k,'|',4)::int; exception when others then return jsonb_build_object('ok',false,'error','bad'); end;
  select * into kk from private.ult_kupa x where x.team_id=t and x.id=kid;
  if not found or r<1 or r>4 or s<0 or s>=(16>>r) then return jsonb_build_object('ok',false,'error','bad'); end if;
  if now()>kk.start_at+private.ult_kp_son(r) then return jsonb_build_object('ok',false,'error','sure'); end if;
  select * into c from private.ult_kp_cift(t,kid,kk.players,r,s);
  if not c.ok or c.a is null or c.b is null or pl not in (c.a,c.b) then return jsonb_build_object('ok',false,'error','eslesme'); end if;
  if exists(select 1 from private.ult_events e where e.team_id=t and e.kind='kp' and e.k=p_k) then return jsonb_build_object('ok',false,'error','oynandi'); end if;
  select * into d from private.ult_davet x where x.team_id=t and x.k=p_k;
  if found then return jsonb_build_object('ok',true,'dup',true,'dv',to_jsonb(d)); end if;
  op:=case when c.a=pl then c.b else c.a end;
  insert into private.ult_davet(team_id,k,season,a,b,ka) values(t,p_k,0,pl,op,p_ka) returning * into d;
  begin
    select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakibin') into nm from public.players where id=pl;
    select array_agg(user_id) into ub from private.members where team_id=t and status='onayli' and player_id=op;
    if ub is not null then perform private.push_send(ub,'Kupa maçı daveti',nm||' seni '||(array['Son 16','çeyrek final','yarı final','final'])[r]||' maçına çağırdı · son saat '||private.ult_saat(least(d.created_at+interval '24 hours',kk.start_at+private.ult_kp_son(r))),private.ult_url(t,p_k),private.ult_tag(p_k)); end if;
  exception when others then null; end;
  return jsonb_build_object('ok',true,'dv',to_jsonb(d));
end $function$
;

CREATE OR REPLACE FUNCTION public.ult_kp_kur()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); yerel timestamp:=now() at time zone 'Europe/Istanbul'; ay date:=date_trunc('month',yerel)::date; pzt timestamp; kid text; k private.ult_kupa; ps uuid[]; i int; ub uuid[]; op uuid; nm text; ad text;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  pzt:=(ay+((8-extract(isodow from ay)::int)%7))::timestamp+time '10:00';
  kid:=to_char(ay,'YYYY-MM');
  perform pg_advisory_xact_lock(hashtext('ult_kupa'||t));
  select * into k from private.ult_kupa where team_id=t and id=kid;
  if found then return jsonb_build_object('ok',true,'kupa',jsonb_build_object('id',k.id,'start',k.start_at,'players',to_jsonb(k.players))); end if;
  if yerel<pzt then return jsonb_build_object('ok',false,'error','erken','at',pzt); end if;
  if exists(select 1 from private.ult_kupa x where x.team_id=t and x.start_at>now()-interval '240 hours') then return jsonb_build_object('ok',false,'error','suruyor'); end if;
  if exists(select 1 from private.ult_kupa x join private.ult_cfg c on c.team_id=x.team_id where x.team_id=t and c.kp_since is not null and x.start_at>=c.kp_since and x.start_at>now()-interval '45 days'
      and not exists(select 1 from private.ult_events e where e.team_id=t and e.kind='kp' and e.k='kp|'||x.id||'|4|0')
      and now()<(select z.t0 from private.ult_cm_t0(t,'kp','kp|'||x.id||'|4|0') z)+interval '1 hour') then return jsonb_build_object('ok',false,'error','suruyor'); end if;
  ps:=private.ult_aktif(t);
  if coalesce(array_length(ps,1),0)<4 then return jsonb_build_object('ok',false,'error','az'); end if;
  select array_agg(x order by random()) into ps from (select unnest(ps) x union all select null::uuid from generate_series(1,greatest(0,16-array_length(ps,1)))) q;
  ps:=ps[1:16];
  insert into private.ult_kupa(team_id,id,start_at,players) values(t,kid,now(),ps) returning * into k;
  ad:=private.ult_kp_ay(extract(month from ay)::int);
  begin
    for i in 1..16 loop
      continue when ps[i] is null;
      op:=ps[case when i%2=1 then i+1 else i-1 end];
      select array_agg(user_id) into ub from private.members where team_id=t and status='onayli' and player_id=ps[i];
      if ub is null then continue; end if;
      if op is null then nm:='İlk turu maçsız geçtin, çeyrek finaldesin';
      else select 'İlk rakibin '||coalesce(nullif(split_part(trim(name),' ',1),''),'belli')||(case when exists(select 1 from private.ult_cfg c where c.team_id=t and c.kp_since is not null) then ' · maç saati uygulamada' else ' · 3 gün içinde oyna' end) into nm from public.players where id=op; end if;
      perform private.push_send(ub,ad||' başladı',nm,private.team_url(t,'#mac/ultimate/kupa'),'ult-kp-'||kid);
    end loop;
  exception when others then null; end;
  return jsonb_build_object('ok',true,'yeni',true,'kupa',jsonb_build_object('id',k.id,'start',k.start_at,'players',to_jsonb(k.players)));
end $function$
;

CREATE OR REPLACE FUNCTION public.ult_art_teklif(p_wk text, p_n integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); a private.ult_art; on_ private.ult_art; bak int; eski uuid; nm text; ub uuid[]; th private.ult_ter_hesap;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  select * into a from private.ult_art x where x.team_id=t and x.wk=p_wk for update;
  if not found or now()<a.ac or now()>=a.kap then return jsonb_build_object('ok',false,'error','kapali'); end if;
  if a.pid=pl then return jsonb_build_object('ok',false,'error','kendi'); end if;
  if a.kim=pl then return jsonb_build_object('ok',false,'error','dusuk'); end if;
  select * into on_ from private.ult_art x where x.team_id=t and x.wk<p_wk order by x.wk desc limit 1;
  if on_.kim=pl and on_.kap<now() then return jsonb_build_object('ok',false,'error','ust'); end if;
  if p_n is null or p_n<greatest(400,coalesce(a.top+25,400)) or p_n>100000 then return jsonb_build_object('ok',false,'error','dusuk','art',private.ult_art_j(a)); end if;
  if private.ult_plus_acik(t) then
    th:=private.ult_ter_esitle(t,pl);
    bak:=th.bak-coalesce((select sum(x.top) from private.ult_art x where x.team_id=t and x.kim=pl and x.kap>now() and x.wk<>p_wk),0);
  else
    select case when s.data->'ter'->>'bak' ~ '^\d+$' then (s.data->'ter'->>'bak')::int end into bak from private.ult_state s where s.team_id=t and s.player_id=pl;
  end if;
  if coalesce(bak,0)<p_n then return jsonb_build_object('ok',false,'error','ter'); end if;
  eski:=a.kim;
  -- son 5 dakikadaki teklif süreyi uzatır ama en geç asıl bitişten 5 dakika sonra kesin kapanır
  update private.ult_art x set top=p_n, kim=pl, n=x.n+1,
      kap=least(greatest(x.kap, now()+interval '5 minutes'), x.ac+interval '24 hours 5 minutes')
    where x.team_id=t and x.wk=p_wk returning * into a;
  insert into private.ult_art_tk(team_id,wk,player_id,n) values(t,p_wk,pl,p_n);
  if eski is not null and eski<>pl then
    begin
      select coalesce(nullif(split_part(trim(name),' ',1),''),'Biri') into nm from public.players where id=pl;
      select array_agg(m.user_id) into ub from private.members m where m.team_id=t and m.status='onayli' and m.player_id=eski;
      if ub is not null then perform private.push_send(ub,'Teklifin geçildi',nm||' '||p_n||' Ter verdi · Ter''in sende kaldı',private.team_url(t,'#mac/ultimate'),'ult-art-'||p_wk); end if;
    exception when others then null; end;
  end if;
  return jsonb_build_object('ok',true,'art',private.ult_art_j(a));
end $function$
;

drop function if exists public.ult_bildirim_kutu();
drop function if exists private.ult_bildirim_hatirlat(timestamptz);
drop function if exists private.ult_bildir_eski(integer,text,uuid[],text,text,text,text);
drop function if exists private.ult_bildir(integer,uuid[],text,text,text,text,text,text,timestamptz,timestamptz);
drop function if exists private.ult_sabah(timestamptz);
drop function if exists private.ult_sessiz(timestamptz);
drop function if exists private.ult_yerel(timestamptz);
drop function if exists private.ult_bildirim_tur(text);
drop table if exists private.ult_bildirim_kuyruk;
drop table if exists private.ult_bildirim_log;
commit;
