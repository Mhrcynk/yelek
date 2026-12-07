-- Ultimate+ · 2. göçün geri alınması (migrations/ultplus/02_plus_20261207.sql).
-- Sırası: zamanlanmış iş, tetikleyiciler, yeni işlevler, yeni tablolar (Ter defteri, tesisler ve sponsor kayıtları SİLİNİR),
-- açık artırma teklif işlevi 1. göçten sonraki (canlıdaki) hâline döner. Var olan Ultimate tablolarının satırlarına dokunmaz.
-- Dikkat: Ultimate+ yayından sonra geri alınırsa defterdeki bakiye kaybolur; telefondaki bakiye (ult_state) olduğu gibi kalır.
do $cron$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    execute 'select cron.unschedule(jobid) from cron.job where jobname = ''yelek-ult-sponsor''';
  end if;
end $cron$;
drop trigger if exists ult_plus_ter on private.ult_events;
drop trigger if exists ult_plus_ter on private.ult_draft;
drop trigger if exists ult_plus_ter on private.ult_onur;
drop trigger if exists ult_plus_ter on private.ult_ozel;
-- açık artırma teklifi: canlıdaki (00 dökümündeki) metin
CREATE OR REPLACE FUNCTION public.ult_art_teklif(p_wk text, p_n integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); a private.ult_art; on_ private.ult_art; bak int; eski uuid; nm text; ub uuid[];
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  select * into a from private.ult_art x where x.team_id=t and x.wk=p_wk for update;
  if not found or now()<a.ac or now()>=a.kap then return jsonb_build_object('ok',false,'error','kapali'); end if;
  if a.pid=pl then return jsonb_build_object('ok',false,'error','kendi'); end if;
  if a.kim=pl then return jsonb_build_object('ok',false,'error','dusuk'); end if;
  select * into on_ from private.ult_art x where x.team_id=t and x.wk<p_wk order by x.wk desc limit 1;
  if on_.kim=pl and on_.kap<now() then return jsonb_build_object('ok',false,'error','ust'); end if;
  if p_n is null or p_n<greatest(400,coalesce(a.top+25,400)) or p_n>100000 then return jsonb_build_object('ok',false,'error','dusuk','art',private.ult_art_j(a)); end if;
  select case when s.data->'ter'->>'bak' ~ '^\d+$' then (s.data->'ter'->>'bak')::int end into bak from private.ult_state s where s.team_id=t and s.player_id=pl;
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
drop function if exists public.ult_ilk_adim();
drop function if exists public.ult_kampus_durum();
drop function if exists public.ult_sponsor_say();
drop function if exists public.ult_stadyum_ad(text,uuid);
drop function if exists public.ult_ter();
drop function if exists public.ult_ter_beyan(text,text);
drop function if exists public.ult_ter_paket(text);
drop function if exists public.ult_ter_sat(text,text,integer);
drop function if exists public.ult_tesis_oku(uuid);
drop function if exists public.ult_tesis_yukselt(text,integer);
drop function if exists private.ult_canli_karar(integer,uuid,timestamp with time zone,timestamp with time zone);
drop function if exists private.ult_ev_kazanan(private.ult_events);
drop function if exists private.ult_dst_karar(integer,uuid,integer);
drop function if exists private.ult_sezon_ust(integer,uuid,integer,timestamptz);
drop function if exists private.ult_ter_sezon_top(integer,uuid,integer);
drop function if exists private.ult_gercek_hafta(integer,uuid,date);
drop function if exists private.ult_hafta(timestamp with time zone);
drop function if exists private.ult_hafta_bas(date);
drop function if exists private.ult_plus_acik(integer);
drop function if exists private.ult_plus_draft();
drop function if exists private.ult_plus_ev();
drop function if exists private.ult_plus_kapi();
drop function if exists private.ult_plus_onur();
drop function if exists private.ult_plus_ozel();
drop function if exists private.ult_sezon(integer);
drop function if exists private.ult_sponsor_hazirla(integer,date);
drop function if exists private.ult_sponsor_hepsi();
drop function if exists private.ult_sponsor_hesap(integer,uuid,date);
drop function if exists private.ult_sponsor_maclar(integer,uuid,date);
drop function if exists private.ult_sponsor_odul(integer,uuid,date);
drop function if exists private.ult_sponsor_sec(integer,date);
drop function if exists private.ult_sponsor_tanim();
drop function if exists private.ult_stadyum_gelir(integer,uuid,timestamp with time zone);
drop function if exists private.ult_ter_ac(integer,uuid);
drop function if exists private.ult_ter_ayrilan(integer,uuid);
drop function if exists private.ult_ter_esitle(integer,uuid);
drop function if exists private.ult_ter_yaz(integer,uuid,text,text,text,integer,boolean,timestamp with time zone);
drop function if exists private.ult_tesis_fiyat(integer,uuid,text);
drop function if exists private.ult_tesis_sev(integer,uuid,text);
drop table if exists private.ult_plus;
drop table if exists private.ult_sponsor_durum;
drop table if exists private.ult_sponsor_hafta;
drop table if exists private.ult_ter;
drop table if exists private.ult_ter_hesap;
drop table if exists private.ult_tesis;
