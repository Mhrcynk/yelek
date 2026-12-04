// Kulübe ekran denetimi: önce `node tools/kulube-ekran-deneme.js` (çıktı /tmp/kulube-ekran-deneme.html), sonra `node tools/kulube-denetim/<dosya>.js`. CHROME=<yol> isteğe bağlı.
const { chromium } = require(require("path").join(__dirname, "../../node_modules/playwright"));
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  const hata = []; p.on("pageerror", e => hata.push(String(e)));
  await p.goto("file:///tmp/kulube-ekran-deneme.html#/"); await p.waitForTimeout(1000);
  // sınama: kb_mac cevabında bir oyuncunun kondisyonunu düşür (yorgun oyuncu)
  await p.evaluate(() => { const c = KB.cagir; KB.cagir = async (f, a) => { const r = await c(f, a); if (f === "kb_mac" && r && r.kendi_kondisyon) r.kendi_kondisyon["149"] = 6800; return r; }; location.hash = "#/mac/" + KB_DENEME.veri.canli.kayit.id; });
  await p.waitForTimeout(35000);
  console.log("düğme:", await p.evaluate(() => document.querySelector("[data-mud=oyuncu]").textContent.trim().replace(/\s+/g, " ")));
  await p.screenshot({ path: "/tmp/foto/mk1.png" });
  await p.click("[data-mud=oyuncu]"); await p.waitForTimeout(500); await p.screenshot({ path: "/tmp/foto/mk2.png" });
  await p.evaluate(() => location.hash = "#/macsonu/154"); await p.waitForTimeout(1500); await p.screenshot({ path: "/tmp/foto/mk3.png" });
  console.log(hata.join("\n") || "hata yok"); await b.close();
})();
