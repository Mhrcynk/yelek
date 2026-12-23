-- Otomatik paylaşım (23 Aralık 2026, Mihraç: "Paylaşımlar otomatik olacak", Fiyasko dahil: "Kendiliğinden çıksın")
-- Akış: GitHub Actions (paylasim.yml) videoyu çizer, Edge Function yelek-paylas Instagram'a hikâye olarak koyar. Anahtar yalnız Edge Function'da ve kasada (vault) durur.
-- 1. private.pv_oto_ayar: takım başına açık/kapalı. VARSAYILAN KAPALI. deneme: açık olmadan tek bir paylaşımı çıkarmaya izin veren anahtar.
-- 2. private.pv_oto: her paylaşımın tek kaydı (takım, anahtar). Aynı paylaşım iki kez çıkmaz; sonucu belli olmayan (belirsiz) yeniden denenmez.
-- 3. Çıkan paylaşım pv_ok'a işlenir: uygulamada "Paylaşıldı" görünür, bildirimi gitmez. Elle "Paylaşıldı" yapılan otomatik çıkmaz.
-- 4. pv_bildir: otomatik açıkken ve sistem çalışırken (nabız 15 dk içinde) otomatik çıkacaklar için bildirim gitmez; sistem durursa eskisi gibi gider.
-- 5. Uygulama: pv_oto_durum (üye okur), pv_oto_set (yönetici ya da paylaşım ekibi açar kapatır).
-- Geri alma: 20261223_otomatik_paylasim_geri.sql

create table if not exists private.pv_oto_ayar(
  team_id int primary key,
  acik boolean not null default false,
  deneme text,
  hesap text,
  nabiz timestamptz,
  env_iz text,
  anahtar_at timestamptz,
  degisen uuid,
  updated_at timestamptz not null default now());
create table if not exists private.pv_oto(
  team_id int not null,
  anah text not null,
  k text not null,
  mid uuid,
  ts timestamptz not null,
  durum text not null check (durum in ('gonderiliyor','cikti','hata','belirsiz')),
  sayi int not null default 1,
  ig_id text,
  hata text,
  at timestamptz not null default now(),
  primary key(team_id,anah));
alter table private.pv_oto_ayar enable row level security;
alter table private.pv_oto enable row level security;
revoke all on private.pv_oto_ayar, private.pv_oto from public, anon, authenticated;
insert into private.pv_oto_ayar(team_id) values(1) on conflict do nothing;

-- kendiliğinden çıkan şablonlar: anket (kimkaz, golanket) ve dosya seçilenler (kareler, hgolvid) burada yok
create or replace function private.pv_oto_k() returns text[] language sql immutable set search_path to ''
as $function$ select array['tablo','kyol','kadro','kafa','afis','skor','motm','fiy','totw'] $function$;

-- veri değişince video yeniden çizilir: çizimi etkileyen her şeyin izi (süren oylamadaki her oy, katılım ve notlar sayılmaz)
create or replace function private.pv_oto_iz(p_team int) returns text language sql stable security definer set search_path to ''
as $function$
  select md5(coalesce((select (to_jsonb(s)-'updated_at')::text from public.settings s where s.id=p_team),'')
    ||coalesce((select string_agg((to_jsonb(p)-'status_log')::text,'' order by p.id) from public.players p where p.team_id=p_team),'')
    ||coalesce((select string_agg((case when m.vote_closed_at is null then to_jsonb(m)-'votes'-'vsum'-'calc' else to_jsonb(m) end-'preds'-'bet_r'-'rsvp'-'rsvp_at'-'late'-'notes')::text,'' order by m.id) from public.matches m where m.team_id=p_team and not coalesce(m.archived,false)),''))
$function$;

create or replace function public.pv_oto_veri(p_team int, p_foto boolean default false, p_iz text default null)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare a private.pv_oto_ayar; v text; x record;
begin
  -- yayın sırasında yarım kalan kayıt: sonucu bilinmez, yeniden denenmez, ekibe haber gider
  for x in select o.anah from private.pv_oto o where o.team_id=p_team and o.durum='gonderiliyor' and o.at<now()-interval '5 minutes' loop perform public.pv_oto_yaz(p_team,x.anah,'belirsiz',null,'yarım kaldı'); end loop;
  update private.pv_oto_ayar set nabiz=now() where team_id=p_team returning * into a;
  if a.team_id is null then return jsonb_build_object('ok',false,'error','takim'); end if;
  if not a.acik and a.deneme is null and not p_foto then return jsonb_build_object('ok',true,'acik',false); end if;
  v:=private.pv_oto_iz(p_team);
  return jsonb_build_object('ok',true,'acik',a.acik,'deneme',a.deneme,'iz',v,'turler',to_jsonb(private.pv_oto_k()),
    'ben',(select e.player_id from private.pv_ekip e where e.team_id=p_team limit 1),
    'okl',coalesce((select jsonb_agg(o.anah) from private.pv_ok o where o.team_id=p_team and o.at>now()-interval '30 days'),'[]'::jsonb),
    'oto',coalesce((select jsonb_object_agg(o.anah,jsonb_build_object('d',o.durum,'n',o.sayi,'at',o.at)) from private.pv_oto o where o.team_id=p_team and o.at>now()-interval '30 days'),'{}'::jsonb),
    'f',case when p_foto then (select coalesce(jsonb_object_agg(f.player_id,f.data),'{}'::jsonb) from public.player_photos f where f.team_id=p_team) end)
    -- veri öncekiyle aynıysa yeniden gönderilmez
    ||case when p_iz=v then '{}'::jsonb else jsonb_build_object('s',(select to_jsonb(s) from public.settings s where s.id=p_team),
    'p',(select coalesce(jsonb_agg((to_jsonb(p)-'status_log'-'birth_year') order by p.created_at),'[]'::jsonb) from public.players p where p.team_id=p_team),
    'm',(select coalesce(jsonb_agg((to_jsonb(m)-'preds'-'bet_r') order by m.date desc),'[]'::jsonb) from public.matches m where m.team_id=p_team and not coalesce(m.archived,false))) end;
end $function$;

-- yayından hemen önce: açık mı, saati geldi mi, günü geçti mi, elle paylaşıldı mı, veri aynı mı, daha önce çıktı mı. Hepsi tutarsa kaydı alır (tek kişi alabilir)
create or replace function public.pv_oto_al(p_team int, p_anah text, p_k text, p_mid uuid, p_ts timestamptz, p_iz text)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare a private.pv_oto_ayar; m public.matches; dn boolean; n int;
begin
  select * into a from private.pv_oto_ayar where team_id=p_team for update;
  if a.team_id is null then return jsonb_build_object('ok',false,'error','takim'); end if;
  dn:=a.deneme is not null and a.deneme=p_anah;
  if not a.acik and not dn then return jsonb_build_object('ok',false,'error','kapali'); end if;
  if coalesce(p_anah,'')='' or length(p_anah)>120 or not (p_k=any(private.pv_oto_k())) or split_part(p_anah,'|',1)<>p_k then return jsonb_build_object('ok',false,'error','tur'); end if;
  if not dn and (p_ts is null or p_ts>now()+interval '20 seconds' or (p_ts at time zone 'Europe/Istanbul')::date<>(now() at time zone 'Europe/Istanbul')::date) then return jsonb_build_object('ok',false,'error','saat'); end if;
  -- maç öncesi paylaşımlar saatinden en çok 2 saat sonra çıkar: MATCH DAY maç oynanırken çıkmasın
  if not dn and p_k in ('tablo','kyol','kadro','kafa','afis') and p_ts<now()-interval '2 hours' then return jsonb_build_object('ok',false,'error','gec'); end if;
  if exists(select 1 from private.pv_ok o where o.team_id=p_team and o.anah=p_anah) then return jsonb_build_object('ok',false,'error','paylasildi'); end if;
  if p_iz is distinct from private.pv_oto_iz(p_team) then return jsonb_build_object('ok',false,'error','degisti'); end if;
  -- koşul sunucuda bir kez daha: skor yalnız maç bitince, oylamalı üçü sonuçlar açılınca, kadrolu olanlar kadro kurulunca
  if p_k in ('skor','motm','fiy','totw','kadro','kafa','afis') then
    select * into m from public.matches x where x.id=p_mid and x.team_id=p_team;
    if not found then return jsonb_build_object('ok',false,'error','mac'); end if;
    if p_k in ('kadro','kafa','afis') and (jsonb_array_length(coalesce(m.team_a,'[]'))=0 or jsonb_array_length(coalesce(m.team_b,'[]'))=0) then return jsonb_build_object('ok',false,'error','kadro'); end if;
    if p_k in ('skor','motm','fiy','totw') and m.state<>'bitti' then return jsonb_build_object('ok',false,'error','skor'); end if;
    if p_k in ('motm','fiy','totw') and not ((m.vote_closed_at is not null or not coalesce(m.vote_on,false)) and (coalesce(m.season,2)<2 or coalesce(m.track,'{}'::jsonb)<>'{}'::jsonb)) then return jsonb_build_object('ok',false,'error','sonuc'); end if;
  end if;
  insert into private.pv_oto(team_id,anah,k,mid,ts,durum) values(p_team,p_anah,p_k,p_mid,coalesce(p_ts,now()),'gonderiliyor')
    on conflict(team_id,anah) do update set durum='gonderiliyor',sayi=private.pv_oto.sayi+1,hata=null,at=now()
      where private.pv_oto.durum='hata' and private.pv_oto.sayi<3;
  get diagnostics n=row_count;
  if n=0 then return jsonb_build_object('ok',false,'error','kayitli'); end if;
  return jsonb_build_object('ok',true);
end $function$;

create or replace function public.pv_oto_yaz(p_team int, p_anah text, p_durum text, p_ig text default null, p_hata text default null, p_ad text default null)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare r private.pv_oto; alici uuid[];
begin
  if p_durum not in ('cikti','hata','belirsiz') then return jsonb_build_object('ok',false,'error','durum'); end if;
  update private.pv_oto set durum=p_durum,ig_id=coalesce(p_ig,ig_id),hata=left(p_hata,200),at=now()
    where team_id=p_team and anah=p_anah and durum='gonderiliyor' returning * into r;
  if r.anah is null then return jsonb_build_object('ok',false,'error','kayit'); end if;
  if p_durum='cikti' then
    insert into private.pv_ok(team_id,anah,pid,at) values(p_team,p_anah,null,now()) on conflict do nothing;
    update private.pv_oto_ayar set deneme=null,updated_at=now() where team_id=p_team and deneme=p_anah;
  elsif p_durum='belirsiz' or r.sayi>=3 then
    -- çıkmadı: ekip elle paylaşsın
    select array_agg(distinct mb.user_id) into alici from private.members mb join private.pv_ekip e on e.team_id=mb.team_id and e.player_id=mb.player_id
      where mb.team_id=p_team and mb.status='onayli' and mb.user_id is not null;
    if alici is not null then perform private.push_send(alici,coalesce(p_ad,'Paylaşım')||case when p_durum='belirsiz' then ' Çıktı mı?' else ' Çıkmadı' end,
      case when p_durum='belirsiz' then 'Instagram cevap vermedi, hikâyene bir bak' else 'Paylaş''tan elle paylaşabilirsin' end,'#paylas','paylas-h'||left(md5(p_anah),11)); end if;
  end if;
  return jsonb_build_object('ok',true);
end $function$;

-- çizim ya da taslak hazırlanamadı: kayıt kapanır (yeniden denenmez), ekip elle paylaşsın
create or replace function public.pv_oto_sorun(p_team int, p_anah text, p_k text, p_ts timestamptz, p_hata text, p_ad text default null)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare n int;
begin
  if not (p_k=any(private.pv_oto_k())) or split_part(p_anah,'|',1)<>p_k or length(p_anah)>120 then return jsonb_build_object('ok',false,'error','tur'); end if;
  insert into private.pv_oto(team_id,anah,k,ts,durum,sayi) values(p_team,p_anah,p_k,coalesce(p_ts,now()),'gonderiliyor',3)
    on conflict(team_id,anah) do update set durum='gonderiliyor',sayi=3,at=now() where private.pv_oto.durum='hata' and private.pv_oto.sayi<3;
  get diagnostics n=row_count; if n=0 then return jsonb_build_object('ok',false,'error','kayitli'); end if;
  return public.pv_oto_yaz(p_team,p_anah,'hata',null,p_hata,p_ad);
end $function$;

-- Instagram anahtarı: ilki Edge Function'ın gizli değerinden (INSTAGRAM_ANAHTAR) gelir, yenilenen kasada durur. Yalnız service_role okur.
create or replace function public.pv_oto_anahtar(p_team int, p_env_iz text, p_yeni text default null, p_hesap text default null)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare a private.pv_oto_ayar; ad text:='yelek_ig_'||p_team; sid uuid; v text;
begin
  select * into a from private.pv_oto_ayar where team_id=p_team for update;
  if a.team_id is null then return null; end if;
  select id into sid from vault.secrets where name=ad;
  if p_yeni is not null then
    if sid is null then perform vault.create_secret(p_yeni,ad,'Instagram paylaşım anahtarı'); else perform vault.update_secret(sid,p_yeni); end if;
    update private.pv_oto_ayar set env_iz=p_env_iz,anahtar_at=now(),hesap=coalesce(p_hesap,hesap),updated_at=now() where team_id=p_team;
    return jsonb_build_object('ok',true);
  end if;
  -- gizli değer elle değiştirildiyse kasadaki eski sayılmaz
  if sid is null or a.env_iz is distinct from p_env_iz then return jsonb_build_object('ok',true,'v',null); end if;
  select decrypted_secret into v from vault.decrypted_secrets where id=sid;
  return jsonb_build_object('ok',true,'v',v,'at',a.anahtar_at,'hesap',a.hesap);
end $function$;

revoke all on function public.pv_oto_veri(int,boolean,text), public.pv_oto_sorun(int,text,text,timestamptz,text,text), public.pv_oto_al(int,text,text,uuid,timestamptz,text), public.pv_oto_yaz(int,text,text,text,text,text), public.pv_oto_anahtar(int,text,text,text) from public, anon, authenticated;
grant execute on function public.pv_oto_veri(int,boolean,text), public.pv_oto_sorun(int,text,text,timestamptz,text,text), public.pv_oto_al(int,text,text,uuid,timestamptz,text), public.pv_oto_yaz(int,text,text,text,text,text), public.pv_oto_anahtar(int,text,text,text) to service_role;

-- uygulama
create or replace function public.pv_oto_durum()
 returns jsonb language sql stable security definer set search_path to ''
as $function$
  select case when not private.is_member() then jsonb_build_object('ok',false,'error','auth') else
    coalesce((select jsonb_build_object('ok',true,'bagli',a.hesap is not null,'acik',a.acik,'turler',to_jsonb(private.pv_oto_k()),
      'rows',coalesce((select jsonb_object_agg(o.anah,o.durum) from private.pv_oto o where o.team_id=a.team_id and o.at>now()-interval '30 days'),'{}'::jsonb))
      from private.pv_oto_ayar a where a.team_id=private.cur_team()),jsonb_build_object('ok',true,'bagli',false,'acik',false)) end
$function$;
create or replace function public.pv_oto_set(p_on boolean)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare t int:=private.cur_team(); me uuid;
begin
  select m.player_id into me from private.members m where m.user_id=auth.uid() and m.status='onayli' and m.team_id=t limit 1;
  if not private.is_admin() and not exists(select 1 from private.pv_ekip e where e.team_id=t and e.player_id=me) then return jsonb_build_object('ok',false,'error','auth'); end if;
  if coalesce(p_on,false) and not exists(select 1 from private.pv_oto_ayar a where a.team_id=t and a.hesap is not null) then return jsonb_build_object('ok',false,'error','bagli'); end if;
  update private.pv_oto_ayar set acik=coalesce(p_on,false),degisen=me,updated_at=now() where team_id=t;
  return jsonb_build_object('ok',found,'acik',coalesce(p_on,false));
end $function$;
revoke all on function public.pv_oto_durum(), public.pv_oto_set(boolean) from public, anon;
grant execute on function public.pv_oto_durum(), public.pv_oto_set(boolean) to authenticated;

-- videolar: Instagram dosyayı herkese açık bir adresten okur. Ad rastgele, dosya paylaşımdan sonra silinir.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('paylasim','paylasim',true,100000000,array['video/mp4']) on conflict(id) do nothing;

create or replace function private.pv_bildir()
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare r record; m public.matches; alici uuid[]; hemen uuid[]; kisi uuid; tag text; ok boolean;
begin
  for r in select p.* from private.pv_plan p
      where p.sent_at is null and p.ts<=now() and p.ts>now()-case when p.kos='' then interval '1 hour' else interval '20 hours' end
        and (p.ts at time zone 'Europe/Istanbul')::date=(now() at time zone 'Europe/Istanbul')::date
        and not exists(select 1 from private.pv_ok o where o.team_id=p.team_id and o.anah=p.anah)
        -- otomatik açık ve sistem çalışıyorsa kendiliğinden çıkacak olan için bildirim gitmez
        and not (p.k=any(private.pv_oto_k()) and exists(select 1 from private.pv_oto_ayar y where y.team_id=p.team_id and y.acik and y.nabiz>now()-interval '15 minutes'))
      order by p.ts loop
    ok:=true;
    if r.kos<>'' then
      select * into m from public.matches x where x.id=r.mid;
      if not found then ok:=false;
      elsif r.kos='kadro' then ok:=jsonb_array_length(coalesce(to_jsonb(m.team_a),'[]'))>0 and jsonb_array_length(coalesce(to_jsonb(m.team_b),'[]'))>0;
      elsif r.kos='skor' then ok:=m.state='bitti';
      elsif r.kos='sonuc' then ok:=m.state='bitti' and (m.vote_closed_at is not null or not coalesce(m.vote_on,false)) and (coalesce(m.season,2)<2 or coalesce(m.track,'{}'::jsonb)<>'{}'::jsonb);
      end if;
    end if;
    if not ok then continue; end if;
    select array_agg(distinct mb.user_id) into alici from private.members mb join private.pv_ekip e on e.team_id=mb.team_id and e.player_id=mb.player_id
      where mb.team_id=r.team_id and mb.status='onayli' and mb.user_id is not null;
    update private.pv_plan set sent_at=now() where team_id=r.team_id and anah=r.anah;
    if alici is null then continue; end if;
    tag:='paylas-'||left(md5(r.team_id||'|'||r.anah),12);
    if private.push_sessiz_an() then
      hemen:='{}';
      foreach kisi in array alici loop
        if exists(select 1 from private.push_prefs pp where pp.user_id=kisi and pp.quiet) then
          null; -- sessiz saatteki kişiye gitmez; sabaha da ertelenmez (ertesi gün paylaşım "Paylaşılmadı" sayılır)
        else hemen:=hemen||kisi; end if;
      end loop;
      alici:=hemen;
    end if;
    if cardinality(alici)>0 then perform private.push_send(alici,r.ad,coalesce(r.metin,'Paylaşım hazır'),'#paylas',tag); end if;
  end loop;
end $function$;
