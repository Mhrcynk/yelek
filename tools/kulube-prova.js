// Kulübe · yerel prova: yerel Postgres'te kullanıcı + n bot, hızlı test sezonu (1 oyun haftası = 1 gerçek gün), gerçek motor,
// "o haftanın gerçek maçı" eski maç verisiyle. Canlıya bağlanmaz. Sunucu işlevlerinin yaptığını (kulube-mac, kulube-bot) aynı dosyalarla yapar.
// Kullanım: node tools/kulube-prova.js <veritabanı> <veri.json> [bot=16] [başlangıç=2026-12-14]
//   veritabanı: göçleri uygulanmış, boş (tools/kulube-sunucu-test.sh'deki ortam + göçler).
//   veri.json: adsız eski maç verisi {oyuncular: [[kod, pos, epos, attrs, misafir?]], maclar: [[tarih, bitiş, maçın adamı, {kod: [not, gol, asist]}]]}.
//   Canlıdan yalnız okunarak hazırlanır; depoya girmez (kişi bazlı veri).
// Çıktı: her oyun haftasında işlenen eski maç, sahadan kart adayları ve Haftanın oyuncusu (mevkiyle), sezon sonunda mevkiye göre çarpan,
// botların işleri, maçlar, hatalar.
const { spawnSync } = require("child_process");
const fs = require("fs");
const K = require("../kulube/motor.js"), O = require("../kulube/oynat.js"), B = require("../kulube/bot.js");
const [DB, VERI, BOT = "16", BAS = "2026-12-14"] = process.argv.slice(2);
if (!DB || !VERI) { console.log("kullanım: node tools/kulube-prova.js <veritabanı> <veri.json> [bot=16] [başlangıç=2026-12-14]"); process.exit(2); }
const V = JSON.parse(fs.readFileSync(VERI, "utf8"));
const uye = i => "00000000-0000-4000-8000-" + String(i).padStart(12, "0");
let SAAT = null, KIM = null;
function q(sql) {
  let on = "";
  if (SAAT) on += `select set_config('kulube.test_saat', '${SAAT}', false);`;
  if (KIM === "servis") on += `select set_config('request.jwt.claims', '{"role":"service_role"}', false);`;
  else if (KIM) on += `select set_config('request.jwt.claims', '{"sub":"${KIM}"}', false); select set_config('request.headers', '{"x-team":"1"}', false); set role authenticated;`;
  const r = spawnSync("psql", ["-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", "-d", DB], { input: on + "\n" + sql, encoding: "utf8", maxBuffer: 1 << 26 });
  if (r.status) throw new Error(r.stderr + "\n" + sql.slice(0, 300));
  const s = r.stdout.split("\n").filter(x => x !== "");
  return s.length ? s[s.length - 1] : "";
}
const j = sql => JSON.parse(q(sql) || "null");
const lit = o => "$j$" + JSON.stringify(o) + "$j$::jsonb";
function as(kim, f) { const k = KIM; KIM = kim; try { return f(); } finally { KIM = k; } }
let tohum = 777;
const r = () => { tohum = (tohum * 1103515245 + 12345) % 2147483648; return tohum / 2147483648; };

function ilerlet() {
  return as("servis", () => {
    let n = 0;
    for (let tur = 0; tur < 3; tur++) {
      const al = j("select public.kbs_oynat_al(100)");
      if (!al.length) break;
      let cak = 0;
      for (const kayit of al) { const y = j(`select public.kbs_oynat_yaz(${lit(O.isle(K, kayit))})`); if (y.ok) n++; else cak++; }
      if (!cak) break;
    }
    return n;
  });
}
function botIs() {
  return as("servis", () => {
    for (let tur = 0; tur < 5; tur++) {
      const al = j("select public.kbs_bot_al(50)");
      if (!al.length) break;
      for (const d of al) { const k = B.karar(K, d, r); j(`select public.kbs_bot_yap(${lit({ kulup: d.kulup, gun: d.gun, islemler: k.islemler, durum: k.durum })})`); }
    }
  });
}

// ---------- veri ----------
const oy = V.oyuncular.map(([kod, pos, epos, attrs, misafir]) => ({ kod, pos, epos, attrs, misafir: !!misafir }));
q(`insert into public.players (name, pos, epos, attrs, guest, team_id) select x->>'kod', x->>'pos', x->>'epos', x->'attrs', (x->>'misafir')::boolean, 1
   from jsonb_array_elements(${lit(oy)}) x`);
const kim = JSON.parse(q("select jsonb_object_agg(name, id) from public.players where team_id = 1"));
const mevki = JSON.parse(q("select jsonb_object_agg(id, kulube.mevki(pos, epos)) from public.players where team_id = 1"));
const kod = Object.fromEntries(Object.entries(kim).map(([k, v]) => [v, k]));
for (const [tarih, bitis, motm, notlar] of V.maclar) {
  const n = {}, st = {};
  for (const [k, [nt, g, a]] of Object.entries(notlar)) { n[kim[k]] = { n: nt }; st[kim[k]] = { g, a }; }
  q(`insert into public.matches (date, state, kind, stats, notes, motm, finished_at, team_id)
     values ('${tarih}', 'bitti', 'ic', ${lit(st)}, ${lit(n)}, '${kim[motm]}', '${bitis}', 1)`);
}
q(`insert into private.members (user_id, role, status, team_id) values ('${uye(0)}', 'yonetici', 'onayli', 1);
   update kulube.test set acik = true, izin = array['${uye(0)}']::uuid[];`);
const gunBas = Date.parse(BAS + "T00:00:00+03:00");
const an = (gun, dk) => new Date(gunBas + (gun * 1440 + dk) * 60000).toISOString();
SAAT = an(-1, 600);
as(uye(0), () => { q("select public.kb_kulup_ac('Prova Kulübü')"); q(`select public.kb_test_bot(${+BOT})`); q(`select public.kb_test_sezon('${BAS}', true)`); });
const SZ = +q("select id from kulube.sezon order by id desc limit 1");

// ---------- sezon: 8 gün, 10 dk adımla ----------
const t0 = Date.now();
for (let gun = 0; gun < 8; gun++) for (let dk = 0; dk < 1440; dk += 10) {
  SAAT = an(gun, dk);
  as(null, () => { q("select kulube.tik()"); q("select kulube.mac_dk()"); q("select kulube.bildirim_tik()"); });
  ilerlet(); botIs();
}
SAAT = an(8, 5);
as(null, () => { q("select kulube.tik()"); });
ilerlet();

// ---------- rapor ----------
const sez = j(`select to_jsonb(s) from kulube.sezon s where id = ${SZ}`);
const kaynakSira = JSON.parse(q("select jsonb_agg(id order by finished_at, id) from public.matches where team_id = 1"));
const haftalar = j(`select jsonb_agg(jsonb_build_object('hafta', e.hafta, 'kaynak', e.kaynak, 'saat', to_char(e.zaman at time zone 'Europe/Istanbul', 'HH24:MI'),
  'adaylar', (select adaylar from kulube.saha_secim x where x.match_id = e.olay limit 1),
  'ho', (select player_id from kulube.hafta_oyuncu h where h.sezon_id = e.sezon_id and h.hafta = e.hafta),
  'artirma', (select jsonb_build_object('fiyat', a.fiyat, 'kazanan_bot', k.bot) from kulube.artirma a left join kulube.kulup k on k.id = a.kazanan
              where a.sezon_id = e.sezon_id and a.hafta = e.hafta)) order by e.hafta) from kulube.eski_mac e where e.sezon_id = ${SZ}`) || [];
console.log(`Prova: kullanıcı + ${BOT} bot, hızlı sezon ${BAS} (${Math.round((Date.now() - t0) / 1000)} sn). Sezon durumu: ${sez.durum}.`);
console.log("Hafta | eski maç | saat | sahadan kart adayları (mevki) | Haftanın oyuncusu | artırma");
for (const h of haftalar) {
  const ad = (h.adaylar || []).map(p => `${kod[p]} ${mevki[p]}`).join(", ");
  console.log(`${h.hafta} | ${kaynakSira.indexOf(h.kaynak) + 1}. maç | ${h.saat} | ${ad} | ${h.ho ? kod[h.ho] + " " + mevki[h.ho] : "-"} | ` +
              (h.artirma ? `${h.artirma.fiyat ?? "-"} Ter, ${h.artirma.kazanan_bot ? "bot" : h.artirma.kazanan_bot === false ? "kullanıcı" : "kazanan yok"}` : "-"));
}
const adayMevki = {}, hoMevki = {};
for (const h of haftalar) { for (const p of h.adaylar || []) adayMevki[mevki[p]] = (adayMevki[mevki[p]] || 0) + 1; if (h.ho) hoMevki[mevki[h.ho]] = (hoMevki[mevki[h.ho]] || 0) + 1; }
console.log("Aday mevkileri:", JSON.stringify(adayMevki), "· Haftanın oyuncusu mevkileri:", JSON.stringify(hoMevki));
console.log("Çarpan, maç başı değişim (mevkiye göre):",
  JSON.stringify(j(`select jsonb_object_agg(mv, jsonb_build_object('mac_basi_degisim', d, 'sinira_takilan', s)) from (
    select kulube.mevki(p.pos, p.epos) mv, round(avg(g.degisim), 2) d, count(*) filter (where g.sinir) s
    from kulube.deger_gecmis g join public.players p on p.id = g.player_id where g.sezon_id = ${SZ} group by 1) z`)));
const son = j(`select jsonb_object_agg(mv, jsonb_build_object('ort', ort, 'en_az', en_az, 'en_cok', en_cok)) from (
  select mv, round(avg(sonra), 1) ort, min(sonra) en_az, max(sonra) en_cok from (
    select distinct on (g.player_id) kulube.mevki(p.pos, p.epos) mv, g.sonra from kulube.deger_gecmis g join public.players p on p.id = g.player_id
    where g.sezon_id = ${SZ} order by g.player_id, g.zaman desc, g.id desc) a group by 1) z`);
console.log("Sezon sonundaki çarpan (oynayan oyuncunun son değeri):", JSON.stringify(son));
const isler = j(`select jsonb_object_agg(t, n) from (select e->>'tur' t, count(*) filter (where (e->>'ok')::boolean) n from kulube.bot_is, jsonb_array_elements(sonuc) e group by 1) z`);
console.log("Botların başarılı işlemleri:", JSON.stringify(isler));
const saha = j(`select jsonb_object_agg(durum, n) from (select durum, count(*) n from kulube.saha_secim where sezon_id = ${SZ} group by 1) z`);
console.log("Sahadan kart seçimleri:", JSON.stringify(saha));
console.log("Maçlar:", JSON.stringify(j(`select jsonb_object_agg(tur, n) from (select tur, count(*) n from kulube.mac where sezon_id = ${SZ} and durum = 'bitti' group by 1) z`)),
  "· bitmemiş lig/kupa:", q(`select count(*) from kulube.mac where sezon_id = ${SZ} and tur in ('lig','kupa') and durum <> 'bitti'`),
  "· iş hatası:", q("select count(*) from kulube.is_hata"),
  "· Ter defteri tutarsız kulüp:", q("select count(*) from kulube.kulup k where k.ter <> (select coalesce(sum(miktar),0) from kulube.ter_hareket h where h.kulup_id = k.id)"));
console.log("Bildirimler (kullanıcı, gerçek gün başına gönderilen):", JSON.stringify(j(`select jsonb_agg(n order by h) from (select oyun_hafta h, count(*) n from kulube.bildirim
  where user_id = '${uye(0)}' and durum = 'gonderildi' group by 1) z`)), "· düşen (neden):", JSON.stringify(j(`select jsonb_object_agg(neden, n) from (select neden, count(*) n
  from kulube.bildirim where durum = 'dustu' group by 1) z`)));
console.log("Manşetler (tür):", JSON.stringify(j(`select jsonb_object_agg(tur, n) from (select tur, count(*) n from kulube.manset where sezon_id = ${SZ} group by 1) z`)));
