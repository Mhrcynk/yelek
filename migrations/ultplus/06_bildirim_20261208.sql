-- Ultimate+ · 3. göç: akıllı bildirimler (claude/ultimate-plus-iletisim.md 0, 1–6)
-- Bakım 1: 03_bildirim_20261207.sql, 05_bakim_y21 üzerine 06 olarak yeniden kuruldu. ult_event ve ult_duyur 05'teki hâlinden alındı; yalnız gönderim satırı değişti. 03 canlıya uygulanmaz.
-- Tek iş yelek-ult-hatirlat (dakikada bir) bugünkü yelek-ult-saat ve yelek-ult-artirma'nın yerine geçer; onarılmış sorguyu temel alır.
-- Kurallar Ultimate'in kendi tablolarında: ult_bildirim_log (tekrar, sınır, gelen kutusu) ve ult_bildirim_kuyruk (sessiz saat).
-- Gönderim yalnız private.push_send ile (o da ikimiz-push'ı çağırır); ikimiz-push'a kural eklenmez. Gol bildirimi (ult_cm_gol) değişmez.
-- Sahte saat: her işlev p_now alır (deneme için); canlıda now().
-- Geri alma: tests/ultplus-bildirim-geri.sql

create table private.ult_bildirim_log (
  id bigint generated always as identity primary key,
  team_id integer not null,
  user_id uuid not null,
  anahtar text not null,
  tur text not null,
  baslik text not null,
  govde text not null,
  url text,
  tag text,
  sayilir boolean not null,     -- günlük 4'e sayılır
  planli boolean not null,      -- haftalık 5'e sayılır
  durum text not null check (durum in ('gitti','sinir_gun','sinir_hafta','sessiz','uygulamada','kapali','birlesti','sabah','sure_doldu','uygulama_ici')),
  at timestamptz not null,
  unique (team_id, user_id, anahtar)
);
create index ult_bildirim_log_u on private.ult_bildirim_log (user_id, at);
create table private.ult_bildirim_kuyruk (
  id bigint generated always as identity primary key,
  team_id integer not null,
  user_id uuid not null,
  anahtar text not null,
  tur text not null,
  baslik text not null,
  govde text not null,
  url text,
  tag text,
  gecerli timestamptz not null,   -- bu ana kadar yapılabilir (davet, artırma); sonra sabah gönderilmez
  olustu timestamptz not null,
  gonderildi timestamptz,
  unique (team_id, user_id, anahtar)
);
alter table private.ult_bildirim_log enable row level security;
alter table private.ult_bildirim_kuyruk enable row level security;

-- tür → ayar başlığı (push_prefs.off içinde kapatılan anahtar) ve sınırlar (İletişim 1.2–1.3)
create or replace function private.ult_bildirim_tur(p_tur text, out baslik text, out sayilir boolean, out planli boolean, out icerde boolean)
language sql immutable set search_path to '' as
$f$ select
  case when p_tur in ('mac_gunu','15dk','basladi','mac_bilgi') then 'ult_mac'
       when p_tur in ('davet','davet_dusuyor','seri') then 'ult_davet'
       when p_tur in ('artirma_basladi','artirma_30','teklif','artirma_sonuc') then 'ult_pazar'
       when p_tur in ('sponsor','kral','sezon_ter') then 'ult_haftalik' else null end,
  p_tur in ('mac_gunu','mac_bilgi','artirma_basladi','artirma_30','artirma_sonuc','davet','davet_dusuyor','seri','sponsor','kral','sezon_ter','sabah'),
  p_tur in ('mac_gunu','artirma_basladi','sponsor','kral','sezon_ter'),
  p_tur in ('davet_red','ikon','duyuru') $f$;

-- yerel saat yardımcıları
create or replace function private.ult_yerel(p timestamptz) returns timestamp language sql immutable set search_path to '' as
$f$ select p at time zone 'Europe/Istanbul' $f$;
create or replace function private.ult_sessiz(p timestamptz) returns boolean language sql immutable set search_path to '' as
$f$ select (p at time zone 'Europe/Istanbul')::time>=time '23:00' or (p at time zone 'Europe/Istanbul')::time<time '08:00' $f$;
-- sessiz saatten sonraki 09.00
create or replace function private.ult_sabah(p timestamptz) returns timestamptz language sql immutable set search_path to '' as
$f$ select (((p at time zone 'Europe/Istanbul')-interval '9 hours')::date+1)::timestamp at time zone 'Europe/Istanbul'+interval '9 hours' $f$;

-- tek giriş: bir bildirimi kişi kişi kurallardan geçirir; gönderir, kuyruğa yazar ya da yalnız gelen kutusuna bırakır
create or replace function private.ult_bildir(t integer, p_users uuid[], p_tur text, p_anahtar text, p_baslik text, p_govde text,
  p_url text, p_tag text, p_gecerli timestamptz default null, p_now timestamptz default now()) returns integer
language plpgsql security definer set search_path to '' as
$f$
declare u uuid; tr record; d text; n integer:=0; pl uuid; gun date:=(p_now at time zone 'Europe/Istanbul')::date;
  hf date:=private.ult_hafta(p_now);
begin
  select * into tr from private.ult_bildirim_tur(p_tur);
  foreach u in array (select array_agg(distinct x) from unnest(coalesce(p_users,'{}'::uuid[])) x where x is not null) loop
    continue when exists(select 1 from private.ult_bildirim_log l where l.team_id=t and l.user_id=u and l.anahtar=p_anahtar);
    select m.player_id into pl from private.members m where m.team_id=t and m.user_id=u limit 1;
    d:=case
      when tr.icerde then 'uygulama_ici'
      when exists(select 1 from private.push_prefs pp where pp.user_id=u and ('ultimate'=any(pp.off) or tr.baslik=any(pp.off))) then 'kapali'
      when private.ult_sessiz(p_now) then case when p_gecerli is not null and p_gecerli>private.ult_sabah(p_now)+interval '5 minutes' then 'sessiz' else 'sure_doldu' end
      when exists(select 1 from private.ult_nabiz z where z.team_id=t and z.player_id=pl and z.at>p_now-interval '90 seconds' and z.at<=p_now+interval '1 second') then 'uygulamada'
      when tr.sayilir and (select count(*) from private.ult_bildirim_log l where l.user_id=u and l.sayilir and l.durum='gitti'
             and (l.at at time zone 'Europe/Istanbul')::date=gun)>=4 then 'sinir_gun'
      when tr.planli and (select count(*) from private.ult_bildirim_log l where l.user_id=u and l.planli and l.durum='gitti'
             and private.ult_hafta(l.at)=hf)>=5 then 'sinir_hafta'
      -- aynı anda düşenler birleşir: 15 dk içinde ikinci sayılan bildirim telefona ayrıca gitmez (gelen kutusunda)
      when tr.sayilir and exists(select 1 from private.ult_bildirim_log l where l.user_id=u and l.sayilir and l.durum='gitti'
             and l.at>p_now-interval '15 minutes' and l.at<=p_now) then 'birlesti'
      else 'gitti' end;
    insert into private.ult_bildirim_log(team_id,user_id,anahtar,tur,baslik,govde,url,tag,sayilir,planli,durum,at)
      values(t,u,p_anahtar,p_tur,p_baslik,p_govde,p_url,p_tag,tr.sayilir,tr.planli,d,p_now) on conflict do nothing;
    continue when not found;
    if d='sessiz' then
      insert into private.ult_bildirim_kuyruk(team_id,user_id,anahtar,tur,baslik,govde,url,tag,gecerli,olustu)
        values(t,u,p_anahtar,p_tur,p_baslik,p_govde,p_url,p_tag,p_gecerli,p_now) on conflict do nothing;
    elsif d='gitti' then
      begin perform private.push_send(array[u],p_baslik,p_govde,p_url,coalesce(p_tag,'ult-bildirim')); exception when others then null; end;
      n:=n+1;
    end if;
  end loop;
  return n;
end $f$;

-- eski işlevlerdeki anlık gönderimler (davet, teklif, başladı) bu kapıdan geçer
create or replace function private.ult_bildir_eski(t integer, p_tur text, p_users uuid[], p_baslik text, p_govde text, p_url text, p_tag text)
returns void language plpgsql security definer set search_path to '' as
$f$
begin
  perform private.ult_bildir(t,p_users,p_tur,p_tur||'|'||coalesce(p_tag,'')||'|'||floor(extract(epoch from now())/case when p_tur='teklif' then 1800 else 60 end)::bigint,p_baslik,p_govde,p_url,p_tag,
    case when p_tur='davet' then now()+case when coalesce(p_tag,'') like 'ult-lig%' or coalesce(p_tag,'') like 'ult-kp%' then interval '24 hours' else interval '6 hours' end
         when p_tur='teklif' then (select max(a.kap) from private.ult_art a where a.team_id=t and a.kap>now()) end);
exception when others then null;
end $f$;

-- gelen kutusu (Ekranlar okur): son 50 kayıt, telefona gitmeyenin nedeniyle
create or replace function public.ult_bildirim_kutu() returns jsonb
language plpgsql security definer set search_path to '' as
$f$
declare t integer:=private.cur_team();
begin
  if auth.uid() is null or private.my_player() is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  return jsonb_build_object('ok',true,'kayit',coalesce((select jsonb_agg(jsonb_build_object('tur',l.tur,'baslik',l.baslik,'govde',l.govde,'url',l.url,'durum',l.durum,'at',l.at) order by l.at desc)
    from (select * from private.ult_bildirim_log x where x.team_id=t and x.user_id=auth.uid() order by x.at desc limit 50) l),'[]'::jsonb));
end $f$;

-- dakikada bir: bütün zamana bağlı bildirimler (sahte saat için p_now)
create or replace function private.ult_bildirim_hatirlat(p_now timestamptz default now()) returns void
language plpgsql security definer set search_path to '' as
$f$
declare c private.ult_cfg; lg private.ult_lig; kp private.ult_kupa; w integer; t0 timestamptz; ws timestamptz; r integer; s integer; z record; zc record;
  ub uuid[]; ps uuid[]; od uuid[]; sk record; a private.ult_art; dv private.ult_davet; q record; kim text; nm text; govde text; art_bugun private.ult_art;
  yer timestamp:=private.ult_yerel(p_now); bugun date:=(p_now at time zone 'Europe/Istanbul')::date; tm time:=(p_now at time zone 'Europe/Istanbul')::time;
  sz integer; tt integer; x record; sp jsonb; h jsonb; ok boolean; son timestamptz;
begin
  for c in select * from private.ult_cfg loop
   begin
    tt:=c.team_id;
    -- bu haftanın açık artırması bugün açılıyorsa (Çarşamba 12.00) maç günü bildirimiyle birleşir
    select * into art_bugun from private.ult_art xa where xa.team_id=tt and (xa.ac at time zone 'Europe/Istanbul')::date=bugun;
    -- ===== lig =====
    if c.lig_d is not null and c.lig_since is not null then
      select * into lg from private.ult_lig where team_id=tt order by season desc limit 1;
      if lg.season is not null then
        w:=floor((extract(epoch from p_now)/86400.0+3)/7)::int-lg.start_wk; ws:=to_timestamp(((lg.start_wk+w)*7-3)*86400.0);
        for r in 0..coalesce((select q2.nr from private.ult_lig_tur(lg,0) q2),0)-1 loop
          select * into z from private.ult_lig_tur(lg,r);
          continue when z.wk is distinct from w or ws<c.lig_since or (z.yari=1 and c.lig_d2 is null);
          t0:=ws+make_interval(days=>(case when z.yari=1 then c.lig_d2 else c.lig_d end)::int,mins=>c.lig_m::int-180);
          -- oyuncular ve odaya girmiş olanlar (bu turun canlı maç kayıtlarından)
          select array_agg(distinct m.user_id) into ub from private.members m where m.team_id=tt and m.status='onayli' and m.player_id=any(lg.players);
          select array_agg(distinct p) into od from (select x2.a p from private.ult_cm x2 where x2.team_id=tt and x2.kind='lig' and split_part(x2.k,'|',1)=lg.season::text and split_part(x2.k,'|',2)=r::text and x2.ja is not null
             union select x2.b from private.ult_cm x2 where x2.team_id=tt and x2.kind='lig' and split_part(x2.k,'|',1)=lg.season::text and split_part(x2.k,'|',2)=r::text and x2.jb is not null) q3;
          -- maç günü 12.00 (planlı); Çarşamba açık artırmasıyla tek bildirim
          if (t0 at time zone 'Europe/Istanbul')::date=bugun and tm>=time '12:00' and tm<time '12:10' then
            govde:='Bu akşam '||to_char(t0 at time zone 'Europe/Istanbul','HH24.MI')||' lig maçın var.';
            if art_bugun.team_id is not null then
              select trim(p2.name) into kim from public.players p2 where p2.id=art_bugun.pid;
              govde:=govde||' Açık artırmada yeni kart: '||coalesce(kim,'haftanın kartı')||' (Yıldız).';
              insert into private.ult_bildirim_log(team_id,user_id,anahtar,tur,baslik,govde,url,tag,sayilir,planli,durum,at)
                select tt,u,'artbasla|'||art_bugun.wk,'artirma_basladi','Açık artırma başladı',govde,private.team_url(tt,'#mac/ultimate'),'ult-art-'||art_bugun.wk,true,true,'birlesti',p_now
                from unnest(ub) u on conflict do nothing;
            end if;
            perform private.ult_bildir(tt,ub,'mac_gunu','macgunu|lig|'||lg.season||'|'||r,'Bugün lig maçın var',govde,private.team_url(tt,'#mac/ultimate/lig'),'ult-gun-lig-'||lg.season||'-'||r,null,p_now);
          end if;
          -- 15 dk (onarılmış sorgu; odaya girmiş olana gitmez)
          if t0-p_now>interval '0 minutes' and t0-p_now<=interval '15 minutes' then
            select array_agg(distinct m.user_id) into ps from private.members m where m.team_id=tt and m.status='onayli' and m.player_id=any(lg.players) and not (m.player_id=any(coalesce(od,'{}')));
            perform private.ult_bildir(tt,ps,'15dk','15dk|lig|'||lg.season||'|'||r,'Lig maçları 15 dakika sonra','Saat '||to_char(t0 at time zone 'Europe/Istanbul','HH24.MI')||' · odaya girersen devre arası kararını sen verirsin',private.team_url(tt,'#mac/ultimate/lig'),'ult-cm-lig-'||lg.season||'-'||r,null,p_now);
          end if;
          -- maç başladı (genişletildi): başlama vuruşunda odada olmayan herkes
          if p_now>=t0 and p_now<t0+interval '5 minutes' then
            select array_agg(distinct m.user_id) into ps from private.members m where m.team_id=tt and m.status='onayli' and m.player_id=any(lg.players) and not (m.player_id=any(coalesce(od,'{}')));
            perform private.ult_bildir(tt,ps,'basladi','basladi|lig|'||lg.season||'|'||r,'Lig maçın başladı','Devre arası kararına yetişebilirsin.',private.team_url(tt,'#mac/ultimate/lig'),'ult-bas-lig-'||lg.season||'-'||r,null,p_now);
          end if;
        end loop;
      end if;
    end if;
    -- ===== kupa =====
    if c.kp_d is not null and c.kp_since is not null then
      select * into kp from private.ult_kupa where team_id=tt order by start_at desc limit 1;
      if kp.id is not null then
        for r in 1..4 loop
          for s in 0..(16>>r)-1 loop
            select * into zc from private.ult_cm_t0(tt,'kp','kp|'||kp.id||'|'||r||'|'||s);
            continue when zc.t0 is null or zc.a is null or zc.b is null;
            continue when exists(select 1 from private.ult_events e where e.team_id=tt and e.kind='kp' and e.k='kp|'||kp.id||'|'||r||'|'||s);
            t0:=zc.t0;
            select array_agg(distinct m.user_id) into ub from private.members m where m.team_id=tt and m.status='onayli' and m.player_id in (zc.a,zc.b);
            select array_agg(distinct m.user_id) into ps from private.members m left join private.ult_cm x2 on x2.team_id=tt and x2.kind='kp' and x2.k='kp|'||kp.id||'|'||r||'|'||s
              where m.team_id=tt and m.status='onayli' and m.player_id in (zc.a,zc.b) and not coalesce(case when m.player_id=x2.a then x2.ja is not null else x2.jb is not null end,false);
            if (t0 at time zone 'Europe/Istanbul')::date=bugun and tm>=time '12:00' and tm<time '12:10' then
              perform private.ult_bildir(tt,ub,'mac_gunu','macgunu|kp|'||kp.id||'|'||r,'Bugün kupa maçın var','Bu akşam '||to_char(t0 at time zone 'Europe/Istanbul','HH24.MI')||' kupa '||(array['son 16','çeyrek final','yarı final','final'])[r]||' maçın var.',private.team_url(tt,'#mac/ultimate/kupa'),'ult-gun-kp-'||kp.id||'-'||r,null,p_now);
            end if;
            if t0-p_now>interval '0 minutes' and t0-p_now<=interval '15 minutes' then
              perform private.ult_bildir(tt,ps,'15dk','15dk|kp|'||kp.id||'|'||r||'|'||s,'Kupa maçın 15 dakika sonra','Saat '||to_char(t0 at time zone 'Europe/Istanbul','HH24.MI')||' · odaya girersen devre arası kararını sen verirsin',private.team_url(tt,'#mac/ultimate/kupa'),'ult-cm-kp-'||kp.id||'-'||r,null,p_now);
            end if;
            if p_now>=t0 and p_now<t0+interval '5 minutes' then
              perform private.ult_bildir(tt,ps,'basladi','basladi|kp|'||kp.id||'|'||r||'|'||s,'Kupa maçın başladı','Devre arası kararına yetişebilirsin.',private.team_url(tt,'#mac/ultimate/kupa'),'ult-bas-kp-'||kp.id||'-'||r,null,p_now);
            end if;
          end loop;
        end loop;
      end if;
    end if;
   exception when others then raise warning 'ult_bildirim_hatirlat lig/kupa %: %', c.team_id, sqlerrm; end;
  end loop;
  -- ===== Süper Kupa =====
  for sk in select * from private.ult_cm xa where xa.kind='sk' and xa.r2 is null and xa.t0 is not null and xa.t0>p_now-interval '5 minutes' and xa.t0<p_now+interval '1 day' loop
    begin
      select array_agg(distinct m.user_id) into ub from private.members m where m.team_id=sk.team_id and m.status='onayli' and m.player_id in (sk.a,sk.b);
      select array_agg(distinct m.user_id) into ps from private.members m where m.team_id=sk.team_id and m.status='onayli'
        and ((m.player_id=sk.a and sk.ja is null) or (m.player_id=sk.b and sk.jb is null));
      if (sk.t0 at time zone 'Europe/Istanbul')::date=bugun and tm>=time '12:00' and tm<time '12:10' then
        perform private.ult_bildir(sk.team_id,ub,'mac_gunu','macgunu|'||sk.k,'Bugün Süper Kupa maçın var','Bu akşam '||to_char(sk.t0 at time zone 'Europe/Istanbul','HH24.MI')||' Süper Kupa finali.',private.team_url(sk.team_id,'#mac/ultimate'),'ult-gun-'||replace(sk.k,'|','-'),null,p_now);
      end if;
      if sk.t0-p_now>interval '0 minutes' and sk.t0-p_now<=interval '15 minutes' then
        perform private.ult_bildir(sk.team_id,ps,'15dk','15dk|'||sk.k,'Süper Kupa 15 dakika sonra','Saat '||to_char(sk.t0 at time zone 'Europe/Istanbul','HH24.MI')||' · odaya girersen devre arası kararını sen verirsin',private.team_url(sk.team_id,'#mac/ultimate'),'ult-cm-'||replace(sk.k,'|','-'),null,p_now);
      end if;
      if p_now>=sk.t0 and p_now<sk.t0+interval '5 minutes' then
        perform private.ult_bildir(sk.team_id,ps,'basladi','basladi|'||sk.k,'Süper Kupa başladı','Devre arası kararına yetişebilirsin.',private.team_url(sk.team_id,'#mac/ultimate'),'ult-bas-'||replace(sk.k,'|','-'),null,p_now);
      end if;
    exception when others then raise warning 'ult_bildirim_hatirlat sk: %', sqlerrm; end;
  end loop;
  -- ===== açık artırma: başladı (Çarşamba 12.00), 30 dk kala (Perşembe 11.30, bir kez), sonuç (kapanınca) =====
  for a in select * from private.ult_art xa where xa.ac<=p_now and xa.ac>p_now-interval '1 day 1 hour' loop
    begin
      select trim(p2.name) into kim from public.players p2 where p2.id=a.pid;
      if p_now<a.ac+interval '10 minutes' then
        select array_agg(distinct m.user_id) into ub from private.members m where m.team_id=a.team_id and m.status='onayli' and m.player_id<>a.pid;
        perform private.ult_bildir(a.team_id,ub,'artirma_basladi','artbasla|'||a.wk,'Açık artırma başladı','Bu haftanın kartı '||coalesce(kim,'belli')||' (Yıldız).',private.team_url(a.team_id,'#mac/ultimate'),'ult-art-'||a.wk,a.kap,p_now);
      end if;
      if p_now>=a.ac+interval '23 hours 30 minutes' and p_now<a.ac+interval '23 hours 40 minutes' and a.kap>p_now then
        for x in select t2.player_id p, max(t2.n) n from private.ult_art_tk t2 where t2.team_id=a.team_id and t2.wk=a.wk group by 1 loop
          select array_agg(m.user_id) into ub from private.members m where m.team_id=a.team_id and m.status='onayli' and m.player_id=x.p;
          perform private.ult_bildir(a.team_id,ub,'artirma_30','art30|'||a.wk,'Açık artırma 30 dakika sonra bitiyor',
            case when a.kim=x.p then 'Artırmanın bitmesine 30 dk var · en yüksek teklif senin ('||a.top||' Ter).'
                 else 'Artırmanın bitmesine 30 dk var · en yüksek teklif '||a.top||' Ter, seninki '||x.n||' Ter.' end,
            private.team_url(a.team_id,'#mac/ultimate'),'ult-art-son-'||a.wk,a.kap,p_now);
        end loop;
      end if;
      if a.kap<=p_now and a.kap>p_now-interval '1 hour' then
        for x in select t2.player_id p, max(t2.n) n from private.ult_art_tk t2 where t2.team_id=a.team_id and t2.wk=a.wk group by 1 loop
          select array_agg(m.user_id) into ub from private.members m where m.team_id=a.team_id and m.status='onayli' and m.player_id=x.p;
          perform private.ult_bildir(a.team_id,ub,'artirma_sonuc','artsonuc|'||a.wk,case when a.kim=x.p then 'Kart senin' else 'Açık artırma bitti' end,
            case when a.kim=x.p then 'Kart senin: '||coalesce(kim,'Yıldız')||', '||a.top||' Ter. Kadrona ekleyebilirsin.'
                 else 'Artırma bitti · '||coalesce(kim,'kart')||' '||a.top||' Ter''le başkasına gitti, '||x.n||' Ter''in sende.' end,
            private.team_url(a.team_id,'#mac/ultimate'),'ult-art-bit-'||a.wk,null,p_now);
        end loop;
      end if;
    exception when others then raise warning 'ult_bildirim_hatirlat artırma: %', sqlerrm; end;
  end loop;
  -- ===== davet düşüyor: Meydan 1 saat kala, kupa ve sanal lig 2 saat kala =====
  for dv in select * from private.ult_davet xa where xa.accepted_at is null and xa.red_at is null and xa.created_at>p_now-interval '1 day'
              and (xa.k like 'ch|%' or xa.k like 'kp|%' or xa.k ~ '^\d+\|') loop
    begin
      son:=dv.created_at+case when dv.k like 'ch|%' then interval '6 hours' else interval '24 hours' end;
      continue when not (son>p_now and son-p_now<=case when dv.k like 'ch|%' then interval '1 hour' else interval '2 hours' end);
      select array_agg(m.user_id) into ub from private.members m where m.team_id=dv.team_id and m.status='onayli' and m.player_id=dv.b;
      select coalesce(nullif(split_part(trim(p2.name),' ',1),''),'Rakibin') into nm from public.players p2 where p2.id=dv.a;
      perform private.ult_bildir(dv.team_id,ub,'davet_dusuyor','dusuyor|'||dv.k,'Davet süresi doluyor',
        case when dv.k like 'ch|%' then nm||'''in Meydan davetine 1 saat kaldı · süre dolunca davet kapanır.'
             when dv.k like 'kp|%' then 'Kupa maçı davetine 2 saat kaldı · kabul etmezsen maç kayıtlı kadronla oynanır.'
             else nm||'''in lig maçı davetine 2 saat kaldı · süre dolunca davet kapanır.' end,
        private.ult_url(dv.team_id,dv.k),private.ult_tag(dv.k),son,p_now);
    exception when others then raise warning 'ult_bildirim_hatirlat davet: %', sqlerrm; end;
  end loop;
  -- ===== Pazar 20.00: sponsor hatırlatması (yalnız o gün tek maçla tamamlanabilecek hedefi olana; Ultimate+ açıksa) =====
  if extract(isodow from yer)=7 and tm>=time '20:00' and tm<time '20:10' then
    for x in select s2.team_id, s2.player_id from private.ult_state s2 join private.ult_plus u on u.team_id=s2.team_id and u.acik_at<=p_now loop
      begin
        sp:=private.ult_sponsor_hesap(x.team_id,x.player_id,private.ult_hafta(p_now));
        continue when not coalesce((sp->>'hazir')::boolean,false);
        ok:=false; govde:=null;
        for h in select * from jsonb_array_elements(sp->'hedefler') loop
          continue when (h->>'tuttu')::boolean;
          if (h->>'bakar')='ilk3' and jsonb_array_length(sp->'ilk3')<3 and (
                h->>'id' in ('kazan1','gol3','fark3') or (h->>'id'='kazan2' and (h->>'ilerleme')::int>=1) or (h->>'id'='gol10' and (h->>'ilerleme')::int>=5))
             or (h->>'id'='gun3' and (h->>'ilerleme')::int=2) or (h->>'id'='draft4' and (h->>'ilerleme')::int=3)
             or (h->>'id'='canli') or (h->>'id'='gercek5' and (h->>'ilerleme')::int=4) then
            ok:=true; govde:='Bir sponsor hedefin bir maç uzakta · bugün bir maç oynarsan '||lower(h->>'ad')||' tamam, +40 Ter.'; exit;
          end if;
        end loop;
        continue when not ok;
        select array_agg(m.user_id) into ub from private.members m where m.team_id=x.team_id and m.status='onayli' and m.player_id=x.player_id;
        perform private.ult_bildir(x.team_id,ub,'sponsor','sponsor|'||private.ult_hafta(p_now),'Sponsor hedefin bir maç uzakta',govde,private.team_url(x.team_id,'#mac/ultimate'),'ult-sponsor-'||private.ult_hafta(p_now),null,p_now);
      exception when others then raise warning 'ult_bildirim_hatirlat sponsor: %', sqlerrm; end;
    end loop;
  end if;
  -- ===== sezon sonu Ter uyarısı (Ultimate+ açıksa; sezonun son gerçek maçı kayda geçtikten sonraki ilk gün 12.00, sezonda bir kez) =====
  if tm>=time '12:00' and tm<time '12:10' then
    for x in select u.team_id from private.ult_plus u where u.acik_at<=p_now loop
      begin
        sz:=private.ult_sezon(x.team_id);
        select max(m.finished_at) into son from public.matches m where m.team_id=x.team_id and m.state='bitti' and coalesce(m.kind,'')<>'dis' and not coalesce(m.archived,false) and m.season=sz
          having count(*)>=greatest(2,coalesce((select st.season_len from public.settings st where st.id=x.team_id),8));
        continue when son is null or (son at time zone 'Europe/Istanbul')::date>=bugun;
        for q in select h2.player_id, h2.bak from private.ult_ter_hesap h2 where h2.team_id=x.team_id and h2.sezon=sz and h2.bak>1000 loop
          select array_agg(m.user_id) into ub from private.members m where m.team_id=x.team_id and m.status='onayli' and m.player_id=q.player_id;
          perform private.ult_bildir(x.team_id,ub,'sezon_ter','sezonter|'||sz,'Sezon bitiyor',
            'Sezon bitiyor · '||replace(to_char(q.bak,'FM999,999'),',','.')||' Ter''in var, yeni sezonda 1.000''i kalacak. Fazlasını tesise yatırabilirsin.',
            private.team_url(x.team_id,'#mac/ultimate'),'ult-sezonter-'||sz,null,p_now);
        end loop;
      exception when others then raise warning 'ult_bildirim_hatirlat sezon: %', sqlerrm; end;
    end loop;
  end if;
  -- ===== 09.00: gece biriken ve hâlâ yapılabilir olanlar tek bildirimde =====
  if tm>=time '09:00' and tm<time '09:10' then
    for q in select k.team_id, k.user_id, array_agg(k.id order by k.olustu) ids, array_agg(k.govde order by k.olustu) gv, count(*) n,
                    (array_agg(k.url order by k.olustu))[1] url, (array_agg(k.tag order by k.olustu))[1] tag
             from private.ult_bildirim_kuyruk k where k.gonderildi is null and k.olustu<p_now and k.gecerli>p_now group by 1,2 loop
      begin
        perform private.ult_bildir(q.team_id,array[q.user_id],'sabah','sabah|'||bugun,
          case when q.n=1 then 'Gece 1 şey oldu' else 'Gece '||q.n||' şey oldu' end,
          case when q.n=1 then q.gv[1] else array_to_string(q.gv[1:3],' · ') end,q.url,q.tag,null,p_now);
        update private.ult_bildirim_kuyruk k set gonderildi=p_now where k.id=any(q.ids);
      exception when others then raise warning 'ult_bildirim_hatirlat sabah: %', sqlerrm; end;
    end loop;
    -- süresi geceleyin dolanlar sabah gönderilmez (gelen kutusunda Bilgi olarak kalır)
    update private.ult_bildirim_log l set durum='sure_doldu' from private.ult_bildirim_kuyruk k
      where k.gonderildi is null and k.gecerli<=p_now and l.team_id=k.team_id and l.user_id=k.user_id and l.anahtar=k.anahtar and l.durum='sessiz';
    update private.ult_bildirim_kuyruk k set gonderildi=p_now where k.gonderildi is null and k.gecerli<=p_now;
  end if;
  -- bugünkü işin temizliği aynen (onarılmış hâli)
  delete from private.ult_cm xa where xa.kind in ('ch','hz') and xa.t0 is null and xa.cg<now()-interval '1 day';
  delete from private.ult_nabiz where at<now()-interval '1 day';
end $f$;

-- =====================================================================
-- Anlık gönderimler aynı kapıdan: sessiz saat, sınır, ayar ve gelen kutusu (yalnız push_send çağrısı değişti)
-- Davet reddi, İkon duyurusu ve kupa bitti duyurusu telefona gitmez (İ3; kişiye özel değil), gelen kutusuna düşer.
-- =====================================================================
CREATE OR REPLACE FUNCTION public.ult_davet_gonder(p_k text, p_b uuid, p_ka jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); h record; d private.ult_davet; bz private.ult_davet; nm text; ub uuid[]; ch boolean:=p_k like 'ch|%'; gun date; ayak text:=split_part(p_k,'|',5); baz text;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if not exists(select 1 from private.ult_state s where s.team_id=t and s.player_id=pl and s.data->>'ep'=private.ult_ep(t)::text) then return jsonb_build_object('ok',false,'error','surum'); end if;
  if p_k is null or p_b is null or p_b=pl or position(pl::text in p_k)=0 or position(p_b::text in p_k)=0 or octet_length(coalesce(p_ka,'{}'::jsonb)::text)>3000 then return jsonb_build_object('ok',false,'error','bad'); end if;
  if not (p_b=any(private.ult_aktif(t))) then return jsonb_build_object('ok',false,'error','uye'); end if;
  if ch and ayak='' and not (pl=any(private.ult_aktif(t))) then return jsonb_build_object('ok',false,'error','aktif'); end if;
  if ch and ayak<>'' then
    if ayak not in ('2','3') or split_part(p_k,'|',6)<>'' then return jsonb_build_object('ok',false,'error','bad'); end if;
    baz:=split_part(p_k,'|',1)||'|'||split_part(p_k,'|',2)||'|'||split_part(p_k,'|',3)||'|'||split_part(p_k,'|',4);
    select * into bz from private.ult_davet where team_id=t and k=baz;
    if not found or bz.accepted_at is null then return jsonb_build_object('ok',false,'error','bad'); end if;
    if pl<>(case when ayak='2' then bz.b else bz.a end) then return jsonb_build_object('ok',false,'error','sira'); end if;
    if not exists(select 1 from private.ult_events e where e.team_id=t and e.kind='ch' and e.k=(case when ayak='2' then baz else baz||'|2' end)) then return jsonb_build_object('ok',false,'error','erken'); end if;
  elsif ch then
    begin gun:=split_part(p_k,'|',2)::date; exception when others then return jsonb_build_object('ok',false,'error','bad'); end;
    if gun<(now() at time zone 'utc')::date-1 or gun>(now() at time zone 'utc')::date+1 then return jsonb_build_object('ok',false,'error','gun'); end if;
  else
    select * into h from private.ult_k_hafta(t,p_k);
    if h.w is null or h.w<>h.cw then return jsonb_build_object('ok',false,'error','hafta'); end if;
  end if;
  if exists(select 1 from private.ult_events e where e.team_id=t and e.kind=(case when ch then 'ch' else 'lig' end) and e.k=p_k) then return jsonb_build_object('ok',false,'error','oynandi'); end if;
  select * into d from private.ult_davet where team_id=t and k=p_k;
  -- reddedilmiş ya da süresi dolmuş (kabul edilmemiş) meydan okuma o günün hakkını yakmaz: eskisi silinir, yenisi gönderilir
  if found and ch and ayak='' and d.accepted_at is null and (d.red_at is not null or d.created_at<=now()-interval '6 hours') then
    delete from private.ult_cm c where c.team_id=t and c.kind='ch' and c.k=p_k;
    delete from private.ult_davet x where x.team_id=t and x.k=p_k;
    found:=false;
  end if;
  if found then return jsonb_build_object('ok',true,'dup',true,'dv',to_jsonb(d)); end if;
  if ch and ayak='' and private.ult_ch_bugun(t,pl,gun)>=3 then return jsonb_build_object('ok',false,'error','limit'); end if;
  -- rakibin bugünkü kabul hakkı dolduysa ona yeni meydan okuma gönderilemez
  if ch and ayak='' and private.ult_ch_kabul(t,p_b,(now() at time zone 'utc')::date)>=3 then return jsonb_build_object('ok',false,'error','dolu'); end if;
  insert into private.ult_davet(team_id,k,season,a,b,ka) values(t,p_k,case when ch then 0 else split_part(p_k,'|',1)::int end,pl,p_b,p_ka) returning * into d;
  begin
    select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakibin') into nm from public.players where id=pl;
    select array_agg(user_id) into ub from private.members where team_id=t and status='onayli' and player_id=p_b;
    if ub is not null then
      perform private.ult_bildir_eski(t,'davet',ub,
        case when ch and ayak='2' then 'Rövanş daveti' when ch and ayak='3' then 'Serinin 3. maçı' when ch then 'Sana meydan okundu' else 'Lig maçı daveti' end,
        nm||case when ch and ayak='2' then ' seni rövanşa çağırdı' when ch and ayak='3' then ' seni 3. maça çağırdı' when ch then ' seni 3 maçlık seriye çağırdı' else ' seni bu haftanın lig maçına çağırdı' end
          ||' · son saat '||private.ult_saat(d.created_at+(case when ch then interval '6 hours' else interval '24 hours' end)),
        private.ult_url(t,p_k),private.ult_tag(p_k));
    end if;
  exception when others then null; end;
  return jsonb_build_object('ok',true,'dv',to_jsonb(d));
end $function$
;

CREATE OR REPLACE FUNCTION public.ult_davet_kabul(p_k text, p_kb jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); d private.ult_davet; nm text; ua uuid[]; baz boolean:=p_k like 'ch|%' and split_part(p_k,'|',5)='';
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if octet_length(coalesce(p_kb,'{}'::jsonb)::text)>3000 then return jsonb_build_object('ok',false,'error','bad'); end if;
  select * into d from private.ult_davet where team_id=t and k=p_k for update;
  if not found or d.b<>pl then return jsonb_build_object('ok',false,'error','yok'); end if;
  if d.accepted_at is not null then return jsonb_build_object('ok',true,'dup',true,'dv',to_jsonb(d)); end if;
  if d.red_at is not null then return jsonb_build_object('ok',false,'error','red'); end if;
  if p_k like 'ch|%' and d.created_at<now()-interval '6 hours' then return jsonb_build_object('ok',false,'error','sure'); end if;
  if baz and private.ult_ch_kabul(t,pl,(now() at time zone 'utc')::date)>=3 then return jsonb_build_object('ok',false,'error','limit'); end if;
  update private.ult_davet set kb=p_kb,accepted_at=now() where team_id=t and k=p_k returning * into d;
  begin
    select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakibin') into nm from public.players where id=pl;
    select array_agg(user_id) into ua from private.members where team_id=t and status='onayli' and player_id=d.a;
    if ua is not null then perform private.ult_bildir_eski(t,'basladi',ua,case when p_k like 'ch|%' then 'Davetin kabul edildi' else 'Lig davetin kabul edildi' end,
      nm||' kabul etti, maç başladı · izlemek için dokun',private.ult_url(t,p_k),private.ult_tag(p_k)); end if;
  exception when others then null; end;
  return jsonb_build_object('ok',true,'dv',to_jsonb(d));
end $function$
;

CREATE OR REPLACE FUNCTION public.ult_davet_red(p_k text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); d private.ult_davet; nm text; ua uuid[];
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_k not like 'ch|%' or split_part(p_k,'|',5)<>'' then return jsonb_build_object('ok',false,'error','bad'); end if;
  select * into d from private.ult_davet where team_id=t and k=p_k for update;
  if not found or d.b<>pl then return jsonb_build_object('ok',false,'error','yok'); end if;
  if d.accepted_at is not null or d.red_at is not null then return jsonb_build_object('ok',true,'dup',true,'dv',to_jsonb(d)); end if;
  update private.ult_davet set red_at=now() where team_id=t and k=p_k returning * into d;
  begin
    select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakibin') into nm from public.players where id=pl;
    select array_agg(user_id) into ua from private.members where team_id=t and status='onayli' and player_id=d.a;
    if ua is not null then perform private.ult_bildir_eski(t,'davet_red',ua,'Meydan okuma reddedildi',nm||' kabul etmedi · davet hakkın geri geldi',private.ult_url(t,p_k),private.ult_tag(p_k)); end if;
  exception when others then null; end;
  return jsonb_build_object('ok',true,'dv',to_jsonb(d));
end $function$
;

-- Bakım 1 (06): 05'teki hâli üzerine; yalnız gönderim satırı tek kapıya yönlendi
create or replace function public.ult_duyur(p_pid uuid, p_lv text) returns jsonb
language plpgsql security definer set search_path to '' as
$f$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); nm text; kim text; ub uuid[]; o private.ult_onur; govde text;
begin
  if auth.uid() is null or pl is null or not private.is_member() or p_lv<>'ikon' then return jsonb_build_object('ok',false); end if;
  if (select count(*) from private.ult_duyuru where team_id=t and player_id=pl and at>now()-interval '24 hours')>=2 then return jsonb_build_object('ok',false,'error','limit'); end if;
  if not exists(select 1 from public.players where id=p_pid and team_id=t) then return jsonb_build_object('ok',false); end if;
  select * into o from private.ult_onur x where x.team_id=t and x.p=pl and (x.k like 'kp|%' or x.k like 'lig|%') and x.created_at>now()-interval '3 days' order by x.created_at desc limit 1;
  if o.k is null then return jsonb_build_object('ok',false,'error','neden'); end if;
  insert into private.ult_duyuru(team_id,player_id) values(t,pl);
  select coalesce(nullif(split_part(trim(name),' ',1),''),'Biri') into nm from public.players where id=pl;
  select trim(name) into kim from public.players where id=p_pid;
  govde:=case when o.k like 'kp|%' then nm||' '||coalesce(o.bilgi->>'ad','Kupa')||' şampiyonu · '||kim||' İkon kartını kazandı (14 gün)'
              else nm||' Lig şampiyonu · '||kim||' İkon kartını kazandı · yeni sezonda 14 gün' end;
  select array_agg(m.user_id) into ub from private.members m where m.team_id=t and m.status='onayli' and m.player_id=any(private.ult_aktif(t)) and m.player_id<>pl;
  begin
    if ub is not null then perform private.ult_bildir_eski(t,'ikon',ub,'İkon kart',govde,private.team_url(t,'#mac/ultimate'),'ult-ikon-'||pl::text||'-'||extract(epoch from now())::bigint); end if;
  exception when others then null; end;
  return jsonb_build_object('ok',true,'metin',govde);
end $f$;

-- Bakım 1 (06): 05'teki hâli üzerine; yalnız gönderim satırı tek kapıya yönlendi
CREATE OR REPLACE FUNCTION public.ult_event(p_kind text, p_b uuid, p_k text, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); ex private.ult_events; onc private.ult_events; nid bigint; h record; d private.ult_davet; ub uuid[]; ayak text:=split_part(p_k,'|',5); baz text; kim uuid; nm text; kp private.ult_kupa; kc record; cm private.ult_cm; kr int; ks int; wn text;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if not exists(select 1 from private.ult_state s where s.team_id=t and s.player_id=pl and s.data->>'ep'=private.ult_ep(t)::text) then return jsonb_build_object('ok',false,'error','surum'); end if;
  if p_kind not in ('ch','lig','hz','kp') or p_k is null or octet_length(coalesce(p_payload,'{}'::jsonb)::text)>6000 or length(p_k)>140 then return jsonb_build_object('ok',false,'error','bad'); end if;
  -- eski maç motoruyla hesaplanan sonuç kabul edilmez: uygulama güncellenir
  if coalesce(case when p_payload->>'v' ~ '^\d+$' then (p_payload->>'v')::int end,1)<2 then return jsonb_build_object('ok',false,'error','guncelle'); end if;
  if (p_kind='hz') <> (p_k like 'hz|%') or (p_kind='kp') <> (p_k like 'kp|%') then return jsonb_build_object('ok',false,'error','bad'); end if;
  if p_b is not null and not exists(select 1 from public.players p where p.id=p_b and p.team_id=t) then return jsonb_build_object('ok',false,'error','player'); end if;
  select * into ex from private.ult_events e where e.team_id=t and e.kind=p_kind and e.k=p_k;
  if found then return jsonb_build_object('ok',true,'dup',true,'ev',jsonb_build_object('id',ex.id,'a',ex.a,'b',ex.b,'k',ex.k,'p',ex.payload)); end if;
  select * into d from private.ult_davet where team_id=t and k=p_k;
  select * into cm from private.ult_cm x where x.team_id=t and x.kind=p_kind and x.k=p_k and x.t0 is not null;
  if cm.k is null and p_kind in ('lig','kp') and (select z.t0 from private.ult_cm_t0(t,p_kind,p_k) z) is not null then return jsonb_build_object('ok',false,'error','erken'); end if;
  -- Bakım 1 · B-A-3: motor sürümü yazılmamış Lig ve Kupa kaydı telefonun skoruyla yazılmaz; sürüm yazılır, skor sunucuda hesaplanınca kayıt açılır
  if cm.k is not null and p_kind in ('lig','kp') and cm.mv is null then
    update private.ult_cm set mv=private.ult_motor_v() where team_id=t and kind=p_kind and k=p_k and mv is null;
    return jsonb_build_object('ok',false,'error','erken');
  end if;
  if cm.k is not null then
    if cm.r2 is null or cm.ka is null or cm.kb is null or (coalesce(cm.mv,0)>=20 and cm.sonuc is null) then return jsonb_build_object('ok',false,'error','erken'); end if;
    p_payload:=(coalesce(p_payload,'{}'::jsonb)-'kr'-'ht')||jsonb_build_object('ka',cm.ka,'kb',cm.kb,'h',cm.a,'cm',1)
      ||private.ult_cm_krj(cm);
    if cm.sonuc is not null then
      p_payload:=p_payload||jsonb_strip_nulls(jsonb_build_object('ga',cm.sonuc->'ga','gb',cm.sonuc->'gb','w',cm.sonuc->'w','pa',cm.sonuc->'pa','pb',cm.sonuc->'pb'));
    end if;
  end if;
  -- Motor 20 ve sonrası: Meydan, lig ve kupa skoru yalnız sunucuda hesaplanır (maç kaydı olmadan yazılamaz)
  if cm.k is null and p_kind in ('ch','lig','kp','hz') and coalesce(case when p_payload->>'v' ~ '^\d+$' then (p_payload->>'v')::int end,1)>=20 then
    return jsonb_build_object('ok',false,'error','sunucu'); end if;
  if p_kind='kp' then
    select * into kp from private.ult_kupa where team_id=t and id=split_part(p_k,'|',2);
    begin kr:=split_part(p_k,'|',3)::int; ks:=split_part(p_k,'|',4)::int; exception when others then return jsonb_build_object('ok',false,'error','bad'); end;
    if kp.id is null or kr<1 or kr>4 or ks<0 or ks>=(16>>kr) or split_part(p_k,'|',5)<>'' then return jsonb_build_object('ok',false,'error','bad'); end if;
    select * into kc from private.ult_kp_cift(t,kp.id,kp.players,kr,ks);
    if not kc.ok or kc.a is null or kc.b is null then return jsonb_build_object('ok',false,'error','erken'); end if;
    if coalesce(p_payload->>'w','') not in (kc.a::text,kc.b::text) or coalesce(p_payload->>'h','') not in (kc.a::text,kc.b::text) then return jsonb_build_object('ok',false,'error','bad'); end if;
    if not (cm.k is not null or (d.k is not null and d.accepted_at is not null and pl in (d.a,d.b)) or (d.k is not null and d.created_at<now()-interval '24 hours') or now()>kp.start_at+private.ult_kp_son(kr)) then return jsonb_build_object('ok',false,'error','erken'); end if;
  elsif p_kind='lig' then
    select * into h from private.ult_k_hafta(t,p_k);
    if h.w is null then return jsonb_build_object('ok',false,'error','bad'); end if;
    if not (cm.k is not null or h.w<h.cw or (d.k is not null and (d.accepted_at is not null or d.created_at<now()-interval '24 hours'))) then return jsonb_build_object('ok',false,'error','erken'); end if;
  elsif p_kind='ch' and ayak<>'' then
    if ayak not in ('2','3') or pl::text not in (split_part(p_k,'|',3),split_part(p_k,'|',4)) then return jsonb_build_object('ok',false,'error','bad'); end if;
    baz:=split_part(p_k,'|',1)||'|'||split_part(p_k,'|',2)||'|'||split_part(p_k,'|',3)||'|'||split_part(p_k,'|',4);
    select * into onc from private.ult_events e where e.team_id=t and e.kind='ch' and e.k=(case when ayak='2' then baz else baz||'|2' end);
    if onc.id is null then return jsonb_build_object('ok',false,'error','erken'); end if;
    if not ((d.k is not null and (d.accepted_at is not null or d.created_at<now()-interval '6 hours')) or (d.k is null and onc.created_at<now()-interval '6 hours')) then return jsonb_build_object('ok',false,'error','erken'); end if;
  else
    if d.k is null or pl not in (d.a,d.b) or d.accepted_at is null then return jsonb_build_object('ok',false,'error','erken'); end if;
  end if;
  insert into private.ult_events(team_id,kind,a,b,k,payload) values(t,p_kind,case when cm.k is not null then cm.a else pl end,case when cm.k is not null then cm.b else p_b end,p_k,coalesce(p_payload,'{}'::jsonb))
    on conflict do nothing returning id into nid;
  if nid is null then
    select * into ex from private.ult_events e where e.team_id=t and e.kind=p_kind and e.k=p_k;
    return jsonb_build_object('ok',true,'dup',true,'ev',jsonb_build_object('id',ex.id,'a',ex.a,'b',ex.b,'k',ex.k,'p',ex.payload));
  end if;
  -- karşı tarafa bildirim: skor yazılmaz, maçı izlerken sonuç bozulmasın
  if cm.k is null and ((d.k is not null and p_kind in ('lig','kp')) or (p_kind='ch' and ayak<>'') or p_kind='hz') then
    begin
      kim:=(case when p_kind='ch' then (case when split_part(p_k,'|',3)=pl::text then split_part(p_k,'|',4) else split_part(p_k,'|',3) end)::uuid when d.a=pl then d.b else d.a end);
      if kim<>pl then
        select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakibin') into nm from public.players where id=pl;
        select array_agg(user_id) into ub from private.members where team_id=t and status='onayli' and player_id=kim;
        if ub is not null then perform private.ult_bildir_eski(t,'basladi',ub,case when p_kind='hz' then 'Hazırlık maçın başladı' when p_kind='kp' then 'Kupa maçın başladı' when p_kind='ch' then (case when ayak='3' then 'Serinin 3. maçı başladı' else 'Rövanş başladı' end) else 'Lig maçın başladı' end,
          nm||' maçı başlattı · izlemek için dokun',private.ult_url(t,p_k),private.ult_tag(p_k)); end if;
      end if;
    exception when others then null; end;
  end if;
  -- kupa finali: herkese duyuru
  if p_kind='kp' and kr=4 then
    begin
      select coalesce(nullif(split_part(trim(name),' ',1),''),'Biri') into wn from public.players where id=(p_payload->>'w')::uuid;
      select array_agg(m.user_id) into ub from private.members m where m.team_id=t and m.status='onayli';
      if ub is not null then perform private.ult_bildir_eski(t,'duyuru',ub,private.ult_kp_ay(split_part(kp.id,'-',2)::int)||' bitti',wn||' kupayı kazandı · tur ağacını görmek için dokun',private.team_url(t,'#mac/ultimate/kupa'),'ult-kp-'||kp.id||'-son'); end if;
    exception when others then null; end;
  end if;
  return jsonb_build_object('ok',true,'id',nid);
end $function$
;

CREATE OR REPLACE FUNCTION public.ult_hz_gonder(p_b uuid, p_ka jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); d private.ult_davet; nm text; ub uuid[]; k text;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if not exists(select 1 from private.ult_state s where s.team_id=t and s.player_id=pl and s.data->>'ep'=private.ult_ep(t)::text) then return jsonb_build_object('ok',false,'error','surum'); end if;
  if p_b is null or p_b=pl or octet_length(coalesce(p_ka,'{}'::jsonb)::text)>3000 then return jsonb_build_object('ok',false,'error','bad'); end if;
  if not (p_b=any(private.ult_aktif(t))) then return jsonb_build_object('ok',false,'error','uye'); end if;
  if not (pl=any(private.ult_aktif(t))) then return jsonb_build_object('ok',false,'error','aktif'); end if;
  select * into d from private.ult_davet x where x.team_id=t and x.k like 'hz|%' and x.a=pl and x.accepted_at is null and x.red_at is null and x.created_at>now()-interval '24 hours' limit 1;
  if found then return jsonb_build_object('ok',false,'error','bekleyen','dv',to_jsonb(d)); end if;
  k:='hz|'||pl::text||'|'||p_b::text||'|'||floor(extract(epoch from clock_timestamp())*1000)::bigint::text;
  insert into private.ult_davet(team_id,k,season,a,b,ka) values(t,k,0,pl,p_b,p_ka) returning * into d;
  begin
    select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakibin') into nm from public.players where id=pl;
    select array_agg(user_id) into ub from private.members where team_id=t and status='onayli' and player_id=p_b;
    if ub is not null then perform private.ult_bildir_eski(t,'davet',ub,'Hazırlık maçı daveti',nm||' seni hazırlık maçına çağırdı · puansız',private.ult_url(t,k),private.ult_tag(k)); end if;
  exception when others then null; end;
  return jsonb_build_object('ok',true,'dv',to_jsonb(d));
end $function$
;

CREATE OR REPLACE FUNCTION public.ult_hz_red(p_k text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); d private.ult_davet; nm text; ua uuid[];
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_k is null or p_k not like 'hz|%' then return jsonb_build_object('ok',false,'error','bad'); end if;
  select * into d from private.ult_davet where team_id=t and k=p_k for update;
  if not found or d.b<>pl then return jsonb_build_object('ok',false,'error','yok'); end if;
  if d.accepted_at is not null or d.red_at is not null then return jsonb_build_object('ok',true,'dup',true,'dv',to_jsonb(d)); end if;
  update private.ult_davet set red_at=now() where team_id=t and k=p_k returning * into d;
  begin
    select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakibin') into nm from public.players where id=pl;
    select array_agg(user_id) into ua from private.members where team_id=t and status='onayli' and player_id=d.a;
    if ua is not null then perform private.ult_bildir_eski(t,'davet_red',ua,'Hazırlık daveti reddedildi',nm||' şu an oynamak istemedi · başkasını davet edebilirsin',private.ult_url(t,p_k),private.ult_tag(p_k)); end if;
  exception when others then null; end;
  return jsonb_build_object('ok',true,'dv',to_jsonb(d));
end $function$
;

CREATE OR REPLACE FUNCTION public.ult_kp_gonder(p_k text, p_ka jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); kid text:=split_part(p_k,'|',2); r int; s int; kk private.ult_kupa; c record; op uuid; d private.ult_davet; nm text; ub uuid[];
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if not exists(select 1 from private.ult_state x where x.team_id=t and x.player_id=pl and x.data->>'ep'=private.ult_ep(t)::text) then return jsonb_build_object('ok',false,'error','surum'); end if;
  if p_k not like 'kp|%' or split_part(p_k,'|',5)<>'' or octet_length(coalesce(p_ka,'{}'::jsonb)::text)>3000 then return jsonb_build_object('ok',false,'error','bad'); end if;
  begin r:=split_part(p_k,'|',3)::int; s:=split_part(p_k,'|',4)::int; exception when others then return jsonb_build_object('ok',false,'error','bad'); end;
  select * into kk from private.ult_kupa x where x.team_id=t and x.id=kid;
  if not found or r<1 or r>4 or s<0 or s>=(16>>r) then return jsonb_build_object('ok',false,'error','bad'); end if;
  if now()>kk.start_at+private.ult_kp_son(r) then return jsonb_build_object('ok',false,'error','sure'); end if;
  select * into c from private.ult_kp_cift(t,kid,kk.players,r,s);
  if not c.ok or c.a is null or c.b is null or pl not in (c.a,c.b) then return jsonb_build_object('ok',false,'error','eslesme'); end if;
  if exists(select 1 from private.ult_events e where e.team_id=t and e.kind='kp' and e.k=p_k) then return jsonb_build_object('ok',false,'error','oynandi'); end if;
  select * into d from private.ult_davet x where x.team_id=t and x.k=p_k;
  if found then return jsonb_build_object('ok',true,'dup',true,'dv',to_jsonb(d)); end if;
  op:=case when c.a=pl then c.b else c.a end;
  insert into private.ult_davet(team_id,k,season,a,b,ka) values(t,p_k,0,pl,op,p_ka) returning * into d;
  begin
    select coalesce(nullif(split_part(trim(name),' ',1),''),'Rakibin') into nm from public.players where id=pl;
    select array_agg(user_id) into ub from private.members where team_id=t and status='onayli' and player_id=op;
    if ub is not null then perform private.ult_bildir_eski(t,'davet',ub,'Kupa maçı daveti',nm||' seni '||(array['Son 16','çeyrek final','yarı final','final'])[r]||' maçına çağırdı · son saat '||private.ult_saat(least(d.created_at+interval '24 hours',kk.start_at+private.ult_kp_son(r))),private.ult_url(t,p_k),private.ult_tag(p_k)); end if;
  exception when others then null; end;
  return jsonb_build_object('ok',true,'dv',to_jsonb(d));
end $function$
;

CREATE OR REPLACE FUNCTION public.ult_kp_kur()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); yerel timestamp:=now() at time zone 'Europe/Istanbul'; ay date:=date_trunc('month',yerel)::date; pzt timestamp; kid text; k private.ult_kupa; ps uuid[]; i int; ub uuid[]; op uuid; nm text; ad text;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  pzt:=(ay+((8-extract(isodow from ay)::int)%7))::timestamp+time '10:00';
  kid:=to_char(ay,'YYYY-MM');
  perform pg_advisory_xact_lock(hashtext('ult_kupa'||t));
  select * into k from private.ult_kupa where team_id=t and id=kid;
  if found then return jsonb_build_object('ok',true,'kupa',jsonb_build_object('id',k.id,'start',k.start_at,'players',to_jsonb(k.players))); end if;
  if yerel<pzt then return jsonb_build_object('ok',false,'error','erken','at',pzt); end if;
  if exists(select 1 from private.ult_kupa x where x.team_id=t and x.start_at>now()-interval '240 hours') then return jsonb_build_object('ok',false,'error','suruyor'); end if;
  if exists(select 1 from private.ult_kupa x join private.ult_cfg c on c.team_id=x.team_id where x.team_id=t and c.kp_since is not null and x.start_at>=c.kp_since and x.start_at>now()-interval '45 days'
      and not exists(select 1 from private.ult_events e where e.team_id=t and e.kind='kp' and e.k='kp|'||x.id||'|4|0')
      and now()<(select z.t0 from private.ult_cm_t0(t,'kp','kp|'||x.id||'|4|0') z)+interval '1 hour') then return jsonb_build_object('ok',false,'error','suruyor'); end if;
  ps:=private.ult_aktif(t);
  if coalesce(array_length(ps,1),0)<4 then return jsonb_build_object('ok',false,'error','az'); end if;
  select array_agg(x order by random()) into ps from (select unnest(ps) x union all select null::uuid from generate_series(1,greatest(0,16-array_length(ps,1)))) q;
  ps:=ps[1:16];
  insert into private.ult_kupa(team_id,id,start_at,players) values(t,kid,now(),ps) returning * into k;
  ad:=private.ult_kp_ay(extract(month from ay)::int);
  begin
    for i in 1..16 loop
      continue when ps[i] is null;
      op:=ps[case when i%2=1 then i+1 else i-1 end];
      select array_agg(user_id) into ub from private.members where team_id=t and status='onayli' and player_id=ps[i];
      if ub is null then continue; end if;
      if op is null then nm:='İlk turu maçsız geçtin, çeyrek finaldesin';
      else select 'İlk rakibin '||coalesce(nullif(split_part(trim(name),' ',1),''),'belli')||(case when exists(select 1 from private.ult_cfg c where c.team_id=t and c.kp_since is not null) then ' · maç saati uygulamada' else ' · 3 gün içinde oyna' end) into nm from public.players where id=op; end if;
      perform private.ult_bildir_eski(t,'mac_bilgi',ub,ad||' başladı',nm,private.team_url(t,'#mac/ultimate/kupa'),'ult-kp-'||kid);
    end loop;
  exception when others then null; end;
  return jsonb_build_object('ok',true,'yeni',true,'kupa',jsonb_build_object('id',k.id,'start',k.start_at,'players',to_jsonb(k.players)));
end $function$
;

CREATE OR REPLACE FUNCTION public.ult_art_teklif(p_wk text, p_n integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); a private.ult_art; on_ private.ult_art; bak int; eski uuid; nm text; ub uuid[]; th private.ult_ter_hesap;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  select * into a from private.ult_art x where x.team_id=t and x.wk=p_wk for update;
  if not found or now()<a.ac or now()>=a.kap then return jsonb_build_object('ok',false,'error','kapali'); end if;
  if a.pid=pl then return jsonb_build_object('ok',false,'error','kendi'); end if;
  if a.kim=pl then return jsonb_build_object('ok',false,'error','dusuk'); end if;
  select * into on_ from private.ult_art x where x.team_id=t and x.wk<p_wk order by x.wk desc limit 1;
  if on_.kim=pl and on_.kap<now() then return jsonb_build_object('ok',false,'error','ust'); end if;
  if p_n is null or p_n<greatest(400,coalesce(a.top+25,400)) or p_n>100000 then return jsonb_build_object('ok',false,'error','dusuk','art',private.ult_art_j(a)); end if;
  if private.ult_plus_acik(t) then
    th:=private.ult_ter_esitle(t,pl);
    bak:=th.bak-coalesce((select sum(x.top) from private.ult_art x where x.team_id=t and x.kim=pl and x.kap>now() and x.wk<>p_wk),0);
  else
    select case when s.data->'ter'->>'bak' ~ '^\d+$' then (s.data->'ter'->>'bak')::int end into bak from private.ult_state s where s.team_id=t and s.player_id=pl;
  end if;
  if coalesce(bak,0)<p_n then return jsonb_build_object('ok',false,'error','ter'); end if;
  eski:=a.kim;
  -- son 5 dakikadaki teklif süreyi uzatır ama en geç asıl bitişten 5 dakika sonra kesin kapanır
  update private.ult_art x set top=p_n, kim=pl, n=x.n+1,
      kap=least(greatest(x.kap, now()+interval '5 minutes'), x.ac+interval '24 hours 5 minutes')
    where x.team_id=t and x.wk=p_wk returning * into a;
  insert into private.ult_art_tk(team_id,wk,player_id,n) values(t,p_wk,pl,p_n);
  if eski is not null and eski<>pl then
    begin
      select coalesce(nullif(split_part(trim(name),' ',1),''),'Biri') into nm from public.players where id=pl;
      select array_agg(m.user_id) into ub from private.members m where m.team_id=t and m.status='onayli' and m.player_id=eski;
      if ub is not null then perform private.ult_bildir_eski(t,'teklif',ub,'Teklifin geçildi',nm||' '||p_n||' Ter verdi · Ter''in sende kaldı',private.team_url(t,'#mac/ultimate'),'ult-art-'||p_wk); end if;
    exception when others then null; end;
  end if;
  return jsonb_build_object('ok',true,'art',private.ult_art_j(a));
end $function$
;

-- =====================================================================
-- Yetkiler ve zamanlanmış iş: yelek-ult-hatirlat dakikada bir; eski iki iş (yelek-ult-saat, yelek-ult-artirma) kaldırılır
-- (işlevleri ult_cm_hatirlat ve ult_art_hatirlat silinmez, geri alma için durur)
-- =====================================================================
do $g$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace
           where n.nspname='private' and p.proname in ('ult_bildirim_tur','ult_yerel','ult_sessiz','ult_sabah','ult_bildir','ult_bildir_eski','ult_bildirim_hatirlat') loop
    execute format('revoke all on function %s from public', f);
  end loop;
  revoke all on function public.ult_bildirim_kutu() from public, anon;
  grant execute on function public.ult_bildirim_kutu() to authenticated, service_role;
end $g$;
do $cron$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    execute 'select cron.unschedule(jobid) from cron.job where jobname in (''yelek-ult-saat'',''yelek-ult-artirma'')';
    perform cron.schedule('yelek-ult-hatirlat', '* * * * *', 'select private.ult_bildirim_hatirlat()');
  end if;
end $cron$;
