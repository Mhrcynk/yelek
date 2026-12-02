-- 1) Yedek: Yelek'in yedek anahtarıyla (private.backup_key) bütün İkimiz verisini verir.
--    Yalnızca ikimiz-yedek edge fonksiyonu (service_role) çağırabilir; fotoğrafların imzalı adreslerini o ekler.
create or replace function public.ikimiz_backup_export(p_key text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if p_key is null or length(p_key) < 32 or not exists (select 1 from private.backup_key where id = 1 and hash = encode(sha256(convert_to(p_key, 'UTF8')), 'hex')) then
    perform pg_sleep(1); return jsonb_build_object('ok', false);
  end if;
  return jsonb_build_object('ok', true, 'taken_at', now(),
    'couples',  (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.ikimiz_couples t),
    'members',  (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.ikimiz_members t),
    'notes',    (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.ikimiz_notes t),
    'days',     (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.ikimiz_days t),
    'msgs',     (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.ikimiz_msgs t),
    'todo',     (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.ikimiz_todo t),
    'memories', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.ikimiz_memories t),
    'answers',  (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.ikimiz_answers t),
    'gesture_log', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.ikimiz_gesture_log t),
    'push_prefs',  (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from ikimiz.push_prefs t));
end $$;
revoke all on function public.ikimiz_backup_export(text) from public, anon, authenticated;
grant execute on function public.ikimiz_backup_export(text) to service_role;

-- 2) Canlı güncelleme: ortak tablolar realtime yayınına girer (RLS'e göre yalnızca çiftin kendisine gider)
alter publication supabase_realtime add table public.ikimiz_msgs, public.ikimiz_answers, public.ikimiz_todo,
  public.ikimiz_memories, public.ikimiz_members, public.ikimiz_couples;

-- 3) Anılara açıklama ve tarih
alter table public.ikimiz_memories add column taken_on date;
grant update (caption, taken_on) on public.ikimiz_memories to authenticated;
create policy mem_edit on public.ikimiz_memories for update to authenticated
  using (couple_id = (select ikimiz.my_couple())) with check (couple_id = (select ikimiz.my_couple()));

-- 4) Güncelleme izinlerini alan bazında daralt (dosya yolu, ekleyen kişi ve çift değiştirilemez)
revoke update on public.ikimiz_memories, public.ikimiz_todo, public.ikimiz_msgs from authenticated;
grant update (caption, taken_on) on public.ikimiz_memories to authenticated;
grant update (title, plan, done) on public.ikimiz_todo to authenticated;
