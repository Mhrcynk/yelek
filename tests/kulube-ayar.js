// Sunucudaki Kulübe sayıları (migrations/*_kulube_ekonomi.sql içindeki kulube.ayar()) kulube/ayar.json ile aynı mı?
const fs = require("fs"), path = require("path"), assert = require("assert");
const kok = path.join(__dirname, "..");
const a = JSON.parse(fs.readFileSync(path.join(kok, "kulube/ayar.json"), "utf8")); delete a._not;
const s = fs.readFileSync(path.join(kok, "migrations/20261205_kulube_ekonomi.sql"), "utf8");
const m = s.match(/-- AYAR BAŞI\n\s*select '(.*)'::jsonb\n-- AYAR SONU/s);
assert(m, "göçte AYAR bölümü yok");
assert.deepStrictEqual(JSON.parse(m[1].replace(/''/g, "'")), a, "sunucu sayıları ayar.json'dan farklı: node tools/kulube-ayar.js");
// onaylı sayılar (kulube-sayilar-taslak.md) yanlışlıkla değişmesin
const fiyat = n => Math.round(a.paket.taban * (a.paket.artis_yuzde / 100) ** n / a.paket.yuvarla) * a.paket.yuvarla;
assert.deepStrictEqual([0, 1, 2, 3, 4, 5, 6].map(fiyat), [350, 440, 550, 680, 850, 1070, 1340]);
assert.deepStrictEqual(a.sponsor.hedefler.map(h => h.zorluk).sort(), ["katilim", "katilim", "kolay", "kolay", "orta", "orta"]);
assert.strictEqual(a.sponsor.odul, 70);
assert.deepStrictEqual(a.meydan.kademe.map(x => x[0]), [50, 120, 180, 260]);
assert.deepStrictEqual(a.meydan.kademe.map(x => x[1]), [40, 80, 140, 220]);
assert.deepStrictEqual(a.tesis.maliyet, [400, 800, 1400, 2200]);
assert.deepStrictEqual(a.kart.oran, [6500, 2700, 800]);
assert.strictEqual(a.vitrin.fiyat_yuzde, 125); assert.strictEqual(a.kart.satis_yuzde, 50); assert.strictEqual(a.artirma.acilis, 400);
console.log("Tamam: Kulübe sunucu sayıları ayar.json ile aynı.");
