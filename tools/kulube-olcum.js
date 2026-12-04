// Kulübe motoru: 15 tasarım hedefini ölçer (Python olcum.py karşılığı). Kullanım: node tools/kulube-olcum.js [n=2500]
// Hedefler: kulube-mac-motoru-tasarim.md ve kulube-motor-deneme-sonuc.md (ikinci ayar).
const O = require("./kulube-olcum-lib.js"), K = O.K, S = O.S;
const n = +process.argv[2] || 2500;
const ort = a => a.reduce((x, y) => x + y, 0) / a.length;
const res = [];
const yaz = (ad, v, ok, h) => { res.push({ ad, v, ok, h }); console.log(`${ok ? "✓" : "✗"} ${ad}: ${typeof v === "object" ? JSON.stringify(v) : v}  [${h}]`); };
const r3 = v => Math.round(v * 1000) / 1000, r2 = v => Math.round(v * 100) / 100;
const esit = r => { const tz = O.choice(r, S.TARZLAR); return [O.takim(r, { tarz: tz }), O.takim(r, { tarz: tz })]; };

const [xs, ys] = O.egri(n);
console.log("eğri", Object.fromEntries(xs.map((x, i) => [x, r3(ys[i])])));

const [, , be0, m] = O.deney(n, esit, { tohum: 1 });
const g = ort(m.map(s => s.skor[0] + s.skor[1]));
yaz("Maç başı toplam gol", r2(g), g >= 5 && g <= 7, "5 – 7");
const pen = ort(m.map(s => s.olaylar.filter(o => o.tur === "penalti").length));
yaz("Penaltı / maç", r3(pen), pen >= 0.15 && pen <= 0.30, "0,15 – 0,30");
yaz("Eşit güçte beraberlik", r3(be0), be0 >= 0.14 && be0 <= 0.20, "%14 – 20");
let pg = 0, pt = 0; for (const s of m) s.olaylar.forEach((o, i) => { if (o.tur === "penalti") { pt++; if (s.olaylar[i + 1] && s.olaylar[i + 1].tur === "gol") pg++; } });
console.log("  (bilgi) penaltının gole dönmesi", r3(pg / Math.max(1, pt)), "| 4+ farkla biten", r3(ort(m.map(s => Math.abs(s.skor[0] - s.skor[1]) >= 4 ? 1 : 0))));

for (const [x, lo, hi] of [[3, .46, .54], [6, .56, .64]]) {
  const ga = O.deney(n, r => { const tz = O.choice(r, S.TARZLAR); return [O.takim(r, { tarz: tz, x }), O.takim(r, { tarz: tz })]; }, { tohum: 10 + x, tut: false })[1];
  yaz(`+${x} güçlü olan kazanır`, r3(ga), ga >= lo && ga <= hi, `%${Math.round(lo * 100)} – ${Math.round(hi * 100)}`);
}
const ga10 = O.deney(n, r => { const tz = O.choice(r, S.TARZLAR); return [O.takim(r, { tarz: tz }), O.takim(r, { tarz: tz, x: 10 })]; }, { tohum: 20, tut: false })[1];
yaz("+10 farkta zayıf kazanır", r3(ga10), ga10 >= 0.08, "en az %8");

// iyi plan + canlı müdahale: A rakibin son planını görür; B düşünmeden oynar
const kurPlan = r => {
  const kb = O.kartlar10(r), bSon = O.rastgelePlan(r);
  let b;
  if (r() >= O.TUTARLILIK) b = O.rastgeleMenajer(r, kb);
  else { const [sa, yd] = K.kadroSec(kb, bSon.dizilis); b = { ad: "R", sahada: sa, yedek: yd, plan: { dizilis: bSon.dizilis, tarz: bSon.tarz, tempo: "normal", talimatlar: [] } }; }
  return [O.iyiMenajer(r, O.kartlar10(r), bSon), b];
};
let p = O.deney(n * 2, kurPlan, { menajerler: [K.canliMenajer, null], tohum: 30, tut: false })[0];
let d = O.denk(xs, ys, p);
yaz("İyi plan + müdahale (güç puanı)", r2(d), d >= 1.5 && d <= 2, "1,5 – 2");

const kurCanli = r => { const ka = O.kartlar10(r), kb = O.kartlar10(r), aSon = O.rastgelePlan(r), bSon = O.rastgelePlan(r); return [O.tembelYaDaIyi(r, ka, aSon, bSon), O.tembelYaDaIyi(r, kb, bSon, aSon)]; };
p = O.deney(n * 2, kurCanli, { menajerler: [K.canliMenajer, null], tohum: 40, tut: false })[0];
d = O.denk(xs, ys, p);
yaz("Canlı − talimat (güç puanı)", r2(d), d >= 0.5 && d <= 1, "0,5 – 1");

let en = 0; const tablo = {};
for (const ta of S.TARZLAR) for (const tb of S.TARZLAR) {
  if (ta === tb) continue;
  const q = O.deney(n, r => [O.takim(r, { tarz: ta }), O.takim(r, { tarz: tb })], { tohum: 7 + 10 * S.TARZLAR.indexOf(ta) + S.TARZLAR.indexOf(tb), tut: false })[0];
  tablo[ta + "-" + tb] = r3(q); en = Math.max(en, q);
}
yaz("Tarz × tarz, en yüksek", r3(en), en <= 0.57, "en çok %57");
console.log("  tarz tablosu", tablo);

const dz = {}; Object.keys(S.DIZILISLER).forEach((f, i) => {
  dz[f] = r3(O.deney(n, r => [O.takim(r, { dizilis: f }), O.takim(r, { dizilis: O.choice(r, Object.keys(S.DIZILISLER)) })], { tohum: 60 + i, tut: false })[0]);
});
yaz("Dokuz diziliş, karışık rakiplere", dz, Object.values(dz).every(v => v >= .4 && v <= .6), "hepsi %40 – 60");

p = O.deney(n * 2, r => { const tz = O.choice(r, S.TARZLAR); return [O.takim(r, { tarz: tz, stadyum: 5 }), O.takim(r, { tarz: tz })]; }, { tohum: 70, tut: false })[0];
d = O.denk(xs, ys, p);
yaz("Stadyum 5. seviye (güç puanı)", r2(d), d >= 0.7 && d <= 1.3, "0,7 – 1,3");

const pk = O.deney(n * 2, r => { const tz = O.choice(r, S.TARZLAR); return [O.guclendir(O.takim(r, { tarz: tz }), 6, k => k.mevki === "K"), O.takim(r, { tarz: tz })]; }, { tohum: 80, tut: false })[0];
const ps = O.deney(n * 2, r => { const tz = O.choice(r, S.TARZLAR); const a = O.takim(r, { tarz: tz }); const h = O.choice(r, a.sahada.filter(k => k.mevki !== "K")).id; return [O.guclendir(a, 6, k => k.id === h), O.takim(r, { tarz: tz })]; }, { tohum: 81, tut: false })[0];
yaz("Kaleci Altın ≤ saha oyuncusu Altın", [r3(pk), r3(ps)], pk <= ps + 0.01, "kaleci ≤ saha");

// kondisyon: motorun kendi tam sayı hesabıyla (bölüm başı ceza ortalaması)
function kondCeza(bas, tempo, tarz) {
  let k = bas; const c = [];
  for (let i = 0; i < S.BOLUM; i++) { c.push(k < S.KOND_ESIK ? K.dv(S.KOND_ESIK - k, S.KOND_ETKI_BOL) : 0); k = Math.max(0, k - K.dv(S.KOND_DUSUS[tempo] * S.KOND_TARZ[tarz], 100)); }
  return [ort(c) / 100, k];
}
let k = 10000; for (let i = 0; i < 2; i++) { k = kondCeza(k, "yuksek", "pas")[1]; k = Math.min(10000, k + 2 * S.KOND_GUNLUK); }
const ay = kondCeza(k, "yuksek", "pas")[0];
k = kondCeza(10000, "yuksek", "pas")[1]; k = Math.min(10000, k + 4 * S.KOND_GUNLUK);
const rot = kondCeza(k, "yuksek", "pas")[0];
yaz("Kondisyon: aynı 7, yüksek tempo, 3. maç", r2(ay), ay >= 1, "en az 1");
yaz("Kondisyon: rotasyon, 3. maç", r2(rot), rot < 1, "1'in altında");
console.log(res.every(x => x.ok) ? "\nBütün hedefler tuttu." : "\nTUTMAYAN: " + res.filter(x => !x.ok).map(x => x.ad).join(", "));
