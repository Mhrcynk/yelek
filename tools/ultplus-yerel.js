// Ultimate+ · canlı Ultimate şemasının boş yerel Postgres'e kurulma denemesi. Canlıya bağlanmaz, hiçbir dala yazmaz.
// Yaptığı:
//   1) yeni bir veritabanı açar, tests/ultplus-ortam.sql (Supabase taklidi) ve migrations/ultplus/*.sql dosyalarını sırayla kurar
//      (00'dan sonra, onarımdan önce, 15 dakika hatırlatmasının canlıdaki hatası yerelde de görülür mü bakar)
//   2) her işlevi (metin, ayar, yetki) ve her tabloyu canlıdan alınan özetle (tests/ultplus-sema-ozet.txt) tek tek karşılaştırır;
//      farklı çıkanları listeler ve migrations/ultplus/beklenen-farklar.txt ile denetler (yalnız göçlerin bilerek değiştirdikleri farklı olmalı)
//   3) üye gibi birkaç işlevi çağırır, sonra tests/ultplus-onarim-deneme.sql ve tests/ultplus-plus-deneme.sql varsa onları çalıştırır
// tools/kulube-yerel.js örnek alındı; Kulübe dosyalarına dokunmaz.
// Kullanım: PGHOST=/tmp/pgu PGPORT=5434 PGUSER=postgres node tools/ultplus-yerel.js [veritabanı=ultplus_yerel]
const fs = require("fs"), path = require("path");
const { spawnSync } = require("child_process");
const kok = path.join(__dirname, "..");
const DB = process.argv[2] || "ultplus_yerel";

const ps = (db, input, ek = []) => spawnSync("psql", ["-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", "-d", db, ...ek], { input, encoding: "utf8" });
let hata = 0;
const yaz = (ok, s) => { console.log((ok ? "✓ " : "✗ ") + s); if (!ok) hata++; };
const temiz = s => (s || "").split("\n").filter(x => x.trim()).map(x => x.replace(/^psql:[^ ]* /, ""));

// 1) boş veritabanı ve kurulum
ps("postgres", `drop database if exists ${DB}`);
let r = ps("postgres", `create database ${DB}`);
if (r.status) { console.error(r.stderr); process.exit(1); }
yaz(true, `boş veritabanı: ${DB} (${ps("postgres", "select version()").stdout.split(",")[0].trim()})`);
const gocler = fs.readdirSync(path.join(kok, "migrations/ultplus")).filter(f => /\.sql$/.test(f)).sort();
const dosyalar = [path.join(kok, "tests/ultplus-ortam.sql")].concat(gocler.map(f => path.join(kok, "migrations/ultplus", f)));
for (const f of dosyalar) {
  r = ps(DB, fs.readFileSync(f, "utf8"), ["-v", "VERBOSITY=terse"]);
  const uyari = temiz(r.stderr);
  if (r.status) { yaz(false, path.relative(kok, f) + " kurulamadı:\n  " + uyari.join("\n  ")); process.exit(1); }
  yaz(true, path.relative(kok, f) + " hatasız kuruldu" + (uyari.length ? " · notlar: " + uyari.join(" | ") : ""));
  // canlı dökümden hemen sonra (onarımdan önce): 15 dakika hatırlatma işi canlıdaki gibi hata veriyor mu
  if (/^00_/.test(path.basename(f)) && gocler.some(g => /^01_/.test(g))) {
    const x = ps(DB, "begin; select private.ult_cm_hatirlat(); rollback;");
    yaz(x.status && /ambiguous/.test(x.stderr), "onarım öncesi: hatırlatma işi canlıdaki hatayı yerelde de veriyor (" + (temiz(x.stderr)[0] || "hata yok") + ")");
  }
}

// 2) canlıyla tek tek karşılaştırma
const satir = fs.readFileSync(path.join(kok, "tests/ultplus-sema-ozet.txt"), "utf8").split("\n").filter(x => x && x[0] !== "#");
const son2 = x => { const p = x.split(" "); const b = p.pop(), a = p.pop(); return [p.join(" "), a + " " + b]; };
const son1 = x => { const p = x.split(" "); const a = p.pop(); return [p.join(" "), a]; };
const CANLI = { metin: new Map(satir.filter(x => !/^[YT] /.test(x)).map(son2)),
  yetki: new Map(satir.filter(x => x.startsWith("Y ")).map(x => son1(x.slice(2)))),
  tablo: new Map(satir.filter(x => x.startsWith("T ")).map(x => son2(x.slice(2)))) };
const sorgu = q => { const x = ps(DB, q); if (x.status) { yaz(false, x.stderr); process.exit(1); } return x.stdout.trim().split("\n").filter(Boolean); };
const ISLEV = `from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','private') and (p.proname like 'ult\\_%' or p.proname like 'ult20\\_%')`;
const YEREL = {
  metin: new Map(sorgu(`select p.oid::regprocedure::text||' '||md5(p.prosrc)||' '||md5(coalesce(array_to_string(p.proconfig,','),'')||p.prosecdef::text||p.provolatile::text||pg_get_function_result(p.oid)) ${ISLEV}`).map(son2)),
  yetki: new Map(sorgu(`select p.oid::regprocedure::text||' '||case when p.proacl is null then 'varsayilan' else (select string_agg(coalesce(r.rolname,'public')||':'||a.privilege_type, ',' order by coalesce(r.rolname,'public') collate "C", a.privilege_type collate "C") from aclexplode(p.proacl) a left join pg_roles r on r.oid=a.grantee) end ${ISLEV}`).map(son1)),
  tablo: new Map(sorgu(`select c.oid::regclass::text||' '||md5((select string_agg(a.attname||' '||format_type(a.atttypid,a.atttypmod)||' '||a.attnotnull::text||' '||a.attidentity::text||' '||coalesce(pg_get_expr(d.adbin,d.adrelid),''), ',' order by a.attnum) from pg_attribute a left join pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum where a.attrelid=c.oid and a.attnum>0 and not a.attisdropped)
     ||'|'||coalesce((select string_agg(pg_get_constraintdef(x.oid),',' order by x.conname collate "C") from pg_constraint x where x.conrelid=c.oid and x.contype<>'n'),'')
     ||'|'||coalesce((select string_agg(pg_get_indexdef(i.indexrelid),',' order by pg_get_indexdef(i.indexrelid) collate "C") from pg_index i where i.indrelid=c.oid),''))||' rls='||c.relrowsecurity::text
     from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='private' and c.relname like 'ult\\_%' and c.relkind='r'`).map(son2)) };
const AD = { metin: "işlev metni", yetki: "işlev yetkisi", tablo: "tablo" };
const farklar = [];
// canlıda hiç olmayan (göçle eklenen) işlev ve tablolar ayrı sayılır: her biri tek satır "yeni işlev …" / "yeni tablo …"
for (const tur of ["metin", "tablo"]) for (const k of YEREL[tur].keys()) if (!CANLI[tur].has(k)) farklar.push(`yeni ${tur === "metin" ? "işlev" : "tablo"} ${k}`);
for (const tur of ["metin", "yetki", "tablo"]) {
  const c = CANLI[tur], y = YEREL[tur];
  for (const k of new Set([...c.keys(), ...y.keys()])) if (c.has(k) && c.get(k) !== y.get(k)) farklar.push(`${tur} ${k}` + (tur === "metin" ? "" : `: ${c.get(k) || "yok"} → ${y.get(k) || "yok"}`));
  const n = [...c.keys()].filter(k => c.get(k) === y.get(k)).length;
  console.log(`  ${AD[tur]}: ${n}/${c.size} canlıyla birebir` + (y.size !== c.size ? ` (yerelde ${y.size})` : ""));
}
const bf = path.join(kok, "migrations/ultplus/beklenen-farklar.txt");
const beklenen = fs.existsSync(bf) ? fs.readFileSync(bf, "utf8").split("\n").map(x => x.trim()).filter(x => x && x[0] !== "#") : [];
const fazla = farklar.filter(x => !beklenen.includes(x)), eksik = beklenen.filter(x => !farklar.includes(x));
farklar.forEach(x => console.log("    farklı · " + x));
yaz(!fazla.length && !eksik.length, `canlıdan farklı olan ${farklar.length} nesne, göçlerin bilerek değiştirdikleriyle (${beklenen.length}) aynı` +
  (fazla.length ? "\n  beklenmeyen fark: " + fazla.join("\n  beklenmeyen fark: ") : "") + (eksik.length ? "\n  olmayan beklenen fark: " + eksik.join("\n  olmayan beklenen fark: ") : ""));

// 3) çalışıyor mu: bir üye gibi birkaç çağrı (taklit veriyle; gerçek kişi verisi yok)
const UYE = "00000000-0000-4000-8000-0000000000aa", OYUNCU = "00000000-0000-4000-9000-0000000000aa";
r = ps(DB, `insert into public.players(id,name,team_id) values('${OYUNCU}','Deneme Oyuncu',1);
  insert into private.members(user_id,player_id,role,status,team_id) values('${UYE}','${OYUNCU}','oyuncu','onayli',1);`);
yaz(!r.status, "taklit üye ve oyuncu eklendi" + (r.status ? ": " + r.stderr : ""));
const uyeOlarak = sql => ps(DB, `select set_config('request.jwt.claims','{"sub":"${UYE}","role":"authenticated"}',false);
  select set_config('request.headers','{"x-team":"1"}',false); set role authenticated; ${sql}`);
const cagri = (ad, sql, kosul) => { const x = uyeOlarak(sql); const s = (x.stdout || "").trim().split("\n").pop();
  let ok = !x.status; try { ok = ok && kosul(JSON.parse(s)); } catch (_) { ok = false; }
  yaz(ok, `${ad} → ${x.status ? x.stderr.trim() : s.slice(0, 110)}`); };
cagri("ult_save (üye)", `select public.ult_save('{"ep":1,"ter":{"bak":500}}'::jsonb,'{}'::jsonb,null)`, j => j.ok === true);
cagri("ult_get (üye)", `select public.ult_get()`, j => j.ok === true && j.ep === 1 && j.me.ter.bak === 500);
cagri("ult_nabiz (üye)", `select public.ult_nabiz(false)`, j => j.ok === true);
cagri("ult_imza (üye)", `select public.ult_imza()`, j => j.ok === true);
r = ps(DB, `set role anon; select public.ult_get();`);
yaz(r.status && /permission denied/.test(r.stderr), "ult_get misafir rolüne kapalı");
r = ps(DB, `set role authenticated; select * from private.ult_state;`);
yaz(r.status && /permission denied/.test(r.stderr), "private.ult_* tablolarına doğrudan erişim kapalı");
r = ps(DB, `select count(*) from cron.job`);
yaz(true, "zamanlanmış işler: " + (r.status ? "yerelde pg_cron yok, döküm iki işi atladı (canlıda kurulu)" : r.stdout.trim() + " iş"));

// 4) denemeler (her biri tek işlem, sonunda geri alınır): onarım ve Ultimate+ sunucu tarafı
for (const ad of ["tests/ultplus-onarim-deneme.sql", "tests/ultplus-plus-deneme.sql", "tests/ultplus-bakim-deneme.sql", "tests/ultplus-bakim-y21-deneme.sql", "tests/ultplus-bildirim-deneme.sql"]) {
  const od = path.join(kok, ad);
  if (!fs.existsSync(od)) continue;
  r = ps(DB, fs.readFileSync(od, "utf8"), ["-v", "VERBOSITY=terse"]);
  temiz(r.stderr).filter(x => /NOTICE/.test(x)).forEach(x => console.log(x.replace(/^NOTICE:\s*/, "")));
  yaz(!r.status, ad + (r.status ? ": " + temiz(r.stderr).filter(x => !/NOTICE/.test(x)).join(" | ") : " geçti"));
}

console.log(hata ? `\n${hata} sorun` : "\nTamam.");
process.exit(hata ? 1 : 0);
