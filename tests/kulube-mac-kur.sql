-- tests/kulube-mac.js için hazırlık (yerel test veritabanı; canlıya uygulanmaz).
-- 26 oyuncu (Yelek dağılımı), m menajer, isteğe göre süren bir sezon ve başlangıç paketiyle 2-2-2 kadrolar.
insert into public.players (name, pos, attrs, team_id)
select 'M' || i, p, jsonb_build_object('sut', 58 + i % 17, 'pas', 60 + i % 15, 'def', 59 + i % 16, 'hiz', 61 + i % 14, 'dri', 64, 'fiz', 66,
                                       'ref', 70, 'dal', 69, 'ell', 68, 'ayk', 60, 'poz', 70), 1
from generate_series(1, 26) i,
     lateral (select case when i <= 2 then 'Kaleci' when i <= 13 then 'Defans' when i <= 21 then 'Orta saha' else 'Forvet' end p) x;

create or replace function kt_uye(i integer) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-' || lpad(i::text, 12, '0'))::uuid $$;
create or replace function kt_kulup(i integer) returns bigint language sql stable security definer as $$ select id from kulube.kulup where user_id = kt_uye(i) $$;

-- temiz takım: yönetici (üye 0, kulübü yok) + m üye ve kulüpleri
create or replace function kt_sezon_kur(m integer) returns void language plpgsql as $$
declare i integer; yeni bigint;
begin
  truncate kulube.kulup, kulube.sezon, kulube.is_kaydi, kulube.sponsor_secim, kulube.deger_carpan, kulube.saha_mac, kulube.is_hata cascade;
  delete from public.matches;
  delete from private.members;
  insert into private.members (user_id, role, status, team_id) values (kt_uye(0), 'yonetici', 'onayli', 1);
  for i in 1 .. m loop
    insert into private.members (user_id, role, status, team_id) values (kt_uye(i), 'uye', 'onayli', 1);
    insert into kulube.kulup (team_id, user_id, ad, meydan_hak_gun, kond_zaman) values (1, kt_uye(i), 'Kulüp ' || i, '2027-01-01', '2027-01-01')
      returning id into yeni;
    insert into kulube.kadro (kulup_id) values (yeni);
    insert into kulube.gelen (kulup_id) values (yeni);
  end loop;
end $$;

-- 2-2-2 kadro: kaleci + 2 defans + 2 orta saha + 2 forvet sahada, kalanlar yedekte; plan pas, normal tempo, talimat yok
create or replace function kt_kadro(k bigint, sz bigint) returns void language plpgsql as $$
declare sa bigint[] := '{}'; m text; n integer;
begin
  foreach m in array array['K', 'D', 'O', 'F'] loop
    n := case m when 'K' then 1 else 2 end;
    sa := sa || array(select c.id from kulube.kart c where c.kulup_id = k and c.sezon_id = sz and kulube.motor_kart(c.id)->>'mevki' = m order by c.id limit n);
  end loop;
  update kulube.kadro set sahada = sa,
    yedek = array(select c.id from kulube.kart c where c.kulup_id = k and c.sezon_id = sz and not c.id = any(sa) order by c.id limit 4),
    plan = '{"dizilis":"2-2-2","tarz":"pas","tempo":"normal","talimatlar":[]}'
  where kulup_id = k;
end $$;

-- maç bölümleri için: 16 menajer, süren sezon (2027-01-11), başlangıç paketleri ve kadrolar
create or replace function kt_hazir() returns void language plpgsql as $$
declare sz bigint; k bigint;
begin
  perform kt_sezon_kur(16);
  insert into kulube.sezon (team_id, no, baslangic, hafta, durum) values (1, 1, '2027-01-11', 1, 'suruyor') returning id into sz;
  for k in select id from kulube.kulup where team_id = 1 and not sistem order by id loop
    perform kulube.baslangic(k, sz);
    perform kt_kadro(k, sz);
  end loop;
  update kulube.kulup set tes_std = 3 where id = kt_kulup(1);
end $$;

create or replace function kt_mac_ac(a integer, b integer, p_tur text, p_zaman timestamptz, p_tohum text) returns bigint language sql as $$
  insert into kulube.mac (team_id, sezon_id, tur, ev, dep, zaman, tohum, mv, durum)
  values (1, (select id from kulube.sezon where team_id = 1 order by no desc limit 1), p_tur, kt_kulup(a), kt_kulup(b), p_zaman, p_tohum, kulube.mv(), 'bekliyor')
  returning id
$$;

select kt_hazir();
