-- Ultimate+ · 2. göç: sunucu tarafı (Ter defteri, tesisler, sponsor, stadyum geliri, kampüs durumu, ilk adımlar)
-- Dayanak: claude/ultimate-plus-yapim.md 4a (işlev sözleşmesi), claude/ultimate-plus-mantik.md 0, 0a, 0b, 2, 4, 8.
-- Kural: Ultimate+ bir takım için private.ult_plus.acik_at dolana kadar KAPALI. Kapalıyken:
--   yeni public işlevler "kapali" döner, tetikleyiciler hiçbir şey yazmaz, açık artırma bugünkü gibi telefonun bakiyesine bakar.
-- Motor, sunucu skoru (ult_cm_coz, ult20_*) ve eski kayıtlar değişmez. Var olan tablolara yalnız AFTER tetikleyicisi eklenir;
-- tetikleyici hata verirse yalnız kendi işini geri alır (maç kaydı yazılmaya devam eder).
-- Var olan işlevlerden yalnız public.ult_art_teklif değişir (bakiye denetimi, Ultimate+ açıksa defterden).
-- Geri alma: tests/ultplus-plus-geri.sql

-- =====================================================================
-- 1) Tablolar
-- =====================================================================
create table private.ult_plus (
  team_id integer primary key,
  acik_at timestamptz,                                   -- dolu ve geçmişteyse Ultimate+ açık
  ter_acilis_sinir integer not null default 2500 check (ter_acilis_sinir between 0 and 100000),  -- Mantık 0b
  updated_at timestamptz not null default now()
);
create table private.ult_ter_hesap (
  team_id integer not null,
  player_id uuid not null,
  acilis_at timestamptz not null default now(),
  acilis jsonb not null,
  sezon integer not null,
  bak integer not null,
  dst boolean not null default false,     -- Yeni Sezon Desteği (geçen sezon takımın alt yarısı)
  dst_bit timestamptz,                    -- desteğin bitişi (yeni sezonun ilk 2 haftası)
  updated_at timestamptz not null default now(),
  primary key (team_id, player_id)
);
create table private.ult_ter (
  id bigint generated always as identity primary key,
  team_id integer not null,
  player_id uuid not null,
  k text not null,                 -- tekil anahtar: aynı hareket iki kez yazılmaz
  tur text not null,
  ad text not null,
  n integer not null,              -- yazılan (tavan kesmiş olabilir)
  istenen integer not null,        -- kuralın verdiği
  tavan boolean not null,          -- haftalık 400'e sayılır mı
  hafta date not null,
  sezon integer not null,
  at timestamptz not null default now(),
  unique (team_id, player_id, k)
);
create index ult_ter_hafta on private.ult_ter (team_id, player_id, hafta);
create table private.ult_tesis (
  team_id integer not null,
  player_id uuid not null,
  tesis text not null check (tesis in ('stadyum','antrenman')),
  seviye integer not null default 1 check (seviye between 1 and 5),
  ad text check (ad is null or char_length(ad) between 1 and 20),
  ad_silindi boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (team_id, player_id, tesis)
);
create table private.ult_sponsor_hafta (
  team_id integer not null,
  hafta date not null,
  hedefler jsonb not null,         -- ["kazan1","fark3","gun3"]: kolay, orta, katılım
  secildi_at timestamptz not null default now(),
  primary key (team_id, hafta)
);
create table private.ult_sponsor_durum (
  team_id integer not null,
  player_id uuid not null,
  hafta date not null,
  ilk3 jsonb not null,
  hedefler jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (team_id, player_id, hafta)
);
alter table private.ult_plus enable row level security;
alter table private.ult_ter_hesap enable row level security;
alter table private.ult_ter enable row level security;
alter table private.ult_tesis enable row level security;
alter table private.ult_sponsor_hafta enable row level security;
alter table private.ult_sponsor_durum enable row level security;

-- =====================================================================
-- 2) Temel yardımcılar
-- =====================================================================
-- haftanın Pazartesisi (İstanbul)
create or replace function private.ult_hafta(ts timestamptz default now()) returns date
language sql stable set search_path to '' as
$f$ select date_trunc('week', ts at time zone 'Europe/Istanbul')::date $f$;
-- haftanın başlangıç anı (Pazartesi 00.00 İstanbul)
create or replace function private.ult_hafta_bas(h date) returns timestamptz
language sql stable set search_path to '' as
$f$ select h::timestamp at time zone 'Europe/Istanbul' $f$;

create or replace function private.ult_plus_acik(t integer) returns boolean
language sql stable security definer set search_path to '' as
$f$ select exists(select 1 from private.ult_plus u where u.team_id=t and u.acik_at is not null and u.acik_at<=now()) $f$;

-- gerçek sezon (istemcideki curYr ile aynı kural; Yelek'in maç tablosundan yalnız okunur)
create or replace function private.ult_sezon(t integer) returns integer
language sql stable security definer set search_path to '' as
$f$
  with f as (select m.season s from public.matches m
             where m.team_id=t and m.state='bitti' and coalesce(m.kind,'')<>'dis' and not coalesce(m.archived,false) and coalesce(m.season,0)>0),
       n as (select max(s) n from f),
       st as (select greatest(2,coalesce((select x.season_len from public.settings x where x.id=t),8)) len,
                     coalesce((select x.season_closed from public.settings x where x.id=t),0) kapali)
  select case when n.n is null then 1
              when ((select count(*) from f where f.s=n.n)>=st.len or n.n<=st.kapali)
                   and exists(select 1 from public.matches m where m.team_id=t and m.state<>'bitti' and not coalesce(m.archived,false) and coalesce(m.kind,'')<>'dis')
              then n.n+1 else n.n end
  from n, st
$f$;

-- oyuncu bu hafta bir gerçek maçın kadrosunda mı (oynanmış ya da oynanacak)
create or replace function private.ult_gercek_hafta(t integer, pl uuid, h date) returns boolean
language sql stable security definer set search_path to '' as
$f$ select exists(select 1 from public.matches m where m.team_id=t and coalesce(m.kind,'')<>'dis' and not coalesce(m.archived,false)
     and m.date between h and h+6 and (coalesce(m.team_a,'[]'::jsonb) ? pl::text or coalesce(m.team_b,'[]'::jsonb) ? pl::text)) $f$;

-- =====================================================================
-- 3) Ter defteri
-- =====================================================================
-- bir sezonda kazanılan Ter (telefondaki sezon toplamının karşılığı: maç Ter'i + gerçek maç + tavan dışı kazanç ve destek;
-- açılış, satış, sezon sonu ve harcamalar sayılmaz)
-- Seviye Yolu puanı da budur (app.js ultSy: sezonun tavana sayılan Ter'i + gerçek maç 150'leri + tavan dışı kazanç ve destek).
-- Defter sezon ortasında açıldıysa açılıştaki telefon puanı (acilis.seviye_puan) o sezona eklenir.
create or replace function private.ult_ter_sezon_top(t integer, pl uuid, p_sz integer) returns integer
language sql stable security definer set search_path to '' as
$f$ select (coalesce((select sum(x.n) from private.ult_ter x where x.team_id=t and x.player_id=pl and x.sezon=p_sz and x.n>0
      and x.tur not in ('acilis','satis','sezon')),0)
    + coalesce((select (h.acilis->>'seviye_puan')::int from private.ult_ter_hesap h where h.team_id=t and h.player_id=pl
      and h.acilis->>'seviye_sezon'=p_sz::text),0))::int $f$;

-- Yeni Sezon Desteği kararı (app.js ultTerDstHesap ile aynı kural): geçen sezonda defteri olan diğer oyunculardan en az 3'ü varsa
-- ve en az yarısı (yukarı yuvarlanmış, kendisi dahil sayıyla) daha çok kazandıysa oyuncu alt yarıdadır
create or replace function private.ult_dst_karar(t integer, pl uuid, p_sz integer) returns boolean
language plpgsql stable security definer set search_path to '' as
$f$
declare my integer:=private.ult_ter_sezon_top(t,pl,p_sz); v integer; ust integer;
begin
  select count(*), count(*) filter (where q.top>my) into v, ust
    from (select private.ult_ter_sezon_top(t,h.player_id,p_sz) top from private.ult_ter_hesap h
          where h.team_id=t and h.player_id<>pl and exists(select 1 from private.ult_ter x where x.team_id=t and x.player_id=h.player_id and x.sezon=p_sz)) q;
  return v>=3 and ust>=ceil((v+1)/2.0);
end $f$;


-- defteri açar (bir kez) ve sezon değiştiyse sezon sonu kuralını uygular. Satırı kilitli döner.
create or replace function private.ult_ter_ac(t integer, pl uuid) returns private.ult_ter_hesap
language plpgsql security definer set search_path to '' as
$f$
declare h private.ult_ter_hesap; d jsonb; kay integer; sz integer:=private.ult_sezon(t); eski boolean; alt boolean; b integer; sinir integer; sp integer:=0; sp0 integer:=0; ust integer;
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
    b:=least(1000,greatest(400,h.bak));
    insert into private.ult_ter(team_id,player_id,k,tur,ad,n,istenen,tavan,hafta,sezon)
      values(t,pl,'sz|'||sz,'sezon','Sezon sonu · bakiye 400–1.000 aralığına',b-h.bak,b-h.bak,false,private.ult_hafta(),sz) on conflict do nothing;
    update private.ult_ter_hesap x set bak=b, sezon=sz, dst=alt, dst_bit=case when alt then now()+interval '14 days' end, updated_at=now()
      where x.team_id=t and x.player_id=pl returning * into h;
  end if;
  return h;
end $f$;

-- bir hareket yazar; aynı anahtar ikinci kez yazılmaz. Tavana sayılan hareket haftanın kalanı kadar yazılır.
-- Bu hafta oyuncunun gerçek maçı varsa ve 150'si henüz yazılmadıysa 150 baştan ayrılır. Gerçek maçın 150'si her zaman tam yazılır.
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
  -- Yeni Sezon Desteği: yazılan kazancın +%50'si, tavan dışı (bugünkü gibi gerçek maçın 150'sine ve kart satışına uygulanmaz)
  if n>0 and h.dst and now()<h.dst_bit and p_tur not in ('gm','satis','acilis','sezon','destek') then
    ek:=round(n*0.5);
    insert into private.ult_ter(team_id,player_id,k,tur,ad,n,istenen,tavan,hafta,sezon)
      values(t,pl,'dst|'||p_k,'destek','Yeni Sezon Desteği · '||p_ad,ek,ek,false,hf,h.sezon) on conflict do nothing;
    if found then update private.ult_ter_hesap x set bak=x.bak+ek, updated_at=now() where x.team_id=t and x.player_id=pl; end if;
  end if;
  return n;
end $f$;

-- açık artırmada şu an önde olunan teklif (harcanamaz)
create or replace function private.ult_ter_ayrilan(t integer, pl uuid) returns integer
language sql stable security definer set search_path to '' as
$f$ select coalesce(sum(a.top),0)::int from private.ult_art a where a.team_id=t and a.kim=pl and a.kap>now() $f$;

-- sunucunun okuyarak yazdığı hareketler: gerçek maç, maçın adamı, kazanılan açık artırma. Defteri kilitli döner.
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
  select * into h from private.ult_ter_hesap x where x.team_id=t and x.player_id=pl for update;
  return h;
end $f$;

-- =====================================================================
-- 4) Tesisler
-- =====================================================================
create or replace function private.ult_tesis_sev(t integer, pl uuid, p_tesis text) returns integer
language sql stable security definer set search_path to '' as
$f$ select coalesce((select x.seviye from private.ult_tesis x where x.team_id=t and x.player_id=pl and x.tesis=p_tesis),1) $f$;

-- sonraki seviyenin fiyatı (Mantık 2.2: 400 / 800 / 1.200 / 1.600) ve Kampüs desteği (takım ortancasının altındakine yarı fiyat)
create or replace function private.ult_tesis_fiyat(t integer, pl uuid, p_tesis text,
  out seviye integer, out fiyat integer, out tam_fiyat integer, out destek boolean, out benim integer, out ortanca numeric)
language plpgsql stable security definer set search_path to '' as
$f$
begin
  seviye:=private.ult_tesis_sev(t,pl,p_tesis)+1;
  benim:=private.ult_tesis_sev(t,pl,'stadyum')+private.ult_tesis_sev(t,pl,'antrenman');
  -- takım: Ultimate kaydı olan oyuncular (tesisi olmayan 1+1)
  select percentile_cont(0.5) within group (order by q.top) into ortanca
    from (select 2+coalesce((select sum(x.seviye-1) from private.ult_tesis x where x.team_id=t and x.player_id=s.player_id),0) top
          from private.ult_state s where s.team_id=t) q;
  destek:=coalesce(benim<ortanca,false);
  if seviye>5 then seviye:=null; fiyat:=null; tam_fiyat:=null; return; end if;
  tam_fiyat:=(array[400,800,1200,1600])[seviye-1];
  fiyat:=case when destek then tam_fiyat/2 else tam_fiyat end;
end $f$;

-- stadyum geliri: haftanın ilk Lig ya da Meydan maçıyla (Mantık 2.2), tavana sayılır
create or replace function private.ult_stadyum_gelir(t integer, pl uuid, p_at timestamptz default now()) returns integer
language plpgsql security definer set search_path to '' as
$f$
declare g integer:=(array[0,20,30,40,50])[private.ult_tesis_sev(t,pl,'stadyum')];
begin
  if g<=0 then return 0; end if;
  return private.ult_ter_yaz(t,pl,'st|'||private.ult_hafta(p_at),'stadyum','Stadyum geliri',g,true,p_at);
end $f$;

-- =====================================================================
-- 5) Maç kayıtlarından Ter (tetikleyiciler; Ultimate+ kapalıyken hiçbir şey yapmaz)
-- =====================================================================
create or replace function private.ult_ev_kazanan(e private.ult_events) returns uuid
language sql stable set search_path to '' as
$f$
  select case when e.b is null or coalesce(e.payload->>'ga','')!~'^\d+$' or coalesce(e.payload->>'gb','')!~'^\d+$' then null
              when e.kind='kp' and e.payload->>'w' in (e.a::text,e.b::text) then (e.payload->>'w')::uuid
              when (e.payload->>'ga')::int>(e.payload->>'gb')::int then x.hp
              when (e.payload->>'gb')::int>(e.payload->>'ga')::int then case when x.hp=e.a then e.b else e.a end end
  from (select case when e.payload->>'h' in (e.a::text,e.b::text) then (e.payload->>'h')::uuid else e.a end hp) x
$f$;

-- Açılış puanı sınırı (Kontrol 15): telefondan alınan sezon puanı, sunucunun bu sezon için kendi kayıtlarından
-- hesaplayabildiği en yüksek puanı aşamaz. Hesap cömerttir (her belirsizlikte yukarı): maç olayları, gerçek maçlar,
-- onur ve özel kayıtlar, Draft; haftalık görevler için her hafta en çok 130 (6 × 15 + 40); sezonun ilk 2 haftasındaki
-- kazanca Yeni Sezon Desteği (+%50). Sunucuda hiç izi olmayan tekrar kart / tekrar ödül Ter'i sayılamaz.
create or replace function private.ult_sezon_ust(t integer, pl uuid, p_sz integer, p_son timestamptz default now()) returns integer
language sql stable security definer set search_path to '' as
$f$
with bas as (
  select coalesce((select max(m.finished_at) from public.matches m where m.team_id=t and m.state='bitti' and coalesce(m.kind,'')<>'dis'
                   and not coalesce(m.archived,false) and m.season<p_sz),'-infinity'::timestamptz) b),
gm as (  -- bu sezon çıkılan gerçek maçlar: 150, maçın adamı 50, haftanın takımı 30, Rövanş 20
  select coalesce(m.finished_at,m.date::timestamp at time zone 'Europe/Istanbul') at, m.id, m.motm, m.date
  from public.matches m where m.team_id=t and m.state='bitti' and coalesce(m.kind,'')<>'dis' and not coalesce(m.archived,false)
    and m.season=p_sz and coalesce(m.finished_at,'-infinity'::timestamptz)<p_son
    and (coalesce(m.team_a,'[]'::jsonb) ? pl::text or coalesce(m.team_b,'[]'::jsonb) ? pl::text)),
ev as (
  select e.* , private.ult_ev_kazanan(e) w from private.ult_events e, bas
  where e.team_id=t and (e.a=pl or e.b=pl) and e.kind in ('ch','lig','kp') and e.created_at>=bas.b and e.created_at<p_son),
satir(at,n,tavan) as (
  select e.created_at,15,true from ev e where e.kind in ('ch','lig')
  union all select e.created_at,15,false from ev e where e.kind in ('ch','lig') and e.w=pl
  union all select e.created_at,20,false from ev e where e.kind='lig' and e.w=pl
  union all select e.created_at,30,false from ev e where e.kind='ch' and e.w=pl and split_part(e.k,'|',5) in ('2','3')
  union all select e.created_at,30,false from ev e where e.kind='kp'
  union all select e.created_at,300,false from ev e where e.kind='kp' and split_part(e.k,'|',3)='4'
  union all select e.created_at,100,false from ev e where e.kind='kp' and split_part(e.k,'|',3)='3' and e.w is distinct from pl
  union all select g.at,150+30+case when g.motm=pl then 50 else 0 end,false from gm g
  union all select o.created_at,20,false from private.ult_ozel o, gm g where o.team_id=t and o.k='rv|'||g.id
  union all select o.created_at,300,false from private.ult_ozel o, bas where o.team_id=t and o.k like 'sk|%' and o.payload->>'w'=pl::text
       and o.created_at>=bas.b and o.created_at<p_son
  union all select o.created_at,
         case when o.p=pl then case when o.k like 'lig|%' then 300 else 150 end
              when o.k like 'lig|%' then case when o.bilgi->>'iki'=pl::text then 150 else 100 end
              when jsonb_typeof(o.bilgi->'uc')='array' then case when o.bilgi->'uc'->>1=pl::text then 100 when o.bilgi->'uc'->>2=pl::text then 50 else 0 end
              else 100 end, false
       from private.ult_onur o, bas where o.team_id=t and (o.k like 'lig|%' or o.k like 'mk|%') and o.created_at>=bas.b and o.created_at<p_son
  union all select d.updated_at,(array[30,60,90,0,0])[1+(select count(*) from jsonb_array_elements(d.ms) m where (m->>'ga')::int>(m->>'gb')::int)::int],false
       from private.ult_draft d, bas where d.team_id=t and d.player_id=pl and jsonb_array_length(d.ms)>=4 and d.updated_at>=bas.b and d.updated_at<p_son
  union all select w.h::timestamp at time zone 'Europe/Istanbul',130,false
       from bas, generate_series(private.ult_hafta(greatest(bas.b,(select min(at) from (select at from gm union all select created_at from ev) q))),
                                 private.ult_hafta(p_son),interval '7 days') w(h)
       where exists(select 1 from ev) or exists(select 1 from gm)),
hafta as (  -- tavana sayılan sanal maç Ter'i haftada 400 (o hafta gerçek maç varsa 250)
  select private.ult_hafta(s.at) h, sum(s.n) filter (where s.tavan) tv from satir s group by 1),
kes as (
  select coalesce(sum(least(hf.tv, case when exists(select 1 from gm g where private.ult_hafta(g.at)=hf.h) then 250 else 400 end)),0) tv from hafta hf),
dis as (select coalesce(sum(s.n),0) d from satir s where not s.tavan),
erken as (  -- sezonun ilk 2 haftasındaki kazanç (destek için cömert: tavan kesmeden)
  select coalesce(sum(s.n),0) e from satir s, bas where bas.b>'-infinity'::timestamptz and s.at<bas.b+interval '14 days')
select (kes.tv+dis.d+ceil(erken.e*0.5))::int from kes, dis, erken
$f$;

create or replace function private.ult_plus_ev() returns trigger
language plpgsql security definer set search_path to '' as
$f$
declare t integer:=new.team_id; w uuid; l uuid; p uuid; baz text; kid text; kr integer; x private.ult_events;
begin
  if not private.ult_plus_acik(t) or new.kind not in ('ch','lig','kp') or new.b is null then return null; end if;
  begin
    w:=private.ult_ev_kazanan(new);
    if new.kind in ('ch','lig') then
      -- kilit sırası sabit (kimlik sırasıyla): eşzamanlı iki kayıt birbirini beklemez
      foreach p in array (select array_agg(z order by z) from unnest(array[new.a,new.b]) z) loop
        if not exists(select 1 from private.ult_events e where e.team_id=t and e.kind in ('ch','lig') and e.id<new.id and (e.a=p or e.b=p)
                        and e.created_at>=private.ult_hafta_bas(private.ult_hafta(new.created_at))) then
          perform private.ult_stadyum_gelir(t,p,new.created_at);
        end if;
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

create or replace function private.ult_plus_draft() returns trigger
language plpgsql security definer set search_path to '' as
$f$
declare g integer;
begin
  if not private.ult_plus_acik(new.team_id) or jsonb_array_length(new.ms)<4 or jsonb_array_length(coalesce(old.ms,'[]'::jsonb))>=4 then return null; end if;
  begin
    select count(*) into g from jsonb_array_elements(new.ms) m where (m->>'ga')::int>(m->>'gb')::int;
    if g<=2 then perform private.ult_ter_yaz(new.team_id,new.player_id,'dr|'||new.wk,'draft','Draft · '||g||' galibiyet',(array[30,60,90])[g+1],false); end if;
  exception when others then raise warning 'ult_plus_draft: %', sqlerrm; end;
  return null;
end $f$;

create or replace function private.ult_plus_onur() returns trigger
language plpgsql security definer set search_path to '' as
$f$
declare sn integer; p uuid;
begin
  if not private.ult_plus_acik(new.team_id) then return null; end if;
  begin
    if new.k ~ '^lig\|s\d+$' then
      sn:=substring(new.k from 6)::int;
      perform private.ult_ter_yaz(new.team_id,new.p,'onur|'||new.k,'lig','Lig şampiyonu',300,false);
      if coalesce(new.bilgi->>'iki','')~'^[0-9a-f-]{36}$' then
        perform private.ult_ter_yaz(new.team_id,(new.bilgi->>'iki')::uuid,'onur|'||new.k,'lig','Lig ikincisi',150,false);
      end if;
      select q.p into p from private.ult_lig_sira(new.team_id,sn) q where q.sira=3;
      if p is not null then perform private.ult_ter_yaz(new.team_id,p,'onur|'||new.k,'lig','Lig üçüncüsü',100,false); end if;
    elsif new.k ~ '^mk\|' then
      perform private.ult_ter_yaz(new.team_id,new.p,'onur|'||new.k,'meydan','Meydan Kralı',150,false);
      -- 2. ve 3.: sunucudaki haftalık sıralama (ult-skor, meydan.mjs) onur kaydına ilk 3'ü yazar (bilgi.uc)
      if jsonb_typeof(new.bilgi->'uc')='array' and new.bilgi->'uc'->>0=new.p::text then
        if coalesce(new.bilgi->'uc'->>1,'')~'^[0-9a-f-]{36}$' and new.bilgi->'uc'->>1<>new.p::text then
          perform private.ult_ter_yaz(new.team_id,(new.bilgi->'uc'->>1)::uuid,'onur|'||new.k,'meydan','Meydan Kralı 2.',100,false); end if;
        if coalesce(new.bilgi->'uc'->>2,'')~'^[0-9a-f-]{36}$' and new.bilgi->'uc'->>2 not in (new.p::text,new.bilgi->'uc'->>1) then
          perform private.ult_ter_yaz(new.team_id,(new.bilgi->'uc'->>2)::uuid,'onur|'||new.k,'meydan','Meydan Kralı 3.',50,false); end if;
      end if;
    end if;
  exception when others then raise warning 'ult_plus_onur: %', sqlerrm; end;
  return null;
end $f$;

create or replace function private.ult_plus_ozel() returns trigger
language plpgsql security definer set search_path to '' as
$f$
begin
  if not private.ult_plus_acik(new.team_id) or new.k not like 'sk|%' then return null; end if;
  begin
    if coalesce(new.payload->>'w','')~'^[0-9a-f-]{36}$' then
      perform private.ult_ter_yaz(new.team_id,(new.payload->>'w')::uuid,'onur|'||new.k,'superkupa','Süper Kupa şampiyonu',300,false);
    end if;
  exception when others then raise warning 'ult_plus_ozel: %', sqlerrm; end;
  return null;
end $f$;

create trigger ult_plus_ter after insert on private.ult_events for each row execute function private.ult_plus_ev();
create trigger ult_plus_ter after update of ms on private.ult_draft for each row execute function private.ult_plus_draft();
create trigger ult_plus_ter after insert on private.ult_onur for each row execute function private.ult_plus_onur();
create trigger ult_plus_ter after insert on private.ult_ozel for each row execute function private.ult_plus_ozel();

-- =====================================================================
-- 6) Canlı maçta karar (Mantık 0a-c): oyuncunun tarafında en az bir dolu karar
-- =====================================================================
-- iki kişilik ve tek taraflı canlı maçların hepsi sunucu maç kaydından (ult_cm) geçer; karar orada:
-- 1. ve 2. karar (c1a/c2a, c1b/c2b; boş seçim {} sayılmaz) ya da Motor 20 girdisi (gi: taktik "tak", değişiklik "deg"; "ai" sayılmaz).
-- Motor 20 öncesi maçlar için ult_events'teki kr alanı da sayılır.
create or replace function private.ult_canli_karar(t integer, pl uuid, p_bas timestamptz, p_son timestamptz) returns boolean
language sql stable security definer set search_path to '' as
$f$
  select exists(select 1 from private.ult_cm c where c.team_id=t and (c.a=pl or c.b=pl) and coalesce(c.t0,c.created_at)>=p_bas and coalesce(c.t0,c.created_at)<p_son
           and ((c.a=pl and ((c.c1a is not null and c.c1a<>'{}'::jsonb and c.c1a<>'null'::jsonb) or (c.c2a is not null and c.c2a<>'{}'::jsonb and c.c2a<>'null'::jsonb)
                              or exists(select 1 from jsonb_array_elements(c.gi) q where q->>'s'='a' and q->>'tip' in ('tak','deg'))))
             or (c.b=pl and ((c.c1b is not null and c.c1b<>'{}'::jsonb and c.c1b<>'null'::jsonb) or (c.c2b is not null and c.c2b<>'{}'::jsonb and c.c2b<>'null'::jsonb)
                              or exists(select 1 from jsonb_array_elements(c.gi) q where q->>'s'='b' and q->>'tip' in ('tak','deg'))))))
      or exists(select 1 from private.ult_events e where e.team_id=t and (e.a=pl or e.b=pl) and e.created_at>=p_bas and e.created_at<p_son and jsonb_typeof(e.payload->'kr')='object'
           and coalesce(jsonb_array_length(case when jsonb_typeof(e.payload->'kr'->(case when coalesce(e.payload->>'h',e.a::text)=pl::text then 'a' else 'b' end))='array'
                                              then e.payload->'kr'->(case when coalesce(e.payload->>'h',e.a::text)=pl::text then 'a' else 'b' end) end),0)>0)
$f$;

-- =====================================================================
-- 7) Sponsor (Mantık 4)
-- =====================================================================
create or replace function private.ult_sponsor_tanim() returns jsonb
language sql immutable set search_path to '' as
$f$ select '{
  "kazan1":{"zorluk":"kolay","ad":"Bir maç kazan","bakar":"ilk3","hedef":1},
  "gol3":{"zorluk":"kolay","ad":"Bir maçta 3 gol at","bakar":"ilk3","hedef":3},
  "kazan2":{"zorluk":"orta","ad":"İki maç kazan","bakar":"ilk3","hedef":2},
  "fark3":{"zorluk":"orta","ad":"Bir maçı 3 farkla kazan","bakar":"ilk3","hedef":1},
  "gol10":{"zorluk":"orta","ad":"Üç maçta toplam 10 gol at","bakar":"ilk3","hedef":10},
  "gun3":{"zorluk":"katilim","ad":"3 farklı günde maç oyna","bakar":"hafta","hedef":3},
  "draft4":{"zorluk":"katilim","ad":"Draft''ı bitir (4 maç)","bakar":"hafta","hedef":4},
  "canli":{"zorluk":"katilim","ad":"Bir maçı canlı yönet","bakar":"hafta","hedef":1},
  "gercek5":{"zorluk":"katilim","ad":"Gerçek maça çık ya da 5 maç oyna","bakar":"hafta","hedef":5}}'::jsonb $f$;

-- haftanın 3 hedefi: her zorluktan biri, geçen haftakiyle aynı hedef gelmez
create or replace function private.ult_sponsor_sec(t integer, h date) returns jsonb
language plpgsql security definer set search_path to '' as
$f$
declare onc jsonb; s jsonb:='[]'::jsonb; z text; id text;
begin
  select x.hedefler into s from private.ult_sponsor_hafta x where x.team_id=t and x.hafta=h;
  if found then return s; end if;
  s:='[]'::jsonb;
  select coalesce(x.hedefler,'[]'::jsonb) into onc from private.ult_sponsor_hafta x where x.team_id=t and x.hafta=h-7;
  onc:=coalesce(onc,'[]'::jsonb);
  foreach z in array array['kolay','orta','katilim'] loop
    select e.key into id from jsonb_each(private.ult_sponsor_tanim()) e where e.value->>'zorluk'=z and not (onc ? e.key) order by random() limit 1;
    s:=s||to_jsonb(id);
  end loop;
  insert into private.ult_sponsor_hafta(team_id,hafta,hedefler) values(t,h,s) on conflict do nothing;
  select x.hedefler into s from private.ult_sponsor_hafta x where x.team_id=t and x.hafta=h;
  return s;
end $f$;

-- haftanın maçları: Meydan, Lig, Kupa, Hazırlık (sunucudaki maç kaydı) ve Draft. ilk3'e yalnız kendi başlattığın Meydan, Lig, Kupa ve Draft girer.
create or replace function private.ult_sponsor_maclar(t integer, pl uuid, h date)
returns table(tur text, at timestamptz, ga integer, gb integer, ilk3 boolean)
language sql stable security definer set search_path to '' as
$f$
  select e.kind, e.created_at,
         case when x.hp=pl then (e.payload->>'ga')::int else (e.payload->>'gb')::int end,
         case when x.hp=pl then (e.payload->>'gb')::int else (e.payload->>'ga')::int end,
         e.kind in ('lig','kp') or (e.kind='ch' and e.a=pl)
  from private.ult_events e, lateral (select case when e.payload->>'h' in (e.a::text,e.b::text) then (e.payload->>'h')::uuid else e.a end hp) x
  where e.team_id=t and (e.a=pl or e.b=pl) and e.kind in ('ch','lig','kp','hz')
    and e.created_at>=private.ult_hafta_bas(h) and e.created_at<private.ult_hafta_bas(h+7)
    and coalesce(e.payload->>'ga','')~'^\d+$' and coalesce(e.payload->>'gb','')~'^\d+$'
  union all
  select 'dr', (m->>'at')::timestamptz, (m->>'ga')::int, (m->>'gb')::int, true
  from private.ult_draft d, jsonb_array_elements(d.ms) m
  where d.team_id=t and d.player_id=pl and coalesce(m->>'at','')<>''
    and (m->>'at')::timestamptz>=private.ult_hafta_bas(h) and (m->>'at')::timestamptz<private.ult_hafta_bas(h+7)
$f$;

-- hedeflerin durumu (yazmaz)
create or replace function private.ult_sponsor_hesap(t integer, pl uuid, h date) returns jsonb
language plpgsql security definer set search_path to '' as
$f$
declare hd jsonb; tn jsonb:=private.ult_sponsor_tanim(); i3 jsonb; id text; il integer; L jsonb:='[]'::jsonb; tut integer:=0;
  hepsi_n integer; gun integer; drn integer; gm boolean;
begin
  select x.hedefler into hd from private.ult_sponsor_hafta x where x.team_id=t and x.hafta=h;
  select coalesce(jsonb_agg(jsonb_build_object('tur',q.tur,'ga',q.ga,'gb',q.gb,'sonuc',case when q.ga>q.gb then 'G' when q.ga=q.gb then 'B' else 'M' end,'at',q.at) order by q.at),'[]'::jsonb)
    into i3 from (select * from private.ult_sponsor_maclar(t,pl,h) m where m.ilk3 order by m.at limit 3) q;
  if hd is null then return jsonb_build_object('hazir',false,'hedefler','[]'::jsonb,'ilk3',i3,'tutan',0); end if;
  select count(*), count(distinct (m.at at time zone 'Europe/Istanbul')::date) into hepsi_n, gun from private.ult_sponsor_maclar(t,pl,h) m;
  select coalesce(max(jsonb_array_length(d.ms)),0) into drn from private.ult_draft d where d.team_id=t and d.player_id=pl
    and d.wk=to_char(h,'IYYY')||'-'||(to_char(h,'IW')::int)::text;
  gm:=exists(select 1 from public.matches m where m.team_id=t and m.state='bitti' and coalesce(m.kind,'')<>'dis' and not coalesce(m.archived,false)
             and m.date between h and h+6 and (coalesce(m.team_a,'[]'::jsonb) ? pl::text or coalesce(m.team_b,'[]'::jsonb) ? pl::text));
  for id in select jsonb_array_elements_text(hd) loop
    il:=case id
      when 'kazan1' then (select count(*) from jsonb_array_elements(i3) q where q->>'sonuc'='G')
      when 'kazan2' then (select count(*) from jsonb_array_elements(i3) q where q->>'sonuc'='G')
      when 'gol3' then (select coalesce(max((q->>'ga')::int),0) from jsonb_array_elements(i3) q)
      when 'fark3' then (select count(*) from jsonb_array_elements(i3) q where (q->>'ga')::int-(q->>'gb')::int>=3)
      when 'gol10' then (select coalesce(sum((q->>'ga')::int),0) from jsonb_array_elements(i3) q)
      when 'gun3' then gun
      when 'draft4' then drn
      when 'canli' then case when private.ult_canli_karar(t,pl,private.ult_hafta_bas(h),private.ult_hafta_bas(h+7)) then 1 else 0 end
      when 'gercek5' then case when gm then 5 else hepsi_n end
      else 0 end;
    il:=least(il,(tn->id->>'hedef')::int);
    if il>=(tn->id->>'hedef')::int then tut:=tut+1; end if;
    L:=L||jsonb_build_object('id',id,'zorluk',tn->id->>'zorluk','ad',tn->id->>'ad','bakar',tn->id->>'bakar','ilerleme',il,'hedef',(tn->id->>'hedef')::int,
                             'tuttu',il>=(tn->id->>'hedef')::int,'ter',40);
  end loop;
  return jsonb_build_object('hazir',true,'hedefler',L,'ilk3',i3,'tutan',tut);
end $f$;

-- tutan hedeflerin ödülünü (bir kez) yazar; tavana sayılır (Mantık 0-1)
create or replace function private.ult_sponsor_odul(t integer, pl uuid, h date) returns jsonb
language plpgsql security definer set search_path to '' as
$f$
declare r jsonb:=private.ult_sponsor_hesap(t,pl,h); q jsonb; L jsonb:='[]'::jsonb; n integer; top integer:=0;
  ann timestamptz:=least(now(),private.ult_hafta_bas(h+7)-interval '1 second'); hn integer;
begin
  if not (r->>'hazir')::boolean then return r||jsonb_build_object('hepsi',jsonb_build_object('tuttu',false,'ter',10),'toplam_ter',0); end if;
  for q in select * from jsonb_array_elements(r->'hedefler') loop
    n:=0;
    if (q->>'tuttu')::boolean then
      n:=private.ult_ter_yaz(t,pl,'sp|'||h||'|'||(q->>'id'),'sponsor','Sponsor hedefi · '||lower(q->>'ad'),40,true,ann);
      top:=top+n;
    end if;
    L:=L||(q||jsonb_build_object('ter_yazilan',n));
  end loop;
  hn:=0;
  if (r->>'tutan')::int=3 then hn:=private.ult_ter_yaz(t,pl,'sp|'||h||'|hepsi','sponsor','Sponsor · üç hedef',10,true,ann); top:=top+hn; end if;
  insert into private.ult_sponsor_durum(team_id,player_id,hafta,ilk3,hedefler) values(t,pl,h,r->'ilk3',L)
    on conflict(team_id,player_id,hafta) do update set ilk3=excluded.ilk3, hedefler=excluded.hedefler, updated_at=now();
  return jsonb_build_object('hazir',true,'hedefler',L,'ilk3',r->'ilk3','tutan',(r->>'tutan')::int,
    'hepsi',jsonb_build_object('tuttu',(r->>'tutan')::int=3,'ter',10,'ter_yazilan',hn),'toplam_ter',top);
end $f$;

-- Pazartesi 00.00 (İstanbul): yeni haftanın hedefleri; geçen haftanın ödülü kaçmasın diye geçen hafta oynayanların ödülü yazılır
create or replace function private.ult_sponsor_hepsi() returns void
language plpgsql security definer set search_path to '' as
$f$
declare u record; p uuid; h date:=private.ult_hafta(now()+interval '1 minute');
begin
  for u in select * from private.ult_plus x where x.acik_at is not null and x.acik_at<=now() loop
    begin
      -- açılış haftası atlanır: hedefler açılıştan sonraki ilk Pazartesi başlar (o hafta bugünkü görevler sürer)
      perform private.ult_sponsor_hazirla(u.team_id,h);
      if exists(select 1 from private.ult_sponsor_hafta x where x.team_id=u.team_id and x.hafta=h-7) then
        for p in select s.player_id from private.ult_state s where s.team_id=u.team_id loop
          perform private.ult_sponsor_odul(u.team_id,p,h-7);
        end loop;
      end if;
    exception when others then raise warning 'ult_sponsor_hepsi %: %', u.team_id, sqlerrm; end;
  end loop;
end $f$;

-- hedefler yalnız Ultimate+ açıldıktan sonra başlayan haftada kendiliğinden seçilir (yayın hafta ortasıysa sonraki Pazartesi)
create or replace function private.ult_sponsor_hazirla(t integer, h date) returns void
language plpgsql security definer set search_path to '' as
$f$
begin
  if exists(select 1 from private.ult_plus u where u.team_id=t and u.acik_at<=private.ult_hafta_bas(h)) then perform private.ult_sponsor_sec(t,h); end if;
end $f$;

-- =====================================================================
-- 8) Public işlevler (Ekranlar; sözleşme 4a)
-- =====================================================================
create or replace function private.ult_plus_kapi(out t integer, out pl uuid, out hata text)
language plpgsql stable security definer set search_path to '' as
$f$
begin
  t:=private.cur_team(); pl:=private.my_player();
  if auth.uid() is null or pl is null or not private.is_member() then hata:='auth'; return; end if;
  if not private.ult_plus_acik(t) then hata:='kapali'; end if;
end $f$;

-- 1. ult_ter
create or replace function public.ult_ter() returns jsonb
language plpgsql security definer set search_path to '' as
$f$
declare g record; h private.ult_ter_hesap; hf date:=private.ult_hafta(); say integer; ayr boolean; sp integer; lv integer;
begin
  select * into g from private.ult_plus_kapi();
  if g.hata is not null then return jsonb_build_object('ok',false,'error',g.hata); end if;
  h:=private.ult_ter_esitle(g.t,g.pl);
  select coalesce(sum(x.n),0) into say from private.ult_ter x where x.team_id=g.t and x.player_id=g.pl and x.tavan and x.hafta=hf;
  ayr:=not exists(select 1 from private.ult_ter x where x.team_id=g.t and x.player_id=g.pl and x.tur='gm' and x.hafta=hf) and private.ult_gercek_hafta(g.t,g.pl,hf);
  -- Seviye Yolu (app.js ultSy): seviye başı 150 puan, en çok 20
  sp:=private.ult_ter_sezon_top(g.t,g.pl,h.sezon); lv:=least(20,sp/150);
  return jsonb_build_object('ok',true,'bak',h.bak,'ayrilan',private.ult_ter_ayrilan(g.t,g.pl),'harcanabilir',greatest(0,h.bak-private.ult_ter_ayrilan(g.t,g.pl)),
    'hafta',hf,
    'tavan',jsonb_build_object('sinir',400,'sayilan',say,'kalan',greatest(0,400-say-case when ayr then 150 else 0 end),'gercek_mac_ayrildi',ayr),
    'acilis',h.acilis||jsonb_build_object('at',h.acilis_at),
    'sezon',jsonb_build_object('no',h.sezon::text,'bitis_uyarisi',null),
    'seviye',jsonb_build_object('puan',sp,'seviye',lv,'esik',150,'bu_seviyede',case when lv>=20 then null else sp-lv*150 end,
      'sonraki',case when lv>=20 then null else (lv+1)*150 end,'tamam',lv>=20),
    'son',coalesce((select jsonb_agg(jsonb_build_object('n',x.n,'tur',x.tur,'ad',x.ad,'at',x.at,'tavan',x.tavan,'istenen',x.istenen) order by x.id desc)
                    from (select * from private.ult_ter y where y.team_id=g.t and y.player_id=g.pl order by y.id desc limit 30) x),'[]'::jsonb));
end $f$;

-- 2. ult_tesis_oku
create or replace function public.ult_tesis_oku(p_pid uuid default null) returns jsonb
language plpgsql security definer set search_path to '' as
$f$
declare g record; pid uuid; h private.ult_ter_hesap; s private.ult_tesis; an integer; fs record; fa record; hak integer;
begin
  select * into g from private.ult_plus_kapi();
  if g.hata is not null then return jsonb_build_object('ok',false,'error',g.hata); end if;
  pid:=coalesce(p_pid,g.pl);
  if not exists(select 1 from public.players p where p.id=pid and p.team_id=g.t) then return jsonb_build_object('ok',false,'error','player'); end if;
  select * into s from private.ult_tesis x where x.team_id=g.t and x.player_id=pid and x.tesis='stadyum';
  an:=private.ult_tesis_sev(g.t,pid,'antrenman');
  if pid<>g.pl then
    return jsonb_build_object('ok',true,'pid',pid,'kendi',false,
      'stadyum',jsonb_build_object('seviye',coalesce(s.seviye,1),'ad',s.ad),'antrenman',jsonb_build_object('seviye',an));
  end if;
  h:=private.ult_ter_esitle(g.t,g.pl);
  select * into fs from private.ult_tesis_fiyat(g.t,g.pl,'stadyum');
  select * into fa from private.ult_tesis_fiyat(g.t,g.pl,'antrenman');
  select count(*) into hak from private.ult_ter x where x.team_id=g.t and x.player_id=g.pl and x.tur='tesis' and x.sezon=h.sezon;
  return jsonb_build_object('ok',true,'pid',pid,'kendi',true,
    'stadyum',jsonb_build_object('seviye',coalesce(s.seviye,1),'ad',s.ad,'ad_silindi',coalesce(s.ad_silindi,false),'gelir',(array[0,20,30,40,50])[coalesce(s.seviye,1)]),
    'antrenman',jsonb_build_object('seviye',an,'yol_degisim',an>=3),
    'sezon_hakki',jsonb_build_object('kullanilan',hak,'sinir',2,'kalan',greatest(0,2-hak)),
    'destek',jsonb_build_object('var',fs.destek,'benim',fs.benim,'ortanca',fs.ortanca),
    'sonraki',jsonb_build_object(
       'stadyum',case when fs.seviye is null then null else jsonb_build_object('seviye',fs.seviye,'fiyat',fs.fiyat,'tam_fiyat',fs.tam_fiyat) end,
       'antrenman',case when fa.seviye is null then null else jsonb_build_object('seviye',fa.seviye,'fiyat',fa.fiyat,'tam_fiyat',fa.tam_fiyat) end),
    'bak',h.bak,'harcanabilir',greatest(0,h.bak-private.ult_ter_ayrilan(g.t,g.pl)));
end $f$;

-- 6. ult_tesis_yukselt
create or replace function public.ult_tesis_yukselt(p_tesis text, p_fiyat integer) returns jsonb
language plpgsql security definer set search_path to '' as
$f$
declare g record; h private.ult_ter_hesap; f record; hak integer; har integer;
begin
  select * into g from private.ult_plus_kapi();
  if g.hata is not null then return jsonb_build_object('ok',false,'error',g.hata); end if;
  if p_tesis is null or p_tesis not in ('stadyum','antrenman') or p_fiyat is null then return jsonb_build_object('ok',false,'error','bad'); end if;
  h:=private.ult_ter_esitle(g.t,g.pl);   -- defter kilitli: aynı anda iki yükseltme olmaz
  select * into f from private.ult_tesis_fiyat(g.t,g.pl,p_tesis);
  if f.seviye is null then return jsonb_build_object('ok',false,'error','son'); end if;
  select count(*) into hak from private.ult_ter x where x.team_id=g.t and x.player_id=g.pl and x.tur='tesis' and x.sezon=h.sezon;
  if hak>=2 then return jsonb_build_object('ok',false,'error','hak'); end if;
  if p_fiyat<>f.fiyat then return jsonb_build_object('ok',false,'error','fiyat','fiyat',f.fiyat); end if;
  har:=h.bak-private.ult_ter_ayrilan(g.t,g.pl);
  if har<f.fiyat then return jsonb_build_object('ok',false,'error','ter','eksik',f.fiyat-har); end if;
  perform private.ult_ter_yaz(g.t,g.pl,'tesis|'||p_tesis||'|'||f.seviye,'tesis',
    case when p_tesis='stadyum' then 'Stadyum ' else 'Antrenman sahası ' end||f.seviye||'. seviye'||case when f.destek then ' · Kampüs desteği' else '' end,-f.fiyat,false);
  insert into private.ult_tesis(team_id,player_id,tesis,seviye) values(g.t,g.pl,p_tesis,f.seviye)
    on conflict(team_id,player_id,tesis) do update set seviye=excluded.seviye, updated_at=now();
  select * into h from private.ult_ter_hesap x where x.team_id=g.t and x.player_id=g.pl;
  return jsonb_build_object('ok',true,'tesis',p_tesis,'seviye',f.seviye,'odenen',f.fiyat,'bak',h.bak,
    'sezon_hakki',jsonb_build_object('kullanilan',hak+1,'sinir',2,'kalan',1-hak));
end $f$;

-- 7. ult_stadyum_ad
create or replace function public.ult_stadyum_ad(p_ad text, p_pid uuid default null) returns jsonb
language plpgsql security definer set search_path to '' as
$f$
declare g record; a text:=btrim(p_ad); s private.ult_tesis;
begin
  select * into g from private.ult_plus_kapi();
  if g.hata is not null then return jsonb_build_object('ok',false,'error',g.hata); end if;
  if p_pid is not null and p_pid<>g.pl then
    if not private.is_admin() then return jsonb_build_object('ok',false,'error','yonetici'); end if;
    if p_ad is not null then return jsonb_build_object('ok',false,'error','bad'); end if;
    if not exists(select 1 from public.players p where p.id=p_pid and p.team_id=g.t) then return jsonb_build_object('ok',false,'error','player'); end if;
    insert into private.ult_tesis(team_id,player_id,tesis,ad,ad_silindi) values(g.t,p_pid,'stadyum',null,true)
      on conflict(team_id,player_id,tesis) do update set ad=null, ad_silindi=true, updated_at=now();
    return jsonb_build_object('ok',true,'ad',null,'ad_silindi',true);
  end if;
  if a is null or char_length(a)<1 or char_length(a)>20 or a ~ '[[:cntrl:]]' then return jsonb_build_object('ok',false,'error','bad'); end if;
  if private.ult_tesis_sev(g.t,g.pl,'stadyum')<2 then return jsonb_build_object('ok',false,'error','seviye'); end if;
  update private.ult_tesis x set ad=a, ad_silindi=false, updated_at=now() where x.team_id=g.t and x.player_id=g.pl and x.tesis='stadyum' returning * into s;
  return jsonb_build_object('ok',true,'ad',s.ad,'ad_silindi',false);
end $f$;

-- 8. ult_ter_paket
create or replace function public.ult_ter_paket(p_tur text) returns jsonb
language plpgsql security definer set search_path to '' as
$f$
declare g record; h private.ult_ter_hesap; f integer; hf date:=private.ult_hafta(); w integer; k text; har integer;
begin
  select * into g from private.ult_plus_kapi();
  if g.hata is not null then return jsonb_build_object('ok',false,'error',g.hata); end if;
  f:=case p_tur when 'paket' then 400 when 'buyuk' then 900 end;
  if f is null then return jsonb_build_object('ok',false,'error','bad'); end if;
  h:=private.ult_ter_esitle(g.t,g.pl);
  select count(*) into w from private.ult_ter x where x.team_id=g.t and x.player_id=g.pl and x.tur='paket' and x.hafta=hf;
  if w>=2 then return jsonb_build_object('ok',false,'error','hafta'); end if;
  har:=h.bak-private.ult_ter_ayrilan(g.t,g.pl);
  if har<f then return jsonb_build_object('ok',false,'error','ter','eksik',f-har); end if;
  k:='pk|'||hf||'|'||(w+1);
  perform private.ult_ter_yaz(g.t,g.pl,k,'paket',case when p_tur='buyuk' then 'Büyük Paket' else 'Paket' end,-f,false);
  select * into h from private.ult_ter_hesap x where x.team_id=g.t and x.player_id=g.pl;
  return jsonb_build_object('ok',true,'tur',p_tur,'odenen',f,'bak',h.bak,'bu_hafta',w+1,'sinir',2,'k',k);
end $f$;

-- 9. ult_ter_sat: kart kimliği "tür-oyuncu-maç-sıra"; fiyat sunucuda bugünkü formülle, yarısı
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
  ter:=round(round((100+greatest(0,p_r-65)*15)*(case kt when 'temel' then 1 when 'yildiz' then 3 else 1.5 end)/5.0)*5/2.0)::int;
  perform private.ult_ter_yaz(g.t,g.pl,'sat|'||p_kart,'satis','Kart satışı',ter,false);
  select * into h from private.ult_ter_hesap x where x.team_id=g.t and x.player_id=g.pl;
  return jsonb_build_object('ok',true,'kart',p_kart,'ter',ter,'bak',h.bak);
end $f$;

-- 10. ult_ter_beyan
create or replace function public.ult_ter_beyan(p_tur text, p_k text) returns jsonb
language plpgsql security definer set search_path to '' as
$f$
declare g record; h private.ult_ter_hesap; n integer; kk text; ad text;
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
    if p_tur='rv' and not exists(select 1 from private.ult_ozel o where o.team_id=g.t and o.k='rv|'||p_k) then return jsonb_build_object('ok',false,'error','mac'); end if;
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

-- 3. ult_sponsor_say
create or replace function public.ult_sponsor_say() returns jsonb
language plpgsql security definer set search_path to '' as
$f$
declare g record; hf date:=private.ult_hafta(); r jsonb;
begin
  select * into g from private.ult_plus_kapi();
  if g.hata is not null then return jsonb_build_object('ok',false,'error',g.hata); end if;
  perform private.ult_ter_esitle(g.t,g.pl);
  perform private.ult_sponsor_hazirla(g.t,hf);
  r:=private.ult_sponsor_odul(g.t,g.pl,hf);
  return jsonb_build_object('ok',true,'hafta',hf,'yeni_hedef_at',private.ult_hafta_bas(hf+7))||(r-'tutan');
end $f$;

-- 5. ult_ilk_adim (Mantık 0a: plan ve canlı yönet, 40'ar Ter, bir kez, tavana sayılır)
create or replace function public.ult_ilk_adim() returns jsonb
language plpgsql security definer set search_path to '' as
$f$
declare g record; d jsonb; pn integer:=0; cn integer:=0; pt boolean; ct boolean; pa timestamptz; ca timestamptz;
begin
  select * into g from private.ult_plus_kapi();
  if g.hata is not null then return jsonb_build_object('ok',false,'error',g.hata); end if;
  perform private.ult_ter_esitle(g.t,g.pl);
  select s.data into d from private.ult_state s where s.team_id=g.t and s.player_id=g.pl;
  pt:=exists(select 1 from private.ult_ter x where x.team_id=g.t and x.player_id=g.pl and x.k='ilk|plan')
      or coalesce(jsonb_typeof(d->'pl')='object' and d->'pl'<>'{}'::jsonb and jsonb_typeof(d->'yd')='array' and jsonb_array_length(d->'yd')>0,false);
  ct:=exists(select 1 from private.ult_ter x where x.team_id=g.t and x.player_id=g.pl and x.k='ilk|canli')
      or private.ult_canli_karar(g.t,g.pl,'-infinity'::timestamptz,'infinity'::timestamptz);
  if pt then pn:=private.ult_ter_yaz(g.t,g.pl,'ilk|plan','ilk','İlk adım · maç planı ve yedek',40,true); end if;
  if ct then cn:=private.ult_ter_yaz(g.t,g.pl,'ilk|canli','ilk','İlk adım · bir maçı canlı yönettin',40,true); end if;
  select x.at into pa from private.ult_ter x where x.team_id=g.t and x.player_id=g.pl and x.k='ilk|plan';
  select x.at into ca from private.ult_ter x where x.team_id=g.t and x.player_id=g.pl and x.k='ilk|canli';
  return jsonb_build_object('ok',true,
    'plan',jsonb_build_object('tamam',pt,'ter',40,'ter_yazilan',pn,'at',pa),
    'canli',jsonb_build_object('tamam',ct,'ter',40,'ter_yazilan',cn,'at',ca));
end $f$;

-- 4. ult_kampus_durum (7 binanın durum satırı, tek okuma; yazmaz, yalnız haftanın sponsor hedeflerini hazırlayabilir)
create or replace function public.ult_kampus_durum() returns jsonb
language plpgsql security definer set search_path to '' as
$f$
declare g record; c private.ult_cfg; lg private.ult_lig; kp private.ult_kupa; z record; kc record; w integer; t0 timestamptz; ws timestamptz;
  lig jsonb; kup jsonb; dr private.ult_draft; hf date:=private.ult_hafta(); ac timestamptz; kap timestamptz; a private.ult_art; sp jsonb; r integer; s integer;
begin
  select * into g from private.ult_plus_kapi();
  if g.hata is not null then return jsonb_build_object('ok',false,'error',g.hata); end if;
  -- lig: bu haftanın lig akşamı (eşleşme istemcideki fikstürde; rakibin stadyumu ult_tesis_oku(p_pid) ile)
  select * into c from private.ult_cfg x where x.team_id=g.t;
  select * into lg from private.ult_lig x where x.team_id=g.t order by x.season desc limit 1;
  if c.lig_d is not null and c.lig_since is not null and lg.season is not null and g.pl=any(lg.players) then
    w:=private.ult_wk()-lg.start_wk; ws:=to_timestamp(((lg.start_wk+w)*7-3)*86400.0);
    for r in 0..coalesce((select q.nr from private.ult_lig_tur(lg,0) q),0)-1 loop
      select * into z from private.ult_lig_tur(lg,r);
      continue when z.wk is distinct from w or ws<c.lig_since or (z.yari=1 and c.lig_d2 is null);
      t0:=ws+make_interval(days=>(case when z.yari=1 then c.lig_d2 else c.lig_d end)::int,mins=>c.lig_m::int-180);
      lig:=jsonb_build_object('t0',t0,'rakip',null,'ev',null,'rakip_stadyum',null);
    end loop;
  end if;
  -- kupa: son kupada oyuncunun sıradaki maçı
  select * into kp from private.ult_kupa x where x.team_id=g.t order by x.start_at desc limit 1;
  if kp.id is not null and g.pl=any(kp.players) then
    kup:=jsonb_build_object('bitti',true);
    <<tur>> for r in 1..4 loop
      for s in 0..(16>>r)-1 loop
        select * into kc from private.ult_kp_cift(g.t,kp.id,kp.players,r,s);
        continue when not coalesce(kc.ok,false) or g.pl not in (kc.a,kc.b) or kc.a is null or kc.b is null;
        continue when exists(select 1 from private.ult_events e where e.team_id=g.t and e.kind='kp' and e.k='kp|'||kp.id||'|'||r||'|'||s);
        select * into z from private.ult_cm_t0(g.t,'kp','kp|'||kp.id||'|'||r||'|'||s);
        kup:=jsonb_build_object('tur',r,'t0',z.t0,'rakip',case when kc.a=g.pl then kc.b else kc.a end,'bitti',false);
        exit tur;
      end loop;
    end loop;
  end if;
  select * into dr from private.ult_draft x where x.team_id=g.t and x.player_id=g.pl and x.wk=private.ult_dr_wk();
  -- açık artırma: Çarşamba 12.00 – Perşembe 12.00 (İstanbul)
  select * into a from private.ult_art x where x.team_id=g.t and x.wk=hf::text;
  ac:=coalesce(a.ac,private.ult_hafta_bas(hf)+interval '2 days 12 hours'); kap:=coalesce(a.kap,ac+interval '24 hours');
  perform private.ult_sponsor_hazirla(g.t,hf);
  sp:=private.ult_sponsor_hesap(g.t,g.pl,hf);
  return jsonb_build_object('ok',true,'now',now(),
    'stadyum',jsonb_build_object('lig',lig,'bu_hafta_lig',lig is not null),
    'fikstur',jsonb_build_object('kupa',kup,'draft',jsonb_build_object('oynanan',coalesce(jsonb_array_length(dr.ms),0),'kalan',4-coalesce(jsonb_array_length(dr.ms),0))),
    'antrenman',jsonb_build_object('seviye',private.ult_tesis_sev(g.t,g.pl,'antrenman')),
    'meydan',jsonb_build_object('bekleyen_davet',(select count(*) from private.ult_davet d where d.team_id=g.t and d.b=g.pl and d.accepted_at is null and d.red_at is null and d.created_at>now()-interval '24 hours')),
    'pazar',jsonb_build_object('artirma',jsonb_build_object('ac',ac,'kap',kap,'durum',case when now()<ac then 'bekliyor' when now()<kap then 'suruyor' else 'bitti' end)),
    'sponsor',jsonb_build_object('tutan',(sp->>'tutan')::int,'hedef',3,'ilk3_oynanan',jsonb_array_length(sp->'ilk3'),'hazir',(sp->>'hazir')::boolean),
    'muze',null);
end $f$;

-- =====================================================================
-- 9) Açık artırma: Ultimate+ açıksa teklif verenin bakiyesi defterden (harcanabilir = bakiye − başka açık artırmada ayrılan)
-- =====================================================================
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
      if ub is not null then perform private.push_send(ub,'Teklifin geçildi',nm||' '||p_n||' Ter verdi · Ter''in sende kaldı',private.team_url(t,'#mac/ultimate'),'ult-art-'||p_wk); end if;
    exception when others then null; end;
  end if;
  return jsonb_build_object('ok',true,'art',private.ult_art_j(a));
end $function$
;

-- =====================================================================
-- 10) Yetkiler: public işlevler yalnız üyelere (authenticated) ve sunucuya; private yardımcılar kimseye açık değil
-- =====================================================================
do $g$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace
           where n.nspname='public' and p.proname in ('ult_ter','ult_tesis_oku','ult_tesis_yukselt','ult_stadyum_ad','ult_ter_paket','ult_ter_sat','ult_ter_beyan','ult_sponsor_say','ult_ilk_adim','ult_kampus_durum') loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated, service_role', f);
  end loop;
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace
           where n.nspname='private' and p.proname in ('ult_hafta','ult_hafta_bas','ult_plus_acik','ult_sezon','ult_gercek_hafta','ult_ter_ac','ult_ter_yaz','ult_ter_ayrilan',
             'ult_ter_esitle','ult_tesis_sev','ult_tesis_fiyat','ult_stadyum_gelir','ult_ev_kazanan','ult_plus_ev','ult_plus_draft','ult_plus_onur','ult_plus_ozel',
             'ult_canli_karar','ult_sponsor_tanim','ult_ter_sezon_top','ult_dst_karar','ult_sezon_ust','ult_sponsor_sec','ult_sponsor_maclar','ult_sponsor_hesap','ult_sponsor_odul','ult_sponsor_hepsi','ult_sponsor_hazirla','ult_plus_kapi') loop
    execute format('revoke all on function %s from public', f);
  end loop;
end $g$;

-- =====================================================================
-- 11) Zamanlanmış iş: Pazartesi 00.00 İstanbul = Pazar 21.00 UTC (pg_cron yoksa atlanır)
-- =====================================================================
do $cron$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('yelek-ult-sponsor', '0 21 * * 0', 'select private.ult_sponsor_hepsi()');
  end if;
end $cron$;
