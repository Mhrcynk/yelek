// Ultimate+ · canlı Ultimate şemasının boş yerel Postgres'e kurulma denemesi. Canlıya bağlanmaz, hiçbir dala yazmaz.
// Yaptığı: yeni bir veritabanı açar, tests/ultplus-ortam.sql (Supabase taklidi) + migrations/ultplus/*.sql kurar,
//   sonra tests/ultplus-sema-denetim.sql ile yapıyı sayar ve canlıdan alınan özetlerle karşılaştırır,
//   en sonda üye gibi birkaç işlevi çağırıp çalıştığını gösterir.
// tools/kulube-yerel.js örnek alındı; Kulübe dosyalarına dokunmaz.
// Kullanım: PGHOST=/tmp/pgu PGPORT=5434 PGUSER=postgres node tools/ultplus-yerel.js [veritabanı=ultplus_yerel]
const fs = require("fs"), path = require("path");
const { spawnSync } = require("child_process");
const kok = path.join(__dirname, "..");
const DB = process.argv[2] || "ultplus_yerel";

// canlıdan 7 Aralık 2026'da aynı denetim sorgusuyla alınan değerler
const CANLI = { tablo_n: 21, islev_n: 78,
  tablo_md5: "efa7bcfbdf49f13efa5a6750f598e449", yetki_md5: "ecbb6dcef5433866839cb19f23c54517", islev_md5: "f03a74c8e8005cb3ce373e45a0bffdaf" };

const ps = (db, input, ek = []) => spawnSync("psql", ["-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", "-d", db, ...ek], { input, encoding: "utf8" });
let hata = 0;
const yaz = (ok, s) => { console.log((ok ? "✓ " : "✗ ") + s); if (!ok) hata++; };

// 1) boş veritabanı
ps("postgres", `drop database if exists ${DB}`);
let r = ps("postgres", `create database ${DB}`);
if (r.status) { console.error(r.stderr); process.exit(1); }
yaz(true, `boş veritabanı: ${DB} (${ps("postgres", "select version()").stdout.split(",")[0].trim()})`);

// 2) kurulum
const dosyalar = [path.join(kok, "tests/ultplus-ortam.sql")]
  .concat(fs.readdirSync(path.join(kok, "migrations/ultplus")).filter(f => /\.sql$/.test(f)).sort().map(f => path.join(kok, "migrations/ultplus", f)));
for (const f of dosyalar) {
  r = ps(DB, fs.readFileSync(f, "utf8"), ["-v", "VERBOSITY=terse"]);
  const uyari = (r.stderr || "").split("\n").filter(x => x.trim());
  if (r.status) { yaz(false, path.relative(kok, f) + " kurulamadı:\n  " + uyari.join("\n  ")); process.exit(1); }
  yaz(true, path.relative(kok, f) + " hatasız kuruldu" + (uyari.length ? " · notlar: " + uyari.map(x => x.replace(/^psql:[^ ]* /, "")).join(" | ") : ""));
}

// 3) canlıyla karşılaştırma
r = ps(DB, fs.readFileSync(path.join(kok, "tests/ultplus-sema-denetim.sql"), "utf8").replace(/^--.*$/mg, ""), ["-F", "\t"]);
if (r.status) { yaz(false, "denetim sorgusu: " + r.stderr); process.exit(1); }
const [tablo_n, islev_n, tablo_md5, yetki_md5, islev_md5] = r.stdout.trim().split("\t");
yaz(+tablo_n === CANLI.tablo_n, `tablo sayısı ${tablo_n} (canlı ${CANLI.tablo_n})`);
yaz(+islev_n === CANLI.islev_n, `işlev sayısı ${islev_n} (canlı ${CANLI.islev_n})`);
yaz(tablo_md5 === CANLI.tablo_md5, "tablolar (sütun, varsayılan, satır güvenliği, anahtar, dizin) canlıyla " + (tablo_md5 === CANLI.tablo_md5 ? "aynı" : "FARKLI"));
yaz(islev_md5 === CANLI.islev_md5, "işlev metinleri ve ayarları canlıyla " + (islev_md5 === CANLI.islev_md5 ? "aynı" : "FARKLI"));
yaz(yetki_md5 === CANLI.yetki_md5, "işlev yetkileri canlıyla " + (yetki_md5 === CANLI.yetki_md5 ? "aynı" : "FARKLI"));

// işlev bazında ayrıntı (fark çıkarsa hangisi)
const beklenen = new Map(fs.readFileSync(path.join(kok, "tests/ultplus-sema-ozet.txt"), "utf8").split("\n").filter(x => x && x[0] !== "#")
  .map(x => { const p = x.split(" "); const m2 = p.pop(), m1 = p.pop(); return [p.join(" "), m1 + " " + m2]; }));
r = ps(DB, `select string_agg(p.oid::regprocedure::text||' '||md5(p.prosrc)||' '||md5(coalesce(array_to_string(p.proconfig,','),'')||p.prosecdef::text||p.provolatile::text||pg_get_function_result(p.oid)), E'\\n')
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','private') and (p.proname like 'ult\\_%' or p.proname like 'ult20\\_%')`);
const yerel = new Map(r.stdout.trim().split("\n").map(x => { const p = x.split(" "); const m2 = p.pop(), m1 = p.pop(); return [p.join(" "), m1 + " " + m2]; }));
const farkli = [...beklenen.keys()].filter(k => yerel.get(k) !== beklenen.get(k));
yaz(!farkli.length && yerel.size === beklenen.size, `işlev bazında: ${beklenen.size - farkli.length}/${beklenen.size} canlıyla birebir` + (farkli.length ? " · farklı: " + farkli.join(", ") : ""));

// 4) çalışıyor mu: bir üye gibi birkaç çağrı (yerel taklit veriyle; gerçek kişi verisi yok)
const UYE = "00000000-0000-4000-8000-000000000001", OYUNCU = "00000000-0000-4000-9000-000000000001";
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
yaz(r.status && /permission denied/.test(r.stderr), "ult_get anon rolüne kapalı (canlıdaki gibi)");
r = ps(DB, `set role authenticated; select * from private.ult_state;`);
yaz(r.status && /permission denied/.test(r.stderr), "private.ult_* tablolarına doğrudan erişim kapalı");
r = ps(DB, `select count(*) from cron.job`);
yaz(true, "zamanlanmış işler: " + (r.status ? "yerelde pg_cron yok, döküm iki işi atladı (canlıda kurulu)" : r.stdout.trim() + " iş"));

console.log(hata ? `\n${hata} sorun` : "\nTamam: döküm boş Postgres'e hatasız kuruldu ve canlıyla aynı.");
process.exit(hata ? 1 : 0);
