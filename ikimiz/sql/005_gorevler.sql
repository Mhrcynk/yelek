-- Görevler: "Birlikte yapalım" listesi (ikimiz_todo) görev listesine dönüştü.
-- assignee: görevi yapacak kişi (boşsa "birlikte"), due_at: ne zamana, done_by/done_at: kim, ne zaman tamamladı.
alter table public.ikimiz_todo
  add column assignee uuid references auth.users(id) on delete set null,
  add column due_at timestamptz,
  add column done_by uuid references auth.users(id) on delete set null,
  add column done_at timestamptz;
grant update (assignee, due_at, done_by, done_at) on public.ikimiz_todo to authenticated;

-- görev yalnızca çiftten birine verilebilir
create or replace function ikimiz.tr_todo_check() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.assignee is not null and not exists (select 1 from public.ikimiz_members where user_id = new.assignee and couple_id = new.couple_id) then
    raise exception 'gecersiz_kisi';
  end if;
  return new;
end $$;
create trigger ikimiz_todo_check before insert or update of assignee on public.ikimiz_todo for each row execute function ikimiz.tr_todo_check();

-- bildirimler: görev verilince (karşı tarafa), tamamlanınca (verene)
drop trigger if exists ikimiz_push_todo on public.ikimiz_todo;
create or replace function ikimiz.tr_todo_push() returns trigger
language plpgsql security definer set search_path = '' as $$
declare who uuid := (select auth.uid()); nm text; to_ uuid[];
begin
  if tg_op = 'INSERT' then
    who := new.added_by;
    select name into nm from public.ikimiz_members where user_id = who;
    if new.assignee is null then
      select array_agg(user_id) into to_ from public.ikimiz_members where couple_id = new.couple_id and user_id <> who;
      perform ikimiz.push(to_, nm || ' birlikte yapılacak bir şey ekledi', new.title, './#/gorevler', 'ikimiz-gorev', 'es');
    elsif new.assignee <> who then
      perform ikimiz.push(array[new.assignee], nm || ' sana bir görev verdi', new.title, './#/gorevler', 'ikimiz-gorev', 'es');
    end if;
  elsif new.done and not old.done then
    who := coalesce(new.done_by, who);
    select name into nm from public.ikimiz_members where user_id = who;
    select array_agg(user_id) into to_ from public.ikimiz_members where couple_id = new.couple_id and user_id <> who;
    perform ikimiz.push(to_, nm || ' görevi tamamladı', new.title, './#/gorevler', 'ikimiz-gorev', 'es');
  end if;
  return new;
exception when others then
  raise warning 'ikimiz gorev bildirimi: %', sqlerrm;
  return new;
end $$;
create trigger ikimiz_push_gorev after insert or update of done on public.ikimiz_todo for each row execute function ikimiz.tr_todo_push();

-- fotoğraf bildirimi artık İkimiz sayfasına götürür
do $$
declare src text := pg_get_functiondef('ikimiz.tr_partner'::regproc);
begin
  execute replace(src, $q$'Fotoğrafa bakmak için dokun.'; u := './#/birlikte'$q$, $q$'Fotoğrafa bakmak için dokun.'; u := './#/ikimiz'$q$);
end $$;

-- zamanı gelen görevler: tick() içine eklenir
do $$
declare src text := pg_get_functiondef('ikimiz.tick'::regproc);
  add text := $q$
  for r in select t.* from public.ikimiz_todo t
           where not t.done and t.due_at is not null and t.due_at <= now() and t.due_at > now() - interval '6 hours' loop
    insert into ikimiz.push_log (key) values ('g:' || r.id || ':' || r.due_at) on conflict do nothing;
    if found then
      perform ikimiz.push(case when r.assignee is null then (select array_agg(user_id) from public.ikimiz_members where couple_id = r.couple_id) else array[r.assignee] end,
                          'Görev zamanı', r.title, './#/gorevler', 'ikimiz-g-' || r.id, 'hatirlatma');
    end if;
  end loop;

  if t >= time '09:00' then$q$;
begin
  if position('''g:''' in src) > 0 then return; end if;
  execute regexp_replace(src, '\n  if t >= time ''09:00'' then', add);
end $$;
