-- Bakım 1 · 05_bakim_y21_20261208.sql'in geri alınışı.
-- 05'in değiştirdiği işlevler 04 sonrasındaki hâline döner; 05'in eklediği işlevler, tablolar ve zamanlanmış iş kalkar.
-- Not: geri alınınca beklemedeki haftanın takımı / Rövanş beyanları (ult_ter_bekle) silinir; yazılmış Ter satırları kalır.
begin;
CREATE OR REPLACE FUNCTION private.ult_plus_ev()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t integer:=new.team_id; w uuid; l uuid; p uuid; baz text; kid text; kr integer; x private.ult_events;
begin
  if not private.ult_plus_acik(t) or new.kind not in ('ch','lig','kp') or new.b is null then return null; end if;
  begin
    w:=private.ult_ev_kazanan(new);
    if new.kind in ('ch','lig') then
      -- kilit sırası sabit (kimlik sırasıyla): eşzamanlı iki kayıt birbirini beklemez
      foreach p in array (select array_agg(z order by z) from unnest(array[new.a,new.b]) z) loop
        if not exists(select 1 from private.ult_events e where e.team_id=t and e.kind in ('ch','lig') and e.id<new.id and (e.a=p or e.b=p)
                        and e.created_at>=private.ult_hafta_bas(private.ult_hafta(new.created_at))) then
          perform private.ult_stadyum_gelir(t,p,new.created_at);
        end if;
        perform private.ult_ter_yaz(t,p,'sm|'||new.id,'sanal',case when new.kind='lig' then 'Lig maçı' else 'Meydan maçı' end,15,true,new.created_at);
      end loop;
      if w is not null then
        perform private.ult_ter_yaz(t,w,'gal|'||new.id,'galibiyet','Galibiyet',15,false,new.created_at);
        if new.kind='lig' then perform private.ult_ter_yaz(t,w,'lg|'||new.id,'lig','Lig galibiyeti',20,false,new.created_at); end if;
        if new.kind='ch' and split_part(new.k,'|',5) in ('2','3') then
          baz:=split_part(new.k,'|',1)||'|'||split_part(new.k,'|',2)||'|'||split_part(new.k,'|',3)||'|'||split_part(new.k,'|',4);
          if (select count(*) from private.ult_events e where e.team_id=t and e.kind='ch' and e.k in (baz,baz||'|2',baz||'|3') and private.ult_ev_kazanan(e)=w)=2 then
            perform private.ult_ter_yaz(t,w,'seri|'||baz,'seri','Meydan serisi',30,false,new.created_at);
          end if;
        end if;
      end if;
    else -- kupa
      foreach p in array (select array_agg(z order by z) from unnest(array[new.a,new.b]) z) loop
        perform private.ult_ter_yaz(t,p,'kpm|'||new.id,'kupa','Kupa maçı',30,false,new.created_at);
      end loop;
      kid:=split_part(new.k,'|',2); kr:=case when split_part(new.k,'|',3)~'^\d$' then split_part(new.k,'|',3)::int end;
      if kr=4 and w is not null then
        l:=case when w=new.a then new.b else new.a end;
        perform private.ult_ter_yaz(t,w,'kps|'||kid,'kupa','Kupa şampiyonu',300,false,new.created_at);
        perform private.ult_ter_yaz(t,l,'kpf|'||kid,'kupa','Kupa finalisti',150,false,new.created_at);
        for x in select * from private.ult_events e where e.team_id=t and e.kind='kp' and split_part(e.k,'|',2)=kid and split_part(e.k,'|',3)='3' loop
          p:=private.ult_ev_kazanan(x);
          if p is not null then
            perform private.ult_ter_yaz(t,case when p=x.a then x.b else x.a end,'kpy|'||kid,'kupa','Kupa yarı finali',100,false,new.created_at);
          end if;
        end loop;
      end if;
    end if;
  exception when others then raise warning 'ult_plus_ev: %', sqlerrm; end;
  return null;
end $function$
;

CREATE OR REPLACE FUNCTION private.ult_ter_ac(t integer, pl uuid)
 RETURNS private.ult_ter_hesap
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare h private.ult_ter_hesap; d jsonb; kay integer; sz integer:=private.ult_sezon(t); eski boolean; alt boolean; b integer; sinir integer; sp integer:=0; sp0 integer:=0; ust integer;
begin
  select * into h from private.ult_ter_hesap x where x.team_id=t and x.player_id=pl for update;
  if not found then
    select s.data into d from private.ult_state s where s.team_id=t and s.player_id=pl;
    kay:=case when jsonb_typeof(d->'ter'->'bak')='number' then least(1000000000,greatest(-1000000000,floor((d->'ter'->>'bak')::numeric)))::int else 0 end;
    eski:=coalesce(d->'sy'->>'sz','')<>'' and d->'sy'->>'sz'<>sz::text;
    b:=greatest(0,kay);
    if eski then b:=least(1000,greatest(400,b)); end if;
    sinir:=coalesce((select u.ter_acilis_sinir from private.ult_plus u where u.team_id=t),2500);
    -- Seviye Yolu puanı (app.js ultSy): kayıttaki sezon puanı + bu sezon çıkılan gerçek maçlar × 150 + bu sezonun tavan dışı Ter'i.
    -- Kayıt eski sezondaysa sıfırdan başlar.
    if not eski and coalesce(d->'sy'->>'sz','')<>'' then
      sp:=greatest(0,coalesce(case when jsonb_typeof(d->'sy'->'xp')='number' then floor((d->'sy'->>'xp')::numeric) end,0)
              +coalesce(case when jsonb_typeof(d->'ter'->'dis')='number' then floor((d->'ter'->>'dis')::numeric) end,0))::int
          +150*(select count(*) from public.matches m where m.team_id=t and m.state='bitti' and coalesce(m.kind,'')<>'dis' and not coalesce(m.archived,false)
                 and m.season=sz and coalesce(m.finished_at,'-infinity'::timestamptz)<now()
                 and (coalesce(m.team_a,'[]'::jsonb) ? pl::text or coalesce(m.team_b,'[]'::jsonb) ? pl::text))::int;
      -- sunucunun kendi kayıtlarından hesaplayabildiği en yüksek puan: üstü kesilir
      sp0:=sp; ust:=private.ult_sezon_ust(t,pl,sz,now()); sp:=least(sp,ust);
    end if;
    insert into private.ult_ter_hesap(team_id,player_id,acilis,sezon,bak)
      values(t,pl,jsonb_build_object('ter',least(b,sinir),'kayittaki',kay,'sezon_kurali',eski,'sinir',sinir,'kesilen',greatest(0,b-sinir),'seviye_puan',sp,'seviye_sezon',sz,'seviye_kayittaki',sp0,'seviye_ust',ust,'seviye_kesilen',sp0-sp),sz,least(b,sinir))
      on conflict do nothing;
    if found then
      insert into private.ult_ter(team_id,player_id,k,tur,ad,n,istenen,tavan,hafta,sezon)
        values(t,pl,'acilis','acilis','Ter yeni sisteme taşındı',least(b,sinir),kay,false,private.ult_hafta(),sz);
    end if;
    select * into h from private.ult_ter_hesap x where x.team_id=t and x.player_id=pl for update;
  end if;
  if sz>h.sezon then
    alt:=private.ult_dst_karar(t,pl,h.sezon);
    b:=least(1000,greatest(400,h.bak));
    insert into private.ult_ter(team_id,player_id,k,tur,ad,n,istenen,tavan,hafta,sezon)
      values(t,pl,'sz|'||sz,'sezon','Sezon sonu · bakiye 400–1.000 aralığına',b-h.bak,b-h.bak,false,private.ult_hafta(),sz) on conflict do nothing;
    update private.ult_ter_hesap x set bak=b, sezon=sz, dst=alt, dst_bit=case when alt then now()+interval '14 days' end, updated_at=now()
      where x.team_id=t and x.player_id=pl returning * into h;
  end if;
  return h;
end $function$
;

CREATE OR REPLACE FUNCTION private.ult_ter_esitle(t integer, pl uuid)
 RETURNS private.ult_ter_hesap
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare h private.ult_ter_hesap; m record; a record;
begin
  h:=private.ult_ter_ac(t,pl);
  for m in select x.id, coalesce(x.date,(x.finished_at at time zone 'Europe/Istanbul')::date) d, x.motm from public.matches x
           where x.team_id=t and x.state='bitti' and coalesce(x.kind,'')<>'dis' and not coalesce(x.archived,false)
             and x.finished_at>=h.acilis_at and (coalesce(x.team_a,'[]'::jsonb) ? pl::text or coalesce(x.team_b,'[]'::jsonb) ? pl::text)
           order by x.finished_at loop
    perform private.ult_ter_yaz(t,pl,'gm|'||m.id,'gm','Gerçek maç · '||to_char(m.d,'DD.MM'),150,true,private.ult_hafta_bas(m.d)+interval '12 hours');
    if m.motm=pl then perform private.ult_ter_yaz(t,pl,'motm|'||m.id,'motm','Maçın adamı · '||to_char(m.d,'DD.MM'),50,false,private.ult_hafta_bas(m.d)+interval '12 hours'); end if;
  end loop;
  for a in select x.wk, x.top from private.ult_art x where x.team_id=t and x.kim=pl and x.top is not null and x.kap<=now() and x.kap>=h.acilis_at loop
    perform private.ult_ter_yaz(t,pl,'art|'||a.wk,'artirma','Açık artırmayı kazandın',-a.top,false);
  end loop;
  select * into h from private.ult_ter_hesap x where x.team_id=t and x.player_id=pl for update;
  return h;
end $function$
;

CREATE OR REPLACE FUNCTION private.ult_ter_yaz(t integer, pl uuid, p_k text, p_tur text, p_ad text, p_n integer, p_tavan boolean, p_at timestamp with time zone DEFAULT now())
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare h private.ult_ter_hesap; ex private.ult_ter; hf date:=private.ult_hafta(coalesce(p_at,now())); say integer; ayr integer:=0; n integer:=p_n; ek integer;
begin
  h:=private.ult_ter_ac(t,pl);
  select * into ex from private.ult_ter x where x.team_id=t and x.player_id=pl and x.k=p_k;
  if found then return ex.n; end if;
  if p_tavan and p_tur<>'gm' and p_n>0 then
    select coalesce(sum(x.n),0) into say from private.ult_ter x where x.team_id=t and x.player_id=pl and x.tavan and x.hafta=hf;
    if not exists(select 1 from private.ult_ter x where x.team_id=t and x.player_id=pl and x.tur='gm' and x.hafta=hf)
       and private.ult_gercek_hafta(t,pl,hf) then ayr:=150; end if;
    n:=least(p_n,greatest(0,400-say-ayr));
  end if;
  insert into private.ult_ter(team_id,player_id,k,tur,ad,n,istenen,tavan,hafta,sezon)
    values(t,pl,p_k,p_tur,p_ad,n,p_n,p_tavan,hf,h.sezon) on conflict do nothing;
  if not found then return (select x.n from private.ult_ter x where x.team_id=t and x.player_id=pl and x.k=p_k); end if;
  update private.ult_ter_hesap x set bak=x.bak+n, updated_at=now() where x.team_id=t and x.player_id=pl;
  -- Yeni Sezon Desteği: yazılan kazancın +%50'si, tavan dışı (bugünkü gibi gerçek maçın 150'sine ve kart satışına uygulanmaz)
  if n>0 and h.dst and now()<h.dst_bit and p_tur not in ('gm','satis','acilis','sezon','destek') then
    ek:=round(n*0.5);
    insert into private.ult_ter(team_id,player_id,k,tur,ad,n,istenen,tavan,hafta,sezon)
      values(t,pl,'dst|'||p_k,'destek','Yeni Sezon Desteği · '||p_ad,ek,ek,false,hf,h.sezon) on conflict do nothing;
    if found then update private.ult_ter_hesap x set bak=x.bak+ek, updated_at=now() where x.team_id=t and x.player_id=pl; end if;
  end if;
  return n;
end $function$
;

CREATE OR REPLACE FUNCTION public.ult_cm_gir(p_kind text, p_k text, p_ka jsonb, p_kb jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); z record; r private.ult_cm; n timestamptz:=now();
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_kind not in ('lig','kp','ch','sk','hz') or p_k is null or length(p_k)>140 or octet_length(coalesce(p_ka,'{}'::jsonb)::text)>3000 or octet_length(coalesce(p_kb,'{}'::jsonb)::text)>3000 then return jsonb_build_object('ok',false,'error','bad'); end if;
  if exists(select 1 from private.ult_events e where e.team_id=t and e.kind=p_kind and e.k=p_k) or (p_kind='sk' and exists(select 1 from private.ult_ozel o where o.team_id=t and o.k=p_k)) then return jsonb_build_object('ok',false,'error','oynandi'); end if;
  if p_kind in ('lig','kp') then
    select * into z from private.ult_cm_t0(t,p_kind,p_k);
    if z.t0 is null then return jsonb_build_object('ok',false,'error','saatsiz'); end if;
    if z.a is null or n<z.t0-interval '10 minutes' then return jsonb_build_object('ok',false,'error','erken','t0',z.t0); end if;
    insert into private.ult_cm(team_id,kind,k,a,b,t0) values(t,p_kind,p_k,z.a,z.b,z.t0) on conflict do nothing;
  end if;
  select * into r from private.ult_cm where team_id=t and kind=p_kind and k=p_k for update;
  if not found or r.t0 is null then return jsonb_build_object('ok',false,'error','yok'); end if;
  if p_kind='sk' and n<r.t0-interval '10 minutes' then return jsonb_build_object('ok',false,'error','erken','t0',r.t0); end if;
  if p_kind not in ('ch','hz') then
  if p_ka is not null and ((pl=r.a and (r.ka is null or n<r.t0)) or (pl<>r.a and r.ka is null and n>=r.t0)) then r.ka:=p_ka; end if;
  if p_kb is not null and ((pl=r.b and (r.kb is null or n<r.t0)) or (pl<>r.b and r.kb is null and n>=r.t0)) then r.kb:=p_kb; end if;
  end if;
  if pl=r.a then r.ja:=coalesce(r.ja,n); r.sa:=n; elsif pl=r.b then r.jb:=coalesce(r.jb,n); r.sb:=n; end if;
  update private.ult_cm set ka=r.ka,kb=r.kb,ja=r.ja,jb=r.jb,sa=r.sa,sb=r.sb where team_id=t and kind=p_kind and k=p_k;
  r:=private.ult_cm_coz(t,p_kind,p_k);
  return private.ult_cm_j(r,pl,true);
end $function$
;

CREATE OR REPLACE FUNCTION public.ult_cm_sk(p_k text, p_a uuid, p_b uuid, p_t0 timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); c private.ult_cfg; z timestamp; r private.ult_cm;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_k is null or p_k !~ '^sk\|[0-9]{1,4}$' or p_a is null or p_b is null or p_a=p_b or p_t0 is null then return jsonb_build_object('ok',false,'error','bad'); end if;
  select * into c from private.ult_cfg where team_id=t;
  if not found or c.lig_d is null then return jsonb_build_object('ok',false,'error','saatsiz'); end if;
  if exists(select 1 from private.ult_ozel o where o.team_id=t and o.k=p_k) then return jsonb_build_object('ok',false,'error','oynandi'); end if;
  if (select count(*) from public.players p where p.team_id=t and p.id in (p_a,p_b))<>2 then return jsonb_build_object('ok',false,'error','bad'); end if;
  z:=(p_t0+interval '15 minutes') at time zone 'Europe/Istanbul';
  if extract(isodow from z)::int-1<>c.lig_d or extract(hour from z)::int*60+extract(minute from z)::int<>c.lig_m or extract(second from z)<>0
     or p_t0<now()-interval '14 days' or p_t0>now()+interval '14 days' then return jsonb_build_object('ok',false,'error','bad'); end if;
  insert into private.ult_cm(team_id,kind,k,a,b,t0) values(t,'sk',p_k,p_a,p_b,p_t0)
    on conflict(team_id,kind,k) do update set t0=excluded.t0,a=excluded.a,b=excluded.b
    where private.ult_cm.ja is null and private.ult_cm.jb is null and private.ult_cm.ka is null and private.ult_cm.kb is null and private.ult_cm.r1 is null and private.ult_cm.t0>now();
  select * into r from private.ult_cm where team_id=t and kind='sk' and k=p_k;
  return private.ult_cm_j(r,pl,false);
end $function$
;

CREATE OR REPLACE FUNCTION public.ult_duyur(p_pid uuid, p_lv text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); nm text; kim text; ub uuid[];
begin
  if auth.uid() is null or pl is null or not private.is_member() or p_lv<>'ikon' then return jsonb_build_object('ok',false); end if;
  if (select count(*) from private.ult_duyuru where team_id=t and player_id=pl and at>now()-interval '24 hours')>=2 then return jsonb_build_object('ok',false,'error','limit'); end if;
  if not exists(select 1 from public.players where id=p_pid and team_id=t) then return jsonb_build_object('ok',false); end if;
  insert into private.ult_duyuru(team_id,player_id) values(t,pl);
  select coalesce(nullif(split_part(trim(name),' ',1),''),'Biri') into nm from public.players where id=pl;
  select trim(name) into kim from public.players where id=p_pid;
  select array_agg(m.user_id) into ub from private.members m where m.team_id=t and m.status='onayli' and m.player_id=any(private.ult_aktif(t)) and m.player_id<>pl;
  begin
    if ub is not null then perform private.push_send(ub,'İkon kart açıldı!',nm||' paketten '||kim||' İkon kartını çıkardı ✨',private.team_url(t,'#mac/ultimate'),'ult-ikon-'||pl::text||'-'||extract(epoch from now())::bigint); end if;
  exception when others then null; end;
  return jsonb_build_object('ok',true);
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

CREATE OR REPLACE FUNCTION public.ult_ozel_yaz(p_k text, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); r private.ult_ozel; cm private.ult_cm;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_k is null or length(p_k)>60 or p_k !~ '^(rv\|[0-9a-f-]{36}|sk\|[0-9]{1,4})$' or p_payload is null or jsonb_typeof(p_payload)<>'object' or octet_length(p_payload::text)>7000
     or coalesce(p_payload->>'ga','') !~ '^\d{1,2}$' or coalesce(p_payload->>'gb','') !~ '^\d{1,2}$' then return jsonb_build_object('ok',false,'error','bad'); end if;
  if coalesce(case when p_payload->>'v' ~ '^\d+$' then (p_payload->>'v')::int end,1)<2 then return jsonb_build_object('ok',false,'error','guncelle'); end if;
  if p_k like 'rv|%' and not exists(select 1 from public.matches m where m.id=split_part(p_k,'|',2)::uuid and m.team_id=t and m.finished_at is not null) then return jsonb_build_object('ok',false,'error','mac'); end if;
  if p_k like 'sk|%' and (coalesce(p_payload->>'h','')='' or coalesce(p_payload->>'w','')='' or coalesce(p_payload->>'aw','')=''
     or not exists(select 1 from public.players p where p.team_id=t and p.id::text=p_payload->>'h')
     or not exists(select 1 from public.players p where p.team_id=t and p.id::text=p_payload->>'aw')
     or p_payload->>'w' not in (p_payload->>'h',p_payload->>'aw')) then return jsonb_build_object('ok',false,'error','bad'); end if;
  if p_k like 'sk|%' and not exists(select 1 from private.ult_ozel o where o.team_id=t and o.k=p_k) then
    select * into cm from private.ult_cm x where x.team_id=t and x.kind='sk' and x.k=p_k;
    if cm.k is null and exists(select 1 from private.ult_cfg c where c.team_id=t and c.lig_d is not null) then return jsonb_build_object('ok',false,'error','erken'); end if;
    if cm.k is not null then
      if cm.r2 is null or cm.ka is null or cm.kb is null or (coalesce(cm.mv,0)>=20 and cm.sonuc is null) then return jsonb_build_object('ok',false,'error','erken'); end if;
      if p_payload->>'w' not in (cm.a::text,cm.b::text) then return jsonb_build_object('ok',false,'error','bad'); end if;
      p_payload:=(p_payload-'kr'-'oto')||jsonb_build_object('ka',cm.ka,'kb',cm.kb,'h',cm.a,'aw',cm.b,'cm',1)
        ||private.ult_cm_krj(cm);
    end if;
  end if;
  insert into private.ult_ozel(team_id,k,payload,created_by) values(t,p_k,p_payload,pl) on conflict do nothing;
  select * into r from private.ult_ozel where team_id=t and k=p_k;
  return jsonb_build_object('ok',true,'k',r.k,'p',r.payload,'at',r.created_at);
end $function$
;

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
  select updated_at into cur from private.ult_state where team_id=t and player_id=pl for update;
  if cur is not null and p_upd is not null and cur>p_upd then
    return jsonb_build_object('ok',false,'error','conflict','me',(select data from private.ult_state where team_id=t and player_id=pl),'upd',cur);
  end if;
  insert into private.ult_state(team_id,player_id,data,pub,updated_at) values(t,pl,p_data,coalesce(p_pub,'{}'::jsonb),nw)
    on conflict(team_id,player_id) do update set data=excluded.data,pub=excluded.pub,updated_at=excluded.updated_at;
  return jsonb_build_object('ok',true,'upd',nw);
end $function$
;

CREATE OR REPLACE FUNCTION public.ult_ter_beyan(p_tur text, p_k text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare g record; h private.ult_ter_hesap; n integer; kk text; ad text;
begin
  select * into g from private.ult_plus_kapi();
  if g.hata is not null then return jsonb_build_object('ok',false,'error',g.hata); end if;
  -- Bakım 1 · D-1 (B-A-1): "tekrar" beyanı kapalı; kalıcı çözümde tekrar Ter'ini paketi açan sunucu yazar
  if p_tur='tekrar' then return jsonb_build_object('ok',false,'error','durdu'); end if;
  n:=case p_tur when 'tw' then 30 when 'rv' then 20 when 'tekrar' then 30 when 'gorev' then 15 when 'gorevh' then 40 end;
  if n is null or p_k is null or length(p_k)>80 or p_k ~ '[[:cntrl:]]' then return jsonb_build_object('ok',false,'error','bad'); end if;
  h:=private.ult_ter_esitle(g.t,g.pl);
  if p_tur in ('tw','rv') then
    if p_k !~ '^[0-9a-f-]{36}$' or not exists(select 1 from public.matches m where m.id=p_k::uuid and m.team_id=g.t and m.state='bitti'
         and m.finished_at>=h.acilis_at and (coalesce(m.team_a,'[]'::jsonb) ? g.pl::text or coalesce(m.team_b,'[]'::jsonb) ? g.pl::text)) then
      return jsonb_build_object('ok',false,'error','mac'); end if;
    if p_tur='rv' and not exists(select 1 from private.ult_ozel o where o.team_id=g.t and o.k='rv|'||p_k) then return jsonb_build_object('ok',false,'error','mac'); end if;
  end if;
  -- AÇ-a: açılış haftasında sponsor yok, bugünkü haftalık görevler sürer (görev 15, hepsi 40; tavan dışı, telefondaki gibi).
  -- Yalnız sponsor hedefi seçilmemiş haftada; haftada en çok 6 görev ve 1 "hepsi". Anahtar sunucuda haftayla kurulur.
  if p_tur in ('gorev','gorevh') then
    if exists(select 1 from private.ult_sponsor_hafta x where x.team_id=g.t and x.hafta=private.ult_hafta()) then
      return jsonb_build_object('ok',false,'error','hafta'); end if;
    if p_tur='gorev' and (select count(*) from private.ult_ter x where x.team_id=g.t and x.player_id=g.pl and x.tur='beyan' and x.k like 'gorev|'||private.ult_hafta()||'|%')>=6 then
      return jsonb_build_object('ok',false,'error','hafta'); end if;
    p_k:=private.ult_hafta()||case when p_tur='gorev' then '|'||p_k else '' end;
  end if;
  kk:=p_tur||'|'||p_k;
  if exists(select 1 from private.ult_ter x where x.team_id=g.t and x.player_id=g.pl and x.k=kk) then return jsonb_build_object('ok',false,'error','dup'); end if;
  ad:=case p_tur when 'tw' then 'Haftanın takımı' when 'rv' then 'Rövanş' when 'gorev' then 'Görev' when 'gorevh' then 'Bütün görevler' else 'Tekrar kart' end;
  perform private.ult_ter_yaz(g.t,g.pl,kk,'beyan',ad,n,false);
  select * into h from private.ult_ter_hesap x where x.team_id=g.t and x.player_id=g.pl;
  return jsonb_build_object('ok',true,'ter',n,'bak',h.bak);
end $function$
;

CREATE OR REPLACE FUNCTION public.ult_ter_sat(p_kart text, p_tur text, p_r integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare g record; h private.ult_ter_hesap; d jsonb; kp uuid; kt text; ter integer;
begin
  select * into g from private.ult_plus_kapi();
  if g.hata is not null then return jsonb_build_object('ok',false,'error',g.hata); end if;
  if p_kart is null or length(p_kart)>120 or p_kart !~ '^[a-z]{2,12}-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-'
     or p_r is null or p_r<40 or p_r>99 then return jsonb_build_object('ok',false,'error','bad'); end if;
  kt:=split_part(p_kart,'-',1); kp:=substring(p_kart from length(kt)+2 for 36)::uuid;
  if p_tur is distinct from kt then return jsonb_build_object('ok',false,'error','bad'); end if;
  select s.data into d from private.ult_state s where s.team_id=g.t and s.player_id=g.pl;
  if kp=g.pl or jsonb_typeof(d->'kulup')<>'array' or not (d->'kulup' ? p_kart)
     or (jsonb_typeof(d->'kadro')='array' and d->'kadro' ? p_kart) or (jsonb_typeof(d->'yd')='array' and d->'yd' ? p_kart) then
    return jsonb_build_object('ok',false,'error','kart'); end if;
  h:=private.ult_ter_esitle(g.t,g.pl);
  if exists(select 1 from private.ult_ter x where x.team_id=g.t and x.player_id=g.pl and x.k='sat|'||p_kart) then return jsonb_build_object('ok',false,'error','dup'); end if;
  ter:=round(round((100+greatest(0,p_r-65)*15)*(case kt when 'temel' then 1 when 'yildiz' then 3 else 1.5 end)/5.0)*5/2.0)::int;
  perform private.ult_ter_yaz(g.t,g.pl,'sat|'||p_kart,'satis','Kart satışı',ter,false);
  select * into h from private.ult_ter_hesap x where x.team_id=g.t and x.player_id=g.pl;
  return jsonb_build_object('ok',true,'kart',p_kart,'ter',ter,'bak',h.bak);
end $function$
;

do $$ begin
  if exists (select 1 from pg_extension where extname='pg_cron') then
    execute 'select cron.unschedule(jobid) from cron.job where jobname=''yelek-ult-destek''';
  end if;
end $$;
drop function if exists public.ult_destek_oku();
drop function if exists private.ult_destek_hepsi();
drop function if exists private.ult_destek_hesap(integer,date);
drop function if exists private.ult_yz_duzelt(integer,jsonb);
drop function if exists private.ult_beyan_bekleyen(integer,uuid);
drop function if exists private.ult_beyan_karar(integer,uuid,text,uuid);
drop function if exists private.ult_totw(integer,uuid);
drop function if exists private.ult_ch_oto_davetli(integer,text);
drop function if exists private.ult_sezon_tasinan(integer,uuid,integer);
drop function if exists private.ult_motor_v();
drop table if exists private.ult_destek;
drop table if exists private.ult_tavan;
drop table if exists private.ult_ter_bekle;
commit;
