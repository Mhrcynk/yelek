-- 22 Aralık 2026 · Pas Puanı düellosunun bildirim sözü (Mihraç: "bu durum sistemde nereleri etkiliyorsa onları da güncelle")
-- Düello artık yüzdeyle değil Pas Puanı'yla sonuçlanıyor; söz de öyle desin. Yalnız bildirim metni değişir. app.js'teki DU_K.isa ile aynı.
-- Geri alma: 20261222_duello_pas_sozu_geri.sql
do $do$
declare d text; n text;
begin
  d := pg_get_functiondef('public.duel_send(uuid,uuid,text)'::regprocedure);
  n := replace(d, 'Paslarım seninkinden isabetli olur.', 'Pas puanım seninkini geçer.');
  if n = d then raise exception 'duel_send beklenen halde degil'; end if;
  execute n;
end $do$;
