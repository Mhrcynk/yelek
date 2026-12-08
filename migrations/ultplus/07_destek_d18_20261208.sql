-- Ultimate+ · Bakım 1 · D-18 (Kontrol 29. adım): Takım desteği sunucuda doğrulanır.
-- Biçim (Y1, Kimya ustası emsali): telefon maç kaydındaki kadroya ayrı alan yazar: x.ds = destek puanı (kadro puanına eklenen, tam sayı)
-- ve takım gücüne (x.s) kadro puanı başına 1/7 olarak ekler (Kimya ustasının x.dg / x.s'e eklemesi gibi). Kartlar değişmez.
-- Sunucu, kadro ult_cm'e yazılırken kabul edilen destek kadar bırakır; fazlasını x.ds'den ve x.s'ten çıkarır.
--   Kabul: kadronun sahibi için bu haftanın ult_destek satırı var, süresi dolmamış; destek en çok taban (ortanca) − kadro puanı.
--   Draft kadrosunda (kendi kulübü değil) destek yok.
-- ult-skor ve motor değişmez: Motor20.snapTakim takım gücünü x.s'ten okur. Eski kayıtlar değişmez (yalnız yeni yazılan kadro denetlenir;
-- x.ds alanı olmayan kadroya dokunulmaz).
-- Geri alma: tests/ultplus-destek-geri.sql

create or replace function private.ult_destek_izin(t integer, pl uuid) returns integer
language plpgsql security definer set search_path to '' as
$f$
declare h date:=private.ult_hafta(); d private.ult_destek;
begin
  if pl is null then return 0; end if;
  if not exists(select 1 from private.ult_tavan x where x.team_id=t and x.hafta=h) then perform private.ult_destek_hesap(t,h); end if;
  select * into d from private.ult_destek x where x.team_id=t and x.player_id=pl and x.hafta=h and x.bit>now();
  if d.player_id is null then return null; end if;
  return d.taban;
end $f$;

create or replace function private.ult_kadro_destek(t integer, pl uuid, p_kind text, k jsonb) returns jsonb
language plpgsql security definer set search_path to '' as
$f$
declare ds numeric; tb integer; puan numeric; izin numeric; fazla numeric; s numeric;
begin
  if k is null or jsonb_typeof(k) is distinct from 'object' or jsonb_typeof(k->'x') is distinct from 'object' or not coalesce(k->'x' ? 'ds',false) then return k; end if;
  ds:=case when jsonb_typeof(k->'x'->'ds')='number' then greatest(0,(k->'x'->>'ds')::numeric) else 0 end;
  izin:=0;
  if p_kind in ('lig','kp','ch','sk','hz') and jsonb_typeof(k->'c')='array' then
    tb:=private.ult_destek_izin(t,pl);
    if tb is not null then
      select coalesce(sum(case when jsonb_typeof(x->'r')='number' then (x->>'r')::numeric else 0 end),0) into puan from jsonb_array_elements(k->'c') x;
      izin:=greatest(0,floor(tb-puan));
    end if;
  end if;
  if ds<=izin then return k; end if;
  fazla:=ds-izin;
  s:=case when jsonb_typeof(k->'x'->'s')='number' then (k->'x'->>'s')::numeric end;
  return jsonb_set(k,'{x}',(k->'x')||jsonb_build_object('ds',izin)
    ||case when s is not null then jsonb_build_object('s',round(s-fazla/7.0,2)) else '{}'::jsonb end);
end $f$;

create or replace function private.ult_cm_destek_tetik() returns trigger
language plpgsql security definer set search_path to '' as
$f$
begin
  if tg_op='INSERT' or new.ka is distinct from old.ka then new.ka:=private.ult_kadro_destek(new.team_id,new.a,new.kind,new.ka); end if;
  if tg_op='INSERT' or new.kb is distinct from old.kb then new.kb:=private.ult_kadro_destek(new.team_id,new.b,new.kind,new.kb); end if;
  return new;
end $f$;

create trigger ult_cm_destek before insert or update of ka, kb on private.ult_cm
  for each row execute function private.ult_cm_destek_tetik();

do $g$ begin
  revoke all on function private.ult_destek_izin(integer,uuid) from public;
  revoke all on function private.ult_kadro_destek(integer,uuid,text,jsonb) from public;
  revoke all on function private.ult_cm_destek_tetik() from public;
end $g$;
