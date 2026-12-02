-- İkimiz bildirimleri. Yelek'in VAPID anahtarlarını (private.push_cfg) kullanır ama abonelikler ayrıdır:
-- İkimiz bildirimi Yelek'e, Yelek bildirimi İkimiz'e düşmez. Gönderici: ikimiz-push edge fonksiyonu.
-- Türler: hatirlatma (notlar, özel gün adımları), es (eşinden gelenler), jest (12.30), soru (21.00)
-- Gece 23.00–08.00 arası bildirim gönderilmez.

create table ikimiz.push_subs (
  endpoint text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  p256dh text not null, auth text not null,
  created_at timestamptz not null default now()
);
create index on ikimiz.push_subs (user_id);
create table ikimiz.push_prefs (
  user_id uuid primary key references auth.users(id) on delete cascade,
  off text[] not null default '{}',
  updated_at timestamptz not null default now()
);
create table ikimiz.push_log (key text primary key, sent_at timestamptz not null default now());
revoke all on ikimiz.push_subs, ikimiz.push_prefs, ikimiz.push_log from public, anon, authenticated;
alter table ikimiz.push_subs enable row level security;
alter table ikimiz.push_prefs enable row level security;
alter table ikimiz.push_log enable row level security;

-- ---------- istemci ----------
create or replace function public.ikimiz_push_key() returns text
language sql stable security definer set search_path = '' as $$
  select vapid_public from private.push_cfg where id = 1 and exists (select 1 from public.ikimiz_members where user_id = (select auth.uid()))
$$;
create or replace function public.ikimiz_push_subscribe(p_endpoint text, p_p256dh text, p_auth text, p_on boolean default true) returns boolean
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid());
begin
  if uid is null or not exists (select 1 from public.ikimiz_members where user_id = uid) then raise exception 'giris_gerekli'; end if;
  if p_on then
    insert into ikimiz.push_subs (endpoint, user_id, p256dh, auth) values (p_endpoint, uid, p_p256dh, p_auth)
      on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth;
  else
    delete from ikimiz.push_subs where endpoint = p_endpoint and user_id = uid;
  end if;
  return true;
end $$;
create or replace function public.ikimiz_push_prefs() returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce((select off from ikimiz.push_prefs where user_id = (select auth.uid())), '{}')
$$;
create or replace function public.ikimiz_push_prefs_set(p_off text[]) returns boolean
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid());
begin
  if uid is null then raise exception 'giris_gerekli'; end if;
  insert into ikimiz.push_prefs (user_id, off, updated_at)
    values (uid, (select coalesce(array_agg(x), '{}') from unnest(p_off) x where x in ('hatirlatma','es','jest','soru')), now())
    on conflict (user_id) do update set off = excluded.off, updated_at = now();
  return true;
end $$;
revoke all on function public.ikimiz_push_key(), public.ikimiz_push_subscribe(text, text, text, boolean),
  public.ikimiz_push_prefs(), public.ikimiz_push_prefs_set(text[]) from public, anon;
grant execute on function public.ikimiz_push_key(), public.ikimiz_push_subscribe(text, text, text, boolean),
  public.ikimiz_push_prefs(), public.ikimiz_push_prefs_set(text[]) to authenticated;

-- ---------- gönderici (yalnızca edge fonksiyonu, service_role) ----------
create or replace function public.ikimiz_push_ctx(p_users uuid[]) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'cfg', (select json_build_object('push_key', push_key, 'vapid_public', vapid_public, 'vapid_private', vapid_private) from private.push_cfg where id = 1),
    'subs', (select coalesce(json_agg(json_build_object('endpoint', endpoint, 'p256dh', p256dh, 'auth', auth)), '[]'::json)
             from ikimiz.push_subs where user_id = any (p_users)))
$$;
create or replace function public.ikimiz_push_drop(p_endpoints text[]) returns void
language sql security definer set search_path = '' as $$ delete from ikimiz.push_subs where endpoint = any (p_endpoints) $$;
revoke all on function public.ikimiz_push_ctx(uuid[]), public.ikimiz_push_drop(text[]) from public, anon, authenticated;
grant execute on function public.ikimiz_push_ctx(uuid[]), public.ikimiz_push_drop(text[]) to service_role;

create or replace function ikimiz.push(p_users uuid[], p_title text, p_body text, p_url text, p_tag text, p_cat text) returns void
language plpgsql security definer set search_path = '' as $$
declare k text; t time := (now() at time zone 'Europe/Istanbul')::time;
begin
  if t >= time '23:00' or t < time '08:00' then return; end if;
  select array_agg(x) into p_users from unnest(p_users) x
   where x is not null
     and not exists (select 1 from ikimiz.push_prefs pp where pp.user_id = x and p_cat = any (pp.off))
     and exists (select 1 from ikimiz.push_subs s where s.user_id = x);
  if p_users is null then return; end if;
  select push_key into k from private.push_cfg where id = 1;
  perform net.http_post(
    url := 'https://tnjpxwxfqbhfxsphbqhq.supabase.co/functions/v1/ikimiz-push',
    body := jsonb_build_object('users', to_jsonb(p_users), 'title', p_title, 'body', left(p_body, 180), 'url', p_url, 'tag', p_tag),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-key', k));
end $$;
revoke all on function ikimiz.push(uuid[], text, text, text, text, text) from public, anon, authenticated;

-- Türkçe "de/da": son ünlüye göre (Hatice de, Mihraç da)
create or replace function ikimiz.de(p_name text) returns text
language sql immutable set search_path = '' as $$
  select case when lower(regexp_replace(p_name, '[^aeıioöuüAEIİOÖUÜ]', '', 'g')) ~ '[aıou]$' then 'da' else 'de' end
$$;

-- ---------- eşinden gelenler ----------
create or replace function ikimiz.tr_partner() returns trigger
language plpgsql security definer set search_path = '' as $$
declare j jsonb := to_jsonb(new); who uuid; nm text; to_ uuid[]; t text; b text; u text; g text; both_ boolean; cid uuid;
begin
  -- alanlar tabloya göre değişir (todo: added_by), o yüzden jsonb üzerinden okunur
  who := coalesce(j->>'added_by', j->>'user_id')::uuid;
  cid := (j->>'couple_id')::uuid;
  select name into nm from public.ikimiz_members where user_id = who;
  select array_agg(user_id) into to_ from public.ikimiz_members where couple_id = cid and user_id <> who;
  if to_ is null then return new; end if;
  if tg_table_name = 'ikimiz_msgs' then
    t := nm || ' sana not bıraktı'; b := j->>'body'; u := './#/ikimiz'; g := 'ikimiz-not';
  elsif tg_table_name = 'ikimiz_answers' then
    both_ := exists (select 1 from public.ikimiz_answers a where a.couple_id = cid and a.qdate = (j->>'qdate')::date and a.user_id <> who);
    t := 'Günün sorusu';
    b := case when both_ then nm || ' ' || ikimiz.de(nm) || ' yanıtladı. Cevaplarınız açıldı.' else nm || ' yanıtladı. Sen yazınca ikiniz de görürsünüz.' end;
    u := './#/ikimiz'; g := 'ikimiz-soru';
  elsif tg_table_name = 'ikimiz_todo' then
    t := nm || ' bir fikir ekledi'; b := j->>'title'; u := './#/birlikte'; g := 'ikimiz-fikir';
  else
    t := nm || ' bir anı ekledi'; b := 'Fotoğrafa bakmak için dokun.'; u := './#/birlikte'; g := 'ikimiz-foto';
  end if;
  perform ikimiz.push(to_, t, b, u, g, 'es');
  return new;
exception when others then
  raise warning 'ikimiz bildirim: %', sqlerrm;  -- bildirim hatası kaydı asla engellemez
  return new;
end $$;
create trigger ikimiz_push_msg after insert on public.ikimiz_msgs for each row execute function ikimiz.tr_partner();
create trigger ikimiz_push_ans after insert on public.ikimiz_answers for each row execute function ikimiz.tr_partner();
create trigger ikimiz_push_todo after insert on public.ikimiz_todo for each row execute function ikimiz.tr_partner();
create trigger ikimiz_push_mem after insert on public.ikimiz_memories for each row execute function ikimiz.tr_partner();

-- ---------- zamanlanmış hatırlatmalar ----------
create or replace function ikimiz.next_occ(p_day date, p_rep text, p_today date) returns date
language plpgsql immutable set search_path = '' as $$
declare x date; dd int := least(extract(day from p_day)::int, 28); yy int;
begin
  if p_rep = 'yok' then return case when p_day >= p_today then p_day end; end if;
  if p_rep = 'aylik' then
    x := make_date(extract(year from p_today)::int, extract(month from p_today)::int, dd);
    if x < p_today then x := (x + interval '1 month')::date; end if;
    return x;
  end if;
  yy := extract(year from p_today)::int - extract(year from p_day)::int;
  x := (p_day + make_interval(years => yy))::date;
  if x < p_today then x := (p_day + make_interval(years => yy + 1))::date; end if;
  return x;
end $$;

create or replace function ikimiz.tick() returns void
language plpgsql security definer set search_path = '' as $$
declare r record; s jsonb; k int; occ date; lft int;
  nl timestamp := now() at time zone 'Europe/Istanbul'; d date := nl::date; t time := nl::time;
  def jsonb := '[{"t":"Fikir seç","d":21},{"t":"Yer ayırt","d":7},{"t":"Çiçek ve not hazırla","d":2}]';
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

  -- 2) özel günler: o gün ve hazırlık adımları (09.00'dan sonra)
  if t >= time '09:00' then
    for r in select * from public.ikimiz_days loop
      occ := ikimiz.next_occ(r.day, r.repeat, d);
      continue when occ is null;
      lft := occ - d;
      if lft = 0 then
        insert into ikimiz.push_log (key) values ('d0:' || r.id || ':' || occ) on conflict do nothing;
        if found then perform ikimiz.push(array[r.user_id], 'Bugün ' || r.title, 'Güzel bir gün olsun. Hazırlıklarına bir göz at.', './#/gunler', 'ikimiz-d-' || r.id, 'hatirlatma'); end if;
      end if;
      k := 0;
      for s in select * from jsonb_array_elements(case when jsonb_array_length(r.steps) > 0 then r.steps else def end) loop
        if (s->>'d')::int = lft and lft > 0 and coalesce(s->>'done', '') <> occ::text then
          insert into ikimiz.push_log (key) values ('ds:' || r.id || ':' || occ || ':' || k) on conflict do nothing;
          if found then perform ikimiz.push(array[r.user_id], r.title || ': ' || lft || ' gün kaldı',
                                            'Sıradaki adım: ' || (s->>'t'), './#/gunler', 'ikimiz-d-' || r.id, 'hatirlatma'); end if;
        end if;
        k := k + 1;
      end loop;
    end loop;
  end if;

  -- 3) günün jesti, 12.30
  if t >= time '12:30' and t < time '14:00' then
    for r in select m.user_id from public.ikimiz_members m loop
      insert into ikimiz.push_log (key) values ('j:' || r.user_id || ':' || d) on conflict do nothing;
      if found then perform ikimiz.push(array[r.user_id], 'Bugünün küçük jesti', 'İki dakikalık bir fikir seni bekliyor.', './#/bugun', 'ikimiz-jest', 'jest'); end if;
    end loop;
  end if;

  -- 4) günün sorusu, 21.00 (yanıtlamayanlara, çift tamamsa)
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

select cron.schedule('ikimiz-bildirim', '*/10 * * * *', 'select ikimiz.tick()');
