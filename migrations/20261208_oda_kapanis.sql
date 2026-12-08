-- Maç Sonu odasının kapanış anı, mesajların silindiği anla aynı olsun (8 Aralık 2026, A4 a3).
-- Silme mantığı (private.room_cleanup, private.tr_room_clean) DEĞİŞMEZ.
-- Önce: Maç Sonu odası maç gününden 2 gün sonra 00.00'a kadar açık görünüyordu,
--       ama room_cleanup mesajları maç bitişinden 24 saat sonra siliyordu.
-- Sonra: oda, bu iki andan hangisi önce gelirse o anda kapanır. Sonraki kadro açıklanınca
--       (tr_room_clean) yine hemen kapanır. room_cleanup saatte bir çalıştığı için
--       silme her zaman kapanıştan sonra olur.

create or replace function private.room_until(m public.matches)
 returns timestamptz
 language sql
 stable
 set search_path to ''
as $$
  select least(((m.date+2)::timestamp at time zone 'Europe/Istanbul'),
               coalesce(m.finished_at, private.match_ts(m.date,m.time)) + interval '1 day')
$$;

create or replace function private.room_side(m public.matches, pl uuid)
 returns text
 language sql
 stable security definer
 set search_path to ''
as $$
  select case when pl is null or coalesce(m.archived,false) or coalesce(m.kind,'ic') in ('dis','ext') then null
    when m.state='bitti' and private.room_until(m)>now()
      and not exists(select 1 from public.matches n where n.team_id=m.team_id and n.id<>m.id and n.state='takim' and not coalesce(n.archived,false)) then 'H'
    when m.state<>'takim' then null
    when coalesce(m.team_a,'[]'::jsonb) ? pl::text then 'A' when coalesce(m.team_b,'[]'::jsonb) ? pl::text then 'B'
    else (select g.side from private.room_guests g where g.match_id=m.id and g.player_id=pl) end
$$;

create or replace function private.room_after_json(m public.matches, pl uuid)
 returns jsonb
 language sql
 stable security definer
 set search_path to ''
as $$
  select jsonb_build_object('ok',true,'open',false,'after',true,
    'until',private.room_until(m),
    'side',case when coalesce(m.team_a,'[]'::jsonb) ? pl::text then 'A' when coalesce(m.team_b,'[]'::jsonb) ? pl::text then 'B' end,
    'A',private.room_json_core(m,'A',pl)-'cap','B',private.room_json_core(m,'B',pl)-'cap',
    'H',private.room_json_core(m,'H',pl)||jsonb_build_object('guest',false,'guests','[]'::jsonb,'notes','{}'::jsonb,'marks','{}'::jsonb,'tasks','[]'::jsonb))
$$;

revoke all on function private.room_until(public.matches) from public;
