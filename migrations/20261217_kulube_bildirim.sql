-- Kulübe · 7. adım (takvimde 11 – 12 Aralık), 1. kısım: telefon bildirimleri, bildirim kapısı, açılış duyurusu. Canlıya uygulanmadı.
-- Kurallar: bildirimler-kararlar.md ("Telefona düşen olaylar", "Gizli test dönemi", "Açılış").
-- - Her bildirim önce kulube.bildirim kaydına yazılır; dakikalık iş (kulube.bildirim_tik) vakti gelenleri tek kapıdan geçirir:
--   bot ya da kullanıcısız kulüp → düşer; test bayrağı açıkken izin listesinde olmayan → düşer ("kapi", kb_test_durum.dusen);
--   ayar başlığı kapalı → düşer; sessiz saat (23.00 – 08.00, gerçek saat) → düşer (gelen kutusunda kalır; "Sezon açıldı" ertesi gün 12.00'ye kayar);
--   günde 3 planlı (hızlı modda oyun günü) ve haftada 10 (oyun haftası) sınırı. Aynı anda vakti gelen bildirimler kişi başına tek bildirimde birleşir
--   (sınıra sayılmayan öne yazılır). Gönderim Yelek'in private.push_send'i ile; ikimiz-push'a dokunulmaz.
-- - Olaylar: maça 15 dk, maç başladı, maç bitti, teklifin geçildi, açık artırmayı kazandın, haftalık özet, sezon töreni, sezon açıldı,
--   kupa / İkinci kupa şampiyonu. Metinler gönderim anında yazılır (sonuç ve sıralama o an kesin).
-- - Açılış duyurusu: kulube.duyuru kaydındaki anda (28 Aralık 12.00), yalnız bayrak kapalıyken, Yelek'in bütün onaylı üyelerine bir kez.
-- - Ekranlar: kb_ben.bildirim'e bugün gönderilen, günlük sınır, sessiz saat; kb_bildirim_turleri (gelen kutusu türleri, hangisi telefona gider);
--   kb_bildirim_acildi (bildirime dokunuldu; "başladı" kuralı için).

-- ---------- kayıtlar ----------
create table if not exists kulube.bildirim (
  id bigserial primary key,
  team_id integer not null,
  kulup_id bigint references kulube.kulup(id) on delete cascade,
  tur text not null,
  anahtar text not null unique,
  veri jsonb not null default '{}',
  sinira boolean not null,
  dogus timestamptz not null,
  gonder_an timestamptz not null,
  durum text not null default 'bekliyor' check (durum in ('bekliyor', 'gonderildi', 'birlesti', 'dustu')),
  neden text,
  user_id uuid,
  baslik text,
  metin text,
  gonderim timestamptz,
  birlesik bigint,
  acildi timestamptz,
  oyun_gunu date,
  oyun_hafta date
);
create index if not exists bildirim_bekleyen on kulube.bildirim (gonder_an) where durum = 'bekliyor';
create index if not exists bildirim_kisi on kulube.bildirim (user_id, gonderim) where durum = 'gonderildi';
alter table kulube.bildirim enable row level security;
revoke all on kulube.bildirim from public, anon, authenticated;

-- açılış duyurusu (tek kayıt; açılış silmesinde silinmez)
create table if not exists kulube.duyuru (
  id integer primary key default 1 check (id = 1),
  zaman timestamptz not null,
  gonderim timestamptz,
  kisi integer
);
insert into kulube.duyuru (id, zaman) values (1, '2026-12-28 12:00+03') on conflict (id) do nothing;
alter table kulube.duyuru enable row level security;
revoke all on kulube.duyuru from public, anon, authenticated;

-- ---------- Türkçe yardımcılar ----------
-- adın son ünlüsü (rakamla bitiyorsa okunuşu) ve ünlüyle bitip bitmediği
create or replace function kulube.son_ses(p text) returns record language plpgsql immutable set search_path to '' as $f$
declare s text := lower(replace(replace(btrim(coalesce(p, '')), 'I', 'ı'), 'İ', 'i')); c text; i integer; u text; sonu text; r record;
        rakam text[] := array['ı','i','i','ü','ü','i','ı','i','i','u'];   -- 0 sıfır, 1 bir, 2 iki, 3 üç, 4 dört (ö→ü sınıfı), 5 beş, 6 altı, 7 yedi, 8 sekiz, 9 dokuz
        rakam_unlu text[] := array['f','f','t','f','f','f','t','t','f','f'];
        rakam_son text[] := array['r','r','i','ç','t','ş','ı','i','z','z'];
begin
  s := regexp_replace(s, '[^[:alnum:]çğıöşü]+$', '');
  if s = '' then select 'e'::text, false, 'e'::text into r; return r; end if;
  c := right(s, 1);
  if c ~ '[0-9]' then
    u := rakam[c::int + 1]; sonu := rakam_son[c::int + 1];
    select u, rakam_unlu[c::int + 1] = 't', sonu into r; return r;
  end if;
  for i in reverse char_length(s) .. 1 loop
    if substr(s, i, 1) ~ '[aeıioöuü]' then u := substr(s, i, 1); exit; end if;
  end loop;
  select coalesce(u, 'e'), c ~ '[aeıioöuü]', c into r;
  return r;
end $f$;
-- ek: 'in' (ilgi: Kartallar'ın, Ali'nin), 'e' (yönelme: Kartallar'a, Ali'ye), 'de' (bulunma: Kartallar'da, Demirspor'da, 4 Ocak'ta)
create or replace function kulube.ek(p_ad text, p_ek text) returns text language plpgsql immutable set search_path to '' as $f$
declare u text; unlu boolean; son text; ince boolean; dort text; iki text; sert boolean;
begin
  select x.u, x.unlu, x.son into u, unlu, son from kulube.son_ses(p_ad) as x(u text, unlu boolean, son text);
  ince := u in ('e', 'i', 'ö', 'ü');
  dort := case u when 'a' then 'ı' when 'ı' then 'ı' when 'o' then 'u' when 'u' then 'u' when 'e' then 'i' when 'i' then 'i' when 'ö' then 'ü' else 'ü' end;
  iki := case when ince then 'e' else 'a' end;
  sert := son in ('f', 's', 't', 'k', 'ç', 'ş', 'h', 'p');
  return p_ad || '''' || case p_ek
    when 'in' then case when unlu then 'n' else '' end || dort || 'n'
    when 'e' then case when unlu then 'y' else '' end || iki
    when 'de' then case when sert then 't' else 'd' end || iki
    else '' end;
end $f$;
-- tarih: "8 Mart Pazartesi"
create or replace function kulube.tarih_tr(p date) returns text language sql immutable set search_path to '' as $f$
  select extract(day from p)::int || ' ' ||
         (array['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'])[extract(month from p)::int] || ' ' ||
         (array['Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi','Pazar'])[extract(isodow from p)::int]
$f$;
create or replace function kulube.gun_ay(p date) returns text language sql immutable set search_path to '' as $f$
  select extract(day from p)::int || ' ' ||
         (array['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'])[extract(month from p)::int]
$f$;

-- ---------- olaylar ----------
-- ayar başlığı ve sınır
create or replace function kulube.bildirim_ayari(p_tur text) returns text language sql immutable set search_path to '' as $f$
  select case when p_tur in ('mac15', 'mac_basladi', 'mac_bitti') then 'maclarim'
              when p_tur in ('teklif_gecildi', 'artirma_kazandin') then 'transfer'
              when p_tur = 'haftalik_ozet' then 'haftalik_ozet'
              when p_tur in ('sezon_acildi', 'sezon_toren') then 'buyuk_sezon'
              when p_tur in ('kupa_sampiyon', 'ikinci_kupa_sampiyon') then 'buyuk_hepsi' end
$f$;
create or replace function kulube.bildirim_sinira(p_tur text) returns boolean language sql immutable set search_path to '' as $f$
  select p_tur in ('mac_bitti', 'artirma_kazandin', 'haftalik_ozet', 'sezon_acildi', 'sezon_toren', 'kupa_sampiyon', 'ikinci_kupa_sampiyon')
$f$;

-- bildirim kaydı (gönderim dakikalık işte). Aynı anahtarla ikinci kayıt yazılmaz. Sistem kulübüne yazılmaz.
create or replace function kulube.bildir(p_kulup bigint, p_tur text, p_anahtar text, p_veri jsonb default '{}', p_an timestamptz default null) returns bigint
language plpgsql security definer set search_path to '' as $f$
declare k kulube.kulup; yeni bigint;
begin
  select * into k from kulube.kulup where id = p_kulup;
  if k.id is null or k.sistem then return null; end if;
  insert into kulube.bildirim (team_id, kulup_id, tur, anahtar, veri, sinira, dogus, gonder_an)
    values (k.team_id, k.id, p_tur, p_anahtar, coalesce(p_veri, '{}'), kulube.bildirim_sinira(p_tur), kulube.simdi(), coalesce(p_an, kulube.simdi()))
    on conflict (anahtar) do nothing returning id into yeni;
  return yeni;
end $f$;

-- maç bitti: lig ve kupa maçı bitince iki tarafa (metin gönderimde)
create or replace function kulube.mac_bitti_tg() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  perform kulube.bildir(new.ev, 'mac_bitti', 'bitti:' || new.id || ':' || new.ev, jsonb_build_object('mac', new.id, 'taraf', 0));
  perform kulube.bildir(new.dep, 'mac_bitti', 'bitti:' || new.id || ':' || new.dep, jsonb_build_object('mac', new.id, 'taraf', 1));
  return null;
end $f$;
drop trigger if exists mac_bitti_bildirim on kulube.mac;
create trigger mac_bitti_bildirim after update of durum on kulube.mac for each row
  when (old.durum is distinct from 'bitti' and new.durum = 'bitti' and new.tur in ('lig', 'kupa')) execute function kulube.mac_bitti_tg();

-- açık artırma: teklifi geçilen (aynı artırma için 30 dk'da en çok 1), kazanan
create or replace function kulube.artirma_tg() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  if old.lider is not null and new.lider is distinct from old.lider and new.durum = 'acik'
     and not exists (select 1 from kulube.bildirim b where b.kulup_id = old.lider and b.tur = 'teklif_gecildi' and (b.veri->>'artirma')::bigint = new.id
                       and b.dogus > kulube.simdi() - interval '30 minutes') then
    perform kulube.bildir(old.lider, 'teklif_gecildi', 'teklif:' || new.id || ':' || old.lider || ':' || extract(epoch from kulube.simdi())::bigint,
                          jsonb_build_object('artirma', new.id));
  end if;
  if old.durum = 'acik' and new.durum = 'kapandi' and new.kazanan is not null then
    perform kulube.bildir(new.kazanan, 'artirma_kazandin', 'kazandin:' || new.id, jsonb_build_object('artirma', new.id));
  end if;
  return null;
end $f$;
drop trigger if exists artirma_bildirim on kulube.artirma;
create trigger artirma_bildirim after update on kulube.artirma for each row execute function kulube.artirma_tg();

-- gelen kutusu: türü olmayan eski kayıtlara tür; haftalık özet (8. haftada tören de) telefona
create or replace function kulube.gelen_tur_tg() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  if new.veri is null or new.veri->>'tur' is null then
    new.veri := coalesce(new.veri, '{}'::jsonb) || jsonb_build_object('tur', case
      when new.metin ~ ' (şampiyonu|ikincisi|üçüncüsü) oldun$' then 'kupa_odul'
      when new.metin ~ '^Ligi [0-9]+\. bitirdin' then 'lig_odul'
      when new.metin ~ 'Sponsor hedefi tamam' then 'sponsor'
      when new.metin ~ '^Sahadan kart seçilmedi' then 'sahadan_kart_otomatik'
      when coalesce(new.anahtar, '') ~ '^deger:' then 'deger'
      when new.tur = 'is' then 'is'
      else 'bilgi' end);
  end if;
  return new;
end $f$;
drop trigger if exists gelen_tur on kulube.gelen_kayit;
create trigger gelen_tur before insert on kulube.gelen_kayit for each row execute function kulube.gelen_tur_tg();

create or replace function kulube.ozet_tg() returns trigger language plpgsql security definer set search_path to '' as $f$
declare s kulube.sezon; t integer;
begin
  select team_id into t from kulube.kulup where id = new.kulup_id;
  s := kulube.aktif_sezon(t);
  perform kulube.bildir(new.kulup_id, 'haftalik_ozet', 'ozet:' || new.id, new.veri || jsonb_build_object('gelen', new.id));
  if s.id is not null and s.hafta = 8 then
    perform kulube.bildir(new.kulup_id, 'sezon_toren', 'toren:' || s.id || ':' || new.kulup_id, jsonb_build_object('sezon', s.id, 'sira', new.veri->'sira'));
  end if;
  return null;
end $f$;
drop trigger if exists ozet_bildirim on kulube.gelen_kayit;
create trigger ozet_bildirim after insert on kulube.gelen_kayit for each row when (new.veri->>'tur' = 'haftalik_ozet') execute function kulube.ozet_tg();

-- kupa / İkinci kupa şampiyonu: final bitince sezondaki herkese ("Hepsi" seçenler gönderimde süzülür)
create or replace function kulube.kupa_sampiyon_tg() returns trigger language plpgsql security definer set search_path to '' as $f$
declare s kulube.sezon; k bigint; f kulube.fikstur;
begin
  select * into s from kulube.sezon x where x.team_id = (select team_id from kulube.kulup where id = new.kulup_id) and x.no = new.sezon_no;
  select * into f from kulube.fikstur x where x.sezon_id = s.id and x.tur = new.neden and x.asama = 'final';
  if f.id is null then return null; end if;
  for k in select sk.kulup_id from kulube.sezon_kulup sk join kulube.kulup kl on kl.id = sk.kulup_id where sk.sezon_id = s.id and not kl.sistem loop
    perform kulube.bildir(k, case when new.neden = 'kupa' then 'kupa_sampiyon' else 'ikinci_kupa_sampiyon' end, 'sampiyon:' || f.id || ':' || k,
                          jsonb_build_object('fikstur', f.id, 'mac', f.mac_id, 'kulup', new.kulup_id));
  end loop;
  return null;
end $f$;
drop trigger if exists kupa_sampiyon_bildirim on kulube.muze;
create trigger kupa_sampiyon_bildirim after insert on kulube.muze for each row when (new.neden in ('kupa', 'kupa2')) execute function kulube.kupa_sampiyon_tg();

-- sezon açıldı: kulübü olan herkese (sezon dolu yüzünden önceki sezonu bekleyene ek cümle). Bayrak kapalıyken 1. sezonda gitmez (açılış duyurusu).
create or replace function kulube.sezon_acildi_tg() returns trigger language plpgsql security definer set search_path to '' as $f$
declare k record; an timestamptz := kulube.simdi(); saat time := (kulube.simdi() at time zone 'Europe/Istanbul')::time;
begin
  if new.no = 1 and not kulube.test_acik() then return null; end if;
  if saat >= time '23:00' or saat < time '08:00' then   -- sessiz saatte açıldıysa ertesi (ya da aynı) gün 12.00
    an := ((kulube.simdi() at time zone 'Europe/Istanbul')::date + case when saat >= time '23:00' then 1 else 0 end + time '12:00') at time zone 'Europe/Istanbul';
  end if;
  for k in select x.id, exists (select 1 from kulube.sezon_dolu d join kulube.sezon s2 on s2.id = d.sezon_id
                                 where d.kulup_id = x.id and s2.team_id = new.team_id and s2.durum = 'bitti' and s2.no = new.no - 1) dolu
           from kulube.kulup x where x.team_id = new.team_id and not x.sistem loop
    perform kulube.bildir(k.id, 'sezon_acildi', 'sezon_acildi:' || new.id || ':' || k.id,
                          jsonb_build_object('sezon', new.id, 'no', new.no, 'baslangic', new.baslangic, 'dolu', k.dolu), an);
  end loop;
  return null;
end $f$;
drop trigger if exists sezon_acildi_bildirim on kulube.sezon;
create trigger sezon_acildi_bildirim after insert on kulube.sezon for each row when (new.durum = 'kurulum') execute function kulube.sezon_acildi_tg();

-- maça 15 dk ve maç başladı (dakikalık işte)
create or replace function kulube.mac_bildir() returns integer language plpgsql security definer set search_path to '' as $f$
declare m record; n integer := 0; su timestamptz := kulube.simdi();
begin
  for m in select x.id, x.ev, x.dep, x.zaman from kulube.mac x
           where x.tur in ('lig', 'kupa') and x.durum <> 'bitti' and x.zaman > su - interval '10 minutes' and x.zaman <= su + interval '15 minutes' loop
    if m.zaman - interval '15 minutes' <= su and m.zaman > su then
      if kulube.bildir(m.ev, 'mac15', 'mac15:' || m.id || ':' || m.ev, jsonb_build_object('mac', m.id, 'taraf', 0)) is not null then n := n + 1; end if;
      if kulube.bildir(m.dep, 'mac15', 'mac15:' || m.id || ':' || m.dep, jsonb_build_object('mac', m.id, 'taraf', 1)) is not null then n := n + 1; end if;
    end if;
    if m.zaman <= su then
      if kulube.bildir(m.ev, 'mac_basladi', 'basladi:' || m.id || ':' || m.ev, jsonb_build_object('mac', m.id, 'taraf', 0)) is not null then n := n + 1; end if;
      if kulube.bildir(m.dep, 'mac_basladi', 'basladi:' || m.id || ':' || m.dep, jsonb_build_object('mac', m.id, 'taraf', 1)) is not null then n := n + 1; end if;
    end if;
  end loop;
  return n;
end $f$;

-- metin (gönderim anında)
create or replace function kulube.bildirim_metin(b kulube.bildirim) returns text language plpgsql stable security definer set search_path to '' as $f$
declare m kulube.mac; t integer; rk text; a kulube.artirma; oy text; s kulube.sezon; sira integer; sk jsonb; ad text; od text; eksik boolean;
begin
  if b.veri ? 'mac' then
    select * into m from kulube.mac where id = (b.veri->>'mac')::bigint;
    t := coalesce((b.veri->>'taraf')::int, case when m.ev = b.kulup_id then 0 else 1 end);
    select x.ad into rk from kulube.kulup x where x.id = case t when 0 then m.dep else m.ev end;
  end if;
  if b.veri ? 'artirma' then
    select * into a from kulube.artirma where id = (b.veri->>'artirma')::bigint;
    select p.name into oy from public.players p where p.id = a.player_id;
  end if;
  case b.tur
    when 'mac15' then
      eksik := coalesce((select cardinality(d.sahada) < 7 from kulube.kadro d where d.kulup_id = b.kulup_id), true);
      return case when eksik then 'Hocam, 15 dk sonra maç var ama plan yok. Girmezsen son planla çıkarız.'
                  else 'Hocam, ' || kulube.ek(rk, 'in') || ' maçına 15 dk var. 3 müdahale hakkın hazır.' end;
    when 'mac_basladi' then return 'Hocam, ' || rk || ' maçı başladı.';
    when 'mac_bitti' then
      sk := m.sonuc->'skor';
      sira := case when m.tur = 'lig' then (select x.sira from kulube.lig_sira(m.sezon_id) x where x.kulup = b.kulup_id) end;
      return 'Maç bitti: Biz ' || (sk->>t) || '-' || (sk->>(1 - t)) || ' ' || rk || '.' || coalesce(' Ligde ' || sira || '. sıradayız.', '');
    when 'teklif_gecildi' then
      return 'Hocam, ' || oy || ' için teklifin geçildi: şimdi ' || to_char(a.lider_miktar, 'FM999G999G999') || ' Ter. Bitişe ' ||
             greatest(1, ceil(extract(epoch from a.kapanis - kulube.simdi()) / 60))::int || ' dk var.';
    when 'artirma_kazandin' then
      return 'Hocam, ' || oy || ' artık bizde: ' || to_char(a.fiyat, 'FM999G999G999') || ' Ter. Kartı 2 hafta oynatabiliriz.';
    when 'haftalik_ozet' then
      return 'Haftanın özeti hazır: ' || coalesce('ligde ' || (b.veri->>'sira') || '. sıradayız, ', '') || '+' || coalesce(b.veri->>'ter', '0') || ' Ter, Meydan''da ' ||
             coalesce(b.veri->>'meydan', 'kademesiz') || '.';
    when 'sezon_toren' then
      sira := (b.veri->>'sira')::int;
      od := case sira when 1 then ', sonraki tesis yükseltmen ücretsiz' when 2 then ', sonraki tesis yükseltmen yarı fiyat' when 3 then ', sonraki tesis yükseltmen %25 indirimli' else '' end;
      return 'Hocam, sezon bitti: ' || case when sira is not null then 'ligi ' || sira || '. bitirdik' || od else 'tören başlıyor' end ||
             '. Ter ve kartlar Pazartesi sıfırlanır.';
    when 'sezon_acildi' then
      return 'Hocam, ' || (b.veri->>'no') || '. sezon ' || kulube.tarih_tr((b.veri->>'baslangic')::date) || ' başlıyor. Kura o gün çekilecek.' ||
             case when (b.veri->>'dolu')::boolean then ' Bu sefer yerimiz hazır.' else '' end;
    when 'kupa_sampiyon', 'ikinci_kupa_sampiyon' then
      select x.ad into ad from kulube.kulup x where x.id = (b.veri->>'kulup')::bigint;
      sk := m.sonuc->'skor';
      return case when b.tur = 'kupa_sampiyon' then 'Kupa ' else 'İkinci kupa ' end || kulube.ek(ad, 'in') || ': finalde ' ||
             greatest((sk->>0)::int, (sk->>1)::int) || '-' || least((sk->>0)::int, (sk->>1)::int) ||
             case when m.sonuc ? 'penalti' and m.sonuc->'penalti' is not null and jsonb_typeof(m.sonuc->'penalti') = 'array' then ' (penaltılar)' else '' end || '.';
    else return null;
  end case;
end $f$;

-- ---------- gönderim: tek kapı ----------
-- kullanıcı maçı izliyor mu / uygulamada mı (son 60 sn)
create or replace function kulube.uygulamada(p_kulup bigint, p_sn integer default 60) returns boolean language sql stable security definer set search_path to '' as $f$
  select coalesce((select k.son_gorulme > kulube.simdi() - make_interval(secs => p_sn) from kulube.kulup k where k.id = p_kulup), false)
$f$;
create or replace function kulube.mac_izledi(p_mac bigint, p_kulup bigint) returns boolean language sql stable security definer set search_path to '' as $f$
  select coalesce((select (m.burada->(case when m.ev = p_kulup then '0' else '1' end)->>'var')::boolean from kulube.mac m where m.id = p_mac), false)
$f$;

create or replace function kulube.bildirim_gonder() returns integer language plpgsql security definer set search_path to '' as $f$
declare b kulube.bildirim; k kulube.kulup; ayar jsonb; ay text; su timestamptz := kulube.simdi(); saat time := (kulube.simdi() at time zone 'Europe/Istanbul')::time;
        og date := kulube.oyun_gunu(); oh date := (kulube.hafta_bas() at time zone 'Europe/Istanbul')::date; nd text; u uuid; n integer := 0;
        kisi record; ana kulube.bildirim; govde text;
begin
  -- 1. her bekleyen bildirim kapıdan geçer
  for b in select * from kulube.bildirim where durum = 'bekliyor' and gonder_an <= su order by gonder_an, id for update skip locked loop
    select * into k from kulube.kulup where id = b.kulup_id;
    select m.user_id into u from private.members m where m.user_id = k.user_id and m.status = 'onayli' and m.team_id = k.team_id;
    ayar := coalesce(k.bildirim, '{}'::jsonb); ay := kulube.bildirim_ayari(b.tur);
    nd := case
      when k.bot or u is null then 'bot'
      when kulube.test_acik() and not exists (select 1 from kulube.test t where u = any(t.izin)) then 'kapi'
      when ay in ('maclarim', 'transfer', 'haftalik_ozet') and coalesce((ayar->>ay)::boolean, true) is false then 'ayar'
      when ay = 'buyuk_sezon' and coalesce(ayar->>'buyuk_manset', 'sezon') = 'kapali' then 'ayar'
      when ay = 'buyuk_hepsi' and coalesce(ayar->>'buyuk_manset', 'sezon') <> 'hepsi' then 'ayar'
      when b.tur <> 'sezon_acildi' and b.gonder_an < su - interval '20 minutes' then 'gecikti'
      end;
    if nd is null and (saat >= time '23:00' or saat < time '08:00') then
      if b.tur = 'sezon_acildi' then
        update kulube.bildirim set gonder_an = ((su at time zone 'Europe/Istanbul')::date + case when saat >= time '23:00' then 1 else 0 end + time '12:00')
                                                at time zone 'Europe/Istanbul' where id = b.id;
        continue;
      end if;
      nd := 'sessiz';
    end if;
    if nd is null then
      nd := case b.tur
        when 'mac15' then case when kulube.uygulamada(b.kulup_id) or kulube.mac_izledi((b.veri->>'mac')::bigint, b.kulup_id) then 'uygulamada' end
        when 'mac_basladi' then (
          select case when z.id is null or z.durum <> 'gonderildi' then 'onceki_yok'          -- 15 dk bildirimi gitmediyse
                      when z.acildi is null then 'acilmadi'                                    -- 15 dk bildirimini açmadıysa
                      when kulube.uygulamada(b.kulup_id) or kulube.mac_izledi((b.veri->>'mac')::bigint, b.kulup_id) then 'uygulamada' end
          from (select 1) d left join kulube.bildirim z on z.anahtar = 'mac15:' || (b.veri->>'mac') || ':' || b.kulup_id)
        when 'mac_bitti' then case when kulube.mac_izledi((b.veri->>'mac')::bigint, b.kulup_id) or kulube.uygulamada(b.kulup_id, 120) then 'izledi' end
        when 'kupa_sampiyon' then case when kulube.mac_izledi((b.veri->>'mac')::bigint, b.kulup_id) then 'izledi'
                                       when kulube.disarida(b.kulup_id) then 'sezon_disi' end
        when 'ikinci_kupa_sampiyon' then case when kulube.mac_izledi((b.veri->>'mac')::bigint, b.kulup_id) then 'izledi'
                                              when kulube.disarida(b.kulup_id) then 'sezon_disi' end
        else null end;
    end if;
    if nd is not null then
      update kulube.bildirim set durum = 'dustu', neden = nd, user_id = u, oyun_gunu = og, oyun_hafta = oh where id = b.id;
      continue;
    end if;
    -- sınırlar: planlı bildirim günde 3 (oyun günü), hepsi haftada 10 (oyun haftası)
    if b.sinira and (select count(*) from kulube.bildirim x where x.user_id = u and x.durum = 'gonderildi' and x.sinira and x.oyun_gunu = og) >= 3 then
      update kulube.bildirim set durum = 'dustu', neden = 'sinir', user_id = u, oyun_gunu = og, oyun_hafta = oh where id = b.id;
      continue;
    end if;
    if (select count(*) from kulube.bildirim x where x.user_id = u and x.durum = 'gonderildi' and x.oyun_hafta = oh) >= 10 then
      update kulube.bildirim set durum = 'dustu', neden = 'hafta_sinir', user_id = u, oyun_gunu = og, oyun_hafta = oh where id = b.id;
      continue;
    end if;
    update kulube.bildirim set user_id = u, durum = 'bekliyor', neden = 'hazir', metin = kulube.bildirim_metin(b), oyun_gunu = og, oyun_hafta = oh where id = b.id;
  end loop;
  -- 2. kişi başına birleştir ve gönder (sınıra sayılmayan öne)
  for kisi in select distinct x.user_id from kulube.bildirim x where x.durum = 'bekliyor' and x.neden = 'hazir' loop
    select * into ana from kulube.bildirim x where x.durum = 'bekliyor' and x.neden = 'hazir' and x.user_id = kisi.user_id order by x.sinira, x.id limit 1;
    select string_agg(x.metin, ' · ' order by x.sinira, x.id) into govde from kulube.bildirim x
      where x.durum = 'bekliyor' and x.neden = 'hazir' and x.user_id = kisi.user_id and x.metin is not null;
    update kulube.bildirim x set durum = 'birlesti', neden = null, birlesik = ana.id, gonderim = su
      where x.durum = 'bekliyor' and x.neden = 'hazir' and x.user_id = kisi.user_id and x.id <> ana.id;
    update kulube.bildirim x set durum = 'gonderildi', neden = null, gonderim = su, metin = coalesce(govde, x.metin), baslik = 'Kulübe',
      sinira = x.sinira or exists (select 1 from kulube.bildirim y where y.birlesik = ana.id and y.sinira)
      where x.id = ana.id;
    perform private.push_send(array[kisi.user_id], 'Kulübe', left(coalesce(govde, ''), 200), './kulube/?b=' || ana.id || kulube.bildirim_yol(ana), 'kulube-' || ana.tur || '-' || ana.id);
    n := n + 1;
  end loop;
  return n;
end $f$;

-- bildirime dokununca açılacak yer
create or replace function kulube.bildirim_yol(b kulube.bildirim) returns text language sql immutable set search_path to '' as $f$
  select case when b.tur in ('mac15', 'mac_basladi', 'mac_bitti') then '#/mac/' || (b.veri->>'mac')
              when b.tur in ('teklif_gecildi', 'artirma_kazandin') then '#/transfer'
              when b.tur in ('kupa_sampiyon', 'ikinci_kupa_sampiyon') then '#/fikstur'
              else '#/gelen' end
$f$;

-- açılış duyurusu: bayrak kapalıyken, kayıttaki anda (28 Aralık 12.00), sessiz saat dışında, Yelek'in bütün onaylı üyelerine bir kez (Yelek bildirimi)
create or replace function kulube.duyuru_gonder() returns integer language plpgsql security definer set search_path to '' as $f$
declare d kulube.duyuru; s kulube.sezon; u uuid[]; saat time := (kulube.simdi() at time zone 'Europe/Istanbul')::time;
begin
  select * into d from kulube.duyuru where id = 1 for update;
  if d.id is null or d.gonderim is not null or kulube.simdi() < d.zaman or kulube.test_acik() then return 0; end if;
  if saat >= time '23:00' or saat < time '08:00' then return 0; end if;
  select * into s from kulube.sezon x where x.durum = 'kurulum' order by x.id limit 1;   -- ilk sezon açılmadıysa açılınca gider
  if s.id is null then return 0; end if;
  select array_agg(m.user_id) into u from private.members m where m.status = 'onayli' and m.team_id = s.team_id and m.user_id is not null;
  perform private.push_send(u, 'Yeni: Kulübe',
    'Yeni: Kulübe. Kendi takımını kur, arkadaşlarınla yarış. ' || s.no || '. sezon ' || kulube.ek(kulube.gun_ay(s.baslangic), 'de') || ' başlıyor.',
    './kulube/', 'kulube-duyuru');
  update kulube.duyuru set gonderim = kulube.simdi(), kisi = coalesce(cardinality(u), 0) where id = 1;
  return coalesce(cardinality(u), 0);
end $f$;

-- dakikalık iş
create or replace function kulube.bildirim_tik() returns jsonb language plpgsql security definer set search_path to '' as $f$
declare a integer; g integer; d integer;
begin
  a := kulube.mac_bildir();
  g := kulube.bildirim_gonder();
  d := kulube.duyuru_gonder();
  return jsonb_build_object('yeni', a, 'gonderilen', g, 'duyuru', d);
exception when others then
  insert into kulube.is_hata (team_id, zaman, hata) values (null, kulube.simdi(), 'bildirim: ' || sqlerrm);
  return jsonb_build_object('hata', sqlerrm);
end $f$;

-- ---------- okumalar ----------
-- bildirime dokunuldu (adres ?b=<id>); "başladı" kuralı için
create or replace function public.kb_bildirim_acildi(p_id bigint) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare me bigint := kulube.benim();
begin
  perform kulube.kapi();
  if kulube.giris_hatasi(me) is not null then return kulube.giris_hatasi(me); end if;
  update kulube.bildirim set acildi = coalesce(acildi, kulube.simdi()) where id = p_id and kulup_id = me and durum = 'gonderildi';
  update kulube.bildirim set acildi = coalesce(acildi, kulube.simdi()) where birlesik = p_id and kulup_id = me;
  update kulube.kulup set son_gorulme = kulube.simdi() where id = me;
  return jsonb_build_object('ok', true);
end $f$;

-- gelen kutusu kayıt türleri: hangisi telefona gider, hangi ayar başlığı kapatır
create or replace function public.kb_bildirim_turleri() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_member() then return kulube.hata('auth'); end if;
  return jsonb_build_object('ok', true, 'turler', '[
    {"tur":"mac15","ad":"Maça 15 dk","telefon":true,"ayar":"maclarim","gelen":false},
    {"tur":"mac_basladi","ad":"Maç başladı","telefon":true,"ayar":"maclarim","gelen":false},
    {"tur":"mac_bitti","ad":"Maç bitti","telefon":true,"ayar":"maclarim","gelen":false},
    {"tur":"mac_geliri","ad":"Maç geliri","telefon":false,"ayar":null,"gelen":true},
    {"tur":"teklif_gecildi","ad":"Teklifin geçildi","telefon":true,"ayar":"transfer","gelen":false},
    {"tur":"artirma_kazandin","ad":"Açık artırmayı kazandın","telefon":true,"ayar":"transfer","gelen":false},
    {"tur":"haftalik_ozet","ad":"Haftalık özet","telefon":true,"ayar":"haftalik_ozet","gelen":true},
    {"tur":"sezon_acildi","ad":"Sezon açıldı","telefon":true,"ayar":"buyuk_manset","gelen":false},
    {"tur":"sezon_toren","ad":"Sezon töreni","telefon":true,"ayar":"buyuk_manset","gelen":false},
    {"tur":"kupa_sampiyon","ad":"Kupa şampiyonu","telefon":true,"ayar":"buyuk_manset","gelen":false},
    {"tur":"ikinci_kupa_sampiyon","ad":"İkinci kupa şampiyonu","telefon":true,"ayar":"buyuk_manset","gelen":false},
    {"tur":"meydan_gun","ad":"Meydan okuma özeti","telefon":false,"ayar":null,"gelen":true},
    {"tur":"sahadan_kart","ad":"Sahadan kart seç","telefon":false,"ayar":null,"gelen":true},
    {"tur":"sahadan_kart_otomatik","ad":"Sahadan kart kendiliğinden geldi","telefon":false,"ayar":null,"gelen":true},
    {"tur":"deger","ad":"Kart değeri güncellendi","telefon":false,"ayar":null,"gelen":true},
    {"tur":"sponsor","ad":"Sponsor hedefi","telefon":false,"ayar":null,"gelen":true},
    {"tur":"kupa_odul","ad":"Kupa ödülü","telefon":false,"ayar":null,"gelen":true},
    {"tur":"lig_odul","ad":"Lig ödülü","telefon":false,"ayar":null,"gelen":true},
    {"tur":"sezon_basladi","ad":"Sezon başladı","telefon":false,"ayar":null,"gelen":true},
    {"tur":"sezon_bekliyor","ad":"Sezon bekliyor","telefon":false,"ayar":null,"gelen":true},
    {"tur":"sezon_ertelendi","ad":"Sezon ertelendi","telefon":false,"ayar":null,"gelen":true},
    {"tur":"sezon_dolu","ad":"Sezon dolu","telefon":false,"ayar":null,"gelen":true},
    {"tur":"test_durdu","ad":"Test sezonu durduruldu","telefon":false,"ayar":null,"gelen":true},
    {"tur":"bilgi","ad":"Bilgi","telefon":false,"ayar":null,"gelen":true}
  ]'::jsonb);
end $f$;

-- kb_ben.bildirim'e bugün gönderilen ve kurallar (ayarlar ekranı)
create or replace function kulube.bildirim_durum(p_kulup bigint) returns jsonb language sql stable security definer set search_path to '' as $f$
  select jsonb_build_object(
    'bugun', (select count(*) from kulube.bildirim b where b.kulup_id = p_kulup and b.durum = 'gonderildi' and b.sinira and b.oyun_gunu = kulube.oyun_gunu()),
    'gunluk_sinir', 3, 'haftalik_sinir', 10, 'oyun_gunu', kulube.hizli(),
    'sessiz', jsonb_build_object('bas', '23:00', 'bit', '08:00'))
$f$;
-- public.kb_ben: bildirim_durum (bugün gönderilen, sınırlar, sessiz saat)
CREATE OR REPLACE FUNCTION public.kb_ben()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare me bigint; k kulube.kulup; sz bigint;
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_member() then return kulube.hata('auth'); end if;
  me := kulube.benim();
  if me is null then return jsonb_build_object('ok', true, 'kulup', null); end if;
  select * into k from kulube.kulup where id = me;
  sz := kulube.son_sezon(k.team_id);
  return jsonb_build_object('ok', true, 'now', kulube.simdi(),
    'kulup', (to_jsonb(k) - 'user_id' - 'kondisyon' - 'meydan_hak' - 'bildirim') || jsonb_build_object('kondisyon', kulube.kond_simdi(me), 'meydan_hak', kulube.meydan_hak(k)),
    'bildirim', k.bildirim, 'bildirim_durum', kulube.bildirim_durum(me),
    'kartlar', coalesce((select jsonb_agg(kulube.motor_kart(c.id) || jsonb_build_object('kaynak', c.kaynak, 'bitis', c.bitis,
                           'deger', kulube.deger(c.player_id, least(c.kademe, 2)), 'satilir', c.kaynak <> 'baslangic' and c.kademe < 3) order by c.id)
                         from kulube.kart c where c.kulup_id = me and c.sezon_id = sz), '[]'::jsonb),
    'kadro', (select to_jsonb(d) - 'kulup_id' from kulube.kadro d where d.kulup_id = me),
    'isler', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'metin', g.metin, 'veri', g.veri) order by g.zaman desc, g.id desc)
                       from kulube.gelen_kayit g where g.kulup_id = me and g.tur = 'is' and g.bitti is null), '[]'::jsonb),
    'sezon', (select to_jsonb(s) - 'team_id' - 'tohum' - 'acan' from kulube.sezon s where s.id = sz));
end $function$;

-- public.kb_test_durum: bildirim kapısının 24 saatte düşürdüğü (dusen)
create or replace function public.kb_test_durum() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare t integer := private.cur_team(); s kulube.sezon;
begin
  perform kulube.kapi();
  perform kulube.test_yonetici();
  if not kulube.test_acik() then return kulube.hata('test_kapali'); end if;
  select * into s from kulube.sezon where team_id = t order by no desc limit 1;
  return jsonb_build_object('ok', true, 'acik', true,
    'izin', coalesce((select jsonb_agg(jsonb_build_object('ad', m.name) order by m.name) from private.members m, kulube.test x
                      where m.user_id = any(x.izin) and m.team_id = t), '[]'::jsonb),
    'izin_sayi', (select cardinality(izin) from kulube.test),
    'bot', (select count(*) from kulube.kulup where team_id = t and bot),
    'profil', (select jsonb_build_object('cok', count(*) filter (where bot_profil = 'cok'), 'orta', count(*) filter (where bot_profil = 'orta'),
                                         'az', count(*) filter (where bot_profil = 'az')) from kulube.kulup where team_id = t and bot),
    'hizli', kulube.hizli(),
    'sezon', case when s.id is null then null else jsonb_build_object('id', s.id, 'no', s.no, 'durum', s.durum, 'hafta', s.hafta, 'hizli', s.hizli,
                                                                        'baslangic', s.baslangic, 'durduruldu', s.durduruldu) end,
    'dusen', (select count(*) from kulube.bildirim b where b.team_id = t and b.durum = 'dustu' and b.neden = 'kapi' and b.gonder_an > kulube.simdi() - interval '24 hours'),
    'hata', (select count(*) from kulube.is_hata h where (h.team_id = t or h.team_id is null) and h.zaman > kulube.simdi() - interval '24 hours'),
    'yedekler', coalesce((select jsonb_agg(nspname order by nspname) from pg_namespace where nspname like 'kulube\_yedek\_%'), '[]'::jsonb));
end $f$;

-- public.kb_test_sil: açılış duyurusu kaydı silinmez
create or replace function public.kb_test_sil(p_onay text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare yedek text; liste text;
begin
  perform kulube.kapi();
  perform kulube.test_yonetici();
  if not kulube.test_acik() then return kulube.hata('test_kapali'); end if;
  if p_onay is distinct from 'Kulübe test verisini sil' then return kulube.hata('onay'); end if;
  if exists (select 1 from kulube.sezon where durum = 'suruyor') then return kulube.hata('sezon_suruyor'); end if;
  perform pg_advisory_xact_lock(hashtext('kulube_sil'));
  yedek := kulube.yedek_al();
  select string_agg(format('kulube.%I', c.relname), ', ' order by c.relname) into liste
    from pg_class c where c.relnamespace = 'kulube'::regnamespace and c.relkind = 'r' and c.relname not in ('test', 'duyuru');
  execute 'truncate ' || liste;
  update kulube.test set acik = false;
  return jsonb_build_object('ok', true, 'yedek', yedek, 'tablo', (select count(*) from pg_class c where c.relnamespace = 'kulube'::regnamespace and c.relkind = 'r'));
end $f$;

-- ---------- izinler ----------
revoke all on all functions in schema kulube from public, anon, authenticated;
do $$ declare f text;
begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'kb\_%' loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'kbs\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;

-- ---------- dakikada bir (pg_cron varsa) ----------
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'kulube-bildirim';
    perform cron.schedule('kulube-bildirim', '* * * * *', 'select kulube.bildirim_tik()');
  end if;
end $$;
