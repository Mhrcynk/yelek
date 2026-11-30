-- Yelek Ultimate doğrulama. CANLIYA UYGULANMADI.
-- İstemci bu dosya uygulanmadan da çalışır: yeni alanlar yoksa eski davranış durur.
-- Uygulandıktan sonra da eski istemci bozulmaz; skor aralığı ve kulüp biçimi zaten gönderdiği şekildedir.
-- Lig haftası (private.ult_wk) değişmez. Gerekçe migrations/README.md içinde.

-- 1) Yedek tablolar API'ye açık kalmasın. private şema dışarı kapalı olsa da RLS ikinci kapıdır.
--    Politika yok: anon ve authenticated satır göremez. service_role RLS'i aşar.

do $$
declare t text;
begin
  foreach t in array array['ult_events_bak_20261126','ult_lig_bak_20261126','ult_state_bak_20261126','ult_state_bak_20261129']
  loop
    if to_regclass('private.'||t) is not null then
      execute format('alter table private.%I enable row level security', t);
      execute format('revoke all on table private.%I from public, anon, authenticated', t);
    end if;
  end loop;
end $$;

-- 2) Canlı maç tohumu. Sütun eklenir, eski satırlar boş kalır (eski maçın tekrarı değişmesin).
--    Yeni satır tohum alır ama ult_cm_j onu HENÜZ istemciye vermez. Vermek aşağıdaki yorumdadır.

alter table private.ult_cm add column if not exists tuz text;
alter table private.ult_cm alter column tuz set default encode(sha256((random()::text || clock_timestamp()::text)::bytea), 'hex');

-- TUZ: her telefon bu sürümü (D.tuz varsa tohuma ekleyen) açtıktan sonra private.ult_cm_j içindeki
-- jsonb_build_object listesine 'tuz', r.tuz ekle. Daha önce ekleme. Eski sürüm tuzu bilmez,
-- iki telefon farklı skor yazar; ilk yazan geçerli kalır.

-- 3) Davet günü TSİ. İstemci anahtara TSİ tarihini yazar. ±1 gün penceresi eski (UTC) anahtarı da kabul eder.
--    Kabul sayacı da TSİ gününe bakar; böylece 00:00–03:00 arasında "dolu" ile ekran ayrışmaz.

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
  -- skor istemciden gelir; makul aralık dışında olan yazılmaz (motor 17 civarı maç başı 7 gol)
  if p_payload ? 'ga' or p_payload ? 'gb' then
    if coalesce(p_payload->>'ga','') !~ '^\d+$' or coalesce(p_payload->>'gb','') !~ '^\d+$'
       or (p_payload->>'ga')::int>30 or (p_payload->>'gb')::int>30 then
      return jsonb_build_object('ok',false,'error','skor');
    end if;
  end if;
  if p_payload ? 'w' and coalesce(p_payload->>'w','')<>'' and p_payload->>'w' !~ '^[0-9a-fA-F-]{36}$' then
    return jsonb_build_object('ok',false,'error','bad');
  end if;
  if (p_kind='hz') <> (p_k like 'hz|%') or (p_kind='kp') <> (p_k like 'kp|%') then return jsonb_build_object('ok',false,'error','bad'); end if;
  if p_b is not null and not exists(select 1 from public.players p where p.id=p_b and p.team_id=t) then return jsonb_build_object('ok',false,'error','player'); end if;
  select * into ex from private.ult_events e where e.team_id=t and e.kind=p_kind and e.k=p_k;
  if found then return jsonb_build_object('ok',true,'dup',true,'ev',jsonb_build_object('id',ex.id,'a',ex.a,'b',ex.b,'k',ex.k,'p',ex.payload)); end if;
  select * into d from private.ult_davet where team_id=t and k=p_k;
  select * into cm from private.ult_cm x where x.team_id=t and x.kind=p_kind and x.k=p_k and x.t0 is not null;
  if cm.k is null and p_kind in ('lig','kp') and (select z.t0 from private.ult_cm_t0(t,p_kind,p_k) z) is not null then return jsonb_build_object('ok',false,'error','erken'); end if;
  if cm.k is not null then
    if cm.r2 is null or cm.ka is null or cm.kb is null then return jsonb_build_object('ok',false,'error','erken'); end if;
    p_payload:=(coalesce(p_payload,'{}'::jsonb)-'kr'-'ht')||jsonb_build_object('ka',cm.ka,'kb',cm.kb,'h',cm.a,'cm',1)
      ||private.ult_cm_krj(cm);
  end if;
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


CREATE OR REPLACE FUNCTION public.ult_save(p_data jsonb, p_pub jsonb, p_upd timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); cur timestamptz; nw timestamptz:=clock_timestamp(); ep int;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_data is null or jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>300000 or octet_length(coalesce(p_pub,'{}'::jsonb)::text)>20000 then return jsonb_build_object('ok',false,'error','size'); end if;
  ep:=private.ult_ep(t);
  -- geçiş: dönem 1'de eski (v4) sürüm dönem bilgisi göndermeden kaydedebilir
  if p_data->>'ep' is null and ep=1 and p_data->>'v'='4' then p_data:=p_data||jsonb_build_object('ep',1); end if;
  if coalesce(p_data->>'ep','')<>ep::text then return jsonb_build_object('ok',false,'error','surum','ep',ep); end if;
  -- kulüp verisi istemciden gelir; biçimi bozuksa yazılmaz. Bilinmeyen alanlar durur (eski sürüm bozulmasın).
  if p_data ? 'kadro' and (jsonb_typeof(p_data->'kadro')<>'array' or jsonb_array_length(p_data->'kadro')>7) then return jsonb_build_object('ok',false,'error','kadro'); end if;
  if p_data ? 'kadro' and exists (select 1 from jsonb_array_elements(p_data->'kadro') e where jsonb_typeof(e) not in ('string','null')) then return jsonb_build_object('ok',false,'error','kadro'); end if;
  if p_data ? 'kulup' and (jsonb_typeof(p_data->'kulup')<>'array' or jsonb_array_length(p_data->'kulup')>500) then return jsonb_build_object('ok',false,'error','kulup'); end if;
  if p_data ? 'sans' and (jsonb_typeof(p_data->'sans')<>'number' or (p_data->>'sans')::numeric<0 or (p_data->>'sans')::numeric>500) then return jsonb_build_object('ok',false,'error','sans'); end if;
  if p_data ? 'mkPk' and (jsonb_typeof(p_data->'mkPk')<>'array' or jsonb_array_length(p_data->'mkPk')>400) then return jsonb_build_object('ok',false,'error','odul'); end if;
  if p_pub ? 'kadro' and (jsonb_typeof(p_pub->'kadro')<>'array' or jsonb_array_length(p_pub->'kadro')>7) then return jsonb_build_object('ok',false,'error','pub'); end if;
  if p_pub ? 't' and coalesce(p_pub->>'t','') not in ('dengeli','hucum','savunma','kontra','pres') then return jsonb_build_object('ok',false,'error','pub'); end if;
  if p_pub ? 'f' and length(coalesce(p_pub->>'f',''))>24 then return jsonb_build_object('ok',false,'error','pub'); end if;
  if p_pub ? 'ev' and (jsonb_typeof(p_pub->'ev')<>'array' or jsonb_array_length(p_pub->'ev')>8) then return jsonb_build_object('ok',false,'error','pub'); end if;
  if p_pub ? 'ev' and exists (select 1 from jsonb_array_elements(p_pub->'ev') e where jsonb_typeof(e)='object' and e ? 'r' and ((e->>'r') !~ '^\d+(\.\d+)?$' or (e->>'r')::numeric<0 or (e->>'r')::numeric>99)) then return jsonb_build_object('ok',false,'error','reyting'); end if;
  select updated_at into cur from private.ult_state where team_id=t and player_id=pl for update;
  if cur is not null and p_upd is not null and cur>p_upd then
    return jsonb_build_object('ok',false,'error','conflict','me',(select data from private.ult_state where team_id=t and player_id=pl),'upd',cur);
  end if;
  insert into private.ult_state(team_id,player_id,data,pub,updated_at) values(t,pl,p_data,coalesce(p_pub,'{}'::jsonb),nw)
    on conflict(team_id,player_id) do update set data=excluded.data,pub=excluded.pub,updated_at=excluded.updated_at;
  return jsonb_build_object('ok',true,'upd',nw);
end $function$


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
    if gun<(now() at time zone 'Europe/Istanbul')::date-1 or gun>(now() at time zone 'Europe/Istanbul')::date+1 then return jsonb_build_object('ok',false,'error','gun'); end if;
  else
    select * into h from private.ult_k_hafta(t,p_k);
    if h.w is null or h.w<>h.cw then return jsonb_build_object('ok',false,'error','hafta'); end if;
  end if;
  if exists(select 1 from private.ult_events e where e.team_id=t and e.kind=(case when ch then 'ch' else 'lig' end) and e.k=p_k) then return jsonb_build_object('ok',false,'error','oynandi'); end if;
  select * into d from private.ult_davet where team_id=t and k=p_k;
  if found then return jsonb_build_object('ok',true,'dup',true,'dv',to_jsonb(d)); end if;
  if ch and ayak='' and private.ult_ch_bugun(t,pl,gun)>=3 then return jsonb_build_object('ok',false,'error','limit'); end if;
  -- rakibin bugünkü kabul hakkı dolduysa ona yeni meydan okuma gönderilemez
  if ch and ayak='' and private.ult_ch_kabul(t,p_b,(now() at time zone 'Europe/Istanbul')::date)>=3 then return jsonb_build_object('ok',false,'error','dolu'); end if;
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


CREATE OR REPLACE FUNCTION private.ult_ch_kabul(t integer, pl uuid, gun date)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select count(*)::int from private.ult_davet x where x.team_id=t and x.b=pl and x.accepted_at is not null and split_part(x.k,'|',5)='' and x.k like 'ch|%' and (x.accepted_at at time zone 'Europe/Istanbul')::date=gun
$function$
