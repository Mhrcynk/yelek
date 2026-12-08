-- Ana Uygulama A4 · İletişim (8 Aralık 2026 kararları, claude/kararlar-8-aralik.md satır 14)
-- Canlıya UYGULANMADI. Kontrol Merkezi apply_migration ile uygular.
--
-- 1. Sessiz saat (öneri 3 A): sessiz saati açık oyuncuya 23.00 – 08.00 arası giden
--    MAÇ bildirimleri (kadro, sonuç, oylama; push_cat = 'mac') kaybolmaz, 08.00'e ertelenir.
--    Sohbet, tepki ve diğerleri eskisi gibi düşer. Aynı etiketli iki bildirim birleşir (son hali gider).
--    Sabah gönderilirken oylama kapanmışsa "Oylama açıldı" atlanır.
-- 2. Toplu bildirim (öneri 5): oda mesajında ilk mesaj hemen, sonraki mesajlar 10 dakikalık
--    pencerede birikir ve tek bildirim olur ("3 yeni mesaj"). Etiket (@isim, yanıt, @herkes) ve
--    duyuru hemen gider. Yöntem genel: Tahmin T3 Ö3 B aynı işlevleri kullanır (aşağıdaki not).
-- 3. Sabah bülteni (öneri 4 B): başka bölümler maç gecesi bildirim yerine bültene satır ekleyebilir
--    (private.bulten_ekle). Bülten zaten gittiyse ya da maç eskiyse satır hemen bildirim olarak gider.
--    Fantezi sonucu ve turnuva satırlarını F3 bu işlevle ekler (fantasy_announce, fantasy_cup_announce).
--
-- Dokunulan işlevler: private.push_send, private.push_bulten, public.room_send, public.room_hsend.
-- Yeni: private.push_queue, private.push_recent, private.bulten_satir (tablolar),
--       private.push_sessiz_an, private.push_sabah8, private.push_kuyruga, private.push_toplu,
--       private.push_flush, private.bulten_ekle; zamanlanmış iş 'yelek-bildirim-kuyruk' (her dakika).
-- room_send / room_hsend: canlıdaki hallerinin (8 Ara 07.50, md5 71bc76c5…, 15fc2b28…) yalnız bildirim satırları değişti.
--   Başlık kısaldı: önek zaten "💬 Soyunma odası" (push_baslik); "Ali · soyunma odası" yerine "Ali".
--
-- Diğer sohbetler için kullanım:
--   private.push_toplu(kullanıcılar, başlık, metin, url, etiket, toplu_başlık, toplu_metin, pencere)
--     · ilk bildirim hemen; pencere içindeki sonrakiler birikir, pencere bitince tek bildirim.
--     · toplu_başlık içindeki {n} biriken sayıyla değişir ("{n} yeni mesaj").
--     · Tek bildirim birikmişse kendi başlık ve metniyle gider.
--   private.push_kuyruga(kullanıcı, etiket, başlık, metin, url, toplu_başlık, toplu_metin, zaman)
--     · belirli bir zamanda gönderilecek birleşen bildirim (ör. "günde bir toplu": zaman = yarın 19.00).
--   private.bulten_ekle(maç, oyuncu, tür, satır, başlık, url, etiket)
--     · bülten gitmediyse satır bültene eklenir; gittiyse başlık+satır hemen bildirim olur.

-- ---------- tablolar ----------
create table if not exists private.push_queue(
  user_id uuid not null,
  tag text not null,
  title text not null,
  body text,
  url text,
  n int not null default 1,
  stitle text,
  sbody text,
  due timestamptz not null,
  created_at timestamptz not null default now(),
  primary key(user_id, tag));
create index if not exists push_queue_due on private.push_queue(due);

create table if not exists private.push_recent(
  user_id uuid not null,
  tag text not null,
  sent_at timestamptz not null default now(),
  primary key(user_id, tag));

create table if not exists private.bulten_satir(
  match_id uuid not null,
  player_id uuid not null,
  kind text not null,
  txt text not null,
  created_at timestamptz not null default now(),
  primary key(match_id, player_id, kind));

alter table private.push_queue enable row level security;
alter table private.push_recent enable row level security;
alter table private.bulten_satir enable row level security;
revoke all on private.push_queue, private.push_recent, private.bulten_satir from public, anon, authenticated;

-- ---------- yardımcılar ----------
create or replace function private.push_sessiz_an()
 returns boolean language sql stable set search_path to ''
as $$ select (now() at time zone 'Europe/Istanbul')::time >= time '23:00' or (now() at time zone 'Europe/Istanbul')::time < time '08:00' $$;

-- bir sonraki 08.00 (İstanbul)
create or replace function private.push_sabah8()
 returns timestamptz language sql stable set search_path to ''
as $$
  select (((now() at time zone 'Europe/Istanbul')::date
           + case when (now() at time zone 'Europe/Istanbul')::time >= time '08:00' then 1 else 0 end)
          + time '08:00') at time zone 'Europe/Istanbul'
$$;

-- birleşen kuyruk kaydı: aynı kullanıcı + etiket varsa sayaç artar, son metin kalır, zaman öne çekilmez
create or replace function private.push_kuyruga(p_user uuid, p_tag text, p_title text, p_body text, p_url text,
  p_stitle text, p_sbody text, p_due timestamptz)
 returns void language sql security definer set search_path to ''
as $$
  insert into private.push_queue(user_id,tag,title,body,url,n,stitle,sbody,due)
  values(p_user,p_tag,p_title,p_body,p_url,1,p_stitle,p_sbody,p_due)
  on conflict(user_id,tag) do update set
    title=excluded.title, body=excluded.body, url=excluded.url,
    n=private.push_queue.n+case when excluded.stitle is null then 0 else 1 end,
    stitle=excluded.stitle, sbody=excluded.sbody,
    due=least(private.push_queue.due, excluded.due)
$$;

-- ---------- gönderim ----------
create or replace function private.push_send(p_users uuid[], p_title text, p_body text, p_url text, p_tag text)
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare c record; cat text:=private.push_cat(coalesce(p_tag,'')); u uuid;
begin
  if p_users is null or cardinality(p_users)=0 then return; end if;
  if cat is not null then
    select array_agg(x) into p_users from unnest(p_users) x
      where x is not null and not exists(select 1 from private.push_prefs pp where pp.user_id=x and cat=any(pp.off));
    if p_users is null then return; end if;
  end if;
  if private.push_sessiz_an() then
    -- sessiz saat: maç bildirimi sabah 08.00'e ertelenir, diğerleri düşer (A4 öneri 3 A)
    if cat='mac' then
      for u in select x from unnest(p_users) x
          where x is not null and exists(select 1 from private.push_prefs pp where pp.user_id=x and pp.quiet)
            and exists(select 1 from private.push_subs s where s.user_id=x) loop
        perform private.push_kuyruga(u,p_tag,p_title,p_body,p_url,null,null,private.push_sabah8());
      end loop;
    end if;
    select array_agg(x) into p_users from unnest(p_users) x
      where x is not null and not exists(select 1 from private.push_prefs pp where pp.user_id=x and pp.quiet);
    if p_users is null then return; end if;
  end if;
  if not exists(select 1 from private.push_subs where user_id=any(p_users)) then return; end if;
  p_title:=private.push_baslik(p_tag,p_title);
  select * into c from private.push_cfg where id=1;
  perform net.http_post(url:=c.fn_url,body:=jsonb_build_object('users',to_jsonb(p_users),'title',p_title,'body',p_body,'url',p_url,'tag',p_tag),
    headers:=jsonb_build_object('Content-Type','application/json','x-push-key',c.push_key));
end $function$;

-- ilk bildirim hemen, pencere içindekiler birikir (A4 öneri 5; T3 Ö3 B de kullanır)
create or replace function private.push_toplu(p_users uuid[], p_title text, p_body text, p_url text, p_tag text,
  p_stitle text, p_sbody text, p_window interval default interval '10 minutes')
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare u uuid; hemen uuid[]:='{}'; son timestamptz;
begin
  if p_users is null or cardinality(p_users)=0 then return; end if;
  for u in select distinct x from unnest(p_users) x where x is not null loop
    if exists(select 1 from private.push_queue q where q.user_id=u and q.tag=p_tag) then
      perform private.push_kuyruga(u,p_tag,p_title,p_body,p_url,p_stitle,p_sbody,now()+p_window);
    else
      select r.sent_at into son from private.push_recent r where r.user_id=u and r.tag=p_tag;
      if son is not null and son>now()-p_window then
        perform private.push_kuyruga(u,p_tag,p_title,p_body,p_url,p_stitle,p_sbody,son+p_window);
      else
        hemen:=hemen||u;
      end if;
    end if;
  end loop;
  if cardinality(hemen)>0 then
    perform private.push_send(hemen,p_title,p_body,p_url,p_tag);
    insert into private.push_recent(user_id,tag,sent_at) select x,p_tag,now() from unnest(hemen) x
      on conflict(user_id,tag) do update set sent_at=now();
  end if;
end $function$;

-- her dakika: zamanı gelen kuyruk kayıtları gönderilir
create or replace function private.push_flush()
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare q private.push_queue; mid uuid;
begin
  for q in delete from private.push_queue where due<=now() returning * loop
    begin
      -- sabaha ertelenen "Oylama açıldı": oylama kapandıysa gönderilmez
      if q.tag ~ '^oylama-' then
        mid:=nullif(substring(q.tag from '^oylama-(.*)$'),'')::uuid;
        if exists(select 1 from public.matches x where x.id=mid and x.vote_closed_at is not null) then continue; end if;
      end if;
      perform private.push_send(array[q.user_id],
        case when q.n>1 and q.stitle is not null then replace(q.stitle,'{n}',q.n::text) else q.title end,
        case when q.n>1 and q.sbody is not null then q.sbody else q.body end,
        q.url,q.tag);
      insert into private.push_recent(user_id,tag,sent_at) values(q.user_id,q.tag,now())
        on conflict(user_id,tag) do update set sent_at=now();
    exception when others then null; end;
  end loop;
  delete from private.push_recent where sent_at<now()-interval '2 days';
end $function$;

-- ---------- sabah bülteni ----------
create or replace function private.bulten_ekle(p_match uuid, p_player uuid, p_kind text, p_txt text, p_title text, p_url text, p_tag text)
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare m public.matches; us uuid[];
begin
  if p_match is null or p_player is null or coalesce(trim(p_txt),'')='' then return; end if;
  select * into m from public.matches where id=p_match;
  if not found then return; end if;
  if exists(select 1 from private.push_log l where l.match_id=p_match and l.kind='bulten')
     or m.date < (now() at time zone 'Europe/Istanbul')::date-2 then
    select array_agg(user_id) into us from private.members where status='onayli' and team_id=m.team_id and player_id=p_player;
    perform private.push_send(us,p_title,p_txt,p_url,p_tag);
  else
    insert into private.bulten_satir(match_id,player_id,kind,txt) values(p_match,p_player,p_kind,trim(p_txt))
      on conflict(match_id,player_id,kind) do update set txt=excluded.txt, created_at=now();
  end if;
end $function$;

-- push_bulten: canlıdaki hali + oyuncunun bülten satırları (fantezi puanı, turnuva vb.) + not kesin nottan (notes)
create or replace function private.push_bulten()
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare m public.matches; r record; na text; nb text; base text; nt text; ek text; nloc timestamp:=now() at time zone 'Europe/Istanbul'; sl int; nd int;
begin
  -- maçtan sonraki sabah 09:00'dan itibaren, gece 22:00'ye kadar; iki günden eski maça gönderilmez
  if extract(hour from nloc)<9 or extract(hour from nloc)>=22 then return; end if;
  for m in select * from public.matches x where x.state='bitti' and not coalesce(x.archived,false) and coalesce(x.kind,'ic')='ic'
      and not (x.vote_on and x.vote_closed_at is null)
      and x.date::date < nloc::date and x.date::date >= nloc::date-2
      and not exists(select 1 from private.push_log l where l.match_id=x.id and l.kind='bulten') loop
    insert into private.push_log(match_id,kind) values(m.id,'bulten') on conflict do nothing;
    if not found then continue; end if;
    select coalesce(nullif(m.name_a,''),st.team_a_name,'A takımı'),coalesce(nullif(m.name_b,''),st.team_b_name,'B takımı'),coalesce(st.season_len,8) into na,nb,sl from public.settings st where st.id=m.team_id;
    base := case when coalesce(m.score_a,0)>coalesce(m.score_b,0) then na||' '||coalesce(m.score_a,0)||'–'||coalesce(m.score_b,0)||' kazandı.'
                 when coalesce(m.score_a,0)<coalesce(m.score_b,0) then nb||' '||coalesce(m.score_b,0)||'–'||coalesce(m.score_a,0)||' kazandı.'
                 else na||' – '||nb||' '||coalesce(m.score_a,0)||'–'||coalesce(m.score_b,0)||' berabere bitti.' end;
    for r in select user_id, player_id from private.members where status='onayli' and team_id=m.team_id loop
      nt := '';
      begin
        -- not: maçın kesin notu (notes, elle düzeltme dahil; push_msg ile aynı yer); yoksa hesap önbelleği (A2 bulgusu)
        if r.player_id is not null and coalesce(m.notes->(r.player_id::text)->>'n', m.calc->'p'->(r.player_id::text)->>'pts') is not null then
          nt := ' Notun '||replace(to_char(round(coalesce(m.notes->(r.player_id::text)->>'n', m.calc->'p'->(r.player_id::text)->>'pts')::numeric,1),'FM990.0'),'.',',')||'.';
        end if;
      exception when others then nt := ''; end;
      select coalesce(' '||string_agg(b.txt,' ' order by b.kind),'') into ek from private.bulten_satir b where b.match_id=m.id and b.player_id=r.player_id;
      perform private.push_send(array[r.user_id],'Haftanın bülteni hazır',base||nt||ek||' Haftanın yedisi, seriler ve tablodaki yerin bültende.',private.team_url(m.team_id,'#m/'||m.id||'/bulten'),'bulten-'||m.id);
    end loop;
    delete from private.bulten_satir where match_id=m.id;
    if m.season is not null then
      select count(*) into nd from public.matches y where y.team_id=m.team_id and y.season=m.season and y.state='bitti' and not coalesce(y.archived,false) and coalesce(y.kind,'ic')='ic';
      if nd>=greatest(2,sl) and not exists(select 1 from private.push_log l join public.matches y on y.id=l.match_id where l.kind='odul' and y.team_id=m.team_id and y.season=m.season) then
        insert into private.push_log(match_id,kind) values(m.id,'odul') on conflict do nothing;
        perform private.push_send(array(select user_id from private.members where status='onayli' and team_id=m.team_id), m.season||'. sezon bitti','Ödül töreni hazır: şampiyon, sezonun oyuncusu ve mevkilerin en iyileri.',private.team_url(m.team_id,'#lig'),'odul-'||m.team_id||'-'||m.season);
      end if;
    end if;
  end loop;
  -- eski satırlar (bülteni hiç gitmemiş maçlar) birikmesin
  delete from private.bulten_satir where created_at<now()-interval '4 days';
end $function$;

-- ---------- oda bildirimleri ----------
create or replace function public.room_send(p_match uuid, p_body text, p_quick text DEFAULT NULL::text, p_reply bigint DEFAULT NULL::bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare m public.matches; pl uuid:=private.my_player(); sd text; nm text; b text; ids jsonb; men uuid[]; mu uuid[]; ru uuid[]; k text:='msg'; nid bigint; hk boolean:=false;
begin
  if auth.uid() is null or pl is null then return jsonb_build_object('ok',false,'error','auth'); end if;
  select * into m from public.matches where id=p_match and team_id=private.cur_team();
  if not found then return jsonb_build_object('ok',false,'error','match'); end if;
  sd:=private.room_side(m,pl); if sd is null then return jsonb_build_object('ok',false,'error','closed'); end if;
  b:=trim(coalesce(p_body,'')); if char_length(b) not between 1 and 300 then return jsonb_build_object('ok',false,'error','value'); end if;
  if (select count(*) from private.room_msgs where match_id=m.id and player_id=pl and created_at>now()-interval '1 minute')>=20 then return jsonb_build_object('ok',false,'error','slow'); end if;
  if p_quick='duyuru' then k:='duyuru'; p_reply:=null;
    if (select count(*) from private.room_msgs where match_id=m.id and player_id=pl and kind='duyuru' and created_at>now()-interval '10 minutes')>=3 then return jsonb_build_object('ok',false,'error','slow'); end if;
  end if;
  if p_reply is not null and not exists(select 1 from private.room_msgs where id=p_reply and match_id=m.id and side=sd) then p_reply:=null; end if;
  insert into private.room_msgs(team_id,match_id,side,player_id,kind,body,reply_to) values(m.team_id,m.id,sd,pl,k,b,p_reply) returning id into nid;
  select coalesce(name,'Biri') into nm from public.players where id=pl;
  if k='duyuru' then
    insert into private.room_seen(msg_id,player_id) values(nid,pl) on conflict do nothing;
    begin perform private.push_send(private.room_users_all(m,sd,pl),'📣 Duyuru · '||nm,left(b,140),private.team_url(m.team_id,'#mac/oda'),'odad-'||nid); exception when others then null; end;
    delete from private.room_typing where match_id=m.id and player_id=pl; return private.room_json(m,sd,pl);
  end if;
  ids:=private.room_ids(m,sd);
  select array_agg(p.id) into men from public.players p where ids ? p.id::text and p.id<>pl
    and (position(lower('@'||split_part(trim(p.name),' ',1)) in lower(b))>0 or p.id=(select player_id from private.room_msgs where id=p_reply));
  select array_agg(mb.user_id) into mu from private.members mb where mb.team_id=m.team_id and mb.status='onayli' and mb.player_id=any(coalesce(men,'{}'::uuid[]));
  if position('@herkes' in lower(b))>0 and (select count(*) from private.room_msgs where match_id=m.id and player_id=pl and lower(body) like '%@herkes%' and created_at>now()-interval '10 minutes')<=3 then
    hk:=true; mu:=private.room_users_all(m,sd,pl);
  end if;
  select array_agg(u) into ru from unnest(coalesce(private.room_users(m,sd,pl),'{}'::uuid[])) u where not (u=any(coalesce(mu,'{}'::uuid[])));
  begin
    if mu is not null then perform private.push_send(mu,nm||case when hk then ' herkesi etiketledi' when p_reply is not null then ' sana yanıt verdi' else ' senden bahsetti' end,left(b,120),private.team_url(m.team_id,'#mac/oda'),'odam-'||m.id||pl); end if;
    -- A4 öneri 5: ilk mesaj hemen, sonrakiler 10 dakikada bir toplu
    if ru is not null then perform private.push_toplu(ru,nm,left(b,120),private.team_url(m.team_id,'#mac/oda'),'oda-'||m.id||sd,
      '{n} yeni mesaj',left(nm||': '||b,120),interval '10 minutes'); end if;
  exception when others then null; end;
  delete from private.room_typing where match_id=m.id and player_id=pl; return private.room_json(m,sd,pl);
end $function$;

create or replace function public.room_hsend(p_match uuid, p_body text DEFAULT NULL::text, p_reply bigint DEFAULT NULL::bigint, p_fwd bigint DEFAULT NULL::bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare m public.matches; pl uuid:=private.my_player(); b text; nm text; src private.room_msgs; o jsonb; us uuid[];
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  select * into m from public.matches where id=p_match and team_id=private.cur_team();
  if not found then return jsonb_build_object('ok',false,'error','match'); end if;
  if private.room_side(m,pl) is distinct from 'H' then return jsonb_build_object('ok',false,'error','closed'); end if;
  if (select count(*) from private.room_msgs where match_id=m.id and player_id=pl and created_at>now()-interval '1 minute')>=20 then return jsonb_build_object('ok',false,'error','slow'); end if;
  if p_fwd is not null then
    select * into src from private.room_msgs where id=p_fwd and match_id=m.id and side in ('A','B') and kind in ('msg','quick','duyuru') and player_id is not null;
    if not found then return jsonb_build_object('ok',false,'error','value'); end if;
    if exists(select 1 from private.room_msgs where match_id=m.id and side='H' and opts->'fw'->>'id'=p_fwd::text) then return jsonb_build_object('ok',false,'error','dup'); end if;
    b:=src.body; p_reply:=null;
    o:=jsonb_build_object('fw',jsonb_build_object('id',src.id,'p',src.player_id,'s',src.side,'t',src.created_at));
  else
    b:=trim(coalesce(p_body,'')); if char_length(b) not between 1 and 300 then return jsonb_build_object('ok',false,'error','value'); end if;
    if p_reply is not null and not exists(select 1 from private.room_msgs where id=p_reply and match_id=m.id and side='H') then p_reply:=null; end if;
  end if;
  insert into private.room_msgs(team_id,match_id,side,player_id,kind,body,reply_to,opts) values(m.team_id,m.id,'H',pl,'msg',b,p_reply,o);
  select coalesce(name,'Biri') into nm from public.players where id=pl;
  select array_agg(distinct mb.user_id) into us from private.members mb where mb.team_id=m.team_id and mb.status='onayli' and mb.player_id is not null
    and mb.player_id<>pl and (coalesce(m.team_a,'[]'::jsonb) ? mb.player_id::text or coalesce(m.team_b,'[]'::jsonb) ? mb.player_id::text)
    and not exists(select 1 from private.room_mute q where q.match_id=m.id and q.player_id=mb.player_id);
  begin
    -- A4 öneri 5: ilk mesaj hemen, sonrakiler 10 dakikada bir toplu
    if us is not null then perform private.push_toplu(us,nm||' · maç sonu',left(case when p_fwd is not null then 'İletti: ' else '' end||b,120),private.team_url(m.team_id,'#mac/oda'),'odah-'||m.id,
      '{n} yeni mesaj · maç sonu',left(nm||': '||case when p_fwd is not null then 'İletti: ' else '' end||b,120),interval '10 minutes'); end if;
  exception when others then null; end;
  return public.room_get(p_match);
end $function$;

-- ---------- zamanlanmış iş ----------
select cron.schedule('yelek-bildirim-kuyruk','* * * * *','select private.push_flush()');
