// Kulübe ekranlarının deneme verisi (yapım planı 6. adım). Elle uydurulmaz: yerel Postgres'te gerçek göçler kurulur,
// 16 menajerle bir sezon gerçek motorla belli bir ana kadar oynatılır ve ekranların çağırdığı kb_* işlevlerinin cevapları kaydedilir.
// Canlıya bağlanmaz. Çalıştır: PGHOST=/tmp/pg PGPORT=5433 PGUSER=postgres node tools/kulube-ekran-veri.js [çıkış.json]
// Varsayılan çıkış: kulube/deneme/veri.json
const { spawnSync } = require("child_process");
const fs = require("fs"), path = require("path");
const K = require("../kulube/motor.js"), O = require("../kulube/oynat.js");
const kok = path.join(__dirname, "..");
const CIKIS = process.argv[2] || path.join(kok, "kulube/deneme/veri.json");
const DB = "kulube_ekran_" + process.pid;

const ps = (db, input) => spawnSync("psql", ["-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", "-d", db], { input, encoding: "utf8" });
function kur() {
  let r = ps("postgres", `create database ${DB}`);
  if (r.status) throw new Error(r.stderr);
  r = ps(DB, fs.readFileSync(path.join(kok, "tests/kulube-sunucu-ortam.sql"), "utf8"));
  if (r.status) throw new Error("ortam: " + r.stderr);
  for (const f of fs.readdirSync(path.join(kok, "migrations")).filter(f => /kulube.*\.sql$/.test(f)).sort()) {
    r = ps(DB, fs.readFileSync(path.join(kok, "migrations", f), "utf8"));
    if (r.status) throw new Error(f + ": " + r.stderr);
  }
}
const uye = i => "00000000-0000-4000-8000-" + String(i).padStart(12, "0");
let SAAT = null, KIM = null;
function q(sql) {
  let on = "";
  if (SAAT) on += `select set_config('kulube.test_saat', '${SAAT}', false);`;
  if (KIM === "servis") on += `select set_config('request.jwt.claims', '{"role":"service_role"}', false);`;
  else if (KIM) on += `select set_config('request.jwt.claims', '{"sub":"${KIM}"}', false); select set_config('request.headers', '{"x-team":"1"}', false); set role authenticated;`;
  const r = ps(DB, on + "\n" + sql);
  if (r.status) throw new Error(r.stderr + "\n" + sql.slice(0, 300));
  const s = r.stdout.split("\n").filter(x => x !== "");
  return s.length ? s[s.length - 1] : "";
}
const j = sql => JSON.parse(q(sql) || "null");
const lit = o => "$j$" + JSON.stringify(o) + "$j$::jsonb";
function as(kim, f) { const k = KIM; KIM = kim; try { return f(); } finally { KIM = k; } }
const kb = (kim, sql) => as(kim, () => j("select " + sql));
function ilerlet() {
  return as("servis", () => {
    for (let tur = 0; tur < 3; tur++) {
      const al = j("select public.kbs_oynat_al(40)");
      if (!al.length) break;
      let cak = 0;
      for (const kayit of al) if (!j(`select public.kbs_oynat_yaz(${lit(O.isle(K, kayit))})`).ok) cak++;
      if (!cak) break;
    }
  });
}
// TSİ saatinden ISO (UTC+3)
const tsi = (y, ay, g, hh, mi, ss = 0) => new Date(Date.UTC(y, ay - 1, g, hh - 3, mi, ss)).toISOString();

const OYUNCU = ["Barış Aksoy", "Mert Kaya", "Emre Yıldız", "Onur Demir", "Yiğit Şahin", "Cem Çelik", "Bora Arslan", "Kaan Öztürk", "Aras Koç",
  "Tolga Aydın", "Serkan Kurt", "Ozan Polat", "Kerem Özkan", "Ali Erdem", "Can Güneş", "Deniz Acar", "Selim Tekin", "Umut Bulut", "Efe Karaca",
  "Burak Uçar", "Arda Kılıç", "Ege Doğan", "Mehmet Avcı", "Hakan Sarı", "İlker Toprak", "Gökhan Ateş"];
// deterministik iç maç: herkese 5,5 – 9,0 arası not, birkaç gol ve asist
function gercekMac(tarih, tohum) {
  const ps = j("select jsonb_agg(id order by id) from public.players where team_id = 1 and not coalesce(guest, false)");
  let r = 1234567 + tohum * 7919;
  const rnd = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648;
  const notlar = {}, stat = {};
  ps.forEach(id => { notlar[id] = { n: Math.round((5.5 + rnd() * 3.5) * 10) / 10 }; });
  for (let i = 0; i < 6; i++) { const id = ps[Math.floor(rnd() * ps.length)]; stat[id] = stat[id] || { g: 0, a: 0 }; stat[id][rnd() < .6 ? "g" : "a"]++; }
  q(`insert into public.matches (date, state, kind, stats, notes, finished_at, team_id) values ('${tarih}', 'bitti', 'ic', ${lit(stat)}, ${lit(notlar)}, '${tarih} 22:10+03', 1)`);
}
const ADLAR = ["Poyraz FK", "Kartal SK", "Demir Çelik", "Yıldız Gücü", "Rüzgâr 07", "Boğaz Spor", "Kuzey Yıldızı", "Mavi Şimşek",
  "Çınar Gençlik", "Liman SK", "Tepe Gücü", "Anadolu Kaplanları", "Deniz Feneri", "Kızıl Kartal", "Sahil 34", "Gece Kuşları"];

try {
  kur();
  q(fs.readFileSync(path.join(kok, "tests/kulube-mac-kur.sql"), "utf8"));
  // test dönemine göre: test bayrağı açık, izin listesinde deneme kullanıcıları; 4 gerçek menajer + 12 bot
  q("select kt_sezon_kur(4)");
  q("update kulube.test set acik = true, izin = array(select kt_uye(i) from generate_series(0, 4) i)");
  q(OYUNCU.map((a, i) => `update public.players set name = '${a}' where name = 'M${i + 1}';`).join("\n"));
  q(ADLAR.slice(0, 4).map((a, i) => `update kulube.kulup set ad = '${a}' where user_id = kt_uye(${i + 1});`).join("\n"));
  const bt = kb(uye(0), "public.kb_test_bot(12)");
  if (!bt.ok) throw new Error("bot kurulamadı: " + JSON.stringify(bt));
  const ac = kb(uye(0), "public.kb_sezon_ac('2027-02-01')");
  if (!ac.ok) throw new Error("sezon açılamadı: " + JSON.stringify(ac));
  // 3. haftanın Salısı 18.00'e kadar oynat (lig 5 tur, kupa 2 grup maçı)
  const bitis = Date.parse(tsi(2027, 2, 16, 18, 0));
  for (let gun = 0; gun <= 15; gun++) {
    for (const sa of ["00:00:30", "12:00:30", "21:00:30", "21:36", "21:45"]) {
      const [hh, mi, ss] = sa.split(":").map(Number);
      SAAT = new Date(Date.UTC(2027, 1, 1 + gun, hh - 3, mi, ss || 0)).toISOString();
      if (Date.parse(SAAT) > bitis) break;
      if (sa === "21:36") ilerlet();
      // her Pazartesi Yelek'te bir iç maç biter (notlar ve goller); sahadan kart, Haftanın oyuncusu ve çarpan bundan
      if (sa === "21:45" && gun % 7 === 0) gercekMac(new Date(Date.UTC(2027, 1, 1 + gun)).toISOString().slice(0, 10), gun);
      as(null, () => q("select kulube.tik(); select kulube.bildirim_tik();"));   // dakikalık işler (bildirim ve manşet taraması dahil)
    }
  }
  SAAT = tsi(2027, 2, 16, 18, 0);
  const ben = uye(1);
  // menajerin bu hafta yaptıkları: bir paket, antrenman, iki Meydan
  kb(ben, "public.kb_paket_ac(gen_random_uuid())");
  kb(ben, "public.kb_antrenman('sut')");
  const rakipler = j(`select jsonb_agg(id order by id) from kulube.kulup where team_id = 1 and not sistem and user_id is distinct from '${ben}'`);
  kb(ben, `public.kb_meydan_oku(${rakipler[0]}, gen_random_uuid())`);
  kb(ben, `public.kb_meydan_oku(${rakipler[2]}, gen_random_uuid())`);
  ilerlet();
  q(`select kt_kadro(kt_kulup(1), (select id from kulube.sezon where team_id = 1 order by no desc limit 1))`);
  kb(uye(2), `public.kb_nabiz()`);   // 2. menajer "oyunda"
  // kaydedilecek cevaplar
  const v = { uretildi: new Date().toISOString(), saat: SAAT, ben: {} };
  const al = (ad, sql) => { v.ben[ad] = kb(ben, sql); };
  al("kb_ben", "public.kb_ben()");
  al("kb_pazar", "public.kb_pazar()");
  al("kb_sezon", "public.kb_sezon()");
  al("kb_tablo", "public.kb_tablo()");
  al("kb_fikstur", "public.kb_fikstur()");
  al("kb_saha", "public.kb_saha()");
  al("kb_nabiz", "public.kb_nabiz()");
  al("kb_gelen", "public.kb_gelen(false)");
  al("kb_gelen_arsiv", "public.kb_gelen(true)");
  al("kb_mansetler", "public.kb_mansetler()");
  al("kb_bildirim_turleri", "public.kb_bildirim_turleri()");
  al("kb_meydan_rakipler", "public.kb_meydan_rakipler()");
  const kartId = v.ben.kb_ben && v.ben.kb_ben.kartlar && v.ben.kb_ben.kartlar[0] && v.ben.kb_ben.kartlar[0].id;
  v.kart_gecmis = {};
  for (const c of (v.ben.kb_ben.kartlar || []).slice(0, 12)) v.kart_gecmis[c.id] = kb(ben, `public.kb_kart_gecmis(${c.id})`);
  const kim = v.ben.kb_ben && v.ben.kb_ben.kulup ? v.ben.kb_ben.kulup.id : null;
  v.kulupler = {};
  for (const id of rakipler) v.kulupler[id] = kb(ben, `public.kb_kulup(${id})`);
  // maçlar: benim son biten lig maçım, son Meydan maçım
  const sonLig = q(`select id from kulube.mac where tur = 'lig' and durum = 'bitti' and ${kim} in (ev, dep) order by zaman desc limit 1`);
  const sonMey = q(`select id from kulube.mac where tur = 'meydan' and durum = 'bitti' and ${kim} in (ev, dep) order by id desc limit 1`);
  v.maclar = {};
  for (const id of [sonLig, sonMey].filter(Boolean)) v.maclar[id] = kb(ben, `public.kb_mac(${id})`);
  // canlı maç için: sıradaki maçımı 21.30.01'de gerçek sunucu kuralıyla başlat (0. bölümde takımlar kilitlenir),
  // kilitli kaydı al. Deneme sayfası maçı aynı tohum ve takımlarla tarayıcıda bölüm bölüm sürdürür.
  const L = q(`select id from kulube.mac where durum = 'bekliyor' and ${kim} in (ev, dep) and tur in ('lig','kupa') order by zaman limit 1`);
  if (L) {
    const z = j(`select to_jsonb(zaman) from kulube.mac where id = ${L}`);
    SAAT = new Date(Date.parse(z) + 1000).toISOString();
    ilerlet();
    v.canli = { kayit: j(`select to_jsonb(m) - 'ham' from kulube.mac m where id = ${L}`), kb_mac: kb(ben, `public.kb_mac(${L})`) };
    SAAT = tsi(2027, 2, 16, 18, 0);
  }
  v.oyuncular = j("select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'pos', pos)) from public.players");
  v.yonetici = { kb_sezon: kb(uye(0), "public.kb_sezon()") };
  try { v.yonetici.kb_test_durum = kb(uye(0), "public.kb_test_durum()"); } catch (_) { v.yonetici.kb_test_durum = null; }
  fs.mkdirSync(path.dirname(CIKIS), { recursive: true });
  fs.writeFileSync(CIKIS, JSON.stringify(v, null, 1) + "\n");
  console.log("yazıldı: " + path.relative(kok, CIKIS) + " (" + Math.round(fs.statSync(CIKIS).size / 1024) + " KB)");
} finally {
  ps("postgres", `drop database if exists ${DB}`);
}
