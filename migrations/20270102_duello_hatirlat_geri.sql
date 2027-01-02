-- Geri alma: duel_expire 2 Ocak 2027 öncesi tanımına döner.

CREATE OR REPLACE FUNCTION private.duel_expire()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare n int := 0; d record; us uuid[]; nm text;
begin
  for d in update private.duels set status = 'iptal', answered_at = now()
     where status = 'bekliyor' and expires_at <= now() returning id, team_id, a, b, kind loop
    n := n + 1;
    -- 18 · cevap gelmeyen teklifte teklif edene haber (hak geri gelir)
    begin
      select array_agg(mb.user_id) into us from private.members mb where mb.team_id=d.team_id and mb.status='onayli' and mb.player_id=d.a;
      select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakibin') into nm from public.players where id=d.b;
      if us is not null then perform private.push_send(us,'Cevap gelmedi',nm||' cevap vermedi. Teklif hakkın geri geldi.',private.team_url(d.team_id,'#duello'),'duellokap-'||d.id); end if;
    exception when others then null; end;
  end loop;
  begin perform private.duel_void_old(); exception when others then null; end;
  return n;
end $function$
;

delete from private.push_log where kind like 'duhat-%';
