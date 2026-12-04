// Kulübe · yerel sunucu katmanı (iki tarayıcıyla canlı maç denemesi için). Canlıya bağlanmaz, kulube-motor dalına yazmaz.
// Yaptığı: yerel Postgres'te göçleri kurar, iki menajer + yönetici açar, sonra tek bir HTTP sunucusunda
//   - /yelek/...                    : depodaki dosyalar (kapi.js'teki Supabase adresi bu sunucuya çevrilir)
//   - POST /rest/v1/rpc/<kb_*>      : PostgREST gibi; oturumun "sub"u ve x-team başlığıyla authenticated rolünde çağırır
//   - GET  /rest/v1/players         : Yelek oyuncuları (ad, mevki)
//   - POST /functions/v1/kulube-mac : supabase/functions/kulube-mac/index.ts ile aynı iş (kb_nabiz ile üyelik, sonra kbs_oynat_al → O.isle → kbs_oynat_yaz)
//   - her 5 sn zamanlanmış iş gibi ilerletir, her 10 sn kulube.tik() (davet süresi, ödüller …)
// Oturum: tarayıcıya localStorage "y_auth" içine imzasız bir oturum konur (sub = kt_uye(i)); sunucu yalnız "sub"u okur.
// Kullanım: PGHOST=/tmp/pg PGPORT=5433 PGUSER=postgres node tools/kulube-yerel.js [port=8090]
//   (önce: sh tools/kulube-sunucu-test.sh'deki gibi çalışan yerel Postgres 16)
const http = require("http"), fs = require("fs"), path = require("path");
const { spawn, spawnSync } = require("child_process");
const K = require("../kulube/motor.js"), O = require("../kulube/oynat.js");
const kok = path.join(__dirname, "..");
const PORT = +(process.argv[2] || 8090);
const DB = "kulube_yerel";

// ---------- veritabanı ----------
const psSync = (db, input) => spawnSync("psql", ["-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", "-d", db], { input, encoding: "utf8" });
function kur() {
  psSync("postgres", `drop database if exists ${DB}`);
  let r = psSync("postgres", `create database ${DB}`);
  if (r.status) throw new Error(r.stderr);
  const dosyalar = [path.join(kok, "tests/kulube-sunucu-ortam.sql")]
    .concat(fs.readdirSync(path.join(kok, "migrations")).filter(f => /kulube.*\.sql$/.test(f)).sort().map(f => path.join(kok, "migrations", f)))
    .concat([path.join(kok, "tests/kulube-mac-kur.sql")]);
  for (const f of dosyalar) {
    r = psSync(DB, fs.readFileSync(f, "utf8"));
    if (r.status) throw new Error(path.basename(f) + ": " + r.stderr);
  }
}
// tek sorgu (eşzamansız; sıraya girer ki iki tarayıcının çağrıları karışmasın)
let SIRA = Promise.resolve();
function q(sql, kim, takim) {
  let on = "";
  if (kim === "servis") on = `select set_config('request.jwt.claims', '{"role":"service_role"}', false);`;
  else if (kim) on = `select set_config('request.jwt.claims', '${JSON.stringify({ sub: kim, role: "authenticated" })}', false);
    select set_config('request.headers', '${JSON.stringify({ "x-team": String(takim || 1) })}', false); set role authenticated;`;
  const is = () => new Promise((ok, hata) => {
    const p = spawn("psql", ["-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", "-d", DB]);
    let o = "", e = "";
    p.stdout.on("data", d => o += d); p.stderr.on("data", d => e += d);
    p.on("close", c => {
      if (c) return hata(new Error(e.trim()));
      const s = o.split("\n").filter(x => x !== "");
      ok(s.length ? s[s.length - 1] : "");
    });
    p.stdin.end(on + "\n" + sql);
  });
  const r = SIRA.then(is, is);
  SIRA = r.catch(() => {});
  return r;
}
const j = async (sql, kim, takim) => JSON.parse((await q(sql, kim, takim)) || "null");
const lit = o => "$j$" + JSON.stringify(o).replace(/\$j\$/g, "") + "$j$";

// public.kb_* işlevlerinin parametre adları ve türleri (PostgREST gibi adla çağırmak için)
let IMZA = new Map();
async function imzalar() {
  const l = await j(`select coalesce(jsonb_agg(jsonb_build_object('ad', p.proname, 'arg', coalesce(p.proargnames, '{}'), 'tur',
      (select coalesce(jsonb_agg(format_type(t, null) order by o), '[]') from unnest(p.proargtypes::oid[]) with ordinality u(t, o)), 'var', p.pronargdefaults)), '[]')
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'kb\\_%'`);
  IMZA = new Map();
  for (const f of l) { if (!IMZA.has(f.ad)) IMZA.set(f.ad, []); IMZA.get(f.ad).push(f); }
}
function cagriSql(ad, args) {
  const adaylar = IMZA.get(ad);
  if (!adaylar) return null;
  const anahtar = Object.keys(args || {});
  const f = adaylar.find(x => anahtar.every(k => x.arg.includes(k)) && x.arg.length - x.var <= anahtar.length) || adaylar[0];
  const parca = anahtar.filter(k => f.arg.includes(k)).map(k => {
    const t = f.tur[f.arg.indexOf(k)];
    const v = args[k];
    if (v === null || v === undefined) return `${k} => null::${t}`;
    if (t === "jsonb" || t === "json") return `${k} => (${lit(v)})::${t}`;
    if (/\[\]$/.test(t)) return `${k} => (select array_agg(x) from jsonb_array_elements_text(${lit(v)}::jsonb) x)::${t}`;
    return `${k} => (${lit(v)}::jsonb #>> '{}')::${t}`;
  });
  return `select to_jsonb(public.${ad}(${parca.join(", ")}))`;
}

// ---------- maç ilerletici (kulube-mac/index.ts ile aynı) ----------
let ILERLIYOR = false;
async function ilerlet() {
  if (ILERLIYOR) return { yazilan: 0, biten: 0 };
  ILERLIYOR = true;
  let yazilan = 0, biten = 0;
  try {
    for (let tur = 0; tur < 3; tur++) {
      const al = await j("select public.kbs_oynat_al(40)", "servis");
      if (!Array.isArray(al) || !al.length) break;
      let cak = 0;
      for (const kayit of al) {
        let r;
        try { r = O.isle(K, kayit); } catch (e) { console.error("oynat", kayit.id, String(e)); continue; }
        const y = await j(`select public.kbs_oynat_yaz((${lit(r)})::jsonb)`, "servis");
        if (y && y.ok) { yazilan++; if (y.bitti) biten++; } else cak++;
      }
      if (!cak) break;
    }
  } finally { ILERLIYOR = false; }
  return { yazilan, biten };
}

// ---------- HTTP ----------
const TUR = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml",
  ".json": "application/json", ".woff2": "font/woff2", ".png": "image/png", ".webp": "image/webp", ".ico": "image/x-icon" };
const yaz = (res, kod, govde, tur) => { res.writeHead(kod, { "Content-Type": tur || "application/json", "Cache-Control": "no-store" }); res.end(typeof govde === "string" || Buffer.isBuffer(govde) ? govde : JSON.stringify(govde)); };
function oturum(req) {
  const t = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  try { return JSON.parse(Buffer.from(t.split(".")[1], "base64url").toString()).sub || null; } catch (_) { return null; }
}
const govdeOku = req => new Promise(ok => { let b = ""; req.on("data", d => b += d); req.on("end", () => { try { ok(b ? JSON.parse(b) : {}); } catch (_) { ok({}); } }); });
const KAYIT = [];   // denemenin okuyacağı çağrı günlüğü (son 2000)

const sunucu = http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://x");
  try {
    if (req.method === "OPTIONS") { res.writeHead(204, { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*" }); return res.end(); }
    const rpc = /^\/rest\/v1\/rpc\/([a-z_0-9]+)$/.exec(u.pathname);
    if (rpc) {
      const ad = rpc[1], args = await govdeOku(req), kim = oturum(req), takim = req.headers["x-team"] || 1;
      const sql = cagriSql(ad, args);
      if (!sql) return yaz(res, 404, { code: "PGRST202", message: "işlev yok: " + ad });
      try {
        const r = await j(sql, kim, takim);
        KAYIT.push({ t: Date.now(), kim, ad, args, ok: !(r && r.ok === false) }); if (KAYIT.length > 2000) KAYIT.shift();
        return yaz(res, 200, r);
      } catch (e) {
        // kulube.kapi(): izinsiz kişiye nötr 404
        if (/kapi|P0002|404/.test(e.message)) return yaz(res, 404, { message: "yok" });
        console.error(ad, e.message.slice(0, 300));
        return yaz(res, 400, { message: e.message.slice(0, 300) });
      }
    }
    if (u.pathname === "/rest/v1/players") {
      // canlıda RLS üyeye kendi takımının oyuncularını verir; burada aynısı elle
      const kim = oturum(req), takim = +(req.headers["x-team"] || 1) || 1;
      const r = await j(`select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'pos', pos, 'no', no, 'guest', guest)), '[]') from public.players
        where team_id = ${takim} and exists (select 1 from private.members m where m.user_id = nullif('${/^[0-9a-f-]{36}$/.test(kim || "") ? kim : ""}', '')::uuid and m.status = 'onayli' and m.team_id = ${takim})`);
      return yaz(res, 200, r);
    }
    if (u.pathname === "/functions/v1/kulube-mac") {
      const kim = oturum(req);
      const n = await j("select public.kb_nabiz()", kim, req.headers["x-team"] || 1).catch(() => null);
      if (!n || !n.ok) return yaz(res, 401, { ok: false, error: "auth" });
      return yaz(res, 200, Object.assign({ ok: true }, await ilerlet()));
    }
    // ---- Supabase Auth taklidi (e-posta koduyla giriş denemesi için): kod her zaman 123456 ----
    //   a@yerel.test → üye 1 (Poyraz), b@yerel.test → üye 2 (Kartal), y@yerel.test → üye 0 (yönetici), x@yerel.test → üye 9 (izin listesinde yok)
    if (u.pathname.startsWith("/auth/v1/")) {
      const g = req.method === "GET" ? {} : await govdeOku(req);
      const EPOSTA = { "a@yerel.test": 1, "b@yerel.test": 2, "y@yerel.test": 0, "x@yerel.test": 9 };
      const uye = i => "00000000-0000-4000-8000-" + String(i).padStart(12, "0");
      const b64 = o => Buffer.from(JSON.stringify(o)).toString("base64url");
      const oturumVer = (sub, email) => {
        const exp = Math.floor(Date.now() / 1000) + 3600;
        const user = { id: sub, aud: "authenticated", role: "authenticated", email, app_metadata: { provider: "email" }, user_metadata: {}, created_at: new Date().toISOString() };
        return { access_token: b64({ alg: "HS256", typ: "JWT" }) + "." + b64({ sub, email, role: "authenticated", aud: "authenticated", exp }) + "." + b64("yerel"),
          token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token: "yenile:" + sub + ":" + (email || ""), user };
      };
      KAYIT.push({ t: Date.now(), kim: null, ad: "auth" + u.pathname.slice(8), args: g, ok: true });
      if (u.pathname === "/auth/v1/otp") return yaz(res, 200, {});
      if (u.pathname === "/auth/v1/verify") {
        const i = EPOSTA[String(g.email || "").toLowerCase()];
        if (i === undefined || g.token !== "123456") return yaz(res, 403, { code: 403, error_code: "otp_expired", msg: "Token has expired or is invalid" });
        return yaz(res, 200, oturumVer(uye(i), g.email));
      }
      if (u.pathname === "/auth/v1/token" && u.searchParams.get("grant_type") === "refresh_token") {
        const m = /^yenile:([0-9a-f-]{36}):(.*)$/.exec(g.refresh_token || "");
        if (!m) return yaz(res, 400, { code: 400, error_code: "refresh_token_not_found", msg: "Invalid Refresh Token: Refresh Token Not Found" });
        return yaz(res, 200, oturumVer(m[1], m[2]));
      }
      if (u.pathname === "/auth/v1/user") {
        const kim = oturum(req);
        if (!kim) return yaz(res, 401, { code: 401, msg: "invalid JWT" });
        return yaz(res, 200, { id: kim, aud: "authenticated", role: "authenticated" });
      }
      if (u.pathname === "/auth/v1/logout") { res.writeHead(204); return res.end(); }
      return yaz(res, 404, { msg: "yok" });
    }
    if (u.pathname === "/_yerel/kayit") return yaz(res, 200, KAYIT.slice(+(u.searchParams.get("den") || 0)));
    if (u.pathname === "/_yerel/sql" && req.method === "POST") {   // yalnız deneme betiği için (yerel)
      const g = await govdeOku(req);
      return yaz(res, 200, await j(g.sql, g.kim || null));
    }
    // durağan dosyalar: /yelek/... → depo
    if (u.pathname === "/" ) { res.writeHead(302, { Location: "/yelek/kulube/" }); return res.end(); }
    if (u.pathname.startsWith("/yelek/")) {
      let p = path.normalize(path.join(kok, decodeURIComponent(u.pathname.slice(7))));
      if (!p.startsWith(kok)) return yaz(res, 403, "yok", "text/plain");
      if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, "index.html");
      if (!fs.existsSync(p)) return yaz(res, 404, "yok", "text/plain");
      let icerik = fs.readFileSync(p);
      if (p === path.join(kok, "kulube/kapi.js"))   // Supabase adresi bu sunucu
        icerik = icerik.toString().replace(/const SB_URL = "[^"]+";/, "const SB_URL = location.origin;");
      return yaz(res, 200, icerik, TUR[path.extname(p)] || "application/octet-stream");
    }
    yaz(res, 404, "yok", "text/plain");
  } catch (e) {
    console.error(e);
    yaz(res, 500, { message: String(e) });
  }
});

// ---------- kurulum ----------
(async () => {
  kur();
  // yönetici (üye 0) + iki menajer (üye 1, 2); test bayrağı açık, izin listesinde üçü; gelecek Pazartesiye sezon (hazırlık haftası)
  await q("select kt_sezon_kur(2)");
  await q("update kulube.test set acik = true, izin = array(select kt_uye(i) from generate_series(0, 2) i)");
  await q("update kulube.kulup set ad = 'Poyraz FK' where user_id = kt_uye(1); update kulube.kulup set ad = 'Kartal SK' where user_id = kt_uye(2);");
  await q("update public.players set name = (array['Barış Aksoy','Mert Kaya','Emre Yıldız','Onur Demir','Yiğit Şahin','Cem Çelik','Bora Arslan','Kaan Öztürk','Aras Koç','Tolga Aydın','Serkan Kurt','Ozan Polat','Kerem Özkan','Ali Erdem','Can Güneş','Deniz Acar','Selim Tekin','Umut Bulut','Efe Karaca','Burak Uçar','Arda Kılıç','Ege Doğan','Mehmet Avcı','Hakan Sarı','İlker Toprak','Gökhan Ateş'])[substr(name, 2)::int] where name ~ '^M[0-9]+$'");
  const bt = await j("select public.kb_test_bot(12)", "00000000-0000-4000-8000-000000000000");   // sezon en az 13 menajer ister
  if (!bt || bt.ok === false) console.log("bot kurulamadı:", JSON.stringify(bt));
  const g = new Date(Date.now() + 3 * 3600e3); let gun = 1; while ((g.getUTCDay() + gun) % 7 !== 1) gun++;
  const pzt = new Date(g.getTime() + gun * 864e5).toISOString().slice(0, 10);
  const ac = await j(`select public.kb_sezon_ac('${pzt}'::date)`, "00000000-0000-4000-8000-000000000000");
  if (!ac || ac.ok === false) console.log("sezon açılamadı (2 menajer en az sayının altında olabilir):", JSON.stringify(ac));
  const sz = await q("select id from kulube.sezon order by id desc limit 1");
  if (sz) await q(`select kt_kadro(kt_kulup(1), ${sz}); select kt_kadro(kt_kulup(2), ${sz});`);
  await imzalar();
  setInterval(() => ilerlet().catch(e => console.error("ilerlet", e.message)), 5000);
  setInterval(() => q("select kulube.tik(); select kulube.bildirim_tik();").catch(e => console.error("tik", e.message)), 10000);
  sunucu.listen(PORT, () => console.log(`hazır: http://localhost:${PORT}/yelek/kulube/  (sezon ${pzt}, durum: ${JSON.stringify(ac && ac.sezon ? ac.sezon.durum : ac)})`));
})().catch(e => { console.error(e.message); process.exit(1); });
