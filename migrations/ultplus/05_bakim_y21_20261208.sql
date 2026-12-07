-- Ultimate+ · Bakım 1 · Y-21, Y-süre ve D-15 (sunucu tarafı). Kararlar: claude/ultimate-plus-kontrol.md 24. ve 26. adım.
-- Motor, ult-skor ve eski maç kayıtları değişmez: yalnız yeni kayıtların nasıl açılıp yazıldığı ve Ter defterinin kuralları değişir.
-- Geri alma: tests/ultplus-bakim-y21-geri.sql

-- =====================================================================
-- 0) Yardımcılar
-- =====================================================================
-- sunucudaki maç motorunun sürümü (ult-skor'un yüklediği motor20.mjs, uygulamadaki ULT_MV ile aynı)
create or replace function private.ult_motor_v() returns integer
language sql immutable set search_path to '' as $f$ select 23 $f$;

-- D-5: sezonun son haftasında (sezonun son gerçek maçının haftası ve sonrası) yazılan Lig ve Kupa Ter'i
create or replace function private.ult_sezon_tasinan(t integer, pl uuid, p_sz integer) returns integer
language sql stable security definer set search_path to '' as
$f$ select coalesce((select sum(x.n) from private.ult_ter x where x.team_id=t and x.player_id=pl and x.sezon=p_sz and x.n>0 and x.tur in ('lig','kupa')
      and x.hafta>=(select private.ult_hafta(max(m.finished_at)) from public.matches m where m.team_id=t and m.state='bitti' and coalesce(m.kind,'')<>'dis'
                    and not coalesce(m.archived,false) and m.season=p_sz)),0)::int $f$;

-- D-7: Meydan maçı otomatik oynandıysa davet edilen ve maça hiç girmeyen oyuncu (yoksa boş)
create or replace function private.ult_ch_oto_davetli(t integer, p_k text) returns uuid
language sql stable security definer set search_path to '' as
$f$ select case when c.k is null then null
             when coalesce(d.b,c.b)=c.a and c.ja is null then c.a
             when coalesce(d.b,c.b)=c.b and c.jb is null then c.b end
    from (select 1) z
    left join private.ult_cm c on c.team_id=t and c.kind='ch' and c.k=p_k
    left join private.ult_davet d on d.team_id=t and d.k=p_k and d.accepted_at is not null $f$;

-- B-A-5: haftanın takımı, maçın kayıtlı hesabından (matches.calc, yöneticinin eşitlediği notlar).
-- Uygulamadaki kuralın aynısı: en yüksek notlu kaleci + 2-3-1 / 3-2-1 / 2-2-2 dizilişlerinden not toplamı en yüksek olanı; misafir sayılmaz.
-- Mevki: notlarda kaleci ölçüsü (ref_ref) varsa kaleci, yoksa oyuncunun mevkisi. Kayıtlı hesap yoksa boş döner (karar bekler).
create or replace function private.ult_totw(t integer, p_mid uuid) returns uuid[]
language plpgsql stable security definer set search_path to '' as
$f$
declare m public.matches; ids uuid[]; pts_ numeric[]; rols text[]; n integer; gk uuid; best uuid[]; bsum numeric:=-1; bfill integer:=0; f integer[]; sl uuid[]; slr text[]; sm numeric; fl integer; ro text; i integer; j integer; c integer;
begin
  select * into m from public.matches where id=p_mid and team_id=t and state='bitti';
  if m.id is null or jsonb_typeof(m.calc->'p') is distinct from 'object' then return null; end if;
  -- oyuncular nota göre büyükten küçüğe (eşitlikte kimliğe göre)
  select array_agg(q.id order by q.pts desc, q.id), array_agg(q.pts order by q.pts desc, q.id), array_agg(q.rol order by q.pts desc, q.id) into ids, pts_, rols
    from (select e.key::uuid id, (e.value->>'pts')::numeric pts,
            case when e.value->'dl' ? 'ref_ref' then 'KL' else case p.pos when 'Kaleci' then 'KL' when 'Defans' then 'DF' when 'Forvet' then 'FV' else 'OS' end end rol
          from jsonb_each(m.calc->'p') e join public.players p on p.id::text=e.key and p.team_id=t and not coalesce(p.guest,false)
          where e.key ~ '^[0-9a-f-]{36}$' and (e.value->>'pts') ~ '^-?[0-9.]+$'
            and (coalesce(m.team_a,'[]'::jsonb) ? e.key or coalesce(m.team_b,'[]'::jsonb) ? e.key)) q;
  n:=coalesce(array_length(ids,1),0);
  if n=0 then return '{}'; end if;
  for i in 1..n loop if rols[i]='KL' then gk:=ids[i]; exit; end if; end loop;
  foreach f slice 1 in array array[[2,3,1],[3,2,1],[2,2,2]] loop
    sl:='{}'; slr:='{}'; sm:=0; fl:=0;
    for j in 1..3 loop ro:=(array['DF','OS','FV'])[j]; c:=0;
      for i in 1..n loop exit when c>=f[j]; if rols[i]=ro and ids[i] is distinct from gk then sl:=sl||ids[i]; slr:=slr||ro; sm:=sm+pts_[i]; c:=c+1; end if; end loop;
    end loop;
    for j in 1..3 loop ro:=(array['DF','OS','FV'])[j];
      c:=(select count(*) from unnest(slr) u where u=ro);
      -- mevkide oyuncu yetmezse boşluğu en iyi kalan oyuncu doldurur
      for i in 1..n loop exit when c>=f[j]; if ids[i] is distinct from gk and not (ids[i]=any(sl)) then sl:=sl||ids[i]; slr:=slr||ro; sm:=sm+pts_[i]; fl:=fl+1; c:=c+1; end if; end loop;
    end loop;
    if sm>bsum+1e-9 or (abs(sm-bsum)<1e-9 and fl<bfill) then best:=sl; bsum:=sm; bfill:=fl; end if;
  end loop;
  if gk is null then for i in 1..n loop if not (ids[i]=any(coalesce(best,'{}'))) then gk:=ids[i]; exit; end if; end loop; end if;
  return case when gk is null then best else gk||best end;
end $f$;

-- beyanı bekleyenler: maçın kayıtlı hesabı gelmeden gelen haftanın takımı / Rövanş beyanı burada bekler
create table private.ult_ter_bekle (
  team_id integer not null,
  player_id uuid not null,
  tur text not null check (tur in ('tw','rv')),
  mac uuid not null,
  at timestamptz not null default now(),
  primary key (team_id, player_id, tur, mac)
);
alter table private.ult_ter_bekle enable row level security;

-- haftanın takımı ve Rövanş kararı: true = yaz, false = reddet, null = henüz bilinmiyor (beklet)
create or replace function private.ult_beyan_karar(t integer, pl uuid, p_tur text, p_mid uuid) returns boolean
language plpgsql stable security definer set search_path to '' as
$f$
declare m public.matches; o private.ult_ozel; tw uuid[]; s text;
begin
  select * into m from public.matches where id=p_mid and team_id=t and state='bitti';
  if m.id is null or not (coalesce(m.team_a,'[]'::jsonb) ? pl::text or coalesce(m.team_b,'[]'::jsonb) ? pl::text) then return false; end if;
  if p_tur='tw' then
    tw:=private.ult_totw(t,p_mid);
    if tw is null then return null; end if;
    return pl=any(tw);
  end if;
  select * into o from private.ult_ozel where team_id=t and k='rv|'||p_mid;
  if o.k is null then return null; end if;
  s:=coalesce(o.payload->>'rw',case when (o.payload->>'ga')::int>(o.payload->>'gb')::int then 'A' when (o.payload->>'gb')::int>(o.payload->>'ga')::int then 'B' end);
  if s is null then return false; end if;
  return case when s='A' then coalesce(m.team_a,'[]'::jsonb) ? pl::text else coalesce(m.team_b,'[]'::jsonb) ? pl::text end;
end $f$;

create or replace function private.ult_beyan_bekleyen(t integer, pl uuid) returns void
language plpgsql security definer set search_path to '' as
$f$
declare b private.ult_ter_bekle; k boolean;
begin
  for b in select * from private.ult_ter_bekle x where x.team_id=t and x.player_id=pl loop
    k:=private.ult_beyan_karar(t,pl,b.tur,b.mac);
    if k is null and b.at>now()-interval '21 days' then continue; end if;
    if k then perform private.ult_ter_yaz(t,pl,b.tur||'|'||b.mac,'beyan',case when b.tur='tw' then 'Haftanın takımı' else 'Rövanş' end,case when b.tur='tw' then 30 else 20 end,false); end if;
    delete from private.ult_ter_bekle x where x.team_id=t and x.player_id=pl and x.tur=b.tur and x.mac=b.mac;
  end loop;
end $f$;

-- =====================================================================
-- 1) Ter beyanı (B-A-5, D-1)
-- =====================================================================
-- tw: maçın haftanın takımında olmak (sunucu hesabı); rv: Rövanşı kazanan takımda olmak. Hesap henüz yoksa beyan bekler, sonra kendiliğinden yazılır.
-- tekrar (D-1): paketi sunucu açmıyor (kart havuzu ve oyuncunun kulübü telefonda), bu yüzden tekrar Ter'i beyanla kalır ama sınırlı:
--   Ter'le alınan pakette en çok kart sayısı kadar (Paket 2, Büyük Paket 3), ödül paketlerinden haftada en çok 3. Anahtar telefondaki paket anahtarıdır.
create or replace function public.ult_ter_beyan(p_tur text, p_k text) returns jsonb
language plpgsql security definer set search_path to '' as
$f$
declare g record; h private.ult_ter_hesap; n integer; kk text; ad text; k boolean; pk text; ix integer; pkt private.ult_ter;
begin
  select * into g from private.ult_plus_kapi();
  if g.hata is not null then return jsonb_build_object('ok',false,'error',g.hata); end if;
  n:=case p_tur when 'tw' then 30 when 'rv' then 20 when 'tekrar' then 30 when 'gorev' then 15 when 'gorevh' then 40 end;
  if n is null or p_k is null or length(p_k)>80 or p_k ~ '[[:cntrl:]]' then return jsonb_build_object('ok',false,'error','bad'); end if;
  h:=private.ult_ter_esitle(g.t,g.pl);
  if p_tur in ('tw','rv') then
    if p_k !~ '^[0-9a-f-]{36}$' or not exists(select 1 from public.matches m where m.id=p_k::uuid and m.team_id=g.t and m.state='bitti'
         and m.finished_at>=h.acilis_at and (coalesce(m.team_a,'[]'::jsonb) ? g.pl::text or coalesce(m.team_b,'[]'::jsonb) ? g.pl::text)) then
      return jsonb_build_object('ok',false,'error','mac'); end if;
    if exists(select 1 from private.ult_ter x where x.team_id=g.t and x.player_id=g.pl and x.k=p_tur||'|'||p_k) then return jsonb_build_object('ok',false,'error','dup'); end if;
    k:=private.ult_beyan_karar(g.t,g.pl,p_tur,p_k::uuid);
    if k is null then
      insert into private.ult_ter_bekle(team_id,player_id,tur,mac) values(g.t,g.pl,p_tur,p_k::uuid) on conflict do nothing;
      return jsonb_build_object('ok',true,'bekliyor',true,'ter',0,'bak',h.bak);
    end if;
    if not k then return jsonb_build_object('ok',false,'error',case when p_tur='tw' then 'takim' else 'kazanan' end); end if;
  end if;
  if p_tur='tekrar' then
    pk:=split_part(p_k,'|',1);
    ix:=case when split_part(p_k,'|',2) ~ '^\d{1,2}$' then split_part(p_k,'|',2)::int end;
    if ix is null or pk='' then return jsonb_build_object('ok',false,'error','bad'); end if;
    select * into pkt from private.ult_ter x where x.team_id=g.t and x.player_id=g.pl and x.tur='paket' and 'tp'||regexp_replace(x.k,'[^0-9a-zA-Z]','','g')=pk;
    if pkt.k is not null then
      if ix>=(case when pkt.istenen<=-900 then 3 else 2 end) then return jsonb_build_object('ok',false,'error','durdu'); end if;
    elsif (select count(*) from private.ult_ter x where x.team_id=g.t and x.player_id=g.pl and x.tur='beyan' and x.k like 'tekrar|%' and x.hafta=private.ult_hafta()
             and not exists(select 1 from private.ult_ter y where y.team_id=g.t and y.player_id=g.pl and y.tur='paket' and 'tekrar|tp'||regexp_replace(y.k,'[^0-9a-zA-Z]','','g')=split_part(x.k,'|',1)||'|'||split_part(x.k,'|',2)))>=3 then
      return jsonb_build_object('ok',false,'error','durdu');
    end if;
  end if;
  -- AÇ-a: açılış haftasında sponsor yok, bugünkü haftalık görevler sürer (görev 15, hepsi 40; tavan dışı, telefondaki gibi).
  -- Yalnız sponsor hedefi seçilmemiş haftada; haftada en çok 6 görev ve 1 "hepsi". Anahtar sunucuda haftayla kurulur.
  if p_tur in ('gorev','gorevh') then
    if exists(select 1 from private.ult_sponsor_hafta x where x.team_id=g.t and x.hafta=private.ult_hafta()) then
      return jsonb_build_object('ok',false,'error','hafta'); end if;
    if p_tur='gorev' and (select count(*) from private.ult_ter x where x.team_id=g.t and x.player_id=g.pl and x.tur='beyan' and x.k like 'gorev|'||private.ult_hafta()||'|%')>=6 then
      return jsonb_build_object('ok',false,'error','hafta'); end if;
    p_k:=private.ult_hafta()||case when p_tur='gorev' then '|'||p_k else '' end;
  end if;
  kk:=p_tur||'|'||p_k;
  if exists(select 1 from private.ult_ter x where x.team_id=g.t and x.player_id=g.pl and x.k=kk) then return jsonb_build_object('ok',false,'error','dup'); end if;
  ad:=case p_tur when 'tw' then 'Haftanın takımı' when 'rv' then 'Rövanş' when 'gorev' then 'Görev' when 'gorevh' then 'Bütün görevler' else 'Tekrar kart' end;
  perform private.ult_ter_yaz(g.t,g.pl,kk,'beyan',ad,n,false);
  select * into h from private.ult_ter_hesap x where x.team_id=g.t and x.player_id=g.pl;
  return jsonb_build_object('ok',true,'ter',n,'bak',h.bak);
end $f$;


-- =====================================================================
-- 2) Maç kayıtları: Lig, Kupa ve Süper Kupa skoru yalnız sunucuda (B-A-3, B-A-8); Rövanş kazananı (B-A-5)
-- Yalnız işaretli satırlar değişti; işlevlerin geri kalanı canlıdakiyle aynı.
-- =====================================================================
CREATE OR REPLACE FUNCTION public.ult_cm_gir(p_kind text, p_k text, p_ka jsonb, p_kb jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); z record; r private.ult_cm; n timestamptz:=now();
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_kind not in ('lig','kp','ch','sk','hz') or p_k is null or length(p_k)>140 or octet_length(coalesce(p_ka,'{}'::jsonb)::text)>3000 or octet_length(coalesce(p_kb,'{}'::jsonb)::text)>3000 then return jsonb_build_object('ok',false,'error','bad'); end if;
  if exists(select 1 from private.ult_events e where e.team_id=t and e.kind=p_kind and e.k=p_k) or (p_kind='sk' and exists(select 1 from private.ult_ozel o where o.team_id=t and o.k=p_k)) then return jsonb_build_object('ok',false,'error','oynandi'); end if;
  if p_kind in ('lig','kp') then
    select * into z from private.ult_cm_t0(t,p_kind,p_k);
    if z.t0 is null then return jsonb_build_object('ok',false,'error','saatsiz'); end if;
    if z.a is null or n<z.t0-interval '10 minutes' then return jsonb_build_object('ok',false,'error','erken','t0',z.t0); end if;
    insert into private.ult_cm(team_id,kind,k,a,b,t0,mv) values(t,p_kind,p_k,z.a,z.b,z.t0,private.ult_motor_v()) on conflict do nothing;
  end if;
  select * into r from private.ult_cm where team_id=t and kind=p_kind and k=p_k for update;
  if not found or r.t0 is null then return jsonb_build_object('ok',false,'error','yok'); end if;
  if p_kind='sk' and n<r.t0-interval '10 minutes' then return jsonb_build_object('ok',false,'error','erken','t0',r.t0); end if;
  -- Bakım 1 · B-A-3: Lig, Kupa ve Süper Kupa kaydı motor sürümüyle açılır; skor yalnız sunucuda (ult-skor) hesaplanır
  if r.mv is null and p_kind in ('lig','kp','sk') then r.mv:=private.ult_motor_v(); end if;
  if p_kind not in ('ch','hz') then
  if p_ka is not null and ((pl=r.a and (r.ka is null or n<r.t0)) or (pl<>r.a and r.ka is null and n>=r.t0)) then r.ka:=p_ka; end if;
  if p_kb is not null and ((pl=r.b and (r.kb is null or n<r.t0)) or (pl<>r.b and r.kb is null and n>=r.t0)) then r.kb:=p_kb; end if;
  end if;
  if pl=r.a then r.ja:=coalesce(r.ja,n); r.sa:=n; elsif pl=r.b then r.jb:=coalesce(r.jb,n); r.sb:=n; end if;
  update private.ult_cm set ka=r.ka,kb=r.kb,ja=r.ja,jb=r.jb,sa=r.sa,sb=r.sb,mv=r.mv where team_id=t and kind=p_kind and k=p_k;
  r:=private.ult_cm_coz(t,p_kind,p_k);
  return private.ult_cm_j(r,pl,true);
end $function$
;

CREATE OR REPLACE FUNCTION public.ult_cm_sk(p_k text, p_a uuid, p_b uuid, p_t0 timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); c private.ult_cfg; z timestamp; r private.ult_cm;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_k is null or p_k !~ '^sk\|[0-9]{1,4}$' or p_a is null or p_b is null or p_a=p_b or p_t0 is null then return jsonb_build_object('ok',false,'error','bad'); end if;
  select * into c from private.ult_cfg where team_id=t;
  if not found or c.lig_d is null then return jsonb_build_object('ok',false,'error','saatsiz'); end if;
  if exists(select 1 from private.ult_ozel o where o.team_id=t and o.k=p_k) then return jsonb_build_object('ok',false,'error','oynandi'); end if;
  if (select count(*) from public.players p where p.team_id=t and p.id in (p_a,p_b))<>2 then return jsonb_build_object('ok',false,'error','bad'); end if;
  z:=(p_t0+interval '15 minutes') at time zone 'Europe/Istanbul';
  if extract(isodow from z)::int-1<>c.lig_d or extract(hour from z)::int*60+extract(minute from z)::int<>c.lig_m or extract(second from z)<>0
     or p_t0<now()-interval '14 days' or p_t0>now()+interval '14 days' then return jsonb_build_object('ok',false,'error','bad'); end if;
  insert into private.ult_cm(team_id,kind,k,a,b,t0,mv) values(t,'sk',p_k,p_a,p_b,p_t0,private.ult_motor_v())
    on conflict(team_id,kind,k) do update set t0=excluded.t0,a=excluded.a,b=excluded.b
    where private.ult_cm.ja is null and private.ult_cm.jb is null and private.ult_cm.ka is null and private.ult_cm.kb is null and private.ult_cm.r1 is null and private.ult_cm.t0>now();
  select * into r from private.ult_cm where team_id=t and kind='sk' and k=p_k;
  return private.ult_cm_j(r,pl,false);
end $function$
;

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
        if ub is not null then perform private.push_send(ub,case when p_kind='hz' then 'Hazırlık maçın başladı' when p_kind='kp' then 'Kupa maçın başladı' when p_kind='ch' then (case when ayak='3' then 'Serinin 3. maçı başladı' else 'Rövanş başladı' end) else 'Lig maçın başladı' end,
          nm||' maçı başlattı · izlemek için dokun',private.ult_url(t,p_k),private.ult_tag(p_k)); end if;
      end if;
    exception when others then null; end;
  end if;
  -- kupa finali: herkese duyuru
  if p_kind='kp' and kr=4 then
    begin
      select coalesce(nullif(split_part(trim(name),' ',1),''),'Biri') into wn from public.players where id=(p_payload->>'w')::uuid;
      select array_agg(m.user_id) into ub from private.members m where m.team_id=t and m.status='onayli';
      if ub is not null then perform private.push_send(ub,private.ult_kp_ay(split_part(kp.id,'-',2)::int)||' bitti',wn||' kupayı kazandı · tur ağacını görmek için dokun',private.team_url(t,'#mac/ultimate/kupa'),'ult-kp-'||kp.id||'-son'); end if;
    exception when others then null; end;
  end if;
  return jsonb_build_object('ok',true,'id',nid);
end $function$
;

CREATE OR REPLACE FUNCTION public.ult_ozel_yaz(p_k text, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); r private.ult_ozel; cm private.ult_cm;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_k is null or length(p_k)>60 or p_k !~ '^(rv\|[0-9a-f-]{36}|sk\|[0-9]{1,4})$' or p_payload is null or jsonb_typeof(p_payload)<>'object' or octet_length(p_payload::text)>7000
     or coalesce(p_payload->>'ga','') !~ '^\d{1,2}$' or coalesce(p_payload->>'gb','') !~ '^\d{1,2}$' then return jsonb_build_object('ok',false,'error','bad'); end if;
  if coalesce(case when p_payload->>'v' ~ '^\d+$' then (p_payload->>'v')::int end,1)<2 then return jsonb_build_object('ok',false,'error','guncelle'); end if;
  if p_k like 'rv|%' and not exists(select 1 from public.matches m where m.id=split_part(p_k,'|',2)::uuid and m.team_id=t and m.finished_at is not null) then return jsonb_build_object('ok',false,'error','mac'); end if;
  if p_k like 'sk|%' and (coalesce(p_payload->>'h','')='' or coalesce(p_payload->>'w','')='' or coalesce(p_payload->>'aw','')=''
     or not exists(select 1 from public.players p where p.team_id=t and p.id::text=p_payload->>'h')
     or not exists(select 1 from public.players p where p.team_id=t and p.id::text=p_payload->>'aw')
     or p_payload->>'w' not in (p_payload->>'h',p_payload->>'aw')) then return jsonb_build_object('ok',false,'error','bad'); end if;
  if p_k like 'sk|%' and not exists(select 1 from private.ult_ozel o where o.team_id=t and o.k=p_k) then
    select * into cm from private.ult_cm x where x.team_id=t and x.kind='sk' and x.k=p_k;
    if cm.k is null and exists(select 1 from private.ult_cfg c where c.team_id=t and c.lig_d is not null) then return jsonb_build_object('ok',false,'error','erken'); end if;
    -- Bakım 1 · B-A-8: Süper Kupa kaydı motor sürümü olmadan yazılmaz; skor ve kazanan sunucu sonucundan
    if cm.k is not null and cm.mv is null then
      update private.ult_cm set mv=private.ult_motor_v() where team_id=t and kind='sk' and k=p_k and mv is null;
      return jsonb_build_object('ok',false,'error','erken');
    end if;
    if cm.k is not null then
      if cm.r2 is null or cm.ka is null or cm.kb is null or (coalesce(cm.mv,0)>=20 and cm.sonuc is null) then return jsonb_build_object('ok',false,'error','erken'); end if;
      if p_payload->>'w' not in (cm.a::text,cm.b::text) then return jsonb_build_object('ok',false,'error','bad'); end if;
      p_payload:=(p_payload-'kr'-'oto')||jsonb_build_object('ka',cm.ka,'kb',cm.kb,'h',cm.a,'aw',cm.b,'cm',1)
        ||private.ult_cm_krj(cm);
      if cm.sonuc is not null then
        p_payload:=(p_payload-'pa'-'pb')||jsonb_strip_nulls(jsonb_build_object('ga',cm.sonuc->'ga','gb',cm.sonuc->'gb','pa',cm.sonuc->'pa','pb',cm.sonuc->'pb'))
          ||jsonb_build_object('w',coalesce(cm.sonuc->>'w',case when (cm.sonuc->>'ga')::int>(cm.sonuc->>'gb')::int then cm.a::text when (cm.sonuc->>'gb')::int>(cm.sonuc->>'ga')::int then cm.b::text
             when (cm.sonuc->>'pa')::int>(cm.sonuc->>'pb')::int then cm.a::text when (cm.sonuc->>'pb')::int>(cm.sonuc->>'pa')::int then cm.b::text else p_payload->>'w' end));
      end if;
    end if;
  end if;
  -- Bakım 1 · B-A-5: Rövanş kaydına kazanan taraf yazılır (A ya da B; berabere boş)
  if p_k like 'rv|%' then
    p_payload:=(p_payload-'rw')||jsonb_strip_nulls(jsonb_build_object('rw',case when (p_payload->>'ga')::int>(p_payload->>'gb')::int then 'A' when (p_payload->>'gb')::int>(p_payload->>'ga')::int then 'B' end));
  end if;
  insert into private.ult_ozel(team_id,k,payload,created_by) values(t,p_k,p_payload,pl) on conflict do nothing;
  select * into r from private.ult_ozel where team_id=t and k=p_k;
  return jsonb_build_object('ok',true,'k',r.k,'p',r.payload,'at',r.created_at);
end $function$
;


-- =====================================================================
-- Ter kuralları: D-4 (destek yalnız tavana sayılan Ter'e), D-5 (son haftanın Lig ve Kupa Ter'i kırpmadan sonra),
-- B-A-5 (bekleyen beyanlar), D-7 (otomatik Meydan maçında davet edilene maç Ter'i yok), B-A-7 (satış sınırı), D-3 (kayıtta süre sınırı)
-- =====================================================================
create or replace function private.ult_ter_yaz(t integer, pl uuid, p_k text, p_tur text, p_ad text, p_n integer, p_tavan boolean, p_at timestamptz default now())
returns integer language plpgsql security definer set search_path to '' as
$f$
declare h private.ult_ter_hesap; ex private.ult_ter; hf date:=private.ult_hafta(coalesce(p_at,now())); say integer; ayr integer:=0; n integer:=p_n; ek integer;
begin
  h:=private.ult_ter_ac(t,pl);
  select * into ex from private.ult_ter x where x.team_id=t and x.player_id=pl and x.k=p_k;
  if found then return ex.n; end if;
  if p_tavan and p_tur<>'gm' and p_n>0 then
    select coalesce(sum(x.n),0) into say from private.ult_ter x where x.team_id=t and x.player_id=pl and x.tavan and x.hafta=hf;
    if not exists(select 1 from private.ult_ter x where x.team_id=t and x.player_id=pl and x.tur='gm' and x.hafta=hf)
       and private.ult_gercek_hafta(t,pl,hf) then ayr:=150; end if;
    n:=least(p_n,greatest(0,400-say-ayr));
  end if;
  insert into private.ult_ter(team_id,player_id,k,tur,ad,n,istenen,tavan,hafta,sezon)
    values(t,pl,p_k,p_tur,p_ad,n,p_n,p_tavan,hf,h.sezon) on conflict do nothing;
  if not found then return (select x.n from private.ult_ter x where x.team_id=t and x.player_id=pl and x.k=p_k); end if;
  update private.ult_ter_hesap x set bak=x.bak+n, updated_at=now() where x.team_id=t and x.player_id=pl;
  -- Yeni Sezon Desteği: yazılan kazancın +%50'si, tavan dışı. Bakım 1 · D-4: yalnız haftalık 400 sınırına sayılan Ter'e (telefondaki kural); gerçek maçın 150'sine uygulanmaz
  if n>0 and p_tavan and h.dst and now()<h.dst_bit and p_tur not in ('gm','satis','acilis','sezon','destek') then
    ek:=round(n*0.5);
    insert into private.ult_ter(team_id,player_id,k,tur,ad,n,istenen,tavan,hafta,sezon)
      values(t,pl,'dst|'||p_k,'destek','Yeni Sezon Desteği · '||p_ad,ek,ek,false,hf,h.sezon) on conflict do nothing;
    if found then update private.ult_ter_hesap x set bak=x.bak+ek, updated_at=now() where x.team_id=t and x.player_id=pl; end if;
  end if;
  return n;
end $f$;

create or replace function private.ult_ter_ac(t integer, pl uuid) returns private.ult_ter_hesap
language plpgsql security definer set search_path to '' as
$f$
declare tas integer; h private.ult_ter_hesap; d jsonb; kay integer; sz integer:=private.ult_sezon(t); eski boolean; alt boolean; b integer; sinir integer; sp integer:=0; sp0 integer:=0; ust integer;
begin
  select * into h from private.ult_ter_hesap x where x.team_id=t and x.player_id=pl for update;
  if not found then
    select s.data into d from private.ult_state s where s.team_id=t and s.player_id=pl;
    kay:=case when jsonb_typeof(d->'ter'->'bak')='number' then least(1000000000,greatest(-1000000000,floor((d->'ter'->>'bak')::numeric)))::int else 0 end;
    eski:=coalesce(d->'sy'->>'sz','')<>'' and d->'sy'->>'sz'<>sz::text;
    b:=greatest(0,kay);
    if eski then b:=least(1000,greatest(400,b)); end if;
    sinir:=coalesce((select u.ter_acilis_sinir from private.ult_plus u where u.team_id=t),2500);
    -- Seviye Yolu puanı (app.js ultSy): kayıttaki sezon puanı + bu sezon çıkılan gerçek maçlar × 150 + bu sezonun tavan dışı Ter'i.
    -- Kayıt eski sezondaysa sıfırdan başlar.
    if not eski and coalesce(d->'sy'->>'sz','')<>'' then
      sp:=greatest(0,coalesce(case when jsonb_typeof(d->'sy'->'xp')='number' then floor((d->'sy'->>'xp')::numeric) end,0)
              +coalesce(case when jsonb_typeof(d->'ter'->'dis')='number' then floor((d->'ter'->>'dis')::numeric) end,0))::int
          +150*(select count(*) from public.matches m where m.team_id=t and m.state='bitti' and coalesce(m.kind,'')<>'dis' and not coalesce(m.archived,false)
                 and m.season=sz and coalesce(m.finished_at,'-infinity'::timestamptz)<now()
                 and (coalesce(m.team_a,'[]'::jsonb) ? pl::text or coalesce(m.team_b,'[]'::jsonb) ? pl::text))::int;
      -- sunucunun kendi kayıtlarından hesaplayabildiği en yüksek puan: üstü kesilir
      sp0:=sp; ust:=private.ult_sezon_ust(t,pl,sz,now()); sp:=least(sp,ust);
    end if;
    insert into private.ult_ter_hesap(team_id,player_id,acilis,sezon,bak)
      values(t,pl,jsonb_build_object('ter',least(b,sinir),'kayittaki',kay,'sezon_kurali',eski,'sinir',sinir,'kesilen',greatest(0,b-sinir),'seviye_puan',sp,'seviye_sezon',sz,'seviye_kayittaki',sp0,'seviye_ust',ust,'seviye_kesilen',sp0-sp),sz,least(b,sinir))
      on conflict do nothing;
    if found then
      insert into private.ult_ter(team_id,player_id,k,tur,ad,n,istenen,tavan,hafta,sezon)
        values(t,pl,'acilis','acilis','Ter yeni sisteme taşındı',least(b,sinir),kay,false,private.ult_hafta(),sz);
    end if;
    select * into h from private.ult_ter_hesap x where x.team_id=t and x.player_id=pl for update;
  end if;
  if sz>h.sezon then
    alt:=private.ult_dst_karar(t,pl,h.sezon);
    -- Bakım 1 · D-5: sezonun son haftasında yazılan Lig ve Kupa Ter'i kırpmadan sonra eklenir (yeni sezona geçer)
    tas:=least(greatest(0,h.bak),private.ult_sezon_tasinan(t,pl,h.sezon));
    b:=least(1000,greatest(400,h.bak-tas))+tas;
    insert into private.ult_ter(team_id,player_id,k,tur,ad,n,istenen,tavan,hafta,sezon)
      values(t,pl,'sz|'||sz,'sezon',case when tas>0 then 'Sezon sonu · bakiye 400–1.000 aralığına, son haftanın Lig ve Kupa Ter''i korundu' else 'Sezon sonu · bakiye 400–1.000 aralığına' end,b-h.bak,b-h.bak,false,private.ult_hafta(),sz) on conflict do nothing;
    update private.ult_ter_hesap x set bak=b, sezon=sz, dst=alt, dst_bit=case when alt then now()+interval '14 days' end, updated_at=now()
      where x.team_id=t and x.player_id=pl returning * into h;
  end if;
  return h;
end $f$;

create or replace function private.ult_ter_esitle(t integer, pl uuid) returns private.ult_ter_hesap
language plpgsql security definer set search_path to '' as
$f$
declare h private.ult_ter_hesap; m record; a record;
begin
  h:=private.ult_ter_ac(t,pl);
  for m in select x.id, coalesce(x.date,(x.finished_at at time zone 'Europe/Istanbul')::date) d, x.motm from public.matches x
           where x.team_id=t and x.state='bitti' and coalesce(x.kind,'')<>'dis' and not coalesce(x.archived,false)
             and x.finished_at>=h.acilis_at and (coalesce(x.team_a,'[]'::jsonb) ? pl::text or coalesce(x.team_b,'[]'::jsonb) ? pl::text)
           order by x.finished_at loop
    perform private.ult_ter_yaz(t,pl,'gm|'||m.id,'gm','Gerçek maç · '||to_char(m.d,'DD.MM'),150,true,private.ult_hafta_bas(m.d)+interval '12 hours');
    if m.motm=pl then perform private.ult_ter_yaz(t,pl,'motm|'||m.id,'motm','Maçın adamı · '||to_char(m.d,'DD.MM'),50,false,private.ult_hafta_bas(m.d)+interval '12 hours'); end if;
  end loop;
  for a in select x.wk, x.top from private.ult_art x where x.team_id=t and x.kim=pl and x.top is not null and x.kap<=now() and x.kap>=h.acilis_at loop
    perform private.ult_ter_yaz(t,pl,'art|'||a.wk,'artirma','Açık artırmayı kazandın',-a.top,false);
  end loop;
  -- Bakım 1 · B-A-5: maçın kayıtlı hesabı (notlar) gelince bekleyen "haftanın takımı" ve "Rövanş" beyanları sonuçlanır
  perform private.ult_beyan_bekleyen(t,pl);
  select * into h from private.ult_ter_hesap x where x.team_id=t and x.player_id=pl for update;
  return h;
end $f$;

create or replace function private.ult_plus_ev() returns trigger
language plpgsql security definer set search_path to '' as
$f$
declare t integer:=new.team_id; oto uuid; w uuid; l uuid; p uuid; baz text; kid text; kr integer; x private.ult_events;
begin
  if not private.ult_plus_acik(t) or new.kind not in ('ch','lig','kp') or new.b is null then return null; end if;
  begin
    w:=private.ult_ev_kazanan(new);
    -- Bakım 1 · D-7: Meydan'da otomatik oynanan maçta davet edilen (maça hiç girmeyen) taraf maç Ter'i (15) almaz
    if new.kind='ch' then oto:=private.ult_ch_oto_davetli(t,new.k); end if;
    if new.kind in ('ch','lig') then
      -- kilit sırası sabit (kimlik sırasıyla): eşzamanlı iki kayıt birbirini beklemez
      foreach p in array (select array_agg(z order by z) from unnest(array[new.a,new.b]) z) loop
        if not exists(select 1 from private.ult_events e where e.team_id=t and e.kind in ('ch','lig') and e.id<new.id and (e.a=p or e.b=p)
                        and e.created_at>=private.ult_hafta_bas(private.ult_hafta(new.created_at))) then
          perform private.ult_stadyum_gelir(t,p,new.created_at);
        end if;
        continue when p=oto;
        perform private.ult_ter_yaz(t,p,'sm|'||new.id,'sanal',case when new.kind='lig' then 'Lig maçı' else 'Meydan maçı' end,15,true,new.created_at);
      end loop;
      if w is not null then
        perform private.ult_ter_yaz(t,w,'gal|'||new.id,'galibiyet','Galibiyet',15,false,new.created_at);
        if new.kind='lig' then perform private.ult_ter_yaz(t,w,'lg|'||new.id,'lig','Lig galibiyeti',20,false,new.created_at); end if;
        if new.kind='ch' and split_part(new.k,'|',5) in ('2','3') then
          baz:=split_part(new.k,'|',1)||'|'||split_part(new.k,'|',2)||'|'||split_part(new.k,'|',3)||'|'||split_part(new.k,'|',4);
          if (select count(*) from private.ult_events e where e.team_id=t and e.kind='ch' and e.k in (baz,baz||'|2',baz||'|3') and private.ult_ev_kazanan(e)=w)=2 then
            perform private.ult_ter_yaz(t,w,'seri|'||baz,'seri','Meydan serisi',30,false,new.created_at);
          end if;
        end if;
      end if;
    else -- kupa
      foreach p in array (select array_agg(z order by z) from unnest(array[new.a,new.b]) z) loop
        perform private.ult_ter_yaz(t,p,'kpm|'||new.id,'kupa','Kupa maçı',30,false,new.created_at);
      end loop;
      kid:=split_part(new.k,'|',2); kr:=case when split_part(new.k,'|',3)~'^\d$' then split_part(new.k,'|',3)::int end;
      if kr=4 and w is not null then
        l:=case when w=new.a then new.b else new.a end;
        perform private.ult_ter_yaz(t,w,'kps|'||kid,'kupa','Kupa şampiyonu',300,false,new.created_at);
        perform private.ult_ter_yaz(t,l,'kpf|'||kid,'kupa','Kupa finalisti',150,false,new.created_at);
        for x in select * from private.ult_events e where e.team_id=t and e.kind='kp' and split_part(e.k,'|',2)=kid and split_part(e.k,'|',3)='3' loop
          p:=private.ult_ev_kazanan(x);
          if p is not null then
            perform private.ult_ter_yaz(t,case when p=x.a then x.b else x.a end,'kpy|'||kid,'kupa','Kupa yarı finali',100,false,new.created_at);
          end if;
        end loop;
      end if;
    end if;
  exception when others then raise warning 'ult_plus_ev: %', sqlerrm; end;
  return null;
end $f$;
create or replace function public.ult_ter_sat(p_kart text, p_tur text, p_r integer) returns jsonb
language plpgsql security definer set search_path to '' as
$f$
declare g record; h private.ult_ter_hesap; d jsonb; kp uuid; kt text; ter integer;
begin
  select * into g from private.ult_plus_kapi();
  if g.hata is not null then return jsonb_build_object('ok',false,'error',g.hata); end if;
  if p_kart is null or length(p_kart)>120 or p_kart !~ '^[a-z]{2,12}-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-'
     or p_r is null or p_r<40 or p_r>99 then return jsonb_build_object('ok',false,'error','bad'); end if;
  kt:=split_part(p_kart,'-',1); kp:=substring(p_kart from length(kt)+2 for 36)::uuid;
  if p_tur is distinct from kt then return jsonb_build_object('ok',false,'error','bad'); end if;
  select s.data into d from private.ult_state s where s.team_id=g.t and s.player_id=g.pl;
  if kp=g.pl or jsonb_typeof(d->'kulup')<>'array' or not (d->'kulup' ? p_kart)
     or (jsonb_typeof(d->'kadro')='array' and d->'kadro' ? p_kart) or (jsonb_typeof(d->'yd')='array' and d->'yd' ? p_kart) then
    return jsonb_build_object('ok',false,'error','kart'); end if;
  h:=private.ult_ter_esitle(g.t,g.pl);
  if exists(select 1 from private.ult_ter x where x.team_id=g.t and x.player_id=g.pl and x.k='sat|'||p_kart) then return jsonb_build_object('ok',false,'error','dup'); end if;
  -- Bakım 1 · B-A-7: kartlar sunucuda tutulmadığı için güç ve kart doğrulanamıyor; satış haftada en çok 3 kart
  if (select count(*) from private.ult_ter x where x.team_id=g.t and x.player_id=g.pl and x.tur='satis' and x.hafta=private.ult_hafta())>=3 then
    return jsonb_build_object('ok',false,'error','hafta'); end if;
  ter:=round(round((100+greatest(0,p_r-65)*15)*(case kt when 'temel' then 1 when 'yildiz' then 3 else 1.5 end)/5.0)*5/2.0)::int;
  perform private.ult_ter_yaz(g.t,g.pl,'sat|'||p_kart,'satis','Kart satışı',ter,false);
  select * into h from private.ult_ter_hesap x where x.team_id=g.t and x.player_id=g.pl;
  return jsonb_build_object('ok',true,'kart',p_kart,'ter',ter,'bak',h.bak);
end $f$;

CREATE OR REPLACE FUNCTION public.ult_save(p_data jsonb, p_pub jsonb, p_upd timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); cur timestamptz; nw timestamptz:=clock_timestamp(); ep int;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  if p_data is null or jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>300000 or octet_length(coalesce(p_pub,'{}'::jsonb)::text)>20000 then return jsonb_build_object('ok',false,'error','size'); end if;
  ep:=private.ult_ep(t);
  -- geçiş: dönem 1'de eski (v4) sürüm dönem bilgisi göndermeden kaydedebilir
  if p_data->>'ep' is null and ep=1 and p_data->>'v'='4' then p_data:=p_data||jsonb_build_object('ep',1); end if;
  if coalesce(p_data->>'ep','')<>ep::text then return jsonb_build_object('ok',false,'error','surum','ep',ep); end if;
  -- Bakım 1 · D-3, D-13, D-16: süreli kartların bitişi sunucu kuralıyla sınırlanır (uzatılamaz)
  p_data:=private.ult_yz_duzelt(t,p_data);
  select updated_at into cur from private.ult_state where team_id=t and player_id=pl for update;
  if cur is not null and p_upd is not null and cur>p_upd then
    return jsonb_build_object('ok',false,'error','conflict','me',(select data from private.ult_state where team_id=t and player_id=pl),'upd',cur);
  end if;
  insert into private.ult_state(team_id,player_id,data,pub,updated_at) values(t,pl,p_data,coalesce(p_pub,'{}'::jsonb),nw)
    on conflict(team_id,player_id) do update set data=excluded.data,pub=excluded.pub,updated_at=excluded.updated_at;
  return jsonb_build_object('ok',true,'upd',nw);
end $function$
;

-- =====================================================================
-- 3) Süreli kartlar (D-3, D-13, D-16): telefonun kaydındaki bitiş anı sunucu kuralını aşamaz
-- =====================================================================
-- Kayıt biçimi Ekranlar'la aynı (ult_state.data.yz[]): at = veriliş (ms), bit = bitiş (ms), bas = başladığı an (ms), bek = lig İkon'u bekliyor.
-- İkon 14 gün; Yıldız 7 gün (Seviye Yolu Yıldızı ilk oynanan maçta başlar: bas); açık artırma Yıldızı açık artırmanın bitişinden 14 gün;
-- Formda 24 saat ve aynı anda bir tane (yenisi gelince eskisi biter). Bitiş yalnız kısaltılır, uzatılmaz; başka alan değişmez.
create or replace function private.ult_yz_duzelt(t integer, p_data jsonb) returns jsonb
language plpgsql stable security definer set search_path to '' as
$f$
declare L jsonb:='[]'::jsonb; y jsonb; simdi numeric:=floor(extract(epoch from now())*1000); at numeric; bas numeric; ust numeric; kap timestamptz; fm numeric;
begin
  if jsonb_typeof(p_data->'yz') is distinct from 'array' then return p_data; end if;
  -- en son verilen Formda'nın veriliş anı
  select max((e->>'at')::numeric) into fm from jsonb_array_elements(p_data->'yz') e
    where e->>'lv'='formda' and coalesce(e->>'at','') ~ '^\d{10,14}(\.\d+)?$' and (e->>'at')::numeric<=simdi+300000;
  for y in select * from jsonb_array_elements(p_data->'yz') loop
    if jsonb_typeof(y)='object' and coalesce(y->>'bit','') ~ '^\d{10,14}(\.\d+)?$' and coalesce(y->>'at','') ~ '^\d{10,14}(\.\d+)?$' then
      at:=least((y->>'at')::numeric,simdi);
      bas:=case when coalesce(y->>'bas','') ~ '^\d{10,14}(\.\d+)?$' then greatest(at,least((y->>'bas')::numeric,simdi)) else at end;
      ust:=case
        when y->>'lv'='ikon' then bas+14*864e5
        when y->>'lv'='formda' then case when fm is not null and (y->>'at')::numeric<fm then least(bas+864e5,fm) else bas+864e5 end
        when y->>'lv'='yildiz' and coalesce(y->>'id','') like 'yz-art-%' then null
        when y->>'lv'='yildiz' then bas+7*864e5 end;
      if y->>'lv'='yildiz' and coalesce(y->>'id','') like 'yz-art-%' then
        select a.kap into kap from private.ult_art a where a.team_id=t and a.wk=substr(y->>'id',8);
        ust:=case when kap is not null then floor(extract(epoch from kap)*1000)+14*864e5 else at+14*864e5 end;
      end if;
      if ust is not null and (y->>'bit')::numeric>ust then y:=y||jsonb_build_object('bit',ust); end if;
    end if;
    L:=L||jsonb_build_array(y);
  end loop;
  return p_data||jsonb_build_object('yz',L);
end $f$;

-- =====================================================================
-- 4) İkon duyurusu (B-İ-3): metin nedene göre. İkon yalnız Lig ve Kupa şampiyonuna (D-17); nedeni olmayan duyuru gitmez.
-- Telefona gitmesi 9 Aralık sonrası bildirim işiyle (03) kalkar; o zamana kadar metin bu.
-- =====================================================================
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
    if ub is not null then perform private.push_send(ub,'İkon kart',govde,private.team_url(t,'#mac/ultimate'),'ult-ikon-'||pl::text||'-'||extract(epoch from now())::bigint); end if;
  exception when others then null; end;
  return jsonb_build_object('ok',true,'metin',govde);
end $f$;

-- =====================================================================
-- 5) D-15: kadro tavanı (T1) ve Takım desteği (S2), haftada bir. Motor ve maç kaydı değişmez; telefon okur ve uygular.
-- =====================================================================
-- tavan = 7 × (en iyi 7 temel kartın ortalaması + 1); temel kartların gücü son 30 günün maç kayıtlarındaki kadrolardan (her gerçek oyuncunun son değeri).
-- kadro puanı = son 7 günde sunucuya yazılmış kadroların (7 kart) puan ortalaması; o hafta maç yoksa son bilinen kadro.
-- ortanca = takımın kadro puanlarının ortancası. Ortancanın altındaki (ve hiç kadrosu bilinmeyen) oyuncuya 7 günlük destek: kadro en çok ortancaya.
create table private.ult_tavan (
  team_id integer not null,
  hafta date not null,
  g integer,
  tavan integer,
  ortanca integer,
  n integer not null default 0,
  at timestamptz not null default now(),
  primary key (team_id, hafta)
);
create table private.ult_destek (
  team_id integer not null,
  player_id uuid not null,
  hafta date not null,
  puan integer,
  taban integer not null,
  bit timestamptz not null,
  primary key (team_id, player_id, hafta)
);
alter table private.ult_tavan enable row level security;
alter table private.ult_destek enable row level security;

create or replace function private.ult_destek_hesap(t integer, h date) returns void
language plpgsql security definer set search_path to '' as
$f$
declare hb timestamptz:=private.ult_hafta_bas(h); g integer; ort integer; n integer;
begin
  if exists(select 1 from private.ult_tavan x where x.team_id=t and x.hafta=h) then return; end if;
  create temp table if not exists ud_k(pid uuid, at timestamptz, puan integer, kad jsonb) on commit drop; delete from ud_k;
  insert into ud_k
    select s.p, c.created_at, (select sum((x->>'r')::numeric) from jsonb_array_elements(s.kad->'c') x)::int, s.kad
    from private.ult_cm c, lateral (values (c.a,c.ka),(c.b,c.kb)) s(p,kad)
    where c.team_id=t and c.created_at<hb and c.created_at>=hb-interval '60 days' and jsonb_typeof(s.kad->'c')='array' and jsonb_array_length(s.kad->'c')=7
      and (select count(*) from jsonb_array_elements(s.kad->'c') x where coalesce(x->>'r','') ~ '^\d{2,3}(\.\d+)?$')=7;
  -- temel kartların son gücü (son 30 gün)
  select floor(avg(r))::int into g from (select r from (select distinct on (x->>'pid') (x->>'r')::numeric r
      from ud_k k, jsonb_array_elements(k.kad->'c') x where k.at>=hb-interval '30 days' and x->>'type'='temel' and coalesce(x->>'pid','')<>''
      order by x->>'pid', k.at desc) q order by r desc limit 7) z;
  -- oyuncunun kadro puanı: son 7 günün ortalaması, yoksa son bilinen
  create temp table if not exists ud_p(pid uuid, puan integer) on commit drop; delete from ud_p;
  insert into ud_p select s.player_id,
      coalesce((select round(avg(k.puan))::int from ud_k k where k.pid=s.player_id and k.at>=hb-interval '7 days'),
               (select k.puan from ud_k k where k.pid=s.player_id order by k.at desc limit 1))
    from private.ult_state s join public.players p on p.id=s.player_id and p.team_id=t and not coalesce(p.guest,false)
    where s.team_id=t;
  select floor(percentile_cont(0.5) within group (order by puan))::int, count(puan) into ort, n from ud_p where puan is not null;
  insert into private.ult_tavan(team_id,hafta,g,tavan,ortanca,n) values(t,h,g,case when g is not null then 7*(g+1) end,ort,coalesce(n,0)) on conflict do nothing;
  if ort is not null then
    insert into private.ult_destek(team_id,player_id,hafta,puan,taban,bit)
      select t,p.pid,h,p.puan,ort,hb+interval '7 days' from ud_p p where p.puan is null or p.puan<ort on conflict do nothing;
  end if;
end $f$;

-- Pazartesi 00.00'dan sonra: Ultimate kaydı olan her takım için haftanın tavanı ve desteği
create or replace function private.ult_destek_hepsi() returns void
language plpgsql security definer set search_path to '' as
$f$
declare u record; h date:=private.ult_hafta(now()+interval '1 minute');
begin
  for u in select distinct s.team_id from private.ult_state s loop
    begin perform private.ult_destek_hesap(u.team_id,h);
    exception when others then raise warning 'ult_destek_hepsi %: %', u.team_id, sqlerrm; end;
  end loop;
end $f$;

-- telefon için: bu haftanın tavanı, ortancası ve oyuncunun desteği (hafta hesaplanmadıysa ilk okumada hesaplanır)
create or replace function public.ult_destek_oku() returns jsonb
language plpgsql security definer set search_path to '' as
$f$
declare t int:=private.cur_team(); pl uuid:=private.my_player(); h date:=private.ult_hafta(); tv private.ult_tavan; d private.ult_destek;
begin
  if auth.uid() is null or pl is null or not private.is_member() then return jsonb_build_object('ok',false,'error','auth'); end if;
  perform private.ult_destek_hesap(t,h);
  select * into tv from private.ult_tavan x where x.team_id=t and x.hafta=h;
  select * into d from private.ult_destek x where x.team_id=t and x.player_id=pl and x.hafta=h;
  return jsonb_build_object('ok',true,'hafta',h,'g',tv.g,'tavan',tv.tavan,'ortanca',tv.ortanca,
    'destek',case when d.player_id is null then null else jsonb_build_object('puan',d.puan,'taban',d.taban,'bit',d.bit) end);
end $f$;

-- =====================================================================
-- 6) Yetkiler ve zamanlanmış iş
-- =====================================================================
do $g$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace
           where n.nspname='private' and p.proname in ('ult_motor_v','ult_sezon_tasinan','ult_ch_oto_davetli','ult_totw','ult_beyan_karar','ult_beyan_bekleyen',
             'ult_yz_duzelt','ult_destek_hesap','ult_destek_hepsi') loop
    execute format('revoke all on function %s from public', f);
  end loop;
  revoke all on function public.ult_destek_oku() from public, anon;
  grant execute on function public.ult_destek_oku() to authenticated, service_role;
end $g$;
do $cron$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('yelek-ult-destek', '5 21 * * 0', 'select private.ult_destek_hepsi()');
  end if;
end $cron$;
