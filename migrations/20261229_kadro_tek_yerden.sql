-- 29 Aralık 2026 (Mihraç): kadro değişikliği tek yerden ve tek seferde.
-- Oynayacaklar, durumu Hazır yapılanlar ve kalıcı değişenler (as/yedek + kupadaki yer + fikstürdeki ad) ya birlikte kaydedilir ya hiçbiri.
-- p_degis: [{"y":giren,"e":çıkan ya da null,"ad":"X'in Takımı"}]
create or replace function public.admin_kadro_kaydet(p_pin text, p_match uuid, p_ids uuid[], p_degis jsonb default '[]'::jsonb, p_hazir uuid[] default '{}'::uuid[])
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare t int := private.cur_team(); r jsonb; d jsonb; y uuid; e uuid; h uuid; kp int := 0; er text;
begin
  if not private.pin_ok(p_pin) then return private.deny(); end if;
  if jsonb_typeof(coalesce(p_degis,'[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(p_degis,'[]'::jsonb)) > 14 or coalesce(cardinality(p_hazir),0) > 40 then
    return jsonb_build_object('ok',false,'error','value'); end if;
  begin
    foreach h in array coalesce(p_hazir,'{}'::uuid[]) loop
      r := public.set_status(h,'hazir',null,''); if not coalesce((r->>'ok')::boolean,false) then raise exception using errcode = 'YK001', message = coalesce(r->>'error','value'); end if;
    end loop;
    for d in select x from jsonb_array_elements(coalesce(p_degis,'[]'::jsonb)) x loop
      y := (d->>'y')::uuid; e := nullif(d->>'e','')::uuid;
      if y is null or not (y = any(coalesce(p_ids,'{}'::uuid[]))) or e = any(coalesce(p_ids,'{}'::uuid[])) then raise exception using errcode = 'YK001', message = 'value'; end if;
      update public.players set yedek = false where id = y and team_id = t and not coalesce(archived,false) and not coalesce(guest,false);
      if not found then raise exception using errcode = 'YK001', message = 'player'; end if;
      if e is not null then
        update public.players set yedek = true where id = e and team_id = t and not coalesce(guest,false);
        if not found then raise exception using errcode = 'YK001', message = 'player'; end if;
        -- ilk kupa maçını oynamış ya da kupada olmayan oyuncuda kupa değişmez, kayıt sürer
        r := public.admin_cup_degis(p_pin,e,y,d->>'ad'); if coalesce((r->>'ok')::boolean,false) then kp := kp + 1; end if;
      end if;
    end loop;
    r := public.admin_set_roster(p_pin,p_match,p_ids);
    if not coalesce((r->>'ok')::boolean,false) then raise exception using errcode = 'YK001', message = coalesce(r->>'error','value'); end if;
  exception when sqlstate 'YK001' then get stacked diagnostics er = message_text; return jsonb_build_object('ok',false,'error',er);
  end;
  return jsonb_build_object('ok',true,'n',r->'n','kupa',kp);
end $function$;
revoke all on function public.admin_kadro_kaydet(text,uuid,uuid[],jsonb,uuid[]) from public, anon;
grant execute on function public.admin_kadro_kaydet(text,uuid,uuid[],jsonb,uuid[]) to authenticated, service_role;
