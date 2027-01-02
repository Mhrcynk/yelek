-- Düello: cevap bekleyen teklife tek hatırlatma (2 Ocak 2027, Mihraç: "Hepsini yap")
-- Sürenin son 2 saatinde (gece sayılmaz), yalnız cevap vermeyene; bildirim ilk teklifin yerine geçer (aynı etiket).
-- Geri alma: 20270102_duello_hatirlat_geri.sql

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
  -- cevap bekleyen teklife tek hatırlatma (2 Ocak 2027): sürenin son 2 saatinde, yalnız cevap vermeyene.
  -- Gece (00.00–08.00) süreden sayılmaz; teklif en az 2 saat önce gelmiş olmalı. İşaret: push_log 'duhat-<id>'.
  for d in select x.id, x.team_id, x.match_id, x.a, x.b, x.kind, kal from (
      select y.*, (y.expires_at-now())
        - greatest(interval '0', least(y.expires_at at time zone 'Europe/Istanbul', (y.expires_at at time zone 'Europe/Istanbul')::date + time '08:00')
                               - greatest(now() at time zone 'Europe/Istanbul', ((y.expires_at at time zone 'Europe/Istanbul')::date)::timestamp)) kal
      from private.duels y where y.status = 'bekliyor' and y.expires_at > now() and y.created_at <= now() - interval '2 hours') x
     where x.kal <= interval '2 hours' loop
    begin
      insert into private.push_log(match_id,kind) values(d.match_id,'duhat-'||d.id) on conflict do nothing;
      if found then
        select array_agg(mb.user_id) into us from private.members mb where mb.team_id=d.team_id and mb.status='onayli' and mb.player_id=d.b;
        select coalesce(nullif(trim(name),''),'Biri') into nm from public.players where id=d.a;
        if us is not null then perform private.push_send(us,'⚔️ '||nm||' sana meydan okudu',
          (case d.kind when 'gol' then 'Gol düellosu' when 'asist' then 'Asist düellosu' when 'ga' then 'Skor katkısı düellosu' when 'km' then 'Koşu düellosu' when 'pa' then 'Pas arası düellosu' when 'tk' then 'Top kapma düellosu' when 'pas' then 'Pas düellosu' when 'isa' then 'Pas puanı düellosu' when 'tm' then 'Takım düellosu' when 'df0' then 'Savunma düellosu' else 'Kaleci düellosu' end)
          ||' cevap bekliyor · '||case when d.kal > interval '90 minutes' then '2 saat' when d.kal > interval '45 minutes' then '1 saat' else greatest(1,ceil(extract(epoch from d.kal)/60))::int||' dakika' end||' kaldı.',
          private.team_url(d.team_id,'#duello'),'duello-'||d.id); end if;
      end if;
    exception when others then null; end;
  end loop;
  begin perform private.duel_void_old(); exception when others then null; end;
  return n;
end $function$
;
