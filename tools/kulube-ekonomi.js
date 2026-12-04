// Kulübe sayılar denemesi, JS maç motoruyla (Python ekonomi.py karşılığı; Motor sohbeti, kulube-motor-kod-2.md).
// Kullanım: node tools/kulube-ekonomi.js [tekrar=24] [sezon=10]
// Ortam: SAHA=yok (sahadan kart kapalı), MOTOR='{...}' motor ayarı, ESIK='{...}' sponsor eşikleri, MEYDAN=180,260 (Altın/Elmas eşiği; varsayılan onaylı 180 / 260), CIFT_SINIR=3, VITRIN=yok, IS=2 (işçi sayısı)
// 16 menajer: 5 çok, 6 orta, 5 az oynayan. Sayılar kulube-sayilar-taslak.md'den.
const { Worker, isMainThread, parentPort, workerData } = require("worker_threads");
const O = require("./kulube-olcum-lib.js"), K = O.K, MS = O.S;

const Pp = O.HAVUZ, NP = Pp.length;
if (process.env.MOTOR) Object.assign(MS, JSON.parse(process.env.MOTOR));   // ör. MOTOR='{"MEYDAN_KOND":0,"KOND_GUNLUK":2400}'
const [mA, mE] = (process.env.MEYDAN || "180,260").split(",").map(Number);
const C = {
  oran: [0.65, 0.27, 0.08], deger_taban: r => 40 + (r - 60) * 6, deger_carpan: [1, 2.5, 6], satis: 0.5,
  paket: 350, paket_artis: 1.25, paket_kart: 3,
  lig_gelir: 50, lig_gal: 40, lig_ber: 15, kupa_gelir: 60, kupa_gal: 50,
  kupa_odul: [800, 500, 300], kupa2_odul: [400, 250, 150],
  mey_gal: 10, mey_kademe: [[50, 40], [120, 80], [mA, 140], [mE, 220]],
  sponsor: 70, tesis_mal: [400, 800, 1400, 2200], hafta_oyuncu_bas: 400,
  ant_gun: 0.05, ant_tavan: 3.0,
  vitrin: process.env.VITRIN === "yok" ? null : { kartlar: [1, 1, 2], carpan: 1.25, haftalik_sinir: 1 },
};
const CIFT_SINIR = +(process.env.CIFT_SINIR || 3);
const SAHA = process.env.SAHA !== "yok";   // sahadan kart (haftada 1 Bronz, 3 adaydan) ve maç notuna göre Haftanın oyuncusu
const AYAR = require("../kulube/ayar.json");
const ESIK = Object.fromEntries(AYAR.sponsor.hedefler.map(h => [h.kod, h.esik]));
if (process.env.ESIK) Object.assign(ESIK, JSON.parse(process.env.ESIK));   // ör. ESIK='{"gol3":2}'
const PROF = { aktif: { mey: 0.9, spo: 3, ant: 6, canli: 0.9 }, orta: { mey: 0.6, spo: 2, ant: 4, canli: 0.6 }, az: { mey: 0.25, spo: 1, ant: 2, canli: 0.3 } };
const deger = (p, t) => C.deger_taban(Pp[p].reyting / 100) * C.deger_carpan[t];
const kart = (p, t) => O.kart(Pp[p], t);
function shuffle(r, a) { for (let i = a.length - 1; i > 0; i--) { const j = r.int(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; }
const weighted = (r, w) => { let u = r() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) { if (u < w[i]) return i; u -= w[i]; } return w.length - 1; };
const gucOf = t => K.takimGucu(K.takimTemiz(t)) / 100;

class M {
  constructor(i, prof, r) { this.i = i; this.prof = prof; this.r = r; this.tes = { std: 1, ant: 1, sag: 1 }; this.ind = 0; this.samp = 0; this.yeni(); }
  yeni() {
    Object.assign(this, { ter: 0, own: new Map(), ant: 0, mp: 0, hk: null, gelir: 0, paketn: 0, kond: {}, vit: 0, vitter: 0, _takim: null, _vs: null, son: null });
    for (const [pos, n] of [["K", 1], ["D", 3], ["O", 3], ["F", 2]]) for (const p of O.sample(this.r, Pp.filter(o => o.mevki === pos).map(o => o.id), n)) this.own.set(p, 0);
  }
  kartlar() { let ks = [...this.own].map(([p, t]) => kart(p, t)); if (this.hk) ks = ks.filter(k => k.id !== this.hk[0]).concat([kart(this.hk[0], 3)]); return ks; }
  takim() {
    if (!this._takim) {
      const ks = this.kartlar(); let en = null;
      for (const dz in MS.DIZILISLER) { const [sec] = K.kadroSec(ks, dz); const g = gucOf({ sahada: sec, plan: { dizilis: dz } }); if (!en || g > en[0]) en = [g, sec, dz]; }
      let sahada = en[1], yedek = ks.filter(k => !sahada.includes(k)).sort((a, b) => K.kartGuc(b) - K.kartGuc(a)).slice(0, MS.YEDEK_EN_COK);
      if (this.ant) { const tt = O.guclendir({ sahada, yedek }, this.ant); sahada = tt.sahada; yedek = tt.yedek; }
      const t = { ad: String(this.i), sahada, yedek, plan: { dizilis: en[2], tarz: "pas", tempo: "normal" }, stadyum: this.tes.std };
      t.plan = K.planci(null, K.takimTemiz(t));
      this._takim = t;
    }
    const t = this._takim; t.stadyum = this.tes.std;
    t.kondisyon = {}; for (const k of t.sahada.concat(t.yedek)) t.kondisyon[k.id] = this.kond[k.id] == null ? 10000 : this.kond[k.id];
    return t;
  }
  takimVs(rakipSon) {
    const an = (this._takim ? "x" : "") + (rakipSon ? rakipSon.dizilis + rakipSon.tarz : "-");
    this.takim();
    if (!this._vs || this._vs[0] !== an || this._vs[2] !== this._takim) {
      let ks = this.kartlar(); if (this.ant) ks = O.guclendir({ sahada: ks, yedek: [] }, this.ant).sahada;
      this._vs = [an, K.planVeKadro(ks, rakipSon, String(this.i), this.tes.std), this._takim];
    }
    const t = this._vs[1]; t.stadyum = this.tes.std;
    t.kondisyon = {}; for (const k of t.sahada.concat(t.yedek)) t.kondisyon[k.id] = this.kond[k.id] == null ? 10000 : this.kond[k.id];
    return t;
  }
  guc() { return gucOf(this.takim()); }
  gucOwn(own) { const ks = [...own].map(([p, t]) => kart(p, t)); let en = 0; for (const dz in MS.DIZILISLER) { const [sa] = K.kadroSec(ks, dz); en = Math.max(en, gucOf({ sahada: sa, plan: { dizilis: dz } })); } return en; }
  kazan(x) { this.ter += x; this.gelir += x; }
  paketAc() {
    for (let k = 0; k < C.paket_kart; k++) { const p = this.r.int(NP), t = weighted(this.r, C.oran); if (this.own.has(p) && this.own.get(p) >= t) this.ter += deger(p, t) * C.satis; else this.own.set(p, t); }
    this.paketn++; this._takim = null;
  }
  toparla(gun) { const art = Math.round(MS.KOND_GUNLUK * (1 + 0.1 * (this.tes.sag - 1)) * gun); for (const k in this.kond) this.kond[k] = Math.min(10000, this.kond[k] + art); }
}

let SAYAC = 0;
const KOND = {}, KCEZA = {};
function mac(a, b, tur) {
  SAYAC++;
  const ta = a.takimVs(b.son), tb = b.takimVs(a.son);
  const ca = tur !== "meydan" && a.r() < PROF[a.prof].canli ? K.canliMenajer : null;
  const cb = tur !== "meydan" && b.r() < PROF[b.prof].canli ? K.canliMenajer : null;
  if (tur === "lig") for (const [m, t] of [[a, ta], [b, tb]]) {
    let top = 0, ceza = 0; for (const k of t.sahada) { const v = t.kondisyon[k.id] == null ? 10000 : t.kondisyon[k.id]; top += v; ceza += v < 7000 ? (7000 - v) / 400 : 0; }
    push(KOND, m.prof, top / t.sahada.length / 100); push(KCEZA, m.prof, ceza / t.sahada.length);
  }
  const s = K.mac(ta, tb, tur, a.r.int(1 << 30), { menajerler: [ca, cb] });
  if (tur === "lig") { const ist = K.istatistik(s); a.ligH.push({ at: s.skor[0], ye: s.skor[1], sah: ist.sahiplik[0] }); b.ligH.push({ at: s.skor[1], ye: s.skor[0], sah: ist.sahiplik[1] }); }
  a.son = ta.plan; b.son = tb.plan;
  Object.assign(a.kond, s.kalanKondisyon[0]); Object.assign(b.kond, s.kalanKondisyon[1]);
  return s.galip === 0 ? 1 : s.galip === 1 ? -1 : 0;
}

function vitrinHafta(ms, R) {
  const V = C.vitrin; if (!V) return;
  const vit = V.kartlar.map(t => [R.int(NP), t]);
  for (const m of ms) {
    if (R() > { aktif: 0.95, orta: 0.75, az: 0.45 }[m.prof]) continue;
    const g0 = m.gucOwn(m.own), sec = [];
    for (const [p, t] of vit) {
      if (m.own.has(p) && m.own.get(p) >= t) continue;
      const fiyat = deger(p, t) * V.carpan, o = new Map(m.own); o.set(p, t);
      const kaz = m.gucOwn(o) - g0; if (kaz > 0.05) sec.push([kaz / fiyat, p, t, fiyat]);
    }
    sec.sort((x, y) => y[0] - x[0]);
    let al = 0;
    for (const [, p, t, fiyat] of sec) { if (al >= V.haftalik_sinir) break; if (fiyat <= m.ter * 0.7) { m.ter -= fiyat; m.own.set(p, t); al++; m.vit++; m.vitter += fiyat; m._takim = null; } }
  }
}

const push = (o, k, v) => (o[k] = o[k] || []).push(v);
function bos() { return { sponsor: {}, kond: {}, kceza: {}, kademe: { aktif: [0, 0, 0, 0, 0], orta: [0, 0, 0, 0, 0], az: [0, 0, 0, 0, 0] }, artirma: [], mey_mac: 0, cift_dolu: 0, hafta_gelir: {}, guc: {}, altin: {}, gumus: {}, sira: {}, paket: {}, tes: {}, enyuk: [], endus: [], samp_max: [], vit: {}, vitter: {}, saha: 0 }; }

function sezon(ms, kay, R) {
  for (const m of ms) m.yeni();
  const puan = {}, gp = {}; for (const m of ms) { puan[m.i] = 0; gp[m.i] = 0; }
  const kupa = shuffle(R, ms.slice()), grup = [0, 1, 2, 3].map(i => kupa.filter((_, j) => j % 4 === i));
  let ana = [], iki = [];
  for (let h = 1; h <= 8; h++) {
    const hg = {}; for (const m of ms) { hg[m.i] = m.gelir; m.ligH = []; m.meyGal = 0; }
    for (const m of ms) {
      m.mp *= 0.5; const a0 = m.ant;
      m.ant = Math.min(C.ant_tavan, m.ant + C.ant_gun * PROF[m.prof].ant * (1 + 0.1 * (m.tes.ant - 1)));
      if (Math.trunc(m.ant * 2) !== Math.trunc(a0 * 2)) m._takim = null;
      m.kazan(C.sponsor * PROF[m.prof].spo);
    }
    // sahadan kart: gerçek maçın maç notu en yüksek 3 oyuncusu (denemede rastgele 3), herkese aynı; menajer birini seçer, Bronz gelir.
    // Elde varsa değerin yarısı Ter'e döner. Seçmeyene (az oynayan daha sık) adayların birincisi verilir. Birinci aday Haftanın oyuncusu.
    let aday = null;
    if (SAHA) {
      aday = O.sample(R, Pp.map(o => o.id), 3);
      for (const m of ms) {
        let p = aday[0];
        if (R() < { aktif: 0.95, orta: 0.75, az: 0.45 }[m.prof]) {
          const g0 = m.gucOwn(m.own); let en = null;
          for (const q of aday) { const o = new Map(m.own); if (!o.has(q)) o.set(q, 0); const k = [m.gucOwn(o) - g0, m.own.has(q) ? deger(q, 0) * C.satis : 0]; if (!en || k[0] > en[0] + 1e-9 || (Math.abs(k[0] - en[0]) < 1e-9 && k[1] > en[1])) en = [k[0], k[1], q]; }
          p = en[2];
        }
        if (m.own.has(p)) m.ter += deger(p, 0) * C.satis; else { m.own.set(p, 0); m._takim = null; }
        kay.saha = (kay.saha || 0) + 1;
      }
    }
    for (let l = 0; l < 2; l++) {
      for (const m of ms) m.toparla(2);
      const o = shuffle(R, ms.slice());
      for (let i = 0; i + 1 < o.length; i += 2) {
        const a = o[i], b = o[i + 1], r = mac(a, b, "lig");
        a.kazan(C.lig_gelir * (1 + 0.1 * (a.tes.std - 1))); b.kazan(C.lig_gelir);
        if (r === 1) { a.kazan(C.lig_gal); puan[a.i] += 3; } else if (r === -1) { b.kazan(C.lig_gal); puan[b.i] += 3; } else for (const z of [a, b]) { z.kazan(C.lig_ber); puan[z.i] += 1; }
      }
    }
    const km = (a, b) => { const r = mac(a, b, "kupa"); a.kazan(C.kupa_gelir); b.kazan(C.kupa_gelir); (r === 1 ? a : b).kazan(C.kupa_gal); return r === 1 ? [a, b] : [b, a]; };
    for (const m of ms) m.toparla(1);
    if (h <= 3) {
      for (const g of grup) { const pr = h === 1 ? [[g[0], g[1]], [g[2], g[3]]] : h === 2 ? [[g[0], g[2]], [g[1], g[3]]] : [[g[0], g[3]], [g[1], g[2]]]; for (const [a, b] of pr) gp[km(a, b)[0].i] += 3; }
      if (h === 3) for (const g of grup) { const s = g.map(m => [m, -gp[m.i] - R() * 0.1]).sort((x, y) => x[1] - y[1]).map(x => x[0]); ana.push(...s.slice(0, 2)); iki.push(...s.slice(2)); }
    } else if (h === 4 || h === 5) {
      for (const L of [ana, iki]) { shuffle(R, L); const w = [], lo = []; for (let i = 0; i + 1 < L.length; i += 2) { const [x, y] = km(L[i], L[i + 1]); w.push(x); lo.push(y); } L.length = 0; L.push(...(h === 4 ? w : w.concat(lo))); }
    } else if (h === 7) {
      for (const [L, od] of [[ana, C.kupa_odul], [iki, C.kupa2_odul]]) { const [f1, f2] = km(L[0], L[1]); const [u1] = km(L[2], L[3]); f1.kazan(od[0]); f2.kazan(od[1]); u1.kazan(od[2]); }
    }
    for (let g = 0; g < 7; g++) {
      for (const m of ms) m.toparla(0.25);
      const cift = {};
      for (const a of ms) for (let z = 0; z < 3; z++) {
        if (R() > PROF[a.prof].mey) continue;
        const aday = ms.filter(x => x !== a && (cift[Math.min(a.i, x.i) + "-" + Math.max(a.i, x.i)] || 0) < CIFT_SINIR);
        if (!aday.length) continue;
        const b = O.choice(R, aday), kp = Math.min(a.i, b.i) + "-" + Math.max(a.i, b.i); cift[kp] = (cift[kp] || 0) + 1;
        kay.mey_mac++; if (cift[kp] === CIFT_SINIR) kay.cift_dolu++;
        const d = a.guc() - b.guc(), r = mac(a, b, "meydan"), k = Math.max(0.5, Math.min(1.5, 1 - d / 8));
        if (r === 1) { a.mp += 20 * k; a.kazan(C.mey_gal); a.meyGal++; } else { a.mp = Math.max(0, a.mp - 10 * (2 - k)); b.mp += 5; }
      }
    }
    for (const m of ms) { let kd = 0, od = 0; C.mey_kademe.forEach(([es, o], i) => { if (m.mp >= es) { kd = i + 1; od = o; } }); if (kd) m.kazan(od); kay.kademe[m.prof][kd]++; }
    for (const m of ms) if (m.hk && m.hk[1] < h) { m.hk = null; m._takim = null; }
    const t = ms.slice().sort((x, y) => y.ter - x.ter);
    if (t[1].ter >= C.hafta_oyuncu_bas) { const f = Math.max(C.hafta_oyuncu_bas, Math.min(t[0].ter, t[1].ter * (0.6 + 0.4 * R()))); t[0].ter -= f; t[0].hk = [aday ? aday[0] : R.int(NP), h + 2]; t[0]._takim = null; kay.artirma.push(f); }
    vitrinHafta(ms, R);
    for (const m of ms) {
      const f = Object.keys(m.tes).reduce((a, b) => m.tes[b] < m.tes[a] ? b : a);
      if (m.tes[f] < 5) { const mal = C.tesis_mal[m.tes[f] - 1] * (1 - m.ind); if (m.ter >= mal && (h >= 5 || m.ter - mal >= 300) && (R() < 0.5 || h >= 6)) { m.ter -= mal; m.tes[f]++; m.ind = 0; } }
      let k = 0; const mn = Math.min(...Object.values(m.tes));
      while (m.ter >= C.paket * C.paket_artis ** k && h < 8 && k < 5) {
        if (k >= 1 && m.ter < C.paket * C.paket_artis ** k + (mn < 5 ? C.tesis_mal[mn - 1] * 0.25 : 0)) break;
        m.ter -= C.paket * C.paket_artis ** k; m.paketAc(); k++;
      }
    }
    for (const m of ms) {
      const L = m.ligH, H = {
        gol3: L.some(x => x.at >= ESIK.gol3), yenilme: L.some(x => x.at >= x.ye), az_gol: L.length >= 2 && L[0].ye + L[1].ye <= ESIK.az_gol,
        top: L.some(x => x.sah > ESIK.top), meydan4: m.meyGal >= ESIK.meydan4, antrenman5: PROF[m.prof].ant >= ESIK.antrenman5 };
      for (const h in H) push(kay.sponsor, m.prof + ":" + h, H[h] ? 1 : 0);
      push(kay.hafta_gelir, m.prof, m.gelir - hg[m.i]);
      push(kay.guc, m.prof + h, m.guc());
      push(kay.altin, m.prof + h, [...m.own.values()].filter(t => t === 2).length);
      push(kay.gumus, m.prof + h, [...m.own.values()].filter(t => t === 1).length);
    }
  }
  const s = ms.map(m => [m, -puan[m.i] - R() * 0.1]).sort((x, y) => x[1] - y[1]).map(x => x[0]);
  s.forEach((m, r) => {
    if (r === 0) { m.samp++; const ac = Object.keys(m.tes).filter(k => m.tes[k] < 5); if (ac.length) { const k = ac.reduce((a, b) => m.tes[b] > m.tes[a] ? b : a); m.tes[k]++; } }
    else if (r === 1) m.ind = 0.5; else if (r === 2) m.ind = 0.25;
    push(kay.sira, m.prof, r + 1); push(kay.paket, m.prof, m.paketn); push(kay.vit, m.prof, m.vit); push(kay.vitter, m.prof, m.vitter);
  });
}

function tekrar(rep, S) {
  const R = O.R("eko" + (1000 + rep));
  const ms = Array.from({ length: 16 }, (_, i) => new M(i, i < 5 ? "aktif" : i < 11 ? "orta" : "az", O.R("m" + (rep * 100 + i))));
  const Kay = [];
  for (let s = 0; s < S; s++) {
    const k = bos(); sezon(ms, k, R);
    for (const m of ms) push(k.tes, m.prof, Object.values(m.tes).reduce((a, b) => a + b, 0));
    const ts = ms.map(m => Object.values(m.tes).reduce((a, b) => a + b, 0));
    for (const p in KOND) { (k.kond[p] = k.kond[p] || []).push(...KOND[p]); (k.kceza[p] = k.kceza[p] || []).push(...KCEZA[p]); KOND[p] = []; KCEZA[p] = []; }
    k.enyuk.push(Math.max(...ts)); k.endus.push(Math.min(...ts)); k.samp_max.push(Math.max(...ms.map(m => m.samp)));
    Kay.push(k);
  }
  return Kay;
}
function birlestir(parcalar, S) {
  const K_ = Array.from({ length: S }, bos);
  for (const par of parcalar) for (let s = 0; s < S; s++) for (const [a, b] of Object.entries(par[s])) {
    if (Array.isArray(b)) K_[s][a].push(...b);
    else if (typeof b === "number") K_[s][a] += b;
    else if (a === "kademe") for (const p in b) K_[s][a][p] = K_[s][a][p].map((x, i) => x + b[p][i]);
    else for (const p in b) (K_[s][a][p] = K_[s][a][p] || []).push(...b[p]);
  }
  return K_;
}

if (!isMainThread) { parentPort.postMessage(workerData.reps.map(r => tekrar(r, workerData.S))); }
else {
  const N = +process.argv[2] || 24, S = +process.argv[3] || 10, IS = +(process.env.IS || 2);
  const gruplar = Array.from({ length: IS }, (_, w) => Array.from({ length: N }, (_, i) => i).filter(i => i % IS === w));
  const t0 = Date.now();
  Promise.all(gruplar.map(reps => new Promise((ok, no) => { const w = new Worker(__filename, { workerData: { reps, S } }); w.on("message", ok); w.on("error", no); }))).then(sonuc => {
    const K_ = birlestir(sonuc.flat(), S);
    const mu = x => x && x.length ? Math.round(10 * x.reduce((a, b) => a + b, 0) / x.length) / 10 : null;
    console.log(`${N} tekrar × ${S} sezon, 16 menajer (5 çok, 6 orta, 5 az oynayan); Meydan ${mA}/${mE}, aynı çift günde en çok ${CIFT_SINIR}, vitrin ${C.vitrin ? "açık" : "yok"}, sahadan kart ${SAHA ? "açık" : "yok"} · ${Math.round((Date.now() - t0) / 1000)} sn`);
    for (const s of [...new Set([0, Math.min(5, S - 1), S - 1])]) {
      const k = K_[s]; console.log(`== SEZON ${s + 1}`);
      for (const p of ["aktif", "orta", "az"]) {
        const t = k.kademe[p].reduce((a, b) => a + b, 0);
        console.log(`${p.padEnd(6)} haftalık gelir ${mu(k.hafta_gelir[p])} | paket ${mu(k.paket[p])} | lig sırası ${mu(k.sira[p])} | tesis ${mu(k.tes[p])} | güç 1→8. hafta ${mu(k.guc[p + 1])}→${mu(k.guc[p + 8])} | Altın/Gümüş ${mu(k.altin[p + 8])}/${mu(k.gumus[p + 8])} | vitrin kart ${mu(k.vit[p])} | Meydan kademe % ${k.kademe[p].map(x => Math.round(100 * x / t)).join(" · ")}`);
      }
      console.log(`tesis en yüksek/düşük ${mu(k.enyuk)}/${mu(k.endus)} | en çok şampiyonluk ${mu(k.samp_max)} | artırma ort ${mu(k.artirma)} | meydan maçı ${k.mey_mac} | sınıra dayanan çift ${k.cift_dolu}`);
    }
    const hedefler = AYAR.sponsor.hedefler.map(h => h.kod), yuzde = x => x && x.length ? Math.round(100 * x.reduce((a, b) => a + b, 0) / x.length) : null;
    console.log("== Sponsor hedeflerinin tutma oranı, % (bütün sezonlar; eşikler " + JSON.stringify(ESIK) + ")");
    for (const p of ["aktif", "orta", "az"]) {
      const all = h => K_.flatMap(k => k.sponsor[p + ":" + h] || []);
      const o = Object.fromEntries(hedefler.map(h => [h, yuzde(all(h))]));
      const zor = z => AYAR.sponsor.hedefler.filter(h => h.zorluk === z).map(h => o[h.kod]);
      const bek = ["kolay", "orta", "katilim"].reduce((t, z) => t + zor(z).reduce((a, b) => a + b, 0) / zor(z).length / 100, 0);
      console.log(`${p.padEnd(6)} ${hedefler.map(h => h + " " + o[h]).join(" · ")} | haftada beklenen tutan hedef ${bek.toFixed(2)} (${Math.round(bek * 70)} Ter)`);
    }
    console.log("== Lig maçına çıkarken sahadakilerin ortalama kondisyonu ve güç kaybı (bütün sezonlar)");
    for (const p of ["aktif", "orta", "az"]) {
      const kk = K_.flatMap(k => k.kond[p] || []), cc = K_.flatMap(k => k.kceza[p] || []);
      const ort = x => x.reduce((a, b) => a + b, 0) / x.length;
      console.log(`${p.padEnd(6)} kondisyon ${ort(kk).toFixed(1)} | ortalama güç kaybı ${ort(cc).toFixed(2)} | 70'in altında çıkan maç %${Math.round(100 * kk.filter(v => v < 70).length / kk.length)}`);
    }
    const T = { aktif: [0, 0, 0, 0, 0], orta: [0, 0, 0, 0, 0], az: [0, 0, 0, 0, 0] };
    for (const k of K_) for (const p in T) T[p] = T[p].map((x, i) => x + k.kademe[p][i]);
    console.log("== Meydan kademe, bütün sezonlar (Kademesiz · Bronz · Gümüş · Altın · Elmas)");
    for (const p in T) { const t = T[p].reduce((a, b) => a + b, 0); console.log(`${p.padEnd(6)} ${T[p].map(x => Math.round(100 * x / t)).join(" · ")}`); }
  });
}
