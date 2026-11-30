-- Yelek Ultimate · Haftanın Açık Artırması (Ter ile). CANLIYA UYGULANDI 30 Kasım 2026.
-- Kart: son gerçek maçın maçın adamının Yıldız kartı. Pencere Çar 12.00 – Per 12.00 TSİ.
-- İlk açan istemci kartı önerir; herkes aynı veriden aynı kartı hesaplar, ilk yazan geçerli.
-- Ter bakiyesi istemcinin kaydında (ult_state.data.ter.bak); teklif bu bakiyeyle sınanır.
-- Yalnız kazanan öder (istemci kapanıştan sonra bir kez düşer). Geçilen teklifin Ter'i hiç düşmediği için "geri döner".

create table if not exists private.ult_art(
  team_id int not null,
  wk text not null,            -- haftanın pazartesisi (TSİ), 'YYYY-MM-DD'
  pid uuid not null,           -- kartın oyuncusu
  r int not null, base int not null,
  ac timestamptz not null, kap timestamptz not null,
  top int, kim uuid, n int not null default 0,
  primary key(team_id,wk)
);
create table if not exists private.ult_art_tk(
  id bigserial primary key, team_id int not null, wk text not null, player_id uuid not null, n int not null, at timestamptz not null default now()
);
alter table private.ult_art enable row level security;
alter table private.ult_art_tk enable row level security;
revoke all on table private.ult_art, private.ult_art_tk from public, anon, authenticated;

create or replace function private.ult_art_j(a private.ult_art) returns jsonb language sql stable set search_path to '' as $$
  select case when a.team_id is null then null else jsonb_build_object('wk',a.wk,'pid',a.pid,'r',a.r,'base',a.base,'ac',a.ac,'kap',a.kap,'top',a.top,'kim',a.kim,'n',a.n) end $$;

CREATE OR REPLACE FUNCTION public.ult_art(p_wk text, p_pid uuid default null, p_r int default null, p_base int default null, p_ac timestamptz default null, p_kap timestamptz default null)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); a private.ult_art; s private.ult_art; on_ private.ult_art;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_wk is null or p_wk !~ '^\d{4}-\d{2}-\d{2}$' then return jsonb_build_object('ok',false,'error','bad'); end if;
  -- kartı yalnız pencere içinde ve makul değerlerle kur
  if p_pid is not null and p_ac is not null and p_kap is not null
     and p_kap-p_ac=interval '24 hours' and now()>=p_ac and now()<p_kap
     and p_r between 40 and 99 and p_base between 31 and 99 and p_r-p_base between 0 and 9
     and exists(select 1 from public.players p where p.id=p_pid and p.team_id=t) then
    insert into private.ult_art(team_id,wk,pid,r,base,ac,kap) values(t,p_wk,p_pid,p_r,p_base,p_ac,p_kap) on conflict do nothing;
  end if;
  select * into a from private.ult_art x where x.team_id=t and x.wk=p_wk;
  select * into s from private.ult_art x where x.team_id=t and x.kap<now() and x.kim is not null order by x.kap desc limit 1;
  select * into on_ from private.ult_art x where x.team_id=t and x.wk<p_wk order by x.wk desc limit 1;
  return jsonb_build_object('ok',true,'now',now(),
    'art',private.ult_art_j(a),'son',private.ult_art_j(s),
    'engel',coalesce(on_.kim=pl and on_.kap<now(),false),
    'kaz',coalesce((select jsonb_agg(private.ult_art_j(x)) from (select * from private.ult_art y where y.team_id=t and y.kim=pl and y.kap<now() order by y.kap desc limit 5) x),'[]'::jsonb));
end $function$;

CREATE OR REPLACE FUNCTION public.ult_art_teklif(p_wk text, p_n int)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); a private.ult_art; on_ private.ult_art; bak int; eski uuid; nm text; ub uuid[];
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  select * into a from private.ult_art x where x.team_id=t and x.wk=p_wk for update;
  if not found or now()<a.ac or now()>=a.kap then return jsonb_build_object('ok',false,'error','kapali'); end if;
  if a.pid=pl then return jsonb_build_object('ok',false,'error','kendi'); end if;
  if a.kim=pl then return jsonb_build_object('ok',false,'error','dusuk'); end if;
  select * into on_ from private.ult_art x where x.team_id=t and x.wk<p_wk order by x.wk desc limit 1;
  if on_.kim=pl and on_.kap<now() then return jsonb_build_object('ok',false,'error','ust'); end if;
  if p_n is null or p_n<greatest(400,coalesce(a.top+25,400)) or p_n>100000 then return jsonb_build_object('ok',false,'error','dusuk','art',private.ult_art_j(a)); end if;
  select case when s.data->'ter'->>'bak' ~ '^\d+$' then (s.data->'ter'->>'bak')::int end into bak from private.ult_state s where s.team_id=t and s.player_id=pl;
  if coalesce(bak,0)<p_n then return jsonb_build_object('ok',false,'error','ter'); end if;
  eski:=a.kim;
  update private.ult_art x set top=p_n, kim=pl, n=x.n+1, kap=greatest(x.kap, now()+interval '5 minutes')
    where x.team_id=t and x.wk=p_wk returning * into a;
  insert into private.ult_art_tk(team_id,wk,player_id,n) values(t,p_wk,pl,p_n);
  if eski is not null and eski<>pl then
    begin
      select coalesce(nullif(split_part(trim(name),' ',1),''),'Biri') into nm from public.players where id=pl;
      select array_agg(m.user_id) into ub from private.members m where m.team_id=t and m.status='onayli' and m.player_id=eski;
      if ub is not null then perform private.push_send(ub,'Teklifin geçildi',nm||' '||p_n||' Ter verdi · Ter''in sende kaldı',private.team_url(t,'#mac/ultimate'),'ult-art-'||p_wk); end if;
    exception when others then null; end;
  end if;
  return jsonb_build_object('ok',true,'art',private.ult_art_j(a));
end $function$;

revoke all on function public.ult_art(text,uuid,int,int,timestamptz,timestamptz), public.ult_art_teklif(text,int) from public, anon;
grant execute on function public.ult_art(text,uuid,int,int,timestamptz,timestamptz), public.ult_art_teklif(text,int) to authenticated;

-- 30 Kasım: canlıya uygulandı (ultimate_acik_artirma). Ardından 1 saat kala hatırlatma (ultimate_acik_artirma_hatirlat):
alter table private.ult_art add column if not exists h1 boolean not null default false;
create or replace function private.ult_art_hatirlat() returns void language plpgsql security definer set search_path to '' as $$
declare a private.ult_art; kim text; ub uuid[];
begin
  for a in select * from private.ult_art x where not x.h1 and x.kap>now() and x.kap<=now()+interval '60 minutes' for update skip locked loop
    update private.ult_art x set h1=true where x.team_id=a.team_id and x.wk=a.wk;
    begin
      select split_part(trim(name),' ',1) into kim from public.players where id=a.pid;
      select array_agg(distinct m.user_id) into ub from private.members m
        where m.team_id=a.team_id and m.status='onayli'
          and m.player_id in (select t.player_id from private.ult_art_tk t where t.team_id=a.team_id and t.wk=a.wk);
      if ub is not null then
        perform private.push_send(ub,'Açık artırma 1 saatte bitiyor',
          coalesce(kim,'Haftanın')||' Yıldız · en yüksek teklif '||coalesce(a.top,0)||' Ter',
          private.team_url(a.team_id,'#mac/ultimate'),'ult-art-son-'||a.wk);
      end if;
    exception when others then null; end;
  end loop;
end $$;
revoke all on function private.ult_art_hatirlat() from public, anon, authenticated;
select cron.schedule('yelek-ult-artirma','*/5 * * * *','select private.ult_art_hatirlat()');

-- 30 Kasım (ultimate_acik_artirma_uzama_siniri): ult_art_teklif içindeki uzama satırı şöyle değişti
--   kap=least(greatest(x.kap, now()+interval '5 minutes'), x.ac+interval '24 hours 5 minutes')
-- Son 5 dakikadaki teklif süreyi uzatır, ama en geç Perşembe 12.05'te kesin kapanır; o anda en yüksek (son) teklif kazanır.
