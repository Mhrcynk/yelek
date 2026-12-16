-- D2 · Cevapsız düello teklifi için gönderene bildirim gitmez (16 Aralık 2026, kullanıcı kararı)
-- Teklif 1 saat sonra yine iptal olur, hak geri gelir; durum Düello ekranındaki Bildirimler listesinde görünür.
-- Yalnız duel_expire değişir; eski düello taraması (duel_void_old) aynen çağrılır.
create or replace function private.duel_expire()
 returns integer
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare n int := 0;
begin
  update private.duels set status = 'iptal', answered_at = now()
   where status = 'bekliyor' and expires_at <= now();
  get diagnostics n = row_count;
  begin perform private.duel_void_old(); exception when others then null; end;
  return n;
end $function$;
