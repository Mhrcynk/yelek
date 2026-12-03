// Planlayıcının taktik tablosunu (diziliş × diziliş, tarz × tarz puan oranları, onbinde) motorla kurar ve
// kulube/motor.js içindeki TAKTIK satırına yazar. Motor sabitleri değişince yeniden çalıştırılır:
//   node tools/kulube-tablo.js           (tablo)
//   node tools/kulube-tablo.js puan      (oyuncu puanı mevki tabanı PUAN_TABAN)
const fs = require("fs"), path = require("path");
const O = require("./kulube-olcum-lib.js"), K = O.K, S = O.S;
const dosya = path.join(__dirname, "../kulube/motor.js");

function tabloKur(nd = 800, nt = 6000) {
  const D = Object.keys(S.DIZILISLER), F = {}, T = {};
  D.forEach((f, i) => {
    F[f + "|" + f] = 5000;
    D.forEach((g, j) => {
      if (j <= i) return;
      const p = O.deney(nd, r => { const tz = O.choice(r, S.TARZLAR); return [O.takim(r, { dizilis: f, tarz: tz }), O.takim(r, { dizilis: g, tarz: tz })]; }, { tohum: 1000 + i * 9 + j, tut: false })[0];
      F[f + "|" + g] = Math.round(p * 10000); F[g + "|" + f] = 10000 - F[f + "|" + g];
    });
  });
  S.TARZLAR.forEach((a, i) => {
    T[a + "|" + a] = 5000;
    S.TARZLAR.forEach((b, j) => {
      if (j <= i) return;
      const p = O.deney(nt, r => [O.takim(r, { tarz: a }), O.takim(r, { tarz: b })], { tohum: 2000 + i * 3 + j, tut: false })[0];
      T[a + "|" + b] = Math.round(p * 10000); T[b + "|" + a] = 10000 - T[a + "|" + b];
    });
  });
  return { dizilis: F, tarz: T };
}
function tablo() {
  const { dizilis: F, tarz: T } = tabloKur();
  const s = fs.readFileSync(dosya, "utf8").replace(/^let TAKTIK=.*$/m, "let TAKTIK=" + JSON.stringify({ dizilis: F, tarz: T }) + ";");
  fs.writeFileSync(dosya, s);
  console.log("tarz", T);
}

function puanTaban() {
  const maclar = [], r = O.R("puan");
  const rastgele = () => { const sec = O.sample(r, O.BY.K, 1).concat(O.sample(r, O.BY.D, 2), O.sample(r, O.BY.O, 2), O.sample(r, O.BY.F, 2)); return { ad: "T", sahada: sec.map(p => O.kart(p)), yedek: [], plan: { dizilis: "2-2-2", tarz: O.choice(r, S.TARZLAR), tempo: "normal" } }; };
  for (let k = 0; k < 2000; k++) maclar.push(K.mac(rastgele(), rastgele(), "lig", "p" + k));
  let sap;
  for (let tur = 0; tur < 8; tur++) {
    const tot = { K: [], D: [], O: [], F: [] };
    for (const s of maclar) {
      const mev = {}; s.takimlar.forEach((t, ti) => { for (const k of t.sahada.concat(t.yedek)) mev[ti + ":" + k.id] = k.mevki; });
      const p = K.oyuncuPuanlari(s); for (const i in p) tot[mev[i]].push(p[i] * 10);
    }
    sap = {}; for (const m of "KDOF") { sap[m] = tot[m].reduce((a, b) => a + b, 0) / tot[m].length - S.PUAN_HEDEF; S.PUAN_TABAN[m] = Math.round(S.PUAN_TABAN[m] + sap[m]); }
  }
  const s = fs.readFileSync(dosya, "utf8").replace(/PUAN_TABAN:\{[^}]*\}/, "PUAN_TABAN:" + JSON.stringify(S.PUAN_TABAN).replace(/"/g, ""));
  fs.writeFileSync(dosya, s);
  console.log("PUAN_TABAN", S.PUAN_TABAN, "kalan sapma", sap);
}
module.exports = { tabloKur };
if (require.main === module) { if (process.argv[2] === "puan") puanTaban(); else tablo(); }
