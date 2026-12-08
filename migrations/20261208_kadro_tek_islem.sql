-- K1 · Kadro ve kaptanlar tek işlemde (Ana Uygulama, 1. sohbet, dal ana-1-mac)
--
-- Sorun: Kaydet iki ayrı istekti (admin_save_lineup, ardından admin_set_captains).
-- "Kadro açıklandı" bildirimi ilk istekte gidiyordu; kaptanlar o an henüz yazılmamıştı.
--
-- Çözüm: tek işlev, tek UPDATE. tr_push_match (AFTER UPDATE) satırı kaptanlarla birlikte görür,
-- bildirim doğru kaptanla gider. Kadro açıklandıktan sonra yapılan düzeltmede de
-- kadro ve kaptan birlikte değişir (bildirim yine bir kez, push_log kuralı aynı).
--
-- Bağımlılık: private.tr_duel_king_cap kalkmış olmalı (Düello D1). 8 Ara 06.40'ta canlıda
-- kalktığı görüldü; duruyor olsaydı ilk açıklamada yöneticinin kaptan seçimini ezerdi.
-- Deneme (8 Ara, geri alınan işlem): yeni maçta aynı UPDATE ile kral A takımındayken
-- yöneticinin seçtiği kaptan yazıldı; B oyuncusunun "kadro açıklandı" metni doğru kaptanı söyledi.
--
-- Genişleme: p_data bir nesne. Bugünkü anahtarlar:
--   team_a, team_b, lineup_a, lineup_b, pos_a, pos_b (dizi), form_a, form_b (metin), cap_a, cap_b (uuid ya da null)
-- Fantezi F1 (Ö1 A) fiyat listesini aynı kayda "fz" anahtarıyla ekleyecek:
--   aşağıdaki "F1 buraya" satırına aynı işlem içinde yazımı koyar; işlev imzası değişmez.
--
-- Eski işlevler (admin_save_lineup, admin_set_captains) silinmez: eski sürümü açık telefonlar
-- bir süre daha onları çağırabilir. Herkes yeni sürüme geçince ayrıca kaldırılabilir.

create or replace function public.admin_publish_lineup(p_pin text, p_id uuid, p_data jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare m public.matches; ta jsonb; tb jsonb; ca uuid; cb uuid;
begin
  if not private.pin_ok(p_pin) then return private.deny(); end if;
  if jsonb_typeof(p_data) is distinct from 'object' or pg_column_size(p_data) > 60000 then
    return jsonb_build_object('ok',false,'error','value'); end if;
  if jsonb_typeof(p_data->'team_a') <> 'array' or jsonb_typeof(p_data->'team_b') <> 'array'
     or jsonb_typeof(p_data->'pos_a') <> 'array' or jsonb_typeof(p_data->'pos_b') <> 'array'
     or jsonb_typeof(coalesce(p_data->'lineup_a','[]')) <> 'array' or jsonb_typeof(coalesce(p_data->'lineup_b','[]')) <> 'array' then
    return jsonb_build_object('ok',false,'error','value'); end if;

  select * into m from public.matches where id = p_id and team_id = private.cur_team() for update;
  if not found then return jsonb_build_object('ok',false,'error','match'); end if;

  ta := p_data->'team_a'; tb := p_data->'team_b';
  begin
    ca := nullif(p_data->>'cap_a','')::uuid; cb := nullif(p_data->>'cap_b','')::uuid;
  exception when others then return jsonb_build_object('ok',false,'error','value'); end;
  -- kaptan kendi takımında değilse boş kalır (admin_set_captains ile aynı kural)
  if ca is not null and not (ta ? ca::text) then ca := null; end if;
  if cb is not null and not (tb ? cb::text) then cb := null; end if;

  update public.matches set
    team_a = ta, team_b = tb,
    form_a = p_data->>'form_a', form_b = p_data->>'form_b',
    lineup_a = p_data->'lineup_a', lineup_b = p_data->'lineup_b',
    pos_a = p_data->'pos_a', pos_b = p_data->'pos_b',
    cap_a = ca, cap_b = cb,
    state = case when state = 'bitti' then 'bitti' else 'takim' end
  where id = p_id
  returning cap_a, cap_b into ca, cb;  -- kayda gerçekten yazılan kaptanlar

  -- F1 buraya: Fantezi fiyat listesi (p_data->'fz') aynı işlemde yazılır.

  return jsonb_build_object('ok', true, 'cap_a', ca, 'cap_b', cb);
end $function$;

revoke all on function public.admin_publish_lineup(text, uuid, jsonb) from public, anon;
grant execute on function public.admin_publish_lineup(text, uuid, jsonb) to authenticated, service_role;
