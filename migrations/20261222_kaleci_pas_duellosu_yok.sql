-- 22 Aralık 2026 · Kaleci pas düellosu yapmaz (Mihraç: "kaleci pas düellosu yapmasın")
-- İki kaleci: yalnız "az gol yerim". Kaleci ile takım arkadaşı: düello yok. app.js'teki duKinds ile aynı. Eski düellolar değişmez.
-- Geri alma: 20261222_kaleci_pas_duellosu_yok_geri.sql
do $do$
declare d text; n text;
begin
  d := pg_get_functiondef((select p.oid from pg_proc p join pg_namespace s on s.oid=p.pronamespace where s.nspname='private' and p.proname='duel_kinds'));
  n := replace(d, 'array[''kk'',''isa'',''pas'']', 'array[''kk'']');
  if n = d then raise exception 'duel_kinds beklenen halde degil'; end if;
  d := n;
  n := replace(d, 'return array[''isa'',''pas''];', 'return array[]::text[];');
  if n = d then raise exception 'duel_kinds beklenen halde degil'; end if;
  execute n;
end $do$;
