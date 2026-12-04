// Kulübe ekranlarının deneme sayfası: bütün dosyaları (görünüm, yazı tipi, sahneler, kod, deneme verisi) tek HTML'de toplar.
// Sunucuya gitmez (deneme sunucusu); Claude'da özel sayfa olarak gösterilir. Canlı adrese konmaz.
// Çalıştır: node tools/kulube-ekran-deneme.js [çıkış.html] [başlangıç ekranı, ör. kadro]
const fs = require("fs"), path = require("path");
const kok = path.join(__dirname, ".."), k = f => path.join(kok, "kulube", f);
const CIKIS = process.argv[2] || "/tmp/kulube-ekran-deneme.html";
const ILK = process.argv[3] || "";

const kapi = fs.readFileSync(k("kapi.js"), "utf8");
const dosyalar = JSON.parse("[" + kapi.match(/const DOSYALAR = \[([\s\S]*?)\];/)[1].replace(/\n/g, " ") + "]");
let css = "", js = "";
for (const d of dosyalar) {
  const t = fs.readFileSync(k(d), "utf8");
  if (d.endsWith(".css")) css += t; else js += "\n;/* " + d + " */\n" + t;
}
// yazı tipleri gömülü
css = css.replace(/url\(\.\.\/fonts\/([^)]+)\)/g, (_, f) => "url(data:font/woff2;base64," + fs.readFileSync(path.join(kok, "fonts", f)).toString("base64") + ")");
const sahne = {};
for (const f of fs.readdirSync(k("sahne"))) sahne[f.replace(".svg", "")] = fs.readFileSync(k("sahne/" + f), "utf8");
const veri = fs.readFileSync(k("deneme/veri.json"), "utf8");
const kac = s => s.replace(/<\/script/gi, "<\\/script");
const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>Kulübe · ekran denemesi</title>
<style>${css}
.kb-deneme-serit{position:fixed;left:0;right:0;top:0;z-index:99;background:#FFC21A;color:#3A2500;font:700 12px system-ui;text-align:center;padding:2px 0;pointer-events:none;opacity:.9}</style></head>
<body><div id="kok"></div><div class="kb-deneme-serit">Deneme · gerçek kayıtlara dokunmaz</div>
<script>window.KB_DENEME_VERI=${kac(veri)};window.KB_DENEME_SAHNE=${kac(JSON.stringify(sahne))};window.KB_DENEME_AYAR=${kac(fs.readFileSync(k("ayar.json"), "utf8"))};${ILK ? `location.hash="#/${ILK}";` : ""}</script>
<script>${kac(fs.readFileSync(k("deneme/sunucu.js"), "utf8"))}</script>
<script>${kac(js)}\nKB.basla(null);</script>
</body></html>`;
fs.writeFileSync(CIKIS, html);
console.log("yazıldı: " + CIKIS + " (" + Math.round(html.length / 1024) + " KB)");
