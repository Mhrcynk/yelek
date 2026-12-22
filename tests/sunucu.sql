-- Sunucu işlevleri denetimi. Supabase SQL düzenleyicisinde (ya da MCP execute_sql ile) çalıştırılır.
-- Hiçbir şeyi değiştirmez: iki bölüm de yalnız okur.

-- 1) Derleme denetimi: plpgsql_check ile bütün işlevler taranır.
--    Belirsiz sütun adı, olmayan sütun, yanlış tür gibi hatalar ancak o satır çalışınca ortaya çıkar;
--    bu sorgu onları çalıştırmadan bulur. Boş sonuç beklenir.
--    Ultimate ve Fantezi 15 Aralık'ta kaldırıldı: tabloları arsiv şemasında, işlevleri çağrılmıyor; denetim dışı.
select p.oid::regprocedure::text as islev, c.lineno as satir, c.message as hata
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
cross join lateral extensions.plpgsql_check_function_tb(p.oid) c
where n.nspname in ('public','private')
  and p.prolang = (select oid from pg_language where lanname = 'plpgsql')
  and p.prorettype <> 'trigger'::regtype
  and c.level = 'error'
  and p.proname !~ '(^ult|^fz_|fantasy|fantezi)'
order by 1;

-- 2) Maç günü duman testi: düello kuralları, bildirim kategorileri ve metin yardımcıları.
--    Uydurma bir maç satırı üzerinde çalışır (tabloya yazmaz). Her satırda ok = true beklenir.
with m as (
  select jsonb_populate_record(null::public.matches, jsonb_build_object(
    'team_a','["a0","a1","a2","a3","a4","a5","a6"]'::jsonb,'team_b','["b0","b1","b2","b3","b4","b5","b6"]'::jsonb,
    'lineup_a','["a0","a1","a2","a3","a4","a5","a6"]'::jsonb,'lineup_b','["b0","b1","b2","b3","b4","b5","b6"]'::jsonb,
    'pos_a','[[50,7,"KL"],[30,24,"DF"],[70,24,"DF"],[50,38,"OS"],[10,54,"OS"],[90,54,"OS"],[50,85,"FV"]]'::jsonb,
    'pos_b','[[50,7,"KL"],[30,24,"DF"],[70,24,"DF"],[50,38,"OS"],[10,54,"OS"],[90,54,"OS"],[50,85,"FV"]]'::jsonb,
    'form_a','2-1-2-1','form_b','2-1-2-1')) x
), t(adim, ok) as (
  select 'düello kısıtı yeni iddiaları kabul eder', pg_get_constraintdef(c.oid) ~ 'kl1' and pg_get_constraintdef(c.oid) ~ 'kk' and pg_get_constraintdef(c.oid) ~ 'df0' and pg_get_constraintdef(c.oid) !~ '''not'''
    from pg_constraint c where c.conname = 'duels_kind_check'
  union all select 'yerin adı esas: y=38 OS', private.duel_grp((select x from m), 'a3') = 'OS'
  union all select 'kaleci: dizilişte ilk', private.duel_grp((select x from m), 'b0') = 'KL'
  union all select 'saha oyuncusu → kaleci: gol atarım, 2 gol, maç', private.duel_kinds((select x from m), 'a1', 'b0') = array['kl1','kl2','tm']
  union all select 'kaleci → kaleci: az gol yerim', private.duel_kinds((select x from m), 'a0', 'b0') = array['kk']
  union all select 'kaleci kendi takımıyla pas düellosu yapmaz', cardinality(private.duel_kinds((select x from m), 'a0', 'a4')) = 0 and cardinality(private.duel_kinds((select x from m), 'a4', 'a0')) = 0
  union all select 'kaleciye koşu düellosu yok', not ('km' = any(private.duel_kinds((select x from m), 'a4', 'b0')))
  union all select 'defans → forvet: gol attırmam', 'df0' = any(private.duel_kinds((select x from m), 'a1', 'b6'))
  union all select 'orta saha → forvet: gol attırmam yok', not ('df0' = any(private.duel_kinds((select x from m), 'a3', 'b6')))
  union all select 'kupa bildirimi kendi anahtarında', private.push_cat('kupa-kura-1') = 'kupa'
  union all select 'sezon bildirimi kendi anahtarında', private.push_cat('odul-1-2') = 'sezon'
  union all select 'binlik nokta', private.sikke_fmt(15066) = '15.066'
  union all select 'liste: A, B ve C', private.liste_ve(array['Yunus','Fatih','Ali']) = 'Yunus, Fatih ve Ali'
  union all select 'ek: Yunus D.’nin', private.iyelik('Yunus D.') = 'Yunus D.’nin'
  union all select 'kadro günü: pazartesi maçından önceki çarşamba 12:30', private.kadro_ts('2026-12-28') = '2026-12-23 12:30+03'::timestamptz
  union all select 'kadro günü: çarşamba maçında bir hafta öncesi', private.kadro_ts('2026-12-30') = '2026-12-23 12:30+03'::timestamptz
  union all select 'sonuç yedeği notları bekler', pg_get_functiondef('private.push_sonuc_fallback()'::regprocedure) ~ 'x.notes is not null --'
)
select adim, coalesce(ok, false) as ok from t;
