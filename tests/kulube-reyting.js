// Kulübe kart reytingi = uygulamadaki baseOf (app.js; ekrandaki tam sayı reyting) × 100. Örnekler tests/kulube-reyting-ornek.json'da; SQL testi
// (tests/kulube-sunucu.sql) aynı örneklerle kulube.reyting()'i sınar. Bu test, app.js'teki hesap değişirse örneklerin
// eskidiğini yakalar. Örnekleri yeniden üretmek: node tests/kulube-reyting.js --yaz
const fs = require("fs"), path = require("path"), assert = require("assert");
const kok = path.join(__dirname, "..");
const app = fs.readFileSync(path.join(kok, "app.js"), "utf8");
// app.js'ten bir bildirimi (const X=... ya da function X(...){...}) parantez dengesine bakarak çıkarır
function al(bas) {
  const i = app.indexOf(bas); if (i < 0) throw new Error("app.js'te yok: " + bas);
  let d = 0, j = i, q = null;
  for (; j < app.length; j++) {
    const c = app[j];
    if (q) { if (c === "\\") { j++; continue; } if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === "`") { q = c; continue; }
    if ("([{".includes(c)) d++; else if (")]}".includes(c)) { d--; if (d === 0 && c === "}" && bas.startsWith("function")) return app.slice(i, j + 1); }
    else if (c === ";" && d === 0) return app.slice(i, j + 1);
  }
  throw new Error("bitmedi: " + bas);
}
const kod = ["const clamp=", "const ATTR_OUT=", "const ATTR_GK=", "const attrSet=", "const subVal=", "const flo=", "const mainX=", "const W={KL", "W.SLK=W[", "W.SLO=W[", "W.SLB=W[", "const EPOS={", "const DEF_EPOS=", "const eposOf=", "function baseOf("].map(al).join("\n");
const baseOf = new Function(kod.replace(/^const W=\{KL/m, "const W={KL") + "\nreturn baseOf;")();

const dosya = path.join(__dirname, "kulube-reyting-ornek.json");
function ornekler() {
  let x = 12345; const r = () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648;
  const POS = ["Kaleci", "Defans", "Orta saha", "Forvet"], EP = ["KL", "STP", "SĞB", "SLB", "DOS", "MO", "MOO", "SĞO", "SLO", "SĞK", "SLK", "SNT", "", null, "XX"];
  const ANA = ["hiz", "sut", "pas", "dri", "def", "fiz", "dal", "ref", "ell", "ayk", "poz"];
  const ALT = { hiz: ["acc", "spr", "cab"], sut: ["bit", "guc", "poz"], pas: ["kis", "uzn", "viz"], dri: ["kon", "sur", "cev"], def: ["kes", "bil", "mud"], fiz: ["day", "guc", "agr"], dal: ["uza", "kos"], ref: ["ref", "yak"], ell: ["tut", "bas"], ayk: ["pas", "deg"], poz: ["yer", "bir"] };
  const L = [];
  for (let i = 0; i < 120; i++) {
    const a = {};
    for (const k of ANA) {
      if (r() < 0.85) a[k] = Math.round(40 + r() * 55);
      for (const s of ALT[k]) { const u = r(); if (u < 0.75) a[k + "_" + s] = Math.round((40 + r() * 59) * 10) / 10; else if (u < 0.8) a[k + "_" + s] = 0; else if (u < 0.83) a[k + "_" + s] = "abc"; }
    }
    if (i === 0) for (const k in a) delete a[k];        // boş özellikler
    const pos = POS[Math.floor(r() * 4)], epos = EP[Math.floor(r() * EP.length)];
    L.push({ pos, epos, attrs: a, beklenen: baseOf({ pos, epos, attrs: a }) * 100 });
  }
  return L;
}
if (process.argv[2] === "--yaz") { fs.writeFileSync(dosya, JSON.stringify(ornekler())); console.log("yazıldı", dosya); }
else {
  const kayit = JSON.parse(fs.readFileSync(dosya, "utf8")), simdi = ornekler();
  assert.strictEqual(kayit.length, simdi.length);
  kayit.forEach((o, i) => assert.strictEqual(o.beklenen, simdi[i].beklenen, "örnek " + i + ": app.js'teki reyting hesabı değişmiş; SQL (kulube.reyting) da güncellenmeli, sonra --yaz"));
  console.log(`Tamam: Kulübe kart reytingi uygulamadaki hesapla aynı örneklerde (${kayit.length}).`);
}
