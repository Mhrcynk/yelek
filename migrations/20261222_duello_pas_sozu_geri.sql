-- Geri alma: 20261222_duello_pas_sozu.sql
do $do$
declare d text; n text;
begin
  d := pg_get_functiondef('public.duel_send(uuid,uuid,text)'::regprocedure);
  n := replace(d, 'Pas puanım seninkini geçer.', 'Paslarım seninkinden isabetli olur.');
  if n = d then raise exception 'duel_send beklenen halde degil'; end if;
  execute n;
end $do$;
