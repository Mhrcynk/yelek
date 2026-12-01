-- Yelek Ultimate · büyük ödüller için telefon bildirimi. CANLIYA HENÜZ UYGULANMADI.
-- Meydan, lig, kupa ve Süper Kupa sonuçları istemcide hesaplanır. Sonucu ilk hesaplayan istemci
-- ult_an_duyur('mk|2026-48', [1., 2., 3.]) çağırır; sunucu anahtar başına bir kez, metni kendisi kurup gönderir.
-- Not: kazanan listesini istemci yollar; deneme sezonu için kabul edildi (anahtar başına tek gönderim).
create table if not exists private.ult_an_push(team_id int not null, k text not null, at timestamptz not null default now(), primary key(team_id,k));
alter table private.ult_an_push enable row level security;
revoke all on table private.ult_an_push from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.ult_an_duyur(p_k text, p_ids uuid[])
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); tur text:=split_part(p_k,'|',1); i int; ub uuid[]; ba text; go text;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_k is null or p_k !~ '^(mk|lig|kp|sk)\|[A-Za-z0-9_.:-]{1,60}$' or p_ids is null or coalesce(array_length(p_ids,1),0) not between 1 and 3 then return jsonb_build_object('ok',false,'error','bad'); end if;
  if exists(select 1 from unnest(p_ids) x where not exists(select 1 from public.players p where p.id=x and p.team_id=t)) then return jsonb_build_object('ok',false,'error','player'); end if;
  insert into private.ult_an_push(team_id,k) values(t,p_k) on conflict do nothing;
  if not found then return jsonb_build_object('ok',true,'dup',true); end if;
  for i in 1..array_length(p_ids,1) loop
    if tur='mk' then ba:=case i when 1 then 'Meydan Kralı oldun 👑' else 'Meydan''da '||i||'. oldun' end;
      go:=case i when 1 then 'Kral kartı, 2 paket ve +150 Ter seni bekliyor' when 2 then '1 paket, kimya ustası ve +100 Ter seni bekliyor' else '1 paket ve +50 Ter seni bekliyor' end;
    elsif tur='lig' then ba:=case i when 1 then 'Lig şampiyonu oldun 🏆' else 'Ligde '||i||'. oldun' end;
      go:=case i when 1 then 'İkon kart, Şampiyon Tacı ve +300 Ter seni bekliyor' when 2 then 'Yetenek kartı ve +150 Ter seni bekliyor' else '+100 Ter seni bekliyor' end;
    elsif tur='kp' then if i>2 then exit; end if; ba:=case i when 1 then 'Kupa senin 🏆' else 'Kupa finalisti oldun' end;
      go:=case i when 1 then 'İkon kart, Kupa Tacı ve +300 Ter seni bekliyor' else 'Yıldız kart ve +150 Ter seni bekliyor' end;
    else if i>1 then exit; end if; ba:='Süper Kupa senin 🏆'; go:='Süper Kupa paketi ve +300 Ter seni bekliyor';
    end if;
    begin
      select array_agg(m.user_id) into ub from private.members m where m.team_id=t and m.status='onayli' and m.player_id=p_ids[i];
      if ub is not null then perform private.push_send(ub,ba,go,private.team_url(t,'#mac/ultimate'),'ult-an-'||p_k||'-'||i); end if;
    exception when others then null; end;
  end loop;
  return jsonb_build_object('ok',true);
end $function$;
revoke all on function public.ult_an_duyur(text,uuid[]) from public, anon;
grant execute on function public.ult_an_duyur(text,uuid[]) to authenticated;

-- açık artırma kazananına telefon bildirimi: mevcut 5 dakikalık görev (yelek-ult-artirma) kapanışı da yakalar
alter table private.ult_art add column if not exists h2 boolean not null default false;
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
  for a in select * from private.ult_art x where not x.h2 and x.kap<=now() and x.kim is not null for update skip locked loop
    update private.ult_art x set h2=true where x.team_id=a.team_id and x.wk=a.wk;
    begin
      select split_part(trim(name),' ',1) into kim from public.players where id=a.pid;
      select array_agg(m.user_id) into ub from private.members m where m.team_id=a.team_id and m.status='onayli' and m.player_id=a.kim;
      if ub is not null then
        perform private.push_send(ub,'Açık artırmayı kazandın 🏆',
          coalesce(kim,'Haftanın')||' Yıldız kartı '||a.top||' Ter ile senin · 2 hafta kulübünde',
          private.team_url(a.team_id,'#mac/ultimate'),'ult-art-kaz-'||a.wk);
      end if;
    exception when others then null; end;
  end loop;
end $$;
revoke all on function private.ult_art_hatirlat() from public, anon, authenticated;
