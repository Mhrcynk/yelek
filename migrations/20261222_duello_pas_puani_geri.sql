-- 20261222_duello_pas_puani.sql geri alma: isabet düellosu yine yalnız yüzdeyle
begin;
do $do$
declare d text; n text;
begin
  d := pg_get_functiondef('private.duel_win(private.duels,public.matches)'::regprocedure);
  n := replace(d, 'va:=private.duel_trk(m,d.a,d.kind); vb:=private.duel_trk(m,d.b,d.kind);', 'va:=(m.track->(d.a::text)->>d.kind)::numeric; vb:=(m.track->(d.b::text)->>d.kind)::numeric;');
  if n = d then raise exception 'duel_win beklenen halde degil'; end if;
  execute n;
  d := pg_get_functiondef('private.duel_notify(public.matches)'::regprocedure);
  n := replace(d, 'mv := private.duel_trk(m,pid,d.kind); ov := private.duel_trk(m,ot,d.kind);', 'mv := (m.track->(pid::text)->>d.kind)::numeric; ov := (m.track->(ot::text)->>d.kind)::numeric;');
  if n = d then raise exception 'duel_notify beklenen halde degil'; end if;
  n := replace(n, 'Pas puanı düellosu', 'İsabet düellosu');
  execute n;
end $do$;
drop function private.duel_trk(public.matches, uuid, text);
commit;
