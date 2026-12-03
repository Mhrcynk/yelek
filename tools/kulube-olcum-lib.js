// Kulübe motoru ölçüm yardımcıları (Python olcum.py karşılığı). Yalnız araçlar ve testler kullanır; oyuna girmez.
// Bu dosya motor değildir: kayan nokta ve Math.exp burada serbest.
const K = require("../kulube/motor.js");
const S = K.S;

function R(tohum) { const g = K.rng(String(tohum)); const f = () => g() / 4294967296; f.int = n => g() % n; return f; }
const choice = (r, a) => a[r.int(a.length)];
function sample(r, a, n) { const b = a.slice(), o = []; for (let i = 0; i < n && b.length; i++) o.push(b.splice(r.int(b.length), 1)[0]); return o; }
const uniform = (r, lo, hi) => lo + (hi - lo) * r();
const y100 = v => Math.round(v * 100);

// Yelek'teki dağılımla 26 oyuncu: 2 K, 11 D, 8 O, 5 F (özellikler uydurma, Python havuz() ile aynı kural).
function havuz(tohum) {
  const r = R("havuz" + tohum), P = []; let i = 0;
  for (const [m, n, lo, hi] of [["K", 2, 69, 71], ["D", 11, 65, 75], ["O", 8, 70, 79], ["F", 5, 72, 76]]) {
    for (let k = 0; k < n; k++) {
      const rey = Math.round((lo + (hi - lo) * k / Math.max(1, n - 1)) * 10) / 10;
      const guclu = { F: ["sut", "hiz"], O: ["pas"], D: ["savunma"], K: [] }[m];
      const zayif = { F: ["savunma"], O: ["sut"], D: ["sut"], K: [] }[m];
      const o = {};
      for (const a of ["sut", "pas", "savunma", "hiz"]) o[a] = guclu.includes(a) ? rey + 3 : zayif.includes(a) ? rey - 3 : rey + uniform(r, -2, 2);
      if (m === "K") { for (const a in o) o[a] = rey - 12 + uniform(r, -2, 2); o.kalecilik = rey; } else o.kalecilik = rey - 25;
      P.push({ id: i++, mevki: m, reyting: y100(rey), sut: y100(o.sut), pas: y100(o.pas), savunma: y100(o.savunma), hiz: y100(o.hiz), kalecilik: y100(o.kalecilik), kademe: 0 });
    }
  }
  return P;
}
const HAVUZ = havuz(1);
const BY = { K: [], D: [], O: [], F: [] }; for (const p of HAVUZ) BY[p.mevki].push(p);
const kart = (p, kademe = 0) => Object.assign({}, p, { kademe });

function kadro(r, dizilis = "2-2-2", yedek = 0) {
  const [d, o, f] = S.DIZILISLER[dizilis];
  const sec = sample(r, BY.K, 1).concat(sample(r, BY.D, d), sample(r, BY.O, o), sample(r, BY.F, f));
  const kalan = HAVUZ.filter(p => !sec.includes(p) && p.mevki !== "K");
  return [sec.map(p => kart(p)), sample(r, kalan, yedek).map(p => kart(p))];
}
function guclendir(t, x, kim) {
  const ek = y100(x), art = k => Object.assign({}, k, { reyting: k.reyting + ek, sut: k.sut + ek, pas: k.pas + ek, savunma: k.savunma + ek, hiz: k.hiz + ek, kalecilik: k.kalecilik + ek });
  t.sahada = t.sahada.map(k => (!kim || kim(k)) ? art(k) : k);
  t.yedek = t.yedek.map(k => !kim ? art(k) : k);
  return t;
}
function takim(r, o = {}) {
  const dz = o.dizilis || "2-2-2";
  const [sa, yd] = kadro(r, dz, o.yedek == null ? 2 : o.yedek);
  const t = { ad: "T", sahada: sa, yedek: yd, plan: { dizilis: dz, tarz: o.tarz || choice(r, S.TARZLAR), tempo: o.tempo || "normal", talimatlar: [] }, stadyum: o.stadyum || 1 };
  return o.x ? guclendir(t, o.x) : t;
}
const TUTARLILIK = 0.7;
const kartlar10 = r => sample(r, BY.K, 1).concat(sample(r, BY.D, 3), sample(r, BY.O, 3), sample(r, BY.F, 3)).map(p => kart(p));
const rastgelePlan = r => ({ dizilis: choice(r, Object.keys(S.DIZILISLER)), tarz: choice(r, S.TARZLAR), tempo: "normal", talimatlar: [] });
function rastgeleMenajer(r, ks) { const p = rastgelePlan(r); const [sa, yd] = K.kadroSec(ks, p.dizilis); return { ad: "R", sahada: sa, yedek: yd, plan: p }; }
const iyiMenajer = (r, ks, rakipSon) => K.planVeKadro(ks, rakipSon);
function tembelYaDaIyi(r, ks, kendiSon, rakipSon) {
  if (r() < TUTARLILIK) {
    const [sa, yd] = K.kadroSec(ks, kendiSon.dizilis);
    return { ad: "T", sahada: sa, yedek: yd, plan: { dizilis: kendiSon.dizilis, tarz: kendiSon.tarz, tempo: "normal", talimatlar: K.planVeKadro(ks, null).plan.talimatlar } };
  }
  return K.planVeKadro(ks, rakipSon);
}
const puan = (s, t = 0) => s.galip === t ? 1 : s.galip === -1 ? 0.5 : 0;

// kur(r) → [A, B]; A'nın puan oranı, galibiyet, beraberlik, maçlar
function deney(n, kur, o = {}) {
  const r = R("deney" + (o.tohum || 0)); let pu = 0, ga = 0, be = 0; const maclar = o.tut === false ? null : [];
  for (let i = 0; i < n; i++) {
    const [a, b] = kur(r);
    const s = K.mac(a, b, o.tur || "lig", (o.tohum || 0) * 100000 + i, { menajerler: o.menajerler });
    pu += puan(s); ga += s.galip === 0; be += s.galip === -1;
    if (maclar) maclar.push(s);
  }
  return [pu / n, ga / n, be / n, maclar];
}
function egri(n) {
  const xs = [], ys = [];
  for (let x = -4; x <= 12; x++) {
    xs.push(x);
    ys.push(deney(n, r => { const tz = choice(r, S.TARZLAR); return [takim(r, { tarz: tz, x }), takim(r, { tarz: tz })]; }, { tohum: 500 + x, tut: false })[0]);
  }
  return [xs, ys];
}
// puan oranı p'ye denk gelen güç farkı (tek ölçekli lojistik eğri oturtularak)
function denk(xs, ys, p) {
  let best = null, bs = null;
  for (let s = 1; s <= 40; s += 0.05) {
    let e = 0; for (let i = 0; i < xs.length; i++) e += (1 / (1 + Math.exp(-xs[i] / s)) - ys[i]) ** 2;
    if (best === null || e < best) { best = e; bs = s; }
  }
  p = Math.min(Math.max(p, 1e-6), 1 - 1e-6);
  return -bs * Math.log(1 / p - 1);
}
module.exports = { K, S, R, choice, sample, havuz, HAVUZ, BY, kart, kadro, guclendir, takim, TUTARLILIK, kartlar10, rastgelePlan, rastgeleMenajer, iyiMenajer, tembelYaDaIyi, puan, deney, egri, denk };
