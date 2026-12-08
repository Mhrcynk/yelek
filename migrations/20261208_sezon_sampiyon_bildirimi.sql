-- Ana Uygulama A3 · Ö5 (8 Aralık 2026): şampiyonluk bildirimi
-- Canlıya UYGULANMADI. Kullanıcı onayıyla apply_migration ile uygulanır.
--
-- Şampiyonu uygulama hesaplar (puan, ikili averaj, yedek kuralı tek yerde kalsın diye).
-- Sezonun son maçının oylaması kapanınca yöneticinin uygulaması bu işlevi bir kez çağırır.
-- Sunucu yalnız şunları denetler: yönetici mi, sezon gerçekten bitti mi, oyuncu bu takımda mı,
-- daha önce gönderildi mi (push_log: son maç + 'sampiyon'). Sessiz saat kuralı push_send içinde.
-- Bildirim metni 4. sohbetle (İletişim) ortaktır.

create or replace function public.season_champ_push(p_pin text, p_season integer, p_champ uuid)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare t int := private.cur_team(); l int; cl int; c int; mid uuid; nm text;
begin
  if not private.pin_ok(p_pin) then return private.deny(); end if;
  if p_season is null or p_champ is null then return jsonb_build_object('ok',false,'error','eksik'); end if;
  select coalesce(season_len,8), coalesce(season_closed,0) into l, cl from public.settings where id=t;
  select count(*) into c from public.matches
    where team_id=t and season=p_season and state='bitti' and coalesce(kind,'ic')<>'dis' and not coalesce(archived,false) and notes is not null;
  if c=0 or (c<l and p_season>cl) then return jsonb_build_object('ok',false,'error','sezon_bitmedi'); end if;
  if not exists(select 1 from public.players where id=p_champ and team_id=t and not coalesce(archived,false)) then
    return jsonb_build_object('ok',false,'error','oyuncu'); end if;
  select id into mid from public.matches
    where team_id=t and season=p_season and state='bitti' and coalesce(kind,'ic')<>'dis' and not coalesce(archived,false)
    order by date desc, id desc limit 1;
  insert into private.push_log(match_id,kind) values(mid,'sampiyon') on conflict do nothing;
  if not found then return jsonb_build_object('ok',true,'sent',false); end if;
  nm := rtrim(private.short_name(p_champ),'.');
  perform private.push_send(
    array(select user_id from private.members where status='onayli' and team_id=t),
    '🏆 '||p_season||'. Sezon şampiyonu '||nm,
    'Ödül töreni hazır: şampiyon, krallar ve sezonun en iyileri.',
    private.team_url(t,'#mac'),
    'sampiyon-'||t||'-'||p_season);
  return jsonb_build_object('ok',true,'sent',true);
end $function$;

revoke all on function public.season_champ_push(text,integer,uuid) from public, anon;
grant execute on function public.season_champ_push(text,integer,uuid) to authenticated, service_role;
