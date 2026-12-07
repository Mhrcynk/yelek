-- Ultimate+ onarım 1'in geri alınması: canlının 7 Aralık 2026'daki hâline birebir döner.
-- (Uygulanırsa 15 dakika hatırlatması yeniden hata vermeye başlar.)
begin;

CREATE OR REPLACE FUNCTION private.ult_cm_hatirlat()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c private.ult_cfg; lg private.ult_lig; kp private.ult_kupa; w int; t0 timestamptz; ub uuid[]; r int; s int; z record; ps uuid[]; ws timestamptz; sk record;
begin
  for c in select * from private.ult_cfg loop
   begin
    if c.lig_d is not null and c.lig_since is not null then
      select * into lg from private.ult_lig where team_id=c.team_id order by season desc limit 1;
      if lg.season is not null then
        w:=private.ult_wk()-lg.start_wk; ws:=to_timestamp(((lg.start_wk+w)*7-3)*86400.0);
        for r in 0..coalesce((select q.nr from private.ult_lig_tur(lg,0) q),0)-1 loop
          select * into z from private.ult_lig_tur(lg,r);
          continue when z.wk is distinct from w or ws<c.lig_since or (z.yari=1 and c.lig_d2 is null);
          t0:=ws+make_interval(days=>(case when z.yari=1 then c.lig_d2 else c.lig_d end)::int,mins=>c.lig_m::int-180);
          if t0-now()>interval '10 minutes' and t0-now()<=interval '15 minutes' then
            select array_agg(m.user_id) into ub from private.members m where m.team_id=c.team_id and m.status='onayli' and m.player_id=any(lg.players);
            if ub is not null then perform private.push_send(ub,'Lig maçları 15 dakika sonra','Saat '||to_char(t0 at time zone 'Europe/Istanbul','HH24.MI')||' · kararları canlı vermek için gel',private.team_url(c.team_id,'#mac/ultimate/lig'),'ult-cm-lig-'||lg.season||'-'||r); end if;
          end if;
        end loop;
      end if;
    end if;
    if c.kp_d is not null and c.kp_since is not null then
      select * into kp from private.ult_kupa where team_id=c.team_id order by start_at desc limit 1;
      -- ayardan önce başlamış kupa da (2. turdan itibaren) canlı; saatsiz turlar ult_cm_t0'dan null döner
      if kp.id is not null then
        for r in 1..4 loop
          select * into z from private.ult_cm_t0(c.team_id,'kp','kp|'||kp.id||'|'||r||'|0');
          continue when z.t0 is null or not (z.t0-now()>interval '10 minutes' and z.t0-now()<=interval '15 minutes');
          t0:=z.t0; ps:='{}';
          for s in 0..(16>>r)-1 loop
            select * into z from private.ult_cm_t0(c.team_id,'kp','kp|'||kp.id||'|'||r||'|'||s);
            if z.a is not null and z.b is not null and not exists(select 1 from private.ult_events e where e.team_id=c.team_id and e.kind='kp' and e.k='kp|'||kp.id||'|'||r||'|'||s) then ps:=ps||z.a||z.b; end if;
          end loop;
          select array_agg(m.user_id) into ub from private.members m where m.team_id=c.team_id and m.status='onayli' and m.player_id=any(ps);
          if ub is not null then perform private.push_send(ub,'Kupa maçın 15 dakika sonra','Saat '||to_char(t0 at time zone 'Europe/Istanbul','HH24.MI')||' · kararları canlı vermek için gel',private.team_url(c.team_id,'#mac/ultimate/kupa'),'ult-cm-kp-'||kp.id||'-'||r); end if;
        end loop;
      end if;
    end if;
   exception when others then null; end;
  end loop;
  for sk in select * from private.ult_cm x where x.kind='sk' and x.r2 is null and x.t0-now()>interval '10 minutes' and x.t0-now()<=interval '15 minutes' loop
    begin
      select array_agg(m.user_id) into ub from private.members m where m.team_id=sk.team_id and m.status='onayli' and m.player_id in (sk.a,sk.b);
      if ub is not null then perform private.push_send(ub,'Süper Kupa 15 dakika sonra','Saat '||to_char(sk.t0 at time zone 'Europe/Istanbul','HH24.MI')||' · kararları canlı vermek için gel',private.team_url(sk.team_id,'#mac/ultimate'),'ult-cm-'||replace(sk.k,'|','-')); end if;
    exception when others then null; end;
  end loop;
  delete from private.ult_cm where kind in ('ch','hz') and t0 is null and cg<now()-interval '1 day';
  delete from private.ult_nabiz where at<now()-interval '1 day';
end $function$
;

alter table private.ult_events_bak_20261126 disable row level security;
alter table private.ult_lig_bak_20261126 disable row level security;
alter table private.ult_state_bak_20261126 disable row level security;
alter table private.ult_state_bak_20261129 disable row level security;
alter table private.ult_sir disable row level security;

grant execute on function public.ult_cm_oto(text,uuid,jsonb,jsonb,integer) to public, anon;
grant execute on function public.ult_davet_gonder(text,uuid,jsonb) to public, anon;
grant execute on function public.ult_davet_kabul(text,jsonb) to public, anon;
grant execute on function public.ult_davet_red(text) to public, anon;
grant execute on function public.ult_dr_basla(uuid,integer) to public, anon;
grant execute on function public.ult_dr_cm(integer,uuid,jsonb,jsonb,integer) to public, anon;
grant execute on function public.ult_duyur(uuid,text) to public, anon;
grant execute on function public.ult_imza() to public, anon;

commit;
