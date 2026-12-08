-- Ana Uygulama A1 · Maç haftası ve yönetim (8 Aralık 2026 kararları, claude/kararlar-8-aralik.md satır 11 ve 12)
-- Canlıya UYGULANMADI. Kontrol Merkezi apply_migration ile uygular. Uygulama (app.js) bu dosyadan ÖNCE yayına girerse:
--   · "Ertele" ve "İptal et" düğmeleri sunucuda işlev bulamaz, "İşlem yapılamadı" der (başka bir şey bozulmaz);
--   · fikstürdeki iptal satırları boş kalır (sütun yoksa sessizce atlanır).
-- Bu yüzden sıra: önce bu migration, sonra main.
--
-- 1. K4 · rsvp yalnız yönetici: oyuncu kendini "kadroda" işaretleyemez (yoklama yok kararı).
-- 2. K7 · admin_set_state bitmiş maça dokunamaz ve yalnız kendi takımının maçına; ölü yol admin_restore_finished kaldırılır.
-- 3. S2 A · Ertele: admin_move_match. Kadro açıklanmışsa onaylı üyelere "Maç ertelendi" bildirimi; her şey korunur.
--    Eski admin_set_when silinmez (eski sürümü açık telefonlar için; bildirim göndermez).
-- 4. S2 A · İptal et: admin_cancel_match. Maç arşivlenir ve cancelled_at yazılır (fikstürde "İptal").
--    Tahminler bet_settle tetikleyicisiyle iade olur (bet_leg: arşivli maç = iade), Fantezi kadroları sayılmaz
--    (arşivli maç hiçbir hesaba girmez; kayıtlar silinmez), bekleyen ve kabul edilmiş düellolar 'iptal' olur.
--    Onaylı üyelere tek bildirim. Bitmiş ve dış maç iptal edilemez.
-- 5. S3 A · Kadro değişince bildirim: admin_publish_lineup (F1 sürümü, 8 Ara canlı hali) aynen korunur;
--    kadro daha önce açıklanmışsa ve maç başlamadıysa, değişiklikten etkilenenlere tek "Kadro güncellendi" bildirimi:
--      · kadroya alınan, kadrodan çıkan, takımı değişen, yedeğe alınan ya da ilk dizilişe giren oyuncu;
--      · Fantezi kadrosunda seçtiği oyuncu artık sahada olmayan kişi (F2 Ö3 B ile tek bildirim).
--    İlk açıklama bildirimi eskisi gibi tr_push_match'te (değişmedi). Etiket 'kadro-guncel-<maç>': push_cat 'mac',
--    yani sessiz saatte A4 kuralıyla 08.00'e ertelenir.
-- Bildirim etiketleri 'kadro-' ile başlar (push_cat ve push_baslik değişmeden "⚽ Maç" sayılır).

-- ---------- sütun ----------
alter table public.matches add column if not exists cancelled_at timestamptz;

-- ---------- 1. K4 ----------
create or replace function public.rsvp(p_match uuid, p_player uuid, p_value text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare m public.matches;
begin
  -- yoklama yok: kadroyu yalnız yönetici işaretler
  if auth.uid() is null or not private.is_admin() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_value not in ('g','y','n') then return jsonb_build_object('ok',false,'error','value'); end if;
  select * into m from public.matches where id = p_match and team_id = private.cur_team() for update;
  if not found or m.state <> 'kayit' then return jsonb_build_object('ok',false,'error','closed'); end if;
  if not exists(select 1 from public.players where id = p_player and team_id = m.team_id) then return jsonb_build_object('ok',false,'error','player'); end if;
  update public.matches set
    rsvp = rsvp || jsonb_build_object(p_player::text, p_value),
    rsvp_at = rsvp_at || jsonb_build_object(p_player::text, (extract(epoch from now()) * 1000)::bigint),
    late = late - p_player::text
  where id = p_match;
  return jsonb_build_object('ok', true, 'late', false);
end $function$;

-- ---------- 2. K7 ----------
create or replace function public.admin_set_state(p_pin text, p_id uuid, p_state text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
begin
  if not private.pin_ok(p_pin) then return private.deny(); end if;
  if p_state not in ('kayit','takim') then return jsonb_build_object('ok',false,'error','value'); end if;
  update public.matches set state = p_state
   where id = p_id and team_id = private.cur_team() and state <> 'bitti' and not coalesce(archived,false);
  return jsonb_build_object('ok', found);
end $function$;

drop function if exists public.admin_restore_finished(text, uuid);

-- ---------- ortak: maç günü yazısı ----------
create or replace function private.mac_gun(p_date date, p_time text)
 returns text
 language sql
 immutable
 set search_path to ''
as $function$
  select (array['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'])[extract(dow from p_date)::int+1]
    ||' '||extract(day from p_date)::int||' '
    ||(array['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'])[extract(month from p_date)::int]
    ||coalesce(', '||left(p_time,5),'')
$function$;

-- ---------- 3. Ertele ----------
create or replace function public.admin_move_match(p_pin text, p_id uuid, p_date date, p_time text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare m public.matches; ann boolean; ileri boolean; u uuid[];
begin
  if not private.pin_ok(p_pin) then return private.deny(); end if;
  if p_date is null or p_time is null or p_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then return jsonb_build_object('ok',false,'error','value'); end if;
  select * into m from public.matches where id = p_id and team_id = private.cur_team() for update;
  if not found or m.state = 'bitti' or coalesce(m.archived,false) or coalesce(m.kind,'ic') <> 'ic' then
    return jsonb_build_object('ok',false,'error','closed'); end if;
  if m.date = p_date and left(coalesce(m.time,''),5) = p_time then return jsonb_build_object('ok',true,'notified',false); end if;
  ileri := private.match_ts(p_date,p_time) > private.match_ts(m.date,m.time);
  update public.matches set date = p_date, time = p_time where id = p_id;
  -- bildirim yalnız kadro açıklandıysa: oyuncular o güne göre plan yaptı
  ann := m.state = 'takim' and exists(select 1 from private.push_log where match_id = p_id and kind = 'kadro');
  if ann then
    select array_agg(user_id) into u from private.members where team_id = m.team_id and status = 'onayli';
    perform private.push_send(u,
      case when ileri then 'Maç ertelendi' else 'Maç öne alındı' end,
      private.mac_gun(m.date,m.time)||' maçı '||private.mac_gun(p_date,p_time)||' oynanacak. Kadrolar ve tahminler aynı.',
      private.team_url(m.team_id,'#mac'), 'kadro-ertele-'||p_id);
  end if;
  return jsonb_build_object('ok', true, 'notified', ann);
end $function$;

-- ---------- 4. İptal et ----------
create or replace function public.admin_cancel_match(p_pin text, p_id uuid)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare m public.matches; u uuid[]; iade boolean; nd int;
begin
  if not private.pin_ok(p_pin) then return private.deny(); end if;
  select * into m from public.matches where id = p_id and team_id = private.cur_team() for update;
  if not found or m.state = 'bitti' or coalesce(m.archived,false) or coalesce(m.kind,'ic') <> 'ic' then
    return jsonb_build_object('ok',false,'error','closed'); end if;
  iade := exists(select 1 from private.coupons where match_id = p_id);
  update private.duels set status = 'iptal' where match_id = p_id and status in ('bekliyor','kabul');
  get diagnostics nd = row_count;
  -- arşiv: maç hiçbir hesaba girmez (sezon, kart, tablo, Fantezi); bet_settle tahminleri iade eder
  update public.matches set archived = true, cancelled_at = now() where id = p_id;
  select array_agg(user_id) into u from private.members where team_id = m.team_id and status = 'onayli';
  perform private.push_send(u, 'Maç iptal',
    private.mac_gun(m.date,m.time)||' maçı oynanmayacak.'||case when iade then ' Tahminler iade edildi.' else '' end,
    private.team_url(m.team_id,'#gecmis'), 'kadro-iptal-'||p_id);
  return jsonb_build_object('ok', true, 'iade', iade, 'duello', nd);
end $function$;

revoke all on function public.admin_move_match(text, uuid, date, text) from public, anon;
revoke all on function public.admin_cancel_match(text, uuid) from public, anon;
grant execute on function public.admin_move_match(text, uuid, date, text) to authenticated, service_role;
grant execute on function public.admin_cancel_match(text, uuid) to authenticated, service_role;

-- ---------- 5. Kadro değişince bildirim ----------
create or replace function private.kadro_guncel(o public.matches, n public.matches)
 returns int
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare s public.settings; na text; nb text; ids text[]; pid text; so text; sn text; lo boolean; ln boolean;
  msg jsonb := '{}'::jsonb; t text; f record; drop_ text; r record; c int := 0; opool text[]; npool text[];
begin
  if n.state <> 'takim' or coalesce(n.archived,false) or coalesce(n.kind,'ic') <> 'ic' then return 0; end if;
  if not exists(select 1 from private.push_log where match_id = n.id and kind = 'kadro') then return 0; end if; -- ilk açıklama tr_push_match'te
  if now() >= private.match_ts(n.date,n.time) then return 0; end if; -- maç başladıktan sonraki düzeltme haber değil
  select * into s from public.settings where id = n.team_id;
  na := coalesce(nullif(n.name_a,''),s.team_a_name,'A takımı'); nb := coalesce(nullif(n.name_b,''),s.team_b_name,'B takımı');
  opool := private.fz_side(o,'A')||private.fz_side(o,'B'); npool := private.fz_side(n,'A')||private.fz_side(n,'B');

  select array_agg(distinct x) into ids from (
    select jsonb_array_elements_text(coalesce(o.team_a,'[]'::jsonb)||coalesce(o.team_b,'[]'::jsonb)) x
    union select jsonb_array_elements_text(coalesce(n.team_a,'[]'::jsonb)||coalesce(n.team_b,'[]'::jsonb))) z;
  foreach pid in array coalesce(ids,'{}') loop
    so := case when coalesce(o.team_a,'[]'::jsonb) ? pid then 'A' when coalesce(o.team_b,'[]'::jsonb) ? pid then 'B' end;
    sn := case when coalesce(n.team_a,'[]'::jsonb) ? pid then 'A' when coalesce(n.team_b,'[]'::jsonb) ? pid then 'B' end;
    lo := pid = any(opool); ln := pid = any(npool);
    t := case
      when so is null and sn is not null then 'Kadroya alındın · takımın '||case sn when 'A' then na else nb end||case when ln then '.' else ', yedek.' end
      when so is not null and sn is null then 'Bu hafta kadroda değilsin artık.'
      when so <> sn then 'Takımın değişti · artık '||case sn when 'A' then na else nb end||case when ln then '.' else ', yedek.' end
      when lo and not ln then 'Yedeğe alındın.'
      when ln and not lo then 'İlk dizilişe alındın.'
      end;
    if t is not null then msg := msg || jsonb_build_object(pid, jsonb_build_array(t)); end if;
  end loop;

  -- Fantezi: seçtiği oyuncu artık sahada olmayan kadro sahipleri
  for f in select fx.player_id, fx.picks from private.fantasy fx where fx.match_id = n.id loop
    select string_agg(private.short_name(x), ', ') into drop_ from unnest(f.picks) x
      where x::text = any(opool) and not (x::text = any(npool));
    if drop_ is not null then
      t := 'Fantezi: seçtiğin '||drop_||' sahada değil artık, kadronu güncelle.';
      msg := msg || jsonb_build_object(f.player_id::text, coalesce(msg->(f.player_id::text),'[]'::jsonb) || to_jsonb(t));
    end if;
  end loop;

  for r in select mb.user_id, mb.player_id from private.members mb
            where mb.team_id = n.team_id and mb.status = 'onayli' and mb.player_id is not null and msg ? mb.player_id::text loop
    perform private.push_send(array[r.user_id], 'Kadro güncellendi',
      (select string_agg(v,' ') from jsonb_array_elements_text(msg->(r.player_id::text)) v),
      private.team_url(n.team_id,'#mac/kadrolar'), 'kadro-guncel-'||n.id);
    c := c + 1;
  end loop;
  return c;
end $function$;

-- admin_publish_lineup: 8 Ara canlı hali (F1) aynen; yalnız eski satır saklanır ve sonunda kadro_guncel çağrılır.
create or replace function public.admin_publish_lineup(p_pin text, p_id uuid, p_data jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare m public.matches; o public.matches; ta jsonb; tb jsonb; ca uuid; cb uuid; fz boolean; ng int := 0;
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
  o := m;

  ta := p_data->'team_a'; tb := p_data->'team_b';
  begin
    ca := nullif(p_data->>'cap_a','')::uuid; cb := nullif(p_data->>'cap_b','')::uuid;
  exception when others then return jsonb_build_object('ok',false,'error','value'); end;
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
  returning * into m;
  ca := m.cap_a; cb := m.cap_b;

  -- F1: Fantezi fiyat listesi (p_data->'fz') aynı işlemde yazılır ve donar. Hatalıysa kadro yine kaydedilir.
  fz := false;
  if p_data ? 'fz' then fz := private.fz_list_put(m, p_data->'fz'); end if;

  -- A1 S3: kadro daha önce açıklandıysa etkilenenlere "Kadro güncellendi" (bildirim hatası kaydı bozmaz)
  begin ng := private.kadro_guncel(o, m); exception when others then ng := 0; end;

  return jsonb_build_object('ok', true, 'cap_a', ca, 'cap_b', cb, 'fz', fz, 'guncel', ng);
end $function$;
