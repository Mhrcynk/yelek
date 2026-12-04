// Kulübe motor deneme sayfasını tek dosyaya çevirir (motor.js gömülü): node tools/kulube-deneme.js <çıkış.html>
// Pages yalnız ana daldan yayınladığı için daldaki sayfa bu tek dosyayla gösterilir.
const fs = require("fs"), path = require("path");
const kok = path.join(__dirname, "..");
const h = fs.readFileSync(path.join(kok, "kulube/deneme.html"), "utf8");
const m = fs.readFileSync(path.join(kok, "kulube/motor.js"), "utf8").replace(/<\/script/g, "<\\/script");
const out = h.replace('<script src="motor.js"></script>', () => "<script>" + m + "</script>");
fs.writeFileSync(process.argv[2] || "/tmp/kulube-deneme.html", out);
console.log("tamam", out.length);
