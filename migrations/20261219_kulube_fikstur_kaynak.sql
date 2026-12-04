-- Kulübe · Ekranlar isteği 10 (kalan kısım): eleme fikstüründe takımı belli olmayan yerin okunur kaynağı. Canlıya uygulanmadı.
-- kaynak kodu: 'k:<kulüp>' takım, 'g:<fikstür>' kazanan, 'm:<fikstür>' kaybeden → "Çeyrek 3 kazananı", "Yarı final 2 kaybedeni", "İkinci kupa ön eleme 1 kazananı".
create or replace function kulube.kaynak_metin(p text) returns text language sql stable security definer set search_path to '' as $f$
  select case
    when p is null then null
    when p ~ '^k:' then (select k.ad from kulube.kulup k where k.id = substr(p, 3)::bigint)
    when p ~ '^[gm]:' then (
      select case when f.tur = 'kupa2' and f.asama = 'on_eleme' then 'Ön eleme ' else '' end ||
             case f.asama when 'on_eleme' then '' when 'ceyrek' then 'Çeyrek ' when 'yari' then 'Yarı final ' when 'final' then 'Final ' else '' end ||
             coalesce(f.sira::text || ' ', '') || case when left(p, 1) = 'g' then 'kazananı' else 'kaybedeni' end
      from kulube.fikstur f where f.id = substr(p, 3)::bigint)
  end
$f$;

-- public.kb_fikstur: ev_kaynak / dep_kaynak (takım belli değilken)
CREATE OR REPLACE FUNCTION public.kb_fikstur(p_sezon bigint DEFAULT NULL::bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t integer := private.cur_team(); sz bigint;
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_member() then return kulube.hata('auth'); end if;
  sz := coalesce(p_sezon, kulube.son_sezon(t));
  if not exists (select 1 from kulube.sezon s where s.id = sz and s.team_id = t) then return kulube.hata('yok'); end if;
  return jsonb_build_object('ok', true, 'sezon', sz, 'maclar', coalesce((
    select jsonb_agg(jsonb_build_object('id', f.id, 'tur', f.tur, 'asama', f.asama, 'hafta', f.hafta, 'zaman', f.zaman, 'tur_no', f.tur_no,
             'grup', f.grup, 'sira', f.sira, 'ev', f.ev, 'dep', f.dep,
             'ev_kaynak', case when f.ev is null then kulube.kaynak_metin(f.ev_kaynak) end, 'dep_kaynak', case when f.dep is null then kulube.kaynak_metin(f.dep_kaynak) end, 'mac', f.mac_id, 'durum', m.durum,
             'ev_bot', coalesce(ke.bot, false), 'dep_bot', coalesce(kd.bot, false),
             'skor', case when m.durum = 'bitti' then m.sonuc->'skor' end,
             'penalti', case when m.durum = 'bitti' then m.sonuc->'penalti' end) order by f.zaman, f.id)
    from kulube.fikstur f left join kulube.mac m on m.id = f.mac_id
      left join kulube.kulup ke on ke.id = f.ev left join kulube.kulup kd on kd.id = f.dep
    where f.sezon_id = sz), '[]'::jsonb));
end $function$;


revoke all on all functions in schema kulube from public, anon, authenticated;
do $$ declare f text;
begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'kb\_%' loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
