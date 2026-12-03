// Kulübe maç testleri (5. adım): yerel Postgres + gerçek motor, hızlandırılmış saatle. Canlıya bağlanmaz.
// Sunucu işlevinin yaptığını (kbs_oynat_al → oynat.isle → kbs_oynat_yaz) aynı dosyalarla burada yapar.
// Çalıştır: sh tools/kulube-sunucu-test.sh (bu dosyayı geçici veritabanıyla çağırır). Elle: node tests/kulube-mac.js <veritabanı>
const { spawnSync } = require("child_process");
const fs = require("fs"), path = require("path");
const K = require("../kulube/motor.js"), O = require("../kulube/oynat.js"), Z = require("../kulube/mac-izle.js");
const DB = process.argv[2];
if (!DB) { console.log("kullanım: node tests/kulube-mac.js <veritabanı>"); process.exit(2); }

let gecen = 0;
function ok(c, m) { if (!c) { console.log("BAŞARISIZ: " + m); process.exit(1); } gecen++; console.log("tamam  " + m); }
const uye = i => "00000000-0000-4000-8000-" + String(i).padStart(12, "0");
let SAAT = null, KIM = null;   // test saati (ISO) ve oturum (null: yetkili, "servis": sunucu işlevi, uuid: üye)
function q(sql) {
  let on = "";
  if (SAAT) on += `select set_config('kulube.test_saat', '${SAAT}', false);`;
  if (KIM === "servis") on += `select set_config('request.jwt.claims', '{"role":"service_role"}', false);`;
  else if (KIM) on += `select set_config('request.jwt.claims', '{"sub":"${KIM}"}', false); select set_config('request.headers', '{"x-team":"1"}', false); set role authenticated;`;
  const r = spawnSync("psql", ["-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", "-d", DB], { input: on + "\n" + sql, encoding: "utf8" });
  if (r.status) throw new Error(r.stderr + "\n" + sql.slice(0, 300));
  const satir = r.stdout.split("\n").filter(x => x !== "");
  return satir.length ? satir[satir.length - 1] : "";
}
const j = sql => JSON.parse(q(sql) || "null");
// anahtar sırasından bağımsız JSON (veritabanı jsonb anahtarları yeniden sıralar)
const kanon = x => JSON.stringify(x, (k, v) => v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(a => [a, v[a]])) : v);
const lit = o => "$j$" + JSON.stringify(o) + "$j$::jsonb";
const saat = (iso, ek = 0) => new Date(Date.parse(iso) + ek * 1000).toISOString();
function as(kim, f) { const k = KIM; KIM = kim; try { return f(); } finally { KIM = k; } }

// sunucu işlevinin yaptığı: vakti gelen bölümleri oynat ve yaz
function ilerlet() {
  return as("servis", () => {
    let yazilan = 0, biten = 0;
    for (let tur = 0; tur < 3; tur++) {
      const al = j("select public.kbs_oynat_al(40)");
      if (!al.length) break;
      let cak = 0;
      for (const kayit of al) {
        const y = j(`select public.kbs_oynat_yaz(${lit(O.isle(K, kayit))})`);
        if (y.ok) { yazilan++; if (y.bitti) biten++; } else cak++;
      }
      if (!cak) break;
    }
    return { yazilan, biten };
  });
}
const mac = id => j(`select to_jsonb(m) from kulube.mac m where id = ${id}`);
const kb = (kim, sql) => as(kim, () => j("select " + sql));

// ---------- kurulum ----------
q(fs.readFileSync(path.join(__dirname, "kulube-mac-kur.sql"), "utf8"));
const S1 = "2027-01-12T18:30:00Z";   // Salı 21.30 TSİ

// ---------- 1. lig maçı: zaman çizelgesi, hamle, burada, maç sonu ----------
const L = +q(`select kt_mac_ac(1, 2, 'lig', '${S1}', 'tohum-lig-1')`);
SAAT = saat(S1, -60);
ok(ilerlet().yazilan === 0 && mac(L).bolum === 0, "21.29'da hiçbir bölüm yazılmıyor");
ok(kb(uye(1), `public.kb_mac_burada(${L}, true)`).b === 0, "maçtan önce açılan ekran 0. bölümden \"burada\" yazılıyor");
ok(as(null, () => q(`select kulube.mac_penceresi()`)) === "t", "maç penceresi 21.29'da açık (5 sn'lik iş açılır)");
SAAT = saat(S1, -200);
ok(q(`select kulube.mac_penceresi()`) === "f", "maçtan 3 dk önce pencere kapalı");
SAAT = saat(S1, 1);
// üç çağıran aynı anda: üçü de aynı veriyi alır, yalnız biri yazar
const al3 = as("servis", () => [j("select public.kbs_oynat_al(40)"), j("select public.kbs_oynat_al(40)"), j("select public.kbs_oynat_al(40)")]);
const yaz3 = as("servis", () => al3.map(a => j(`select public.kbs_oynat_yaz(${lit(O.isle(K, a.find(x => x.id === L)))})`)));
ok(yaz3.filter(y => y.ok).length === 1 && mac(L).bolum === 1, "aynı bölüm üç yerden çağrılınca bir kez yazılıyor");
let m = mac(L);
ok(m.ev_takim && m.dep_takim && m.ham && m.durum === "oynuyor", "0. bölümle takımlar kilitlendi");
ok(kb(uye(1), `public.kb_kadro('{}', '{}', '{"dizilis":"2-2-2","tarz":"pas","tempo":"normal"}')`).error === "mac_suruyor", "maç başlayınca kadro değiştirilemiyor");
ok(ilerlet().yazilan === 0, "vakti gelmeyen bölüm yazılmıyor (21.30.01'de yalnız 0. bölüm)");
// bölüm 0 sürerken gelen hamle 1. bölüme; 1. bölüm başladıktan sonra (yazılmadan önce) gelen hamle 2. bölüme
SAAT = saat(S1, 10);
let h = kb(uye(1), `public.kb_mac_hamle(${L}, '{"tur":"ayar","ayar":"tarz","deger":"kontra"}', gen_random_uuid())`);
ok(h.ok && h.b === 1 && h.hak === 2, "0. bölüm sürerken gelen hamle 1. bölüme gidiyor, hak 2 kaldı");
SAAT = saat(S1, 26);
h = kb(uye(1), `public.kb_mac_hamle(${L}, '{"tur":"ayar","ayar":"tempo","deger":"yuksek"}', gen_random_uuid())`);
ok(h.ok && h.b === 2, "1. bölüm başladıktan sonra (henüz yazılmamışken) gelen hamle 2. bölüme gidiyor");
SAAT = saat(S1, 28); ilerlet();
m = mac(L);
ok(m.bolum === 2 && m.sonuc === null, "1. bölüm yazıldı");
ok(m.olaylar.some(o => o.tur === "ayar_degisikligi" && o.deger === "kontra") && !m.olaylar.some(o => o.tur === "ayar_degisikligi" && o.deger === "yuksek"),
  "1. bölümde yalnız kendi bölümüne düşen hamle uygulandı");
// okuma ile yazma arasında araya giren (oynatılan bölüme düşen) girdi: yazma reddedilir, yeniden oynatılır
SAAT = saat(S1, 50.5);
const a1 = as("servis", () => j("select public.kbs_oynat_al(40)")).find(x => x.id === L);
SAAT = saat(S1, 49.9);
kb(uye(2), `public.kb_mac_hamle(${L}, '{"tur":"ayar","ayar":"tarz","deger":"baski"}', gen_random_uuid())`);
SAAT = saat(S1, 50.6);
ok(as("servis", () => j(`select public.kbs_oynat_yaz(${lit(O.isle(K, a1))})`)).error === "cakisma", "okuma ile yazma arasında o bölüme girdi gelirse yazma reddediliyor");
ilerlet();
m = mac(L);
ok(m.bolum === 3 && m.olaylar.some(o => o.tur === "ayar_degisikligi" && o.taraf === 1 && o.deger === "baski"), "yeniden oynatılınca araya giren hamle de uygulandı");
// hak
SAAT = saat(S1, 55);
kb(uye(1), `public.kb_mac_hamle(${L}, '{"tur":"ayar","ayar":"dizilis","deger":"3-2-1"}', gen_random_uuid())`);
ok(kb(uye(1), `public.kb_mac_hamle(${L}, '{"tur":"ayar","ayar":"tempo","deger":"normal"}', gen_random_uuid())`).error === "hak", "3 haktan sonra hamle reddediliyor");
ok(kb(uye(3), `public.kb_mac_hamle(${L}, '{"tur":"ayar","ayar":"tempo","deger":"normal"}', gen_random_uuid())`).error === "taraf", "maçta olmayan hamle yapamıyor");
// görünürlük
const g1 = kb(uye(1), `public.kb_mac(${L})`), g2 = kb(uye(2), `public.kb_mac(${L})`), g3 = kb(uye(3), `public.kb_mac(${L})`);
ok(!("tohum" in g1) && g1.takim && g1.rakip && g1.rakip.sahada.length === 7 && !JSON.stringify(g1.rakip).includes("reyting") && !("guc" in g1.rakip),
  "oynanırken tohum gizli; rakibin sahadakileri var, gücü ve reytingi yok");
ok(g2.girdiler.every(x => x.taraf === 1 || x.b < g2.bolum), "rakibin bölümü başlamamış hamlesi görünmüyor");
ok(g3.taraf === -1 && !g3.takim && g3.olaylar.length === g1.olaylar.length, "izleyici olayları görüyor, takımları görmüyor");
ok(kb(uye(1), `public.kb_mac(${L}, ${g1.olay_n - 3})`).olaylar.length === 3, "yalnız yeni olaylar istenebiliyor");
// burada: 40 sn ses vermeyen "yok" sayılır
SAAT = saat(S1, 56); kb(uye(2), `public.kb_mac_burada(${L}, true)`);
SAAT = saat(S1, 97); ilerlet();
m = mac(L);
const git = m.girdiler.find(x => x.taraf === 1 && x.tur === "git");
ok(git && git.b === 4 && git.neden === "sessiz", "40 sn \"buradayım\" demeyen menajer sıradaki bölümden \"yok\" sayılıyor");
SAAT = saat(S1, 98);
ok(kb(uye(2), `public.kb_mac_burada(${L}, true)`).b === 4 && mac(L).girdiler.filter(x => x.taraf === 1 && x.tur === "gel").pop().b === 4,
  "geri gelen menajer sıradaki bölümden \"burada\"");
ok(kb(uye(2), `public.kb_mac(${L})`).olaylar.length === mac(L).olaylar.length, "geri gelen o ana kadarki bütün olayları alıyor");
// maç sonu
const ter0 = j(`select jsonb_object_agg(id, ter) from kulube.kulup where id in (${m.ev}, ${m.dep})`);
SAAT = saat(S1, 301); ilerlet();
m = mac(L);
ok(m.durum === "bitti" && m.bolum === 12 && m.sonuc && m.bitis, "21.35'te son bölüm yazıldı, maç bitti");
const tk = O.tekrar(K, m);
ok(tk.hash === m.sonuc.hash && kanon(tk.olaylar) === kanon(m.olaylar), "tohum, takımlar ve girdilerle tekrar canlı maçla aynı (olaylar ve doğrulama kodu)");
const gb = kb(uye(1), `public.kb_mac(${L})`);
ok(gb.tohum === m.tohum && gb.ev_takim && gb.girdiler.length === m.girdiler.length && O.tekrar(K, Object.assign({}, gb)).hash === m.sonuc.hash,
  "maç bitince telefon tekrar için gereken her şeyi alıyor");
const gal = m.sonuc.galip, ter1 = j(`select jsonb_object_agg(id, ter) from kulube.kulup where id in (${m.ev}, ${m.dep})`);
const bek = t => Math.round((50 + (gal === t ? 40 : gal === -1 ? 15 : 0)) * (100 + 10 * (t === 0 ? 2 : 0)) / 100);   // ev sahibinin Stadyumu 3. seviye
const odenen = j(`select jsonb_object_agg(kulup_id, miktar) from kulube.ter_hareket where neden = 'mac_geliri' and ref = '${L}'`);
ok(odenen[m.ev] === bek(0) && odenen[m.dep] === bek(1) && ter1[m.ev] - ter0[m.ev] >= bek(0), "maç geliri: lig 50 + galibiyet 40 / beraberlik 15, Stadyum her seviyede +%10");
ok(+q(`select count(*) from kulube.ter_hareket where neden = 'mac_geliri' and ref = '${L}'`) === 2, "maç geliri bir kez ödendi");
ok(+q(`select count(*) from kulube.gelen g, jsonb_array_elements(g.kayitlar) e where g.kulup_id = ${m.ev} and e->>'metin' like '+${bek(0)} Ter · Maç geliri 50%'`) === 1, "gelen kutusunda maç geliri satırı");
ok(j(`select jsonb_array_length(hedefler) from kulube.sponsor where kulup_id = ${m.ev}`) === 3, "lig sonucu sponsor hedeflerine işlendi (haftanın 3 hedefi kuruldu)");
ok(j(`select son_plan from kulube.kulup where id = ${m.ev}`).dizilis === m.ev_takim.plan.dizilis
   && j(`select jsonb_array_length(son_ilk7) from kulube.kulup where id = ${m.dep}`) === 7, "son resmî maç planı ve ilk 7 güncellendi");
const kd = j(`select kondisyon from kulube.kulup where id = ${m.ev}`);
ok(Object.keys(m.sonuc.kalanKondisyon[0]).every(id => kd[id] === m.sonuc.kalanKondisyon[0][id]), "maç sonu kondisyon kulübe yazıldı");
ok(ilerlet().yazilan === 0 && +q(`select count(*) from kulube.ter_hareket where neden = 'mac_geliri' and ref = '${L}'`) === 2, "biten maç yeniden işlenmiyor");
SAAT = saat(S1, 20 * 60);
ok(q(`select kulube.mac_penceresi()`) === "f", "son maç bitince pencere kapanıyor (5 sn'lik iş kapanır)");

// ---------- 2. çökme: hiç çağrı gelmezse, sistem dönünce kaçan bölümler sırayla oynanır ----------
const S2 = "2027-01-14T18:30:00Z";
const C = +q(`select kt_mac_ac(3, 4, 'lig', '${S2}', 'tohum-cokme')`);
SAAT = saat(S2, 175); kb(uye(3), `public.kb_mac_burada(${C}, true)`);   // bölüm 7'den itibaren burada (sunucu kapalıyken)
SAAT = saat(S2, 400);
ok(q("select kulube.bekleyen_var()") === "t", "dakikalık iş gecikmiş maçı görüyor (dürter)");
ilerlet();
m = mac(C);
ok(m.durum === "bitti", "sistem dönünce kaçan 12 bölüm tek çağrıda oynandı");
ok(K.mac(m.ev_takim, m.dep_takim, "lig", m.tohum, { girdiler: m.girdiler }).hash === m.sonuc.hash, "sonuç, aynı girdilerle tek seferde oynanan maçla aynı");
ok(m.girdiler.length === 1 && m.girdiler[0].b === 8, "kapalıyken gelen \"burada\" saatine göre doğru bölüme yazılmıştı");

// ---------- 3. canlı olmayan Meydan ----------
SAAT = "2027-01-13T10:00:00Z";
let r = kb(uye(5), `public.kb_meydan_oku(kt_kulup(${6}), gen_random_uuid())`);
ok(r.ok && r.canli === false, "rakip oyunda değilken Meydan canlı olmuyor");
ok(kb(uye(5), `public.kb_mac_hamle(${r.mac}, '{"tur":"ayar","ayar":"tempo","deger":"yuksek"}', gen_random_uuid())`).error === "canli_degil", "canlı olmayan Meydan'da hamle yok");
const kdM = j(`select kondisyon from kulube.kulup where user_id = '${uye(5)}'`);
const mp0 = j(`select jsonb_object_agg(user_id, meydan_puan) from kulube.kulup where user_id in ('${uye(5)}', '${uye(6)}')`);
ilerlet();
m = mac(r.mac);
ok(m.durum === "bitti" && m.bolum === 12, "telefon dürtünce Meydan tek çağrıda oynandı");
ok(m.meydan_islendi, "Meydan sonucu işlendi");
const mp1 = j(`select jsonb_object_agg(user_id, meydan_puan) from kulube.kulup where user_id in ('${uye(5)}', '${uye(6)}')`);
ok(m.sonuc.galip === 0 ? mp1[uye(5)] > mp0[uye(5)] : mp1[uye(6)] === mp0[uye(6)] + 5, "Meydan puanı kazanana göre değişti");
ok(kanon(j(`select kondisyon from kulube.kulup where user_id = '${uye(5)}'`)) === kanon(kdM), "Meydan kondisyon harcamadı");
ok(q(`select kayitlar->-1->>'metin' from kulube.gelen where kulup_id = ${m.dep}`).startsWith("Hocam, bugün 1 meydan okuma geldi"), "savunana günlük toplu kayıt");

// ---------- 4. canlı Meydan: maç akşamı dışında, 5 sn'lik iş kapalı ----------
const SM = "2027-01-13T11:00:00Z";
function canliKur(a, b, bas) {
  SAAT = saat(bas, -20); kb(uye(b), "public.kb_nabiz()");
  SAAT = saat(bas, -5);
  const d = kb(uye(a), `public.kb_meydan_oku(kt_kulup(${b}), gen_random_uuid(), true)`);
  SAAT = saat(bas, 0);
  const dv = kb(uye(b), "public.kb_nabiz()");
  const kab = kb(uye(b), `public.kb_meydan_kabul(${d.mac}, true)`);
  return { d, dv, kab };
}
let cm = canliKur(7, 8, SM);
ok(cm.d.canli && cm.dv.davetler.some(x => x.mac === cm.d.mac), "rakip oyundayken canlı davet gidiyor, rakip davetini görüyor");
ok(cm.kab.ok && Date.parse(cm.kab.t0) === Date.parse(SM) + 5000, "kabul: 5 sn sonra başlıyor");
ok(q("select kulube.mac_penceresi()") === "f", "canlı Meydan saatinde 5 sn'lik iş kapalı (maç penceresi yok)");
m = mac(cm.d.mac);
ok(m.bolum_sn === 10 && m.canli && m.girdiler.filter(x => x.tur === "gel").length === 2, "canlı Meydan 10 sn'lik 12 bölüm, iki menajer de burada başlıyor");
// iki telefon: her biri kendi izleme kuralına göre (mac-izle.js) okur, dürter, 20 sn'de bir "buradayım" der
function telefonlar(id, ilk, son, kimler, kosul) {
  const t0 = Date.parse(mac(id).t0), durum = kimler.map(() => ({ son_durt: null, son_nabiz: null })), gec = [];
  for (let s = ilk; s <= son; s += 0.1) {
    const su = t0 + Math.round(s * 1000);
    SAAT = new Date(su).toISOString();
    for (let i = 0; i < kimler.length; i++) {
      if (kosul && !kosul(i, s)) continue;
      const g = kb(uye(kimler[i]), `public.kb_mac(${id}, 99999)`);
      const k = Z.karar(g, su, Object.assign({ ekranda: true, rnd: (i * 0.37 + s * 0.13) % 1 }, durum[i]));
      if (k.nabiz) { kb(uye(kimler[i]), `public.kb_mac_burada(${id}, true)`); durum[i].son_nabiz = su; }
      if (k.durt) {
        const once = mac(id).bolum; ilerlet(); durum[i].son_durt = su;
        const sonra = mac(id).bolum;
        for (let b = once; b < sonra; b++) gec.push((su - (t0 + b * 10000)) / 1000);
      }
    }
    if (mac(id).durum === "bitti") break;
    s += 0.4;   // telefonlar yarım saniyede bir bakıyor (test hızlı kalsın)
  }
  return gec;
}
const gecikme = telefonlar(cm.d.mac, 0, 130, [7, 8], (i, s) => i === 1 || s < 40);   // 7 numara 40. saniyede çıkıyor, 8 izlemeye devam
m = mac(cm.d.mac);
ok(m.durum === "bitti" && Date.parse(m.bitis) - Date.parse(m.t0) <= 112000, `canlı Meydan telefonların dürtmesiyle zamanında oynandı: son bölüm ${((Date.parse(m.bitis) - Date.parse(m.t0)) / 1000).toFixed(1)}. saniyede yazıldı, gösterim 120 sn`);
ok(Math.max(...gecikme) <= 1.5, `her bölüm sınırından en çok ${Math.max(...gecikme).toFixed(1)} sn sonra yazıldı (sunucu işlevinin süresi hariç)`);
ok(m.meydan_islendi && O.tekrar(K, m).hash === m.sonuc.hash, "canlı Meydan sonucu işlendi; tekrar aynı");
const git7 = m.girdiler.find(x => x.taraf === 0 && x.tur === "git");
ok(git7 && git7.b === 7, `çıkan menajer son "buradayım"dan (20. sn) 40 sn sonra "yok" sayıldı (${git7 && git7.b}. bölümden itibaren talimatı oynar); öbür telefon maçı tek başına ilerletti`);
// canlı Meydan'da hamle
const SM2 = "2027-01-13T12:00:00Z";
cm = canliKur(9, 10, SM2);
SAAT = saat(SM2, 5.3); ilerlet();
SAAT = saat(SM2, 5 + 12);
h = kb(uye(9), `public.kb_mac_hamle(${cm.d.mac}, '{"tur":"ayar","ayar":"tarz","deger":"baski"}', gen_random_uuid())`);
ok(h.ok && h.b === 2, "canlı Meydan'da 1. bölüm sürerken gelen hamle 2. bölüme");
// iki telefon da 30. saniyede çıkıyor: bölümleri dakikalık iş ilerletir
telefonlar(cm.d.mac, 0, 30, [9, 10]);
let mm = mac(cm.d.mac);
const yaz30 = mm.bolum;
SAAT = saat(SM2, 5 + 45);
ok(mac(cm.d.mac).bolum === yaz30 && q("select kulube.bekleyen_var()") === "t", `iki telefon da çıkınca bölümler ilerlemiyor (${yaz30}. bölümde kaldı)`);
SAAT = "2027-01-13T12:01:00Z";   // sıradaki dakikalık iş (12.01)
ilerlet();
mm = mac(cm.d.mac);
ok(mm.bolum === 6, "dakikalık iş o ana kadar kaçan bölümleri oynattı");
SAAT = "2027-01-13T12:02:00Z"; ilerlet();
mm = mac(cm.d.mac);
ok(mm.durum === "bitti", "bir sonraki dakikalık iş maçı bitirdi (kimse izlemiyorken en çok 1 dk gecikme)");
ok(mm.durum === "bitti" && K.mac(mm.ev_takim, mm.dep_takim, "meydan", mm.tohum, { girdiler: mm.girdiler }).hash === mm.sonuc.hash,
  "canlı Meydan yarıda bırakılınca da sonuç girdilerle oynanan maçla aynı");
// davet süresi dolarsa hemen oynanır; ret de hemen oynatır
const SM3 = "2027-01-13T13:00:00Z";
SAAT = saat(SM3, -10); kb(uye(12), "public.kb_nabiz()");
SAAT = SM3;
const dv3 = kb(uye(11), `public.kb_meydan_oku(kt_kulup(${12}), gen_random_uuid(), true)`);
SAAT = saat(SM3, 30); ilerlet();
ok(mac(dv3.mac).durum === "davet", "davet 60 sn bekliyor");
SAAT = saat(SM3, 61);
ok(kb(uye(12), `public.kb_meydan_kabul(${dv3.mac}, true)`).error === "sure_doldu", "60 sn'den sonra kabul edilemiyor");
ilerlet();
ok(mac(dv3.mac).durum === "bitti" && !mac(dv3.mac).canli, "süresi dolan davet kayıtlı kadrolarla hemen oynandı");
SAAT = saat(SM3, 100); kb(uye(14), "public.kb_nabiz()");
const dv4 = kb(uye(13), `public.kb_meydan_oku(kt_kulup(${14}), gen_random_uuid(), true)`);
ok(kb(uye(14), `public.kb_meydan_kabul(${dv4.mac}, false)`).canli === false, "reddedilen davet hemen oynanacak");
ilerlet();
ok(mac(dv4.mac).durum === "bitti", "reddedilen davet hemen oynandı");

// ---------- 5. telefonun izleme kuralları (mac-izle.js) ----------
const ornek = { durum: "oynuyor", tur: "lig", t0: "2027-01-12T18:30:00Z", bolum_sn: 25, canli: false, bolum: 3, taraf: 0 };
const t0 = Date.parse(ornek.t0);
ok(Z.karar(ornek, t0 + 60000, {}).oku_ms === 76000 - 60000, "lig: bölüm yazılıysa sıradaki sınırdan 1 sn sonra okur");
ok(!Z.karar(ornek, t0 + 79000, {}).durt && Z.karar(ornek, t0 + 79000, {}).oku_ms === 2000, "lig: bölüm 4 sn gecikince dürtmez, 2 sn'de bir okur");
ok(Z.karar(ornek, t0 + 85500, {}).durt, "lig: bölüm 10 sn gecikince dürter");
ok(Z.karar(Object.assign({}, ornek, { canli: true, bolum_sn: 10, tur: "meydan" }), t0 + 30900, { rnd: 0.5 }).durt, "canlı Meydan: bölüm sınırından sonra (rastgele 0 – 0,8 sn) dürter");
ok(Z.karar(ornek, t0 + 60000, { ekranda: true }).nabiz && !Z.karar(ornek, t0 + 60000, { ekranda: true, son_nabiz: t0 + 50000 }).nabiz, "20 sn'de bir \"buradayım\"");

// ---------- 6. tam sezon, gerçek motorla (16 menajer) ----------
q("select kt_sezon_kur(16)");
const ac = kb(uye(0), "public.kb_sezon_ac('2027-02-01')");
ok(ac.ok && ac.menajer === 16, "16 menajerle sezon açıldı (gerçek motorla tam sezon)");
let kupaHata = 0;
for (let gun = 0; gun <= 57; gun++) {
  for (const sa of ["00:00:30", "12:00:30", "21:00:30", "21:36", "21:45"]) {
    const [hh, mi, ss] = sa.split(":").map(Number);
    SAAT = new Date(Date.UTC(2027, 1, 1 + gun, hh - 3, mi, ss || 0)).toISOString();
    if (sa === "21:36") { ilerlet(); }
    as(null, () => q("select kulube.tik()"));
  }
}
const sz = j("select to_jsonb(s) from kulube.sezon s where team_id = 1 order by no desc limit 1");
ok(sz.durum === "bitti", "sezon 8 haftanın sonunda bitti");
ok(+q(`select count(*) from kulube.mac where sezon_id = ${sz.id} and tur in ('lig','kupa') and durum <> 'bitti'`) === 0, "bütün lig ve kupa maçları motorla oynandı");
ok(+q(`select count(*) from kulube.mac where sezon_id = ${sz.id} and tur in ('lig','kupa') and sonuc->>'hash' is null`) === 0, "her maçın doğrulama kodu var");
ok(+q(`select count(*) from kulube.fikstur where sezon_id = ${sz.id} and asama = 'final'`) === 2 &&
   +q(`select count(*) from kulube.fikstur f join kulube.mac m on m.id = f.mac_id where f.sezon_id = ${sz.id} and f.asama = 'final' and m.durum = 'bitti'`) === 2,
   "iki kupanın finali oynandı");
ok(+q(`select count(*) from kulube.ter_hareket where neden = 'mac_geliri'`) > 16 * 16, "maç gelirleri ödendi");
ok(+q("select count(*) from kulube.is_hata") === kupaHata, "zamanlanmış işte hata yok");
ok(+q(`select count(*) from kulube.kulup k where k.ter <> (select coalesce(sum(miktar),0) from kulube.ter_hareket h where h.kulup_id = k.id)`) === 0, "her kulübün Ter'i defterle tutarlı");
const mm1 = j(`select to_jsonb(m) from kulube.mac m where sezon_id = ${sz.id} and tur = 'lig' order by id desc limit 1`);
ok(O.tekrar(K, mm1).hash === mm1.sonuc.hash, "sezonun son lig maçının tekrarı sunucu sonucuyla aynı");

console.log(`Tamam: Kulübe maç testleri geçti (${gecen} kontrol).`);
