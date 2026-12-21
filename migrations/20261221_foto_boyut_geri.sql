-- Geri alma: fotoğraf sınırı yine 250 bin karakter (20261221_foto_boyut öncesi hâl).
-- Büyük fotoğraf yüklenmişse kural yalnız yeni kayıtlara uygulanır (not valid); o oyuncuların fotoğrafı yeniden yüklenmeli.
alter table public.player_photos drop constraint if exists player_photos_data_check;
alter table public.player_photos add constraint player_photos_data_check check (char_length(data) < 250000 and data like 'data:image/%') not valid;

create or replace function public.admin_set_photo(p_pin text, p_id uuid, p_data text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
begin
  if not private.pin_ok(p_pin) then return private.deny(); end if;
  if not exists(select 1 from public.players where id = p_id) then return jsonb_build_object('ok',false,'error','player'); end if;
  if p_data is null or p_data = '' then
    delete from public.player_photos where player_id = p_id;
  else
    if p_data not like 'data:image/%' or char_length(p_data) >= 250000 then return jsonb_build_object('ok',false,'error','photo'); end if;
    insert into public.player_photos(player_id, data, updated_at) values (p_id, p_data, now())
    on conflict (player_id) do update set data = excluded.data, updated_at = now();
  end if;
  update public.players set photo_v = photo_v + 1 where id = p_id;
  return jsonb_build_object('ok', true);
end $function$;
