-- Kulübe · gizli test hazırlığı, 4. gün: Ekranlar'ın üç maç isteği (kulube-test-hazirlik-plan.md, 10. madde, 1 – 3). Canlıya uygulanmadı.
-- 1. Oyuncu kimliği ve adı, iki takım için: takımlar kilitlenince (0. bölüm) kb_mac "oyuncular" listesini verir: kart kimliği, oyuncu
--    kimliği, ad, mevki, kademe. Maç sonu raporu ve tekrar rakip oyuncunun adını buradan yazar. Güç ve reyting bu listede yok.
-- 2. Kendi oyuncularının anlık kondisyonu: sunucu her bölümü yazarken iki tarafın oyuncu kondisyonunu ayrı saklar (özet,
--    kondisyon_oyuncu); kb_mac maç sürerken yalnız çağıran tarafa kendi oyuncularınınkini verir (kendi_kondisyon). Rakibe ve
--    izleyene gitmez; özetten her zaman çıkarılır (maç ekranında yalnız iki takımın ortalaması, Arayüz kararı 12).
-- 3. Meydan maç sonu özeti: meydan okuyana puan değişimi, yeni puan ve kademe, kazanılan Ter. Savunanın özeti gelen kutusundaki günlük
--    kayıtta kalır. odulsuz alanı hazırlık haftası ve sezon dolu bekleyişi için (ödülsüz kural 10 Aralık'ta; o güne kadar hep false).

alter table kulube.mac add column meydan_ozet jsonb;

-- Meydan sonucu (3. adımdaki kural aynı) + okuyanın özeti maç kaydına
create or replace function kulube.meydan_sonuc(p_mac bigint) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare m kulube.mac; d numeric; k numeric; puan integer; galip integer; once integer; sonra integer; ter integer := 0;
begin
  select * into m from kulube.mac where id = p_mac for update;
  if m.id is null or m.tur <> 'meydan' or m.durum <> 'bitti' or m.meydan_islendi then return null; end if;
  galip := (m.sonuc->>'galip')::int;
  d := (coalesce((m.ev_takim->>'guc')::int, 0) - coalesce((m.dep_takim->>'guc')::int, 0)) / 100.0;
  k := greatest(kulube.ai('{meydan,k_en_az_yuzde}') / 100.0, least(kulube.ai('{meydan,k_en_cok_yuzde}') / 100.0, 1 - d / kulube.ai('{meydan,k_bolen}')));
  perform 1 from kulube.kulup where id in (m.ev, m.dep) order by id for update;
  select meydan_puan into once from kulube.kulup where id = m.ev;
  if galip = 0 then
    puan := round(kulube.ai('{meydan,galibiyet}') * k);
    update kulube.kulup set meydan_puan = meydan_puan + puan where id = m.ev;
    ter := kulube.ai('{meydan,ter}');
    perform kulube.ter(m.ev, ter, 'meydan', m.id::text, md5('meydan' || m.id)::uuid);
    perform kulube.sponsor_olay(m.ev, '{"tur":"meydan_gal"}');   -- yalnız menajerin kendi başlattığı Meydan maçı
  else
    puan := -round(kulube.ai('{meydan,maglubiyet}') * (2 - k));
    update kulube.kulup set meydan_puan = greatest(0, meydan_puan + puan) where id = m.ev;
    update kulube.kulup set meydan_puan = meydan_puan + kulube.ai('{meydan,savunan}') where id = m.dep;
  end if;
  select meydan_puan into sonra from kulube.kulup where id = m.ev;
  update kulube.mac set meydan_islendi = true,
    meydan_ozet = jsonb_build_object('galip', galip = 0, 'puan', sonra - once, 'yeni_puan', sonra, 'kademe', kulube.kademe_adi(sonra),
                                     'ter', ter, 'odulsuz', false)
  where id = m.id;
  return jsonb_build_object('puan', puan, 'k', round(k, 2));
end $f$;

-- maçın iki takımının oyuncuları (kilitli takımlardan): taraf, kart, oyuncu, ad, mevki, kademe. Güç ve reyting yok.
create or replace function kulube.mac_oyunculari(m kulube.mac) returns jsonb language sql stable security definer set search_path to '' as $f$
  select coalesce(jsonb_agg(jsonb_build_object('taraf', t.taraf, 'id', c.id, 'player_id', c.player_id, 'ad', p.name,
                                              'mevki', x.e->>'mevki', 'kademe', c.kademe) order by t.taraf, x.o), '[]'::jsonb)
  from (values (0, m.ev_takim), (1, m.dep_takim)) t(taraf, tk)
  cross join lateral jsonb_array_elements(coalesce(t.tk->'sahada', '[]'::jsonb) || coalesce(t.tk->'yedek', '[]'::jsonb)) with ordinality x(e, o)
  join kulube.kart c on c.id = (x.e->>'id')::bigint
  join public.players p on p.id = c.player_id
$f$;

-- maç: 5. adımdaki okuma + oyuncular (adlarıyla), kendi oyuncularının anlık kondisyonu, Meydan özeti (yalnız okuyana)
create or replace function public.kb_mac(p_id bigint, p_olay_den integer default 0) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare m kulube.mac; me bigint := kulube.benim(); taraf integer; o jsonb; bek integer; kendi jsonb; rk jsonb;
begin
  perform kulube.kapi();
  if auth.uid() is null or not private.is_member() then return kulube.hata('auth'); end if;
  select * into m from kulube.mac where id = p_id and team_id = private.cur_team();
  if m.id is null then return kulube.hata('yok'); end if;
  taraf := case when me = m.ev then 0 when me = m.dep then 1 else -1 end;
  o := jsonb_build_object('ok', true, 'id', m.id, 'tur', m.tur, 'ev', m.ev, 'dep', m.dep, 'zaman', m.zaman, 'mv', m.mv,
         't0', coalesce(m.t0, m.zaman), 'bolum_sn', m.bolum_sn, 'canli', m.canli, 'davet_bitis', m.davet_bitis,
         'durum', m.durum, 'bolum', m.bolum, 'sira', kulube.vade(m), 'now', kulube.simdi(), 'taraf', taraf,
         'burada', case when taraf >= 0 then coalesce((m.burada->(taraf::text)->>'var')::boolean, false) end);
  if m.durum in ('davet', 'bekliyor') and m.bolum = 0 then return o; end if;
  o := o || jsonb_build_object('olay_n', jsonb_array_length(m.olaylar),
    'olaylar', coalesce((select jsonb_agg(x.e order by x.i) from jsonb_array_elements(m.olaylar) with ordinality x(e, i)
                         where x.i > greatest(0, coalesce(p_olay_den, 0))), '[]'::jsonb),
    'ozet', m.ozet - 'sahada' - 'yedek' - 'kondisyon_oyuncu',
    'oyuncular', kulube.mac_oyunculari(m));
  if m.durum = 'bitti' then
    return o || jsonb_build_object('tohum', m.tohum, 'sonuc', m.sonuc, 'bitis', m.bitis, 'ev_takim', m.ev_takim, 'dep_takim', m.dep_takim,
                                   'girdiler', m.girdiler)
             || case when m.tur = 'meydan' and taraf = 0 and m.meydan_ozet is not null then jsonb_build_object('meydan_ozet', m.meydan_ozet) else '{}'::jsonb end;
  end if;
  if taraf >= 0 then
    kendi := case taraf when 0 then m.ev_takim else m.dep_takim end;
    rk := case taraf when 0 then m.dep_takim else m.ev_takim end;
    select count(*) into bek from jsonb_array_elements(m.girdiler) g
      where (g->>'taraf')::int = taraf and g->>'tur' in ('degisiklik', 'ayar') and (g->>'b')::int >= m.bolum;
    o := o || jsonb_build_object('takim', kendi - 'kondisyon', 'kendi_sahada', m.ozet->'sahada'->taraf, 'kendi_yedek', m.ozet->'yedek'->taraf,
      'kendi_kondisyon', coalesce(m.ozet->'kondisyon_oyuncu'->taraf, kendi->'kondisyon'),
      'hak', greatest(0, coalesce((m.ozet->'hak'->>taraf)::int, 3) - bek),
      'rakip', jsonb_build_object('ad', rk->>'ad', 'sahada', coalesce((
          select jsonb_agg(jsonb_build_object('id', c.id, 'player_id', c.player_id, 'mevki', x.e->>'mevki', 'kademe', c.kademe) order by x.o)
          from jsonb_array_elements(rk->'sahada') with ordinality x(e, o) join kulube.kart c on c.id = (x.e->>'id')::bigint), '[]'::jsonb)));
  end if;
  -- girdiler: kendi girdilerinin hepsi; rakibin (izleyicide iki tarafın) yalnız bölümü başlamış olanları
  return o || jsonb_build_object('girdiler', coalesce((select jsonb_agg(g order by i) from jsonb_array_elements(m.girdiler) with ordinality x(g, i)
                            where (g->>'taraf')::int = taraf or (g->>'b')::int < m.bolum), '[]'::jsonb));
end $f$;

revoke all on all functions in schema kulube from public, anon, authenticated;
do $$ declare f text;
begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'kb\_%' loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
