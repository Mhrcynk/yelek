// Kulübe · yerel prova: yerel Postgres'te kullanıcı + n bot, hızlı test sezonu (1 oyun haftası = 1 gerçek gün), gerçek motor,
// "o haftanın gerçek maçı" eski maç verisiyle. Canlıya bağlanmaz. Sunucu işlevlerinin yaptığını (kulube-mac, kulube-bot) aynı dosyalarla yapar.
// Kullanım: node tools/kulube-prova.js <veritabanı> <veri.json> [bot=16] [başlangıç=2026-12-14] [sona]
//   KULUBE_DURDUR=gün:dakika ortam değişkeni: sezonu o anda kb_test_durdur ile keser, sonra durdurma ve silme provasını yapar (bkz. sonda).
//   KULUBE_DOKUN=1: kullanıcı her "maça 15 dk" bildirimine dokunur ama maçı izlemez (haftalık yükün en kötü satırı).
//   sona: kullanıcı kulübünü botlardan sonra kurar (bot 24 ise kullanıcı 25. kulüp: "sezon dolu" provası).
//   veritabanı: göçleri uygulanmış, boş (tools/kulube-sunucu-test.sh'deki ortam + göçler).
//   veri.json: adsız eski maç verisi {oyuncular: [[kod, pos, epos, attrs, misafir?]], maclar: [[tarih, bitiş, maçın adamı, {kod: [not, gol, asist]}]]}.
//   Canlıdan yalnız okunarak hazırlanır; depoya girmez (kişi bazlı veri).
// Çıktı: her oyun haftasında işlenen eski maç, sahadan kart adayları ve Haftanın oyuncusu (mevkiyle), sezon sonunda mevkiye göre çarpan,
// botların işleri, maçlar, hatalar.
const { spawnSync } = require("child_process");
const fs = require("fs");
const K = require("../kulube/motor.js"), O = require("../kulube/oynat.js"), B = require("../kulube/bot.js");
const [DB, VERI, BOT = "16", BAS = "2026-12-14", SONA] = process.argv.slice(2);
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
as(uye(0), () => {
  if (SONA) { q(`select public.kb_test_bot(${+BOT})`); q("select public.kb_kulup_ac('Prova Kulübü')"); }
  else { q("select public.kb_kulup_ac('Prova Kulübü')"); q(`select public.kb_test_bot(${+BOT})`); }
  q(`select public.kb_test_sezon('${BAS}', true)`);
});
const SZ = +q("select id from kulube.sezon order by id desc limit 1");

// ---------- sezon: 8 gün, 10 dk adımla ----------
const t0 = Date.now(), EN = { es: 0, sure: 0, n: 0, an: null };
const DUR = process.env.KULUBE_DURDUR ? process.env.KULUBE_DURDUR.split(":").map(Number) : null;
sezon: for (let gun = 0; gun < 8; gun++) for (let dk = 0; dk < 1440; dk += 10) {
  if (DUR && gun * 1440 + dk >= DUR[0] * 1440 + DUR[1]) break sezon;
  SAAT = an(gun, dk);
  as(null, () => { q("select kulube.tik()"); q("select kulube.mac_dk()"); q("select kulube.bildirim_tik()"); });
  if (process.env.KULUBE_DOKUN) q(`update kulube.bildirim set acildi = kulube.simdi() where user_id = '${uye(0)}' and tur = 'mac15' and durum = 'gonderildi' and acildi is null`);
  const es = +q("select count(*) from kulube.mac where durum = 'oynuyor' and tur in ('lig','kupa')");
  const t1 = Date.now(), n = ilerlet(), sure = Date.now() - t1;
  if (es > EN.es || (es === EN.es && sure > EN.sure)) Object.assign(EN, { es, sure, n, an: SAAT });
  botIs();
}
if (DUR) { durdurmaProvasi(); process.exit(0); }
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
console.log("Eş zamanlı maç (en çok):", EN.es, "· o adımda işlenen bölüm:", EN.n, "· süre:", EN.sure, "ms (yerelde, bütün maçların bir sonraki bölümü tek turda)");
const yapi = j(`select jsonb_build_object(
  'menajer', (select count(*) from kulube.sezon_kulup where sezon_id = ${SZ}),
  'sezon_dolu', (select coalesce(jsonb_agg(jsonb_build_object('sira', d.sira, 'bot', k.bot)), '[]') from kulube.sezon_dolu d join kulube.kulup k on k.id = d.kulup_id where d.sezon_id = ${SZ}),
  'lig_mac_takim_basi', (select jsonb_agg(distinct n) from (select k, count(*) n from kulube.fikstur f, lateral (values (f.ev), (f.dep)) v(k) where f.sezon_id = ${SZ} and f.tur = 'lig' group by k) z),
  'lig_takim', (select count(distinct k) from kulube.fikstur f, lateral (values (f.ev), (f.dep)) v(k) where f.sezon_id = ${SZ} and f.tur = 'lig'),
  'kupa_grup', (select count(distinct grup) from kulube.kupa_grup where sezon_id = ${SZ}),
  'kupa_grup_takim', (select count(*) from kulube.kupa_grup where sezon_id = ${SZ}),
  'kupa2_takim', (select count(distinct k) from kulube.fikstur f, lateral (values (f.ev), (f.dep)) v(k) where f.sezon_id = ${SZ} and f.tur = 'kupa2' and k is not null),
  'bitmemis_fikstur', (select count(*) from kulube.fikstur f left join kulube.mac m on m.id = f.mac_id where f.sezon_id = ${SZ} and (m.id is null or m.durum <> 'bitti')))`);
console.log("Sezon yapısı:", JSON.stringify(yapi));
console.log("Kullanıcıya gerçek gün (oyun haftası) başına, türe göre:", JSON.stringify(j(`select jsonb_object_agg(g, t order by g) from (select to_char(oyun_hafta, 'DD.MM') g,
  jsonb_object_agg(tur, n) t from (select oyun_hafta, tur, count(*) n from kulube.bildirim where user_id = '${uye(0)}' and durum in ('gonderildi', 'birlesti') group by 1, 2) a group by 1) z`)));
console.log("Kullanıcıya giden bildirim türleri:", JSON.stringify(j(`select jsonb_object_agg(tur, n) from (select tur, count(*) n from kulube.bildirim where user_id = '${uye(0)}' and durum = 'gonderildi' group by 1) z`)),
  "· sezon açıldı metni:", JSON.stringify(q(`select metin from kulube.bildirim where user_id = '${uye(0)}' and tur = 'sezon_acildi' and durum = 'gonderildi' limit 1`)),
  "· kullanıcı dışına giden:", q(`select count(*) from kulube.bildirim where durum = 'gonderildi' and user_id <> '${uye(0)}'`));
console.log("Kullanıcı kulübü:", JSON.stringify(as(uye(0), () => j("select jsonb_build_object('yer', x->'yer', 'sira', x->'sira', 'dolu', x->'dolu', 'menajer', x->'menajer') from public.kb_sezon() x"))));

// ---------- durdurma ve silme provası (KULUBE_DURDUR) ----------
function durdurmaProvasi() {
  const say = () => j(`select jsonb_build_object('oynuyor', (select count(*) from kulube.mac where durum = 'oynuyor'),
    'bekleyen_mac', (select count(*) from kulube.mac where durum = 'bekliyor' and tur in ('lig','kupa')),
    'bekleyen_bildirim', (select count(*) from kulube.bildirim where durum = 'bekliyor'),
    'acik_artirma', (select count(*) from kulube.artirma where durum = 'acik'),
    'yelek_mac', (select count(*) from public.matches), 'yelek_oyuncu', (select count(*) from public.players), 'uye', (select count(*) from private.members))`);
  const once = say();
  console.log(`Durdurma provası: an ${SAAT}. Önce:`, JSON.stringify(once));
  const d = as(uye(0), () => j("select public.kb_test_durdur()"));
  console.log("kb_test_durdur:", JSON.stringify(d));
  // durdurduktan sonra 2 saat daha zaman akar: hiçbir maç başlamamalı, bildirim gitmemeli, Ter değişmemeli
  const hOnce = +q("select coalesce(max(id), 0) from kulube.ter_hareket"), terOnce = q("select sum(ter) from kulube.kulup"), bOnce = q("select count(*) from kulube.bildirim where durum = 'gonderildi'");
  const [g, m] = DUR;
  for (let dk = 10; dk <= 120; dk += 10) { SAAT = an(g, m + dk); as(null, () => { q("select kulube.tik()"); q("select kulube.mac_dk()"); q("select kulube.bildirim_tik()"); }); ilerlet(); botIs(); }
  const sonra = say();
  console.log("Sonra (2 saat zaman aktı):", JSON.stringify(sonra), "· Ter değişti mi:", terOnce !== q("select sum(ter) from kulube.kulup"),
    "· yeni Ter hareketi (neden):", JSON.stringify(j(`select jsonb_object_agg(neden, jsonb_build_array(n, t)) from (select neden, count(*) n, sum(miktar) t from kulube.ter_hareket where id > ${hOnce} group by 1) z`)),
    "· yeni gönderilen bildirim:", +q("select count(*) from kulube.bildirim where durum = 'gonderildi'") - +bOnce,
    "· düşen bildirim (neden):", JSON.stringify(j("select jsonb_object_agg(coalesce(neden,'-'), n) from (select neden, count(*) n from kulube.bildirim where durum = 'dustu' group by 1) z")),
    "· sezon:", JSON.stringify(j("select jsonb_build_object('durum', durum, 'durduruldu', durduruldu) from kulube.sezon order by id desc limit 1")),
    "· iş hatası:", q("select count(*) from kulube.is_hata"));
  // yeniden açılabiliyor mu (durdurmadan sonra yeni test sezonu)
  const yeni = as(uye(0), () => j(`select public.kb_test_sezon('${new Date(an(g + 1, 0)).toISOString().slice(0, 10)}', true)`));
  console.log("Yeni test sezonu açılıyor mu:", JSON.stringify(yeni));
  const sil0 = as(uye(0), () => j("select public.kb_test_sil('yanlış')"));
  const sil1 = as(uye(0), () => j("select public.kb_test_durdur()"));   // kurulumdaki sezonu siler
  const sil2 = as(uye(0), () => j("select public.kb_test_sil('Kulübe test verisini sil')"));
  console.log("Silme: yanlış onay →", JSON.stringify(sil0), "· kurulumdaki sezon durdur →", JSON.stringify(sil1), "· sil →", JSON.stringify(sil2));
  const dolu = j(`select coalesce(jsonb_object_agg(c.relname, n), '{}') from pg_class c, lateral (select (xpath('//n/text()', query_to_xml('select count(*) n from kulube.' || quote_ident(c.relname), false, false, '')))[1]::text::int n) z
    where c.relnamespace = 'kulube'::regnamespace and c.relkind = 'r' and n > 0`);
  const yedek = sil2.yedek ? +q(`select count(*) from pg_class where relnamespace = '${sil2.yedek}'::regnamespace and relkind = 'r'`) : 0;
  const yedekKulup = sil2.yedek ? +q(`select count(*) from ${sil2.yedek}.kulup`) : 0;
  console.log("Silmeden sonra dolu Kulübe tabloları:", JSON.stringify(dolu), "· bayrak:", q("select acik from kulube.test"),
    "· yedek tablo:", yedek, "· yedekteki kulüp:", yedekKulup, "· Yelek / üye değişmedi:", JSON.stringify(say()) , "önce:", JSON.stringify({ yelek_mac: once.yelek_mac, yelek_oyuncu: once.yelek_oyuncu, uye: once.uye }));
  const kapi = as(uye(0), () => j("select public.kb_kapi()"));
  const tekrar = as(uye(0), () => { try { return j("select public.kb_test_sil('Kulübe test verisini sil')"); } catch (e) { return { hata: e.message.split("\n")[0] }; } });
  console.log("Silmeden sonra kb_kapi:", JSON.stringify(kapi), "· ikinci silme:", JSON.stringify(tekrar));
  const tem = as(null, () => { SAAT = an(g + 31, 300); return q("select kulube.yedek_temizle()"); });
  console.log("31 gün sonra yedek_temizle:", tem, "· kalan yedek şeması:", q("select count(*) from pg_namespace where nspname like 'kulube_yedek_%'"));
}
