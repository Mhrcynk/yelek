// Sunucudaki Kulübe sayıları (migrations/*_kulube_ekonomi.sql içindeki kulube.ayar()) kulube/ayar.json ile aynı mı?
const fs = require("fs"), path = require("path"), assert = require("assert");
const kok = path.join(__dirname, "..");
const a = JSON.parse(fs.readFileSync(path.join(kok, "kulube/ayar.json"), "utf8")); delete a._not;
const s = fs.readFileSync(path.join(kok, "migrations/20261205_kulube_ekonomi.sql"), "utf8");
const m = s.match(/-- AYAR BAŞI\n\s*select '(.*)'::jsonb\n-- AYAR SONU/s);
assert(m, "göçte AYAR bölümü yok");
assert.deepStrictEqual(JSON.parse(m[1].replace(/''/g, "'")), a, "sunucu sayıları ayar.json'dan farklı: node tools/kulube-ayar.js");
// onaylı sayılar (kulube-sayilar-taslak.md) yanlışlıkla değişmesin
assert.deepStrictEqual(a.paket.fiyatlar, [350, 440, 550, 685]);
assert.deepStrictEqual(a.meydan.kademe.map(x => x[0]), [50, 120, 180, 260]);
assert.deepStrictEqual(a.meydan.kademe.map(x => x[1]), [40, 80, 140, 220]);
assert.deepStrictEqual(a.tesis.maliyet, [400, 800, 1400, 2200]);
assert.deepStrictEqual(a.kart.oran, [6500, 2700, 800]);
assert.strictEqual(a.vitrin.fiyat_yuzde, 125); assert.strictEqual(a.kart.satis_yuzde, 50); assert.strictEqual(a.artirma.acilis, 400);
console.log("Tamam: Kulübe sunucu sayıları ayar.json ile aynı.");
