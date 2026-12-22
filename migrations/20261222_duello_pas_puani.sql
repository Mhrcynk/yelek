-- 22 Aralık 2026 · İsabet düellosu Pas Puanı'yla (Mihraç: "Pas isabetinde ... pas sayısı ile isabete beraber bakmıyor", "Hepsini hazırla")
-- Pas Puanı = isabetli pas − kaçan pasın yarısı. app.js'teki psOf ile aynı kural.
-- Yalnız 2. sezondan sonraki maçlar; 1. sezonun sonuçlanmış düelloları (yüzdeyle) aynı kalır.
-- duel_win ve duel_notify'da yalnız sayının okunduğu yer ve düellonun adı değişir. Geri alma: 20261222_duello_pas_puani_geri.sql
begin;
create or replace function private.duel_trk(m public.matches, p uuid, k text) returns numeric
 language sql stable set search_path to ''
as $f$
  select case when k = 'isa' and coalesce(m.season, 2) >= 2
    then (select a - (t.pas - a) / 2 from (select (m.track->(p::text)->>'pas')::numeric pas, round((m.track->(p::text)->>'pas')::numeric * (m.track->(p::text)->>'isa')::numeric / 100) a) t)
    else (m.track->(p::text)->>k)::numeric end
$f$;
revoke all on function private.duel_trk(public.matches, uuid, text) from public;

do $do$
declare d text; n text;
begin
  d := pg_get_functiondef('private.duel_win(private.duels,public.matches)'::regprocedure);
  n := replace(d, 'va:=(m.track->(d.a::text)->>d.kind)::numeric; vb:=(m.track->(d.b::text)->>d.kind)::numeric;', 'va:=private.duel_trk(m,d.a,d.kind); vb:=private.duel_trk(m,d.b,d.kind);');
  if n = d then raise exception 'duel_win beklenen halde degil'; end if;
  execute n;
  d := pg_get_functiondef('private.duel_notify(public.matches)'::regprocedure);
  n := replace(d, 'mv := (m.track->(pid::text)->>d.kind)::numeric; ov := (m.track->(ot::text)->>d.kind)::numeric;', 'mv := private.duel_trk(m,pid,d.kind); ov := private.duel_trk(m,ot,d.kind);');
  if n = d then raise exception 'duel_notify beklenen halde degil'; end if;
  n := replace(n, 'İsabet düellosu', 'Pas puanı düellosu');
  execute n;
end $do$;
commit;
