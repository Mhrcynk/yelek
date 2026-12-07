-- Ultimate+ şema denetimi: canlıda ve yerelde aynı sorgu çalışır, çıkan özetler karşılaştırılır. Yalnız okur.
-- yetki_md5: ult_* / ult20_* işlevlerinin yetkileri; tablo_md5: private.ult_* tablolarının sütun, varsayılan, satır güvenliği, anahtar ve dizinleri;
-- islev_md5: işlev metinleri ve ayarları.
with f as (select p.oid, p.oid::regprocedure::text collate "C" ad, case when p.proacl is null then 'varsayilan' else (select string_agg(coalesce(r.rolname,'public')||':'||a.privilege_type, ',' order by coalesce(r.rolname,'public') collate "C", a.privilege_type collate "C") from aclexplode(p.proacl) a left join pg_roles r on r.oid=a.grantee) end y,
    md5(p.prosrc)||md5(coalesce(array_to_string(p.proconfig,','),'')||p.prosecdef::text||p.provolatile::text||pg_get_function_result(p.oid)) m
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','private') and (p.proname like 'ult\_%' or p.proname like 'ult20\_%')),
t as (select c.oid::regclass::text collate "C" ad, (select string_agg(a.attname||' '||format_type(a.atttypid,a.atttypmod)||' '||a.attnotnull::text||' '||a.attidentity::text||' '||coalesce(pg_get_expr(d.adbin,d.adrelid),''), ',' order by a.attnum) from pg_attribute a left join pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum where a.attrelid=c.oid and a.attnum>0 and not a.attisdropped)
   ||'|'||c.relrowsecurity::text||'|'||coalesce((select string_agg(pg_get_constraintdef(x.oid),',' order by x.conname collate "C") from pg_constraint x where x.conrelid=c.oid and x.contype<>'n'),'')
   ||'|'||coalesce((select string_agg(pg_get_indexdef(i.indexrelid),',' order by pg_get_indexdef(i.indexrelid) collate "C") from pg_index i where i.indrelid=c.oid),'') s
  from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='private' and c.relname like 'ult\_%' and c.relkind='r')
select (select count(*) from t) tablo_n, (select count(*) from f) islev_n,
       (select md5(string_agg(ad||'='||s, E'\n' order by ad)) from t) tablo_md5,
       (select md5(string_agg(ad||'='||y, E'\n' order by ad)) from f) yetki_md5,
       (select md5(string_agg(ad||'='||m, E'\n' order by ad)) from f) islev_md5;
