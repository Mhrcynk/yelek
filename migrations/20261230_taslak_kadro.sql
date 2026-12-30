-- 30 Aralık 2026 (Mihraç): sistem kadroyu kurar ama açıklamaz. Taslağı yalnız yönetici görür, düzenler ve açıklar.
-- Açıklanana kadar maç 'kayit' durumunda kalır; tahmin, düello, oda ve "Kadro açıklandı" bildirimi bu yüzden kapalıdır.
create table private.kadro_taslak(
  match_id uuid primary key references public.matches(id) on delete cascade,
  team_id integer not null,
  data jsonb not null,
  yol text not null default 'sistem',          -- sistem: sistem kurdu · elle: yönetici sıfırdan kurdu
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now());
alter table private.kadro_taslak enable row level security;
revoke all on private.kadro_taslak from public, anon, authenticated, service_role;

-- gelen kadronun biçimi: null = geçerli
create function private.taslak_hata(p_data jsonb) returns text language plpgsql immutable set search_path to '' as $f$
declare k text; n int;
begin
  if jsonb_typeof(p_data) is distinct from 'object' or pg_column_size(p_data)>60000 then return 'value'; end if;
  foreach k in array array['team_a','team_b','lineup_a','lineup_b','pos_a','pos_b'] loop
    if jsonb_typeof(p_data->k) is distinct from 'array' then return 'value'; end if;
  end loop;
  select count(*)-count(distinct x) into n from jsonb_array_elements_text((p_data->'team_a')||(p_data->'team_b')) x;
  if n<>0 or jsonb_array_length(p_data->'team_a')=0 or jsonb_array_length(p_data->'team_b')=0 then return 'value'; end if;
  return null;
end $f$;
create function private.taslak_sade(d jsonb) returns jsonb language sql immutable set search_path to '' as $f$
  select jsonb_build_object('team_a',d->'team_a','team_b',d->'team_b','form_a',d->'form_a','form_b',d->'form_b','lineup_a',d->'lineup_a','lineup_b',d->'lineup_b',
    'pos_a',d->'pos_a','pos_b',d->'pos_b','cap_a',d->'cap_a','cap_b',d->'cap_b') $f$;
revoke all on function private.taslak_hata(jsonb), private.taslak_sade(jsonb) from public, anon, authenticated;

create function public.admin_taslak_al(p_pin text, p_id uuid) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare t private.kadro_taslak;
begin
  if not private.pin_ok(p_pin) then return private.deny(); end if;
  select x.* into t from private.kadro_taslak x join public.matches m on m.id=x.match_id where x.match_id=p_id and m.team_id=private.cur_team() and m.state='kayit';
  return jsonb_build_object('ok',true,'data',t.data,'yol',t.yol,'at',t.updated_at);
end $f$;

create function public.admin_taslak_kaydet(p_pin text, p_id uuid, p_data jsonb) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare m public.matches; e text;
begin
  if not private.pin_ok(p_pin) then return private.deny(); end if;
  e:=private.taslak_hata(p_data); if e is not null then return jsonb_build_object('ok',false,'error',e); end if;
  select * into m from public.matches where id=p_id and team_id=private.cur_team() for update;
  if not found or m.state<>'kayit' or coalesce(m.archived,false) then return jsonb_build_object('ok',false,'error','closed'); end if;
  insert into private.kadro_taslak(match_id,team_id,data,yol) values(p_id,m.team_id,private.taslak_sade(p_data),'elle')
  on conflict(match_id) do update set data=excluded.data, updated_at=now();
  return jsonb_build_object('ok',true);
end $f$;

create function public.admin_taslak_acikla(p_pin text, p_id uuid, p_data jsonb) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare m public.matches; e text;
begin
  if not private.pin_ok(p_pin) then return private.deny(); end if;
  e:=private.taslak_hata(p_data); if e is not null then return jsonb_build_object('ok',false,'error',e); end if;
  select * into m from public.matches where id=p_id and team_id=private.cur_team() for update;
  if not found or m.state<>'kayit' or coalesce(m.archived,false) then return jsonb_build_object('ok',false,'error','closed'); end if;
  if exists(select 1 from private.kadro_taslak where match_id=p_id and yol='sistem') then update public.matches set kadro_sis=now() where id=p_id; end if;
  return public.admin_publish_lineup(p_pin,p_id,private.taslak_sade(p_data));
end $f$;
revoke all on function public.admin_taslak_al(text,uuid), public.admin_taslak_kaydet(text,uuid,jsonb), public.admin_taslak_acikla(text,uuid,jsonb) from public, anon;
grant execute on function public.admin_taslak_al(text,uuid), public.admin_taslak_kaydet(text,uuid,jsonb), public.admin_taslak_acikla(text,uuid,jsonb) to authenticated, service_role;

-- açıklanan, silinen ya da iptal edilen maçın taslağı kalmaz
create function private.tr_taslak_sil() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  if new.state<>'kayit' or coalesce(new.archived,false) or new.cancelled_at is not null then delete from private.kadro_taslak where match_id=new.id; end if;
  return new;
end $f$;
revoke all on function private.tr_taslak_sil() from public, anon, authenticated;
create trigger taslak_sil after update of state, archived, cancelled_at on public.matches for each row execute function private.tr_taslak_sil();

-- açıklanmamış taslak için yöneticiye bir hatırlatma: maçtan bir gün önce 12.30
create function private.taslak_hatirlat(m public.matches, p_now timestamptz) returns void language plpgsql security definer set search_path to '' as $f$
declare a timestamptz := ((m.date-1)+time '12:30') at time zone 'Europe/Istanbul';
begin
  if p_now<a or p_now>=a+interval '30 minutes' then return; end if;
  insert into private.push_log(match_id,kind) values(m.id,'kdacikla') on conflict do nothing;
  if found then perform private.kadro_yonetici_haber(m.team_id,'Kadrolar henüz açıklanmadı','Maç yarın. Son halini verip kadroları açıkla.','kadro-hat-'||m.id); end if;
end $f$;
revoke all on function private.taslak_hatirlat(public.matches,timestamptz) from public, anon, authenticated;

-- canlıdaki işlevlerde yalnız ilgili satırlar değişir; beklenen satır bulunamazsa göç durur
do $do$
declare s text;
  procedure_yok constant text := 'taslak göçü: beklenen satır yok: ';
begin
  -- kadro_yaz: maça değil taslağa yazar
  s:=pg_get_functiondef('private.kadro_yaz(uuid,jsonb,text,boolean,timestamptz)'::regprocedure);
  if (length(s)-length(replace(s,'jsonb_array_length(coalesce(m.team_a,''[]''::jsonb))>0 then return ''kapali''','')))=0 then raise exception '%kapali',procedure_yok; end if;
  s:=replace(s,'jsonb_array_length(coalesce(m.team_a,''[]''::jsonb))>0 then return ''kapali''','jsonb_array_length(coalesce(m.team_a,''[]''::jsonb))>0 or exists(select 1 from private.kadro_taslak x where x.match_id=p_id) then return ''kapali''');
  if s !~ 'update public\.matches set team_a=.*state=''takim'' where id=p_id;' then raise exception '%update',procedure_yok; end if;
  s:=regexp_replace(s,'update public\.matches set team_a=.*state=''takim'' where id=p_id;',
    'insert into private.kadro_taslak(match_id,team_id,data) values(p_id,m.team_id,private.taslak_sade(d));'||E'\n'||
    '  perform private.kadro_yonetici_haber(m.team_id,''Taslak kadro hazır'',''Kadroya son halini ver, hazır olunca açıkla.'',''kadro-hat-''||p_id);');
  execute s;
  -- kadro_kur: taslak varken yeniden kurmaz, yalnız hatırlatır
  s:=pg_get_functiondef('private.kadro_kur(timestamptz)'::regprocedure);
  if position('      if not found or m.state<>''kayit'' or not m.kadro_oto' in s)=0 or position('Kadro açıklanamadı' in s)=0 or position('sistem kadroyu 15 dakika sonra açıklar.' in s)=0 then raise exception '%kadro_kur',procedure_yok; end if;
  s:=replace(s,'      if not found or m.state<>''kayit'' or not m.kadro_oto',
    '      if found and m.state=''kayit'' and exists(select 1 from private.kadro_taslak x where x.match_id=m.id) then perform private.taslak_hatirlat(m,p_now); continue; end if;'||E'\n'||
    '      if m.id is null or m.state<>''kayit'' or not m.kadro_oto');
  s:=replace(replace(s,'Kadro açıklanamadı','Taslak kadro kurulamadı'),'sistem kadroyu 15 dakika sonra açıklar.','sistem kadroyu 15 dakika sonra kurar.');
  execute s;
  -- Kim Oynuyor kaydı: oynayacaklar değişirse eski taslak düşer, sistem yenisini kurar
  s:=pg_get_functiondef('public.admin_set_roster(text,uuid,uuid[])'::regprocedure);
  if position('  update public.matches set rsvp = r, rsvp_at = a, late = ''{}'' where id = p_match;' in s)=0 then raise exception '%admin_set_roster',procedure_yok; end if;
  s:=replace(s,'  update public.matches set rsvp = r, rsvp_at = a, late = ''{}'' where id = p_match;',
    '  update public.matches set rsvp = r, rsvp_at = a, late = ''{}'' where id = p_match;'||E'\n'||
    '  if (select coalesce(jsonb_object_agg(e.key,1),''{}'') from jsonb_each_text(coalesce(m.rsvp,''{}''::jsonb)) e where e.value=''g'') is distinct from (select coalesce(jsonb_object_agg(e.key,1),''{}'') from jsonb_each_text(r) e) then'||E'\n'||
    '    delete from private.kadro_taslak where match_id = p_match;'||E'\n'||'  end if;');
  execute s;
end $do$;
