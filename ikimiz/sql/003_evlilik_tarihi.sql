-- Evlilik tarihi (çiftin ortak bilgisi) ve özel gün bildirimlerinin yeni hali.
-- Hazırlık adımları kalktı (ikimiz_days.steps artık kullanılmıyor).
-- Bildirimler: özel günlere 7 gün ve 1 gün kala, o gün; evlilik yıl dönümüne 1 gün kala ve o gün; evliliğin her 100. günü.

alter table public.ikimiz_couples add column wedding_date date;
grant update (wedding_date) on public.ikimiz_couples to authenticated;
create policy couples_edit on public.ikimiz_couples for update to authenticated
  using (id = (select ikimiz.my_couple())) with check (id = (select ikimiz.my_couple()));

create or replace function ikimiz.tick() returns void
language plpgsql security definer set search_path = '' as $$
declare r record; occ date; lft int; n int; yrs int; who uuid[];
  nl timestamp := now() at time zone 'Europe/Istanbul'; d date := nl::date; t time := nl::time;
begin
  if t >= time '23:00' or t < time '08:00' then return; end if;

  -- 1) notların hatırlatması (geç kalanlar 6 saate kadar)
  for r in select * from public.ikimiz_notes n
           where not n.done and n.remind_at is not null and n.remind_at <= now() and n.remind_at > now() - interval '6 hours' loop
    insert into ikimiz.push_log (key) values ('n:' || r.id || ':' || r.remind_at) on conflict do nothing;
    if found then
      perform ikimiz.push(array[r.user_id], case r.kind when 'soz' then 'Verdiğin söz' else 'Unutma' end,
                          r.body, './#/aklimda', 'ikimiz-n-' || r.id, 'hatirlatma');
    end if;
  end loop;

  if t >= time '09:00' then
    -- 2) özel günler: 7 gün kala, 1 gün kala, o gün
    for r in select * from public.ikimiz_days loop
      occ := ikimiz.next_occ(r.day, r.repeat, d);
      continue when occ is null;
      lft := occ - d;
      continue when lft not in (0, 1, 7);
      insert into ikimiz.push_log (key) values ('d' || lft || ':' || r.id || ':' || occ) on conflict do nothing;
      if found then
        perform ikimiz.push(array[r.user_id],
          case lft when 0 then 'Bugün ' || r.title when 1 then 'Yarın ' || r.title else r.title || ': 1 hafta kaldı' end,
          case lft when 0 then 'Güzel bir gün olsun.' when 1 then 'Unutmadın, değil mi?' else 'Planlamak için hâlâ vaktin var.' end,
          './#/gunler', 'ikimiz-d-' || r.id, 'hatirlatma');
      end if;
    end loop;

    -- 3) evlilik: yıl dönümü (1 gün kala, o gün) ve her 100. gün
    for r in select c.id, c.wedding_date from public.ikimiz_couples c where c.wedding_date is not null loop
      select array_agg(user_id) into who from public.ikimiz_members where couple_id = r.id;
      occ := ikimiz.next_occ(r.wedding_date, 'yillik', d);
      lft := occ - d;
      yrs := extract(year from occ)::int - extract(year from r.wedding_date)::int;
      if lft in (0, 1) and yrs > 0 then
        insert into ikimiz.push_log (key) values ('w' || lft || ':' || r.id || ':' || occ) on conflict do nothing;
        if found then
          perform ikimiz.push(who,
            case lft when 0 then 'Evlilik yıl dönümünüz kutlu olsun' else 'Yarın evlilik yıl dönümünüz' end,
            case lft when 0 then yrs || '. yılınız. İyi ki birliktesiniz.' else yrs || '. yılınız başlıyor.' end,
            './#/gunler', 'ikimiz-evlilik', 'hatirlatma');
        end if;
      end if;
      n := d - r.wedding_date;
      if n > 0 and n % 100 = 0 then
        insert into ikimiz.push_log (key) values ('w100:' || r.id || ':' || n) on conflict do nothing;
        if found then
          perform ikimiz.push(who, 'Bugün evliliğinizin ' || replace(to_char(n, 'FM999,999'), ',', '.') || '. günü',
            'Küçük bir kutlamayı hak ediyor.', './#/gunler', 'ikimiz-evlilik', 'hatirlatma');
        end if;
      end if;
    end loop;
  end if;

  -- 4) günün jesti, 12.30
  if t >= time '12:30' and t < time '14:00' then
    for r in select m.user_id from public.ikimiz_members m loop
      insert into ikimiz.push_log (key) values ('j:' || r.user_id || ':' || d) on conflict do nothing;
      if found then perform ikimiz.push(array[r.user_id], 'Bugünün küçük jesti', 'İki dakikalık bir fikir seni bekliyor.', './#/bugun', 'ikimiz-jest', 'jest'); end if;
    end loop;
  end if;

  -- 5) günün sorusu, 21.00 (yanıtlamayanlara, çift tamamsa)
  if t >= time '21:00' then
    for r in select m.user_id, m.couple_id,
               (select p.name from public.ikimiz_members p where p.couple_id = m.couple_id and p.user_id <> m.user_id) pn,
               exists (select 1 from public.ikimiz_answers a
                       where a.couple_id = m.couple_id and a.qdate = d and a.user_id <> m.user_id) pa
             from public.ikimiz_members m
             where (select count(*) from public.ikimiz_members x where x.couple_id = m.couple_id) = 2
               and not exists (select 1 from public.ikimiz_answers a where a.couple_id = m.couple_id and a.qdate = d and a.user_id = m.user_id) loop
      insert into ikimiz.push_log (key) values ('q:' || r.user_id || ':' || d) on conflict do nothing;
      if found then perform ikimiz.push(array[r.user_id], 'Günün sorusu',
        case when r.pa then r.pn || ' yanıtladı, sıra sende.' else 'Bugünün sorusu seni bekliyor. İkiniz de yazınca açılır.' end,
        './#/ikimiz', 'ikimiz-soru', 'soru'); end if;
    end loop;
  end if;

  delete from ikimiz.push_log where sent_at < now() - interval '60 days';
end $$;
revoke all on function ikimiz.tick() from public, anon, authenticated;
