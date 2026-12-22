-- Geri alma: 20261222_bildirim_cihaz_sayisi.sql
CREATE OR REPLACE FUNCTION public.push_prefs_get()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select jsonb_build_object('ok',true,
  'off',coalesce((select to_jsonb(off) from private.push_prefs where user_id=auth.uid()),'[]'::jsonb),
  'quiet',coalesce((select quiet from private.push_prefs where user_id=auth.uid()),true)) $function$
;
