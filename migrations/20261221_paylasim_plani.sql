-- Paylaşım planı bildirimi (21 Aralık 2026, Mihraç onayı)
-- 1. Plan saatleri uygulamadan yazılır (public.pv_plan_yaz): paylaşım ekibinden biri uygulamayı açınca sıradaki dört günün satırları
--    (anahtar, ad, maç, saat, koşul) private.pv_plan'a gider. Koşul: '' hazır, 'kadro' kadrolar kurulunca, 'skor' skor girilince, 'sonuc' oylama bitip saha verisi girilince.
-- 2. Her 5 dakikada private.pv_bildir(): saati gelmiş, koşulu tutan, henüz paylaşılmamış satır için ekibe bildirim ('paylas-' etiketi, tür 'paylasim').
--    Saatten sonra 20 saat içinde koşul tutmazsa bildirim gitmez. Sessiz saatteki kişiye sabah 08.00'e ertelenir (push_kuyruga), diğerlerine hemen.
-- 3. Ortak Paylaşıldı işareti: private.pv_ok + public.pv_ok_list / public.pv_ok_set (üye olan herkes).
-- 4. Ekip: private.pv_ekip (takım, oyuncu). Başlangıç: Mihraç Yanık, Yafes Yanık, Emin Musa Köysu. pv_ok_list ekibi de döner.
--    (settings'e sütun eklenmedi: settings sütun bazında yetkili, uygulama select=* ile okuyor, yeni sütun okumayı bozardı)
-- 5. push_cat / push_baslik: 'paylas-' → 'paylasim' / '📣 Paylaşım'. push_prefs_set: 'paylasim' kapatılabilir.
-- Geri alma: 20261221_paylasim_plani_geri.sql


create table if not exists private.pv_plan(
  team_id int not null,
  anah text not null,
  k text not null,
  ad text not null,
  mid uuid,
  ts timestamptz not null,
  kos text not null default '',
  metin text,
  sent_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key(team_id,anah));
create table if not exists private.pv_ok(
  team_id int not null,
  anah text not null,
  pid uuid,
  at timestamptz not null default now(),
  primary key(team_id,anah));
create table if not exists private.pv_ekip(
  team_id int not null,
  player_id uuid not null,
  primary key(team_id,player_id));
insert into private.pv_ekip(team_id,player_id) values
  (1,'ff3134ea-70ec-42bc-ba83-590365014168'),(1,'8b6bf07f-977b-48cc-b9dd-502624f6ac4f'),(1,'3e705ffe-3767-4fb9-b4d1-8fc8295bc79e')
  on conflict do nothing;
alter table private.pv_ekip enable row level security;
alter table private.pv_plan enable row level security;
alter table private.pv_ok enable row level security;
revoke all on private.pv_plan, private.pv_ok, private.pv_ekip from public, anon, authenticated;

create or replace function public.pv_plan_yaz(p_rows jsonb)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare t int:=private.cur_team(); r jsonb; A text[]:='{}';
begin
  if not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if jsonb_typeof(p_rows)<>'array' or jsonb_array_length(p_rows)>40 then return jsonb_build_object('ok',false,'error','value'); end if;
  for r in select * from jsonb_array_elements(p_rows) loop
    if coalesce(r->>'a','')='' or length(r->>'a')>120 or coalesce(r->>'k','')!~'^[a-zA-Z]{1,12}$' or (r->>'ts') is null then continue; end if;
    A:=A||(r->>'a');
    insert into private.pv_plan(team_id,anah,k,ad,mid,ts,kos,metin,updated_at)
    values(t,r->>'a',r->>'k',left(coalesce(r->>'ad',r->>'k'),60),
      case when coalesce(r->>'mid','')~'^[0-9a-f-]{36}$' then (r->>'mid')::uuid end,(r->>'ts')::timestamptz,
      case when r->>'kos' in ('kadro','skor','sonuc') then r->>'kos' else '' end,left(r->>'metin',80),now())
    on conflict(team_id,anah) do update set ad=excluded.ad,mid=excluded.mid,kos=excluded.kos,metin=excluded.metin,updated_at=now(),
      -- saat değiştiyse (maç ertelendi) bildirim yeniden gidebilir
      sent_at=case when private.pv_plan.ts<>excluded.ts then null else private.pv_plan.sent_at end, ts=excluded.ts;
  end loop;
  -- planda artık olmayan, gelecekteki ve gönderilmemiş satırlar silinir; eskiler 7 gün sonra
  delete from private.pv_plan where team_id=t and sent_at is null and ts>now() and not (anah=any(A));
  delete from private.pv_plan where ts<now()-interval '7 days';
  return jsonb_build_object('ok',true,'n',cardinality(A));
end $function$;

create or replace function public.pv_ok_list()
 returns jsonb language sql stable security definer set search_path to ''
as $function$
  select case when not private.is_member() then jsonb_build_object('ok',false,'error','auth') else
    jsonb_build_object('ok',true,'rows',coalesce((select jsonb_object_agg(o.anah,jsonb_build_object('at',o.at,'p',o.pid))
      from private.pv_ok o where o.team_id=private.cur_team() and o.at>now()-interval '30 days'),'{}'::jsonb),
      'ekip',coalesce((select jsonb_agg(e.player_id) from private.pv_ekip e where e.team_id=private.cur_team()),'[]'::jsonb)) end
$function$;

create or replace function public.pv_ok_set(p_anah text, p_on boolean)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare t int:=private.cur_team(); me uuid;
begin
  if not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if coalesce(p_anah,'')='' or length(p_anah)>120 then return jsonb_build_object('ok',false,'error','value'); end if;
  select m.player_id into me from private.members m where m.user_id=auth.uid() and m.status='onayli' and m.team_id=t limit 1;
  if p_on then
    insert into private.pv_ok(team_id,anah,pid,at) values(t,p_anah,me,now()) on conflict(team_id,anah) do update set pid=excluded.pid, at=now();
  else
    delete from private.pv_ok where team_id=t and anah=p_anah;
  end if;
  delete from private.pv_ok where at<now()-interval '30 days';
  return jsonb_build_object('ok',true);
end $function$;

revoke all on function public.pv_plan_yaz(jsonb), public.pv_ok_list(), public.pv_ok_set(text,boolean) from public, anon;
grant execute on function public.pv_plan_yaz(jsonb), public.pv_ok_list(), public.pv_ok_set(text,boolean) to authenticated;

create or replace function private.pv_bildir()
 returns void language plpgsql security definer set search_path to ''
as $function$
declare r record; m public.matches; alici uuid[]; hemen uuid[]; kisi uuid; tag text; ok boolean;
begin
  for r in select p.* from private.pv_plan p
      where p.sent_at is null and p.ts<=now() and p.ts>now()-interval '20 hours'
        and not exists(select 1 from private.pv_ok o where o.team_id=p.team_id and o.anah=p.anah)
      order by p.ts loop
    ok:=true;
    if r.kos<>'' then
      select * into m from public.matches x where x.id=r.mid;
      if not found then ok:=false;
      elsif r.kos='kadro' then ok:=jsonb_array_length(coalesce(to_jsonb(m.team_a),'[]'))>0 and jsonb_array_length(coalesce(to_jsonb(m.team_b),'[]'))>0;
      elsif r.kos='skor' then ok:=m.state='bitti';
      -- 'sonuc': maçın sonuçları açık (uygulamadaki mDone): oylama kapandı (ya da oylama yok) ve 2. sezondan sonra saha verisi girildi (ya da yok işaretlendi)
      elsif r.kos='sonuc' then ok:=m.state='bitti' and (m.vote_closed_at is not null or not coalesce(m.vote_on,false)) and (coalesce(m.season,2)<2 or coalesce(m.track,'{}'::jsonb)<>'{}'::jsonb);
      end if;
    end if;
    if not ok then continue; end if;
    select array_agg(distinct mb.user_id) into alici from private.members mb join private.pv_ekip e on e.team_id=mb.team_id and e.player_id=mb.player_id
      where mb.team_id=r.team_id and mb.status='onayli' and mb.user_id is not null;
    update private.pv_plan set sent_at=now() where team_id=r.team_id and anah=r.anah;
    if alici is null then continue; end if;
    tag:='paylas-'||left(md5(r.team_id||'|'||r.anah),12);
    if private.push_sessiz_an() then
      hemen:='{}';
      foreach kisi in array alici loop
        if exists(select 1 from private.push_prefs pp where pp.user_id=kisi and pp.quiet) then
          perform private.push_kuyruga(kisi,tag,r.ad,coalesce(r.metin,'Paylaşım hazır'),'#paylas',null,null,private.push_sabah8());
        else hemen:=hemen||kisi; end if;
      end loop;
      alici:=hemen;
    end if;
    if cardinality(alici)>0 then perform private.push_send(alici,r.ad,coalesce(r.metin,'Paylaşım hazır'),'#paylas',tag); end if;
  end loop;
end $function$;

create or replace function private.push_cat(p_tag text)
 returns text language sql immutable set search_path to ''
as $function$ select case
  when p_tag ~ '^kupa-' then 'kupa'
  when p_tag ~ '^(sezon|odul|sampiyon)-' then 'sezon'
  when p_tag ~ '^(kadro|fkadro|sonuc|fsonuc|oylama|oylamakapat)-' then 'mac'
  when p_tag ~ '^(duello|duellos|duellokral|duellokap)-' then 'duello'
  when p_tag ~ '^(tahmin|tyorum|ttepki)-' then 'kupon'
  when p_tag ~ '^(tkupon|tbuyuk|ttuttu)-' then 'arkadas'
  when p_tag ~ '^tkral-' then 'yaris'
  when p_tag ~ '^(oda|odah)-' then 'sohbet'
  when p_tag ~ '^(odad|odan|odam|odagorev|odamark)-' then 'oda'
  when p_tag ~ '^paylas-' then 'paylasim'
  else null end $function$;

create or replace function private.push_baslik(p_tag text, p_title text)
 returns text language sql immutable set search_path to ''
as $function$
  select case when k is null then p_title else k||' · '||coalesce(nullif(regexp_replace(coalesce(p_title,''),'^[^[:alnum:]ÇĞİÖŞÜçğıöşü]+',''),''),p_title) end
  from (select case
    when coalesce(p_tag,'') ~ '^kupa-' then '🏆 Kupa'
    when coalesce(p_tag,'') ~ '^bulten-' then '📰 Bülten'
    when coalesce(p_tag,'') ~ '^odul-' then '🏆 Ödüller'
    when coalesce(p_tag,'') ~ '^(join|ok)-' then '👥 Üyelik'
    when coalesce(p_tag,'') ~ '^sikayet-' then '🛡️ Yönetim'
    when coalesce(p_tag,'') ~ '^(team|teamok|teamno)-' then '🏟️ Takım'
    when coalesce(p_tag,'') ~ '^(odagorev|odamark|odan|odad|odam)-' then '📣 Soyunma odası'
    when coalesce(p_tag,'') ~ '^paylas-' then '📣 Paylaşım'
    else case private.push_cat(coalesce(p_tag,''))
      when 'mac' then '⚽ Maç'
      when 'duello' then '🥊 Düello'
      when 'kupon' then '🎯 Tahmin'
      when 'arkadas' then '🎯 Tahmin'
      when 'yaris' then '🎯 Tahmin'
      when 'sohbet' then '💬 Soyunma odası'
      else '⚽ Yelek' end end k) x
$function$;

create or replace function public.push_prefs_set(p_off text[], p_quiet boolean default null::boolean)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare o text[]; q boolean;
begin
  if auth.uid() is null then return jsonb_build_object('ok',false,'error','auth'); end if;
  select coalesce(array_agg(distinct x),'{}') into o from unnest(coalesce(p_off,'{}')) x where x in ('mac','kupa','sezon','duello','kupon','arkadas','yaris','sohbet','oda','paylasim');
  insert into private.push_prefs(user_id,off,quiet) values (auth.uid(),o,coalesce(p_quiet,true))
    on conflict (user_id) do update set off=excluded.off, quiet=coalesce(p_quiet,private.push_prefs.quiet), updated_at=now()
    returning quiet into q;
  return jsonb_build_object('ok',true,'off',to_jsonb(o),'quiet',q);
end $function$;

select cron.schedule('yelek-paylasim-bildirim','*/5 * * * *','select private.pv_bildir()');
