-- D2 · Sonuçlanamayan düello geçersiz + maç sonrası tek bildirim (8 Aralık 2026)
-- ÖN KOŞUL: D1 migration'ı (20261208_d1_duello_krali_unvan.sql) önce uygulanmış olmalı.
-- duel_king_set'e dokunulmaz; kral hesabı yalnız 'kabul' düelloları sayar, 'gecersiz' kendiliğinden dışarıda kalır.
-- 1) Yeni durum: 'gecersiz'. Kayıt silinmez.
--    - Maç bittiğinde oyunculardan biri kadroda değilse düello geçersiz.
--    - Saha verisi girildiği halde saha verisi düellosundaki oyunculardan birinin verisi yoksa geçersiz (yedek vb.).
--    - Maçtan 3 gün sonra hâlâ sonuçlanmamış düello geçersiz (saha verisi hiç girilmezse).
-- 2) Sonuç bildirimi: maçın bütün düelloları belli olunca oyuncu başına TEK bildirim.
-- 3) Eski takılı düellolar (30 Kasım, 2 düello) bildirimsiz geçersiz olur.

alter table private.duels drop constraint if exists duels_status_check;
alter table private.duels add constraint duels_status_check
  check (status = any (array['bekliyor','kabul','red','iptal','gecersiz']));

-- sayı biçimi: 5.50 -> "5,5"
create or replace function private.duel_num(x numeric)
 returns text language sql immutable set search_path to ''
as $f$ select replace(trim(trailing '.' from trim(trailing '0' from to_char(x,'FM999990.00'))),'.',',') $f$;

create or replace function private.duel_notify(m public.matches)
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  d private.duels; trk boolean; ros jsonb; pid uuid; us uuid[];
  w text; va numeric; vb numeric; me_a boolean;
  nw int; nl int; nx int; nv int; nn int; lab text; ot uuid; onm text; tt text; bd text; mv numeric; ov numeric;
begin
  if m.state <> 'bitti' or m.score_a is null or m.score_b is null then return; end if;
  trk := m.track is not null and jsonb_typeof(m.track) = 'object' and m.track <> '{}'::jsonb;
  ros := coalesce(m.team_a,'[]'::jsonb) || coalesce(m.team_b,'[]'::jsonb);

  -- 1) geçersiz: kadrodan çıkan oyuncu
  update private.duels x set status = 'gecersiz'
   where x.match_id = m.id and x.status = 'kabul' and (not (ros ? x.a::text) or not (ros ? x.b::text));
  -- saha verisi girildi ama bu oyuncunun verisi yok
  if trk then
    update private.duels x set status = 'gecersiz'
     where x.match_id = m.id and x.status = 'kabul' and x.kind in ('km','pa','tk','pas','isa')
       and (not (m.track ? x.a::text) or not (m.track ? x.b::text));
  end if;

  -- 2) sonucu belli olmayan düello varsa bekle (ör. saha verisi henüz girilmedi)
  if exists (select 1 from private.duels x where x.match_id = m.id and x.status = 'kabul' and private.duel_win(x, m) is null) then return; end if;
  if not exists (select 1 from private.duels x where x.match_id = m.id and x.status in ('kabul','gecersiz') and x.notified_at is null) then return; end if;

  -- 3) oyuncu başına tek bildirim
  for pid in select p from (
      select x.a p from private.duels x where x.match_id = m.id and x.status in ('kabul','gecersiz') and x.notified_at is null
      union select x.b from private.duels x where x.match_id = m.id and x.status in ('kabul','gecersiz') and x.notified_at is null) z loop
    nw := 0; nl := 0; nx := 0; nv := 0; nn := 0;
    for d in select * from private.duels x where x.match_id = m.id and x.status in ('kabul','gecersiz') and x.notified_at is null and (x.a = pid or x.b = pid) loop
      nn := nn + 1; me_a := d.a = pid;
      if d.status = 'gecersiz' then nv := nv + 1; w := 'v';
      else
        w := private.duel_win(d, m);
        if w = 'x' then nx := nx + 1; elsif (w = 'a') = me_a then nw := nw + 1; else nl := nl + 1; end if;
      end if;
      -- tek düello ise ayrıntı metni için son düelloyu sakla
      lab := case d.kind when 'gol' then 'Gol düellosu' when 'asist' then 'Asist düellosu' when 'ga' then 'Skor katkısı düellosu' when 'km' then 'Koşu düellosu' when 'pa' then 'Pas arası düellosu' when 'tk' then 'Top kapma düellosu' when 'pas' then 'Pas düellosu' when 'isa' then 'İsabet düellosu' when 'tm' then 'Takım düellosu' else 'Kaleci düellosu' end;
      ot := case when me_a then d.b else d.a end;
      mv := null; ov := null;
      if d.status = 'kabul' and d.kind in ('gol','asist','ga','km','pa','tk','pas','isa','tm') then
        if d.kind in ('gol','asist','ga') then
          mv := coalesce(case when d.kind in ('gol','ga') then (m.stats->(pid::text)->>'g')::numeric end,0) + coalesce(case when d.kind in ('asist','ga') then (m.stats->(pid::text)->>'a')::numeric end,0);
          ov := coalesce(case when d.kind in ('gol','ga') then (m.stats->(ot::text)->>'g')::numeric end,0) + coalesce(case when d.kind in ('asist','ga') then (m.stats->(ot::text)->>'a')::numeric end,0);
        elsif d.kind = 'tm' then
          mv := case when coalesce(m.team_a,'[]'::jsonb) ? pid::text then m.score_a else m.score_b end;
          ov := case when coalesce(m.team_a,'[]'::jsonb) ? ot::text then m.score_a else m.score_b end;
        else
          begin mv := (m.track->(pid::text)->>d.kind)::numeric; ov := (m.track->(ot::text)->>d.kind)::numeric; exception when others then mv := null; ov := null; end;
        end if;
      end if;
    end loop;
    if nn = 0 then continue; end if;
    select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakibin') into onm from public.players where id = ot;
    if nn = 1 then
      if nv = 1 then
        tt := '⚔️ Düello sayılmadı';
        bd := lab || ': ' || case when not (ros ? pid::text and ros ? ot::text) then 'oyunculardan biri kadroda değildi.' else 'saha verisi eksik olduğu için sonuç çıkmadı.' end;
      else
        tt := case when nw = 1 then '⚔️ Haklı çıktın' when nl = 1 then '⚔️ Bu sefer olmadı' else '⚔️ Düello berabere' end;
        bd := lab || case when mv is not null and ov is not null then ': sen ' || private.duel_num(mv) || ', ' || onm || ' ' || private.duel_num(ov) else '' end
           || case when nw = 1 then '. ' || onm || ' çok konuştu, sen yaptın.' when nl = 1 then '. Bu sefer ' || onm || ' haklı çıktı.' else '. Kimse haklı çıkmadı.' end;
      end if;
    else
      tt := case when nw > nl then '⚔️ Düellolarda öndesin' when nl > nw then '⚔️ Bu hafta düellolar olmadı' else '⚔️ Düello sonuçların' end;
      bd := nn || ' düello · ' || nw || ' kazandın · ' || nl || ' kaybettin'
         || case when nx > 0 then ' · ' || nx || ' berabere' else '' end
         || case when nv > 0 then ' · ' || nv || ' sayılmadı' else '' end || '.';
    end if;
    select array_agg(mb.user_id) into us from private.members mb where mb.team_id = m.team_id and mb.status = 'onayli' and mb.player_id = pid;
    begin
      if us is not null then perform private.push_send(us, tt, bd, private.team_url(m.team_id,'#mac'), 'duellos-' || m.id); end if;
    exception when others then null; end;
  end loop;

  update private.duels x set notified_at = now()
   where x.match_id = m.id and x.status in ('kabul','gecersiz') and x.notified_at is null;
end $function$;

-- maçtan 3 gün sonra hâlâ sonuçsuz düello: geçersiz, sonra bildirim ve kral
create or replace function private.duel_void_old()
 returns integer
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare mm public.matches; n int := 0; k int;
begin
  for mm in select * from public.matches x where x.state = 'bitti' and x.score_a is not null and x.score_b is not null
      and private.match_ts(x.date, x.time) < now() - interval '3 days'
      and exists (select 1 from private.duels d where d.match_id = x.id and d.status = 'kabul' and d.notified_at is null) loop
    update private.duels d set status = 'gecersiz' where d.match_id = mm.id and d.status = 'kabul' and private.duel_win(d, mm) is null;
    get diagnostics k = row_count; n := n + k;
    begin perform private.duel_notify(mm); exception when others then null; end;
    begin perform private.duel_king_set(mm); exception when others then null; end;
  end loop;
  return n;
end $function$;

-- 5 dakikalık zamanlayıcı duel_expire'ı çağırıyor; eski düello taraması da oraya eklenir
create or replace function private.duel_expire()
 returns integer
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare r record; n int:=0; nm text; us uuid[];
begin
  for r in update private.duels set status='iptal', answered_at=now() where status='bekliyor' and expires_at<=now() returning * loop
    n:=n+1;
    begin
      select coalesce(nullif(trim(name),''),'Rakibin') into nm from public.players where id=r.b;
      select array_agg(mb.user_id) into us from private.members mb where mb.team_id=r.team_id and mb.status='onayli' and mb.player_id=r.a;
      if us is not null then perform private.push_send(us, nm||' cevap vermedi', 'Meydan okuman 1 saat cevapsız kaldı ve iptal oldu. Teklif hakkın geri geldi.', private.team_url(r.team_id,'#mac'), 'duello-'||r.id); end if;
    exception when others then null; end;
  end loop;
  begin perform private.duel_void_old(); exception when others then null; end;
  return n;
end $function$;

-- eski takılı düellolar: bildirimsiz geçersiz (saha verisi girilmiş maçta verisi olmayan oyuncu, ya da kadrodan çıkan)
update private.duels d set status = 'gecersiz', notified_at = coalesce(d.notified_at, now())
  from public.matches m
 where m.id = d.match_id and m.state = 'bitti' and d.status = 'kabul' and d.notified_at is null
   and (
     not ((coalesce(m.team_a,'[]'::jsonb)||coalesce(m.team_b,'[]'::jsonb)) ? d.a::text)
     or not ((coalesce(m.team_a,'[]'::jsonb)||coalesce(m.team_b,'[]'::jsonb)) ? d.b::text)
     or (m.track is not null and m.track <> '{}'::jsonb and d.kind in ('km','pa','tk','pas','isa')
         and (not (m.track ? d.a::text) or not (m.track ? d.b::text)))
   );
