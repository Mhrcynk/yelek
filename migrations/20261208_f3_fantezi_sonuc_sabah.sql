-- F3 · Fantezi sonuç ve turnuva bildirimleri (8 Aralık 2026 kararları: Ö5, Ö6, Ö8; F2 Ö8 düzeltme bildirimi)
-- Ö5: sonuç maç gecesi gitmez; yöneticinin uygulaması sonucu yalnız sunucuya YAZAR, gönderimi sunucu yapar:
--     maçtan sonraki sabah, haftanın bülteni gittikten sonra (bülten gitmezse maçtan 2 gün sonra), 09.00 – 22.00 arası.
--     Yöneticinin telefonu yalnız puanı hesaplar; skor ya da saha verisi değişip yönetici uygulamayı açınca sonuç yeniden yazılır.
-- Ö6: sıra, gelen listenin sırasıdır (eşitlikte kaptan puanı uygulamada belirler); iki kişiye "menajer sensin" gitmez.
-- F2 Ö8: gönderildikten sonra haftanın menajeri ya da bir turnuva sonucu değişirse "düzeltildi" bildirimi.
-- Ö8: "Turnuva maçın olabilir" hatırlatması yalnız turnuvada hâlâ oynayanlara; elenen genel hatırlatmayı alır.
-- Eski kayıtlar: push_log'da fzsonuc / fzcup kaydı olan maçlar "gönderildi" sayılır, yeniden gönderilmez.

create table if not exists private.fantasy_result(
  match_id uuid primary key references public.matches(id) on delete cascade,
  team_id integer not null,
  rows jsonb not null,
  updated_at timestamptz not null default now(),
  sent_at timestamptz,
  sent_rows jsonb
);
create table if not exists private.fantasy_cup_result(
  cup_id integer not null,
  round int not null,
  match_id uuid not null references public.matches(id) on delete cascade,
  team_id integer not null,
  rows jsonb not null,
  champ uuid,
  updated_at timestamptz not null default now(),
  sent_at timestamptz,
  sent_rows jsonb,
  sent_champ uuid,
  primary key(cup_id,round)
);
alter table private.fantasy_result enable row level security;
alter table private.fantasy_cup_result enable row level security;
revoke all on private.fantasy_result, private.fantasy_cup_result from anon, authenticated;

-- Yönetici uygulaması: haftanın fantezi sonucunu yazar (gönderim yok)
create or replace function public.fantasy_announce(p_match uuid, p_rows jsonb)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare m public.matches; v jsonb; old private.fantasy_result;
begin
  if auth.uid() is null or not exists(select 1 from private.members where user_id=auth.uid() and status='onayli' and role='yonetici' and team_id=private.cur_team()) then return jsonb_build_object('ok',false,'error','auth'); end if;
  select * into m from public.matches where id=p_match and team_id=private.cur_team();
  if not found or m.state<>'bitti' then return jsonb_build_object('ok',false,'error','match'); end if;
  if p_rows is null or jsonb_typeof(p_rows)<>'array' or jsonb_array_length(p_rows)=0 or jsonb_array_length(p_rows)>60 then return jsonb_build_object('ok',false,'error','value'); end if;
  -- yalnız o maçta kadro kuranlar; sıra = listedeki yer (Ö6)
  select coalesce(jsonb_agg(jsonb_build_object('p',x.p,'pts',x.pts,'rk',x.rk) order by x.rk),'[]'::jsonb) into v from (
    select (e->>'p')::uuid p, round((e->>'pts')::numeric)::int pts, row_number() over(order by o) rk
    from jsonb_array_elements(p_rows) with ordinality t(e,o)
    where exists(select 1 from private.fantasy f where f.match_id=m.id and f.player_id=(e->>'p')::uuid)) x;
  if jsonb_array_length(v)=0 then return jsonb_build_object('ok',false,'error','value'); end if;
  select * into old from private.fantasy_result where match_id=m.id;
  if not found then
    insert into private.fantasy_result(match_id,team_id,rows,sent_at,sent_rows)
      select m.id,m.team_id,v,l.sent_at,case when l.sent_at is not null then v end
      from (select (select sent_at from private.push_log where match_id=m.id and kind='fzsonuc') sent_at) l;
  elsif old.rows is distinct from v then
    update private.fantasy_result set rows=v, updated_at=now() where match_id=m.id;
  end if;
  return jsonb_build_object('ok',true,'saved',true);
end $function$;

-- Yönetici uygulaması: bir turnuva turunun sonucunu yazar (gönderim yok)
create or replace function public.fantasy_cup_announce(p_match uuid, p_round integer, p_rows jsonb, p_champ uuid default null)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare m public.matches; c private.fantasy_cup; old private.fantasy_cup_result; v jsonb;
begin
  if auth.uid() is null or not exists(select 1 from private.members where user_id=auth.uid() and status='onayli' and role='yonetici' and team_id=private.cur_team()) then return jsonb_build_object('ok',false,'error','auth'); end if;
  select * into m from public.matches where id=p_match and team_id=private.cur_team();
  if not found or m.state<>'bitti' then return jsonb_build_object('ok',false,'error','match'); end if;
  select * into c from private.fantasy_cup where team_id=m.team_id order by id desc limit 1;
  if not found or p_round<0 or p_round>3 or p_rows is null or jsonb_typeof(p_rows)<>'array' or jsonb_array_length(p_rows)>40 then return jsonb_build_object('ok',false,'error','value'); end if;
  select coalesce(jsonb_agg(e),'[]'::jsonb) into v from jsonb_array_elements(p_rows) e
    where (e->>'p')::uuid = any(c.draw) and e->>'t' in ('sampiyon','tur','bay','elendi');
  if p_champ is not null and not (p_champ = any(c.draw)) then p_champ:=null; end if;
  select * into old from private.fantasy_cup_result where cup_id=c.id and round=p_round;
  if not found then
    insert into private.fantasy_cup_result(cup_id,round,match_id,team_id,rows,champ,sent_at,sent_rows,sent_champ)
      select c.id,p_round,m.id,m.team_id,v,p_champ,l.sent_at,case when l.sent_at is not null then v end,case when l.sent_at is not null then p_champ end
      from (select (select sent_at from private.push_log where match_id=m.id and kind='fzcup') sent_at) l;
  elsif old.rows is distinct from v or old.champ is distinct from p_champ or old.match_id<>m.id then
    update private.fantasy_cup_result set rows=v, champ=p_champ, match_id=m.id, updated_at=now() where cup_id=c.id and round=p_round;
  end if;
  return jsonb_build_object('ok',true,'saved',true);
end $function$;

-- Turnuva satırının bildirim metni (eski fantasy_cup_announce ile aynı metinler)
create or replace function private.fz_cup_metin(p_round int, r jsonb, out ttl text, out bd text)
 language plpgsql stable security definer set search_path to ''
as $function$
declare nm text; nx text; ad text[]:=array['1. tur','Çeyrek final','Yarı final','Final'];
begin
  select coalesce(nullif(trim(p.name),''),'rakibin') into nm from public.players p where p.id=nullif(r->>'o','')::uuid;
  select coalesce(nullif(trim(p.name),''),'') into nx from public.players p where p.id=nullif(r->>'no','')::uuid;
  if r->>'t'='sampiyon' then ttl:='Turnuva şampiyonusun! 🏆'; bd:='Finalde '||coalesce(nm,'rakibini')||' '||coalesce(r->>'x','')||'–'||coalesce(r->>'y','')||' yendin.';
  elsif r->>'t'='tur' then ttl:='Turnuvada tur atladın! 🎉'; bd:=coalesce(nm,'Rakibini')||' '||coalesce(r->>'x','')||'–'||coalesce(r->>'y','')||' yendin.'||case when p_round<3 then ' '||ad[p_round+2]||case when coalesce(nx,'')<>'' then 'de rakibin: '||nx||'.' else 'e kaldın.' end else '' end;
  elsif r->>'t'='bay' then ttl:='Turnuvada bay geçtin'; bd:=ad[p_round+1]||' sonrası doğrudan '||lower(ad[p_round+2])||'e kaldın.'||case when coalesce(nx,'')<>'' then ' Rakibin: '||nx||'.' else '' end;
  elsif r->>'t'='elendi' then ttl:='Turnuvadan elendin'; bd:=coalesce(nm,'Rakibin')||' '||coalesce(r->>'x','')||'–'||coalesce(r->>'y','')||' kazandı. Finale kadar ağaçtan takip edebilirsin.';
  end if;
end $function$;

-- Sabah gönderimi: bülten gittikten sonra (ya da maçtan 2 gün sonra), 09.00 – 22.00
-- (fz.simdi ayarı yalnız geri alınan denemelerde saati vermek için; boşsa şimdiki saat)
create or replace function private.fz_sonuc_gonder()
 returns void language plpgsql security definer set search_path to ''
as $function$
declare nloc timestamp:=coalesce(nullif(current_setting('fz.simdi',true),'')::timestamp, now() at time zone 'Europe/Istanbul'); f private.fantasy_result; k private.fantasy_cup_result; m public.matches; c private.fantasy_cup;
  r jsonb; o jsonb; us uuid[]; n int; win text; wpts int; ow uuid; url text; t record; dz boolean; nm text;
begin
  if extract(hour from nloc)<9 or extract(hour from nloc)>=22 then return; end if;
  -- haftanın fantezi sonucu
  for f in select x.* from private.fantasy_result x join public.matches y on y.id=x.match_id
      where (x.sent_at is null or x.sent_rows is distinct from x.rows) and y.state='bitti' and not coalesce(y.archived,false)
        and y.date::date < nloc::date and y.date::date >= nloc::date-7
        and (exists(select 1 from private.push_log l where l.match_id=y.id and l.kind='bulten') or y.date::date <= nloc::date-2)
      for update of x skip locked loop
    select * into m from public.matches where id=f.match_id;
    url:=private.team_url(m.team_id,'#mac/fantezi/sira');
    n:=jsonb_array_length(f.rows);
    select coalesce(nullif(trim(p.name),''),'Biri') into win from public.players p where p.id=(f.rows->0->>'p')::uuid;
    wpts:=(f.rows->0->>'pts')::int;
    if f.sent_at is null then
      for r in select * from jsonb_array_elements(f.rows) loop
        select array_agg(user_id) into us from private.members where status='onayli' and team_id=m.team_id and player_id=(r->>'p')::uuid;
        if (r->>'rk')::int=1 then
          perform private.push_send(us,'Haftanın menajeri sensin! 🏆','Fantezi Kadro''da '||(r->>'pts')||' puanla birinci oldun.',url,'fzsonuc-'||m.id);
        else
          perform private.push_send(us,'Fantezi Kadro sonuçlandı',(r->>'pts')||' puan · '||n||' kişide '||(r->>'rk')||'. oldun. Haftanın menajeri: '||coalesce(win,'')||' ('||coalesce(wpts::text,'')||').',url,'fzsonuc-'||m.id);
        end if;
      end loop;
      insert into private.push_log(match_id,kind) values(m.id,'fzsonuc') on conflict do nothing;
    else
      -- F2 Ö8: yalnız haftanın menajeri değiştiyse düzeltme bildirimi; yalnız puan değiştiyse sessizce güncellenir
      ow:=(f.sent_rows->0->>'p')::uuid;
      if ow is distinct from (f.rows->0->>'p')::uuid then
        for r in select * from jsonb_array_elements(f.rows) loop
          select array_agg(user_id) into us from private.members where status='onayli' and team_id=m.team_id and player_id=(r->>'p')::uuid;
          perform private.push_send(us,'Fantezi sonucu düzeltildi',
            case when (r->>'rk')::int=1 then 'Skor ya da saha verisi düzeltildi: haftanın menajeri artık sensin ('||(r->>'pts')||' puan).'
                 else 'Skor ya da saha verisi düzeltildi. Haftanın menajeri: '||coalesce(win,'')||' ('||coalesce(wpts::text,'')||'). Sen '||(r->>'pts')||' puanla '||(r->>'rk')||'. oldun.' end,
            url,'fzsonuc-'||m.id);
        end loop;
      end if;
    end if;
    update private.fantasy_result set sent_at=coalesce(sent_at,now()), sent_rows=rows where match_id=f.match_id;
  end loop;

  -- turnuva turları
  for k in select x.* from private.fantasy_cup_result x join public.matches y on y.id=x.match_id
      where (x.sent_at is null or x.sent_rows is distinct from x.rows or x.sent_champ is distinct from x.champ) and y.state='bitti' and not coalesce(y.archived,false)
        and y.date::date < nloc::date and y.date::date >= nloc::date-7
        and (exists(select 1 from private.push_log l where l.match_id=y.id and l.kind='bulten') or y.date::date <= nloc::date-2)
      for update of x skip locked loop
    select * into m from public.matches where id=k.match_id;
    select * into c from private.fantasy_cup where id=k.cup_id;
    url:=private.team_url(m.team_id,'#mac/fantezi/turnuva');
    for r in select * from jsonb_array_elements(k.rows) loop
      dz:=false;
      if k.sent_at is not null then
        select e into o from jsonb_array_elements(coalesce(k.sent_rows,'[]'::jsonb)) e where e->>'p'=r->>'p' limit 1;
        if o is not null and o->>'t' is not distinct from r->>'t' then continue; end if;
        dz:=true;
      end if;
      select * into t from private.fz_cup_metin(k.round,r);
      if t.ttl is null then continue; end if;
      select array_agg(user_id) into us from private.members where status='onayli' and team_id=m.team_id and player_id=(r->>'p')::uuid;
      perform private.push_send(us,case when dz then 'Düzeltme: ' else '' end||t.ttl,t.bd,url,'fzcup-'||m.id);
    end loop;
    if k.champ is not null and k.sent_champ is distinct from k.champ then
      select coalesce(nullif(trim(p.name),''),'') into nm from public.players p where p.id=k.champ;
      select array_agg(user_id) into us from private.members where status='onayli' and team_id=m.team_id and player_id is not null and player_id<>k.champ;
      perform private.push_send(us,c.title||' şampiyonu: '||nm||' 🏆','Turnuva ağacı ve final sonucu uygulamada.',url,'fzcupb-'||m.id);
    end if;
    insert into private.push_log(match_id,kind) values(m.id,'fzcup') on conflict do nothing;
    update private.fantasy_cup_result set sent_at=coalesce(sent_at,now()), sent_rows=rows, sent_champ=champ where cup_id=k.cup_id and round=k.round;
  end loop;
end $function$;

-- Turnuvada hâlâ oynuyor mu: kurada var, elenmedi, turnuva bitmedi
create or replace function private.fz_cup_icinde(p_cup integer, p_player uuid)
 returns boolean language sql stable security definer set search_path to ''
as $function$
  select exists(select 1 from private.fantasy_cup c where c.id=p_cup and p_player = any(c.draw))
    and not exists(select 1 from private.fantasy_cup_result r where r.cup_id=p_cup and (r.champ is not null or exists(select 1 from jsonb_array_elements(r.rows) e where e->>'t'='elendi' and e->>'p'=p_player::text)))
$function$;

-- Zamanlanmış iş (10 dakikada bir): kadro açıldı, kurmadın hatırlatması, sabah sonuç gönderimi
create or replace function private.push_fantezi()
 returns void language plpgsql security definer set search_path to ''
as $function$
declare m public.matches; u uuid[]; h int:=extract(hour from (now() at time zone 'Europe/Istanbul'))::int; c private.fantasy_cup; i int; o uuid; onm text;
begin
  if h>=9 and h<22 then
  for m in select * from public.matches x where x.state='takim' and not coalesce(x.archived,false) and coalesce(x.kind,'ic')='ic'
      and private.match_ts(x.date,x.time)>now()+interval '3 hours'
      and not exists(select 1 from private.push_log l where l.match_id=x.id and l.kind='fzac') loop
    insert into private.push_log(match_id,kind) values(m.id,'fzac') on conflict do nothing;
    if not found then continue; end if;
    select * into c from private.fantasy_cup where team_id=m.team_id and start_match=m.id order by id desc limit 1;
    select array_agg(mb.user_id) into u from private.members mb where mb.status='onayli' and mb.team_id=m.team_id and mb.player_id is not null
      and not (c.id is not null and mb.player_id = any(c.draw));
    perform private.push_send(u,'Fantezi Kadro açıldı','Kadrolar belli oldu. Bütçeni aşmadan kadronu kur, kaptanını belirle. Maç saatinde kilitlenir.',private.team_url(m.team_id,'#mac/fantezi'),'fzac-'||m.id);
    if c.id is not null then
      for i in 1..coalesce(array_length(c.draw,1),0) loop
        o:=case when i%2=1 then c.draw[i+1] else c.draw[i-1] end;
        select coalesce(nullif(trim(p.name),''),'') into onm from public.players p where p.id=o;
        select array_agg(mb.user_id) into u from private.members mb where mb.status='onayli' and mb.team_id=m.team_id and mb.player_id=c.draw[i];
        perform private.push_send(u,c.title||' başladı 🏆',case when o is null then 'İlk turda bay geçiyorsun. Yine de kadronu kur, haftanın menajeri yarışı sürüyor.'
          else '1. turda rakibin: '||onm||'. Bu haftanın fantezi puanı yüksek olan tur atlar; kadro kurmazsan 0 puan.' end,private.team_url(m.team_id,'#mac/fantezi/turnuva'),'fzac-'||m.id);
      end loop;
    end if;
  end loop;
  end if;
  for m in select * from public.matches x where x.state='takim' and not coalesce(x.archived,false) and coalesce(x.kind,'ic')='ic'
      and now() between private.match_ts(x.date,x.time)-interval '3 hours' and private.match_ts(x.date,x.time)-interval '20 minutes'
      and not exists(select 1 from private.push_log l where l.match_id=x.id and l.kind='fzhat') loop
    insert into private.push_log(match_id,kind) values(m.id,'fzhat') on conflict do nothing;
    if not found then continue; end if;
    insert into private.push_log(match_id,kind) values(m.id,'fzac') on conflict do nothing;
    select * into c from private.fantasy_cup where team_id=m.team_id order by id desc limit 1;
    select array_agg(mb.user_id) into u from private.members mb where mb.status='onayli' and mb.team_id=m.team_id and mb.player_id is not null
      and not exists(select 1 from private.fantasy f where f.match_id=m.id and f.player_id=mb.player_id)
      and not (c.id is not null and private.fz_cup_icinde(c.id,mb.player_id));
    perform private.push_send(u,'Fantezi kadronu kurmadın','Maça 3 saatten az kaldı; kadrolar maç saatinde kilitleniyor.',private.team_url(m.team_id,'#mac/fantezi'),'fzhat-'||m.id);
    if c.id is not null then
      select array_agg(mb.user_id) into u from private.members mb where mb.status='onayli' and mb.team_id=m.team_id and private.fz_cup_icinde(c.id,mb.player_id)
        and not exists(select 1 from private.fantasy f where f.match_id=m.id and f.player_id=mb.player_id);
      perform private.push_send(u,'Fantezi kadronu kurmadın','Turnuvada bu hafta maçın var: kadro kurmazsan 0 puan alırsın. Maça 3 saatten az kaldı.',private.team_url(m.team_id,'#mac/fantezi'),'fzhat-'||m.id);
    end if;
  end loop;
  perform private.fz_sonuc_gonder();
end $function$;

-- Eski kayıtlar: daha önce gönderilmiş turnuva turları (30 Kasım, 7 Aralık) "gönderildi" olarak yazılmaz;
-- yönetici uygulaması ilk açılışta turları yeniden yazınca push_log'daki fzcup kaydına bakılır ve gönderilmez.
