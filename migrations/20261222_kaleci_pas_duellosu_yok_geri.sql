-- Geri alma: 20261222_kaleci_pas_duellosu_yok.sql
do $do$
declare d text; n text;
begin
  d := pg_get_functiondef((select p.oid from pg_proc p join pg_namespace s on s.oid=p.pronamespace where s.nspname='private' and p.proname='duel_kinds'));
  n := replace(replace(d, 'return array[''kk''];', 'return array[''kk'',''isa'',''pas''];'), 'return array[]::text[];', 'return array[''isa'',''pas''];');
  if n = d then raise exception 'duel_kinds beklenen halde degil'; end if;
  execute n;
end $do$;
