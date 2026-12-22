-- 22 Aralık 2026: giriş uyarısı, bildirimi başka yerde (ana ekrandaki Yelek) açık olan üyeye tarayıcıda çıkmasın diye
-- push_prefs_get üyenin kendi kayıtlı cihaz sayısını da döner. Yalnız okuma; tablo ve yetkiler aynı.
CREATE OR REPLACE FUNCTION public.push_prefs_get()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select jsonb_build_object('ok',true,
  'off',coalesce((select to_jsonb(off) from private.push_prefs where user_id=auth.uid()),'[]'::jsonb),
  'quiet',coalesce((select quiet from private.push_prefs where user_id=auth.uid()),true),
  'cihaz',(select count(*) from private.push_subs where user_id=auth.uid())) $function$
;
