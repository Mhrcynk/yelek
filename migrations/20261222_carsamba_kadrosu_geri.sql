-- Geri alma: 20261222_carsamba_kadrosu.sql (açıklanmış kadrolar yerinde kalır; uygulama sütun yoksa eski düzende çalışır)
select cron.unschedule('yelek-kadro');
drop function if exists private.kadro_kur(timestamptz);
drop function if exists public.admin_kadro_oto(text,uuid,boolean);
drop function if exists public.admin_kadro_plan(text,uuid,jsonb);
drop function if exists private.kadro_yonetici_haber(int,text,text,text);
drop function if exists private.kadro_eksik(public.matches);
drop function if exists private.kadro_isaretli(public.matches);
drop function if exists private.kadro_ts(date);
drop table if exists private.kadro_plan;
delete from private.push_log where kind like 'kdhat%' or kind like 'kdeksik%' or kind like 'kdac%';
alter table public.matches drop column if exists kadro_sis;
alter table public.matches drop column if exists kadro_oto;
