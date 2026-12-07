-- G-1 yazımının işlem içi kopyası (yalnız deneme için; begin/commit yok). Canlıda migrations/ultplus/veri/g1_sure_20261208.sql kullanılır.
-- Bakım 1a · G-1 (kullanıcı kararı, Kontrol 27): canlıdaki eski, maç sayılı süreli kartlara yeni süre geçiş anından.
-- Kapsam: takım 1, ult_state.data.yz içinde bitiş anı olmayan, yeni sezonu beklemeyen, kalan maçı olan Formda / Yıldız / İkon kartları.
-- Yeni süre: Formda 24 saat, Yıldız 7 gün, İkon 14 gün; başlangıç (bas) = geçiş anı.
-- D-13 (aynı anda en çok bir Formda): bir oyuncuda birden çok eski Formda varsa yalnız en yeni verileni süre alır; diğerleri geçiş anında biter.
-- updated_at yenilenir: telefon bir sonraki kayıtta sunucudaki hâli alır (ult_save "conflict" yolu).
-- Tekrar çalıştırılırsa hiçbir şey yapmaz (bitiş anı olan karta dokunmaz). Maç kaydı, Ter ve başka alan değişmez.
-- Geri alma: tests/ultplus-g1-geri.sql (yazımdan önce private.ult_g1_yedek'e alınan satırları geri koyar).
create table if not exists private.ult_g1_yedek (team_id int, player_id uuid, data jsonb, updated_at timestamptz, at timestamptz default now(), primary key(team_id,player_id));
alter table private.ult_g1_yedek enable row level security;
revoke all on table private.ult_g1_yedek from public, anon, authenticated;

with gecis as (select floor(extract(epoch from now())*1000)::numeric g),
aday as (
  select s.player_id from private.ult_state s
  where s.team_id=1 and exists(select 1 from jsonb_array_elements(case when jsonb_typeof(s.data->'yz')='array' then s.data->'yz' else '[]' end) e
    where jsonb_typeof(e)='object' and e->>'lv' in ('formda','yildiz','ikon') and (e->>'bit') is null and not e ? 'bek' and not e ? 'bitti'
      and coalesce(case when e->>'left' ~ '^\d+$' then (e->>'left')::int end,0)>0)
)
insert into private.ult_g1_yedek(team_id,player_id,data,updated_at)
  select 1,s.player_id,s.data,s.updated_at from private.ult_state s join aday a using(player_id) where s.team_id=1
  on conflict do nothing;

with gecis as (select floor(extract(epoch from now())*1000)::numeric g),
yeni as (
  select s.player_id,
    (select jsonb_agg(
       case when jsonb_typeof(e)='object' and e->>'lv' in ('formda','yildiz','ikon') and (e->>'bit') is null and not e ? 'bek' and not e ? 'bitti'
                 and coalesce(case when e->>'left' ~ '^\d+$' then (e->>'left')::int end,0)>0 then
              case when e->>'lv'='formda' and exists(
                     select 1 from jsonb_array_elements(s.data->'yz') o
                     where o->>'lv'='formda' and (o->>'bit') is null and not o ? 'bek' and not o ? 'bitti'
                       and coalesce(case when o->>'left' ~ '^\d+$' then (o->>'left')::int end,0)>0
                       and coalesce((o->>'at')::numeric,0)>coalesce((e->>'at')::numeric,0))
                   then e||jsonb_build_object('bas',g.g,'bit',g.g,'bitti',1,'left',0,'g1',1)
                   else e||jsonb_build_object('bas',g.g,'bit',g.g+(case e->>'lv' when 'formda' then 1 when 'yildiz' then 7 else 14 end)*864e5,'g1',1) end
            else e end order by n)
     from jsonb_array_elements(s.data->'yz') with ordinality x(e,n)) yz
  from private.ult_state s cross join gecis g
  where s.team_id=1 and s.player_id in (select player_id from private.ult_g1_yedek where team_id=1)
    and jsonb_typeof(s.data->'yz')='array'
)
update private.ult_state s set data=s.data||jsonb_build_object('yz',y.yz), updated_at=clock_timestamp()
from yeni y where s.team_id=1 and s.player_id=y.player_id and s.data->'yz' is distinct from y.yz;
