// kulube/ayar.json'u sunucu göçündeki kulube.ayar() işlevine işler (tek kaynak). Kullanım: node tools/kulube-ayar.js
// tests/kulube-ayar.js ikisinin aynı olduğunu denetler.
const fs = require("fs"), path = require("path");
const kok = path.join(__dirname, "..");
const goc = path.join(kok, "migrations/20261205_kulube_ekonomi.sql");
const a = JSON.parse(fs.readFileSync(path.join(kok, "kulube/ayar.json"), "utf8"));
delete a._not;
const satir = JSON.stringify(a).replace(/'/g, "''");
const s = fs.readFileSync(goc, "utf8").replace(/(-- AYAR BAŞI\n).*(\n-- AYAR SONU)/s, `$1  select '${satir}'::jsonb$2`);
fs.writeFileSync(goc, s);
console.log("kulube.ayar() güncellendi");
