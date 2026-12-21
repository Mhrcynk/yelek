-- 20261221_paylasim_plani.sql geri alma: zamanlanmış iş, yeni işlevler, tablolar ve sütun kalkar; push_cat, push_baslik, push_prefs_set eski hâline döner
select cron.unschedule('yelek-paylasim-bildirim');
drop function if exists private.pv_bildir();
drop function if exists public.pv_plan_yaz(jsonb);
drop function if exists public.pv_ok_list();
drop function if exists public.pv_ok_set(text,boolean);
drop table if exists private.pv_plan;
drop table if exists private.pv_ok;
drop table if exists private.pv_ekip;
delete from private.push_queue where tag ~ '^paylas-';
update private.push_prefs set off=array(select x from unnest(off) x where x<>'paylasim') where 'paylasim'=any(off);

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
  select coalesce(array_agg(distinct x),'{}') into o from unnest(coalesce(p_off,'{}')) x where x in ('mac','kupa','sezon','duello','kupon','arkadas','yaris','sohbet','oda');
  insert into private.push_prefs(user_id,off,quiet) values (auth.uid(),o,coalesce(p_quiet,true))
    on conflict (user_id) do update set off=excluded.off, quiet=coalesce(p_quiet,private.push_prefs.quiet), updated_at=now()
    returning quiet into q;
  return jsonb_build_object('ok',true,'off',to_jsonb(o),'quiet',q);
end $function$;
