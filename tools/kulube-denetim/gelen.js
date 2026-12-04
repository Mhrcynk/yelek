// Kulübe ekran denetimi: önce `node tools/kulube-ekran-deneme.js` (çıktı /tmp/kulube-ekran-deneme.html), sonra `node tools/kulube-denetim/<dosya>.js`. CHROME=<yol> isteğe bağlı.
const { chromium } = require(require("path").join(__dirname, "../../node_modules/playwright"));
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  const hata = []; p.on("pageerror", e => hata.push(String(e)));
  await p.goto("file:///tmp/kulube-ekran-deneme.html#/ayarlar"); await p.waitForTimeout(1500);
  await p.click('[data-anahtar="transfer"]'); await p.click('[data-manset="hepsi"]'); await p.waitForTimeout(300);
  console.log("ayar", JSON.stringify(await p.evaluate(() => KB.durum.ben.bildirim)));
  await p.evaluate(() => location.hash = "#/gelen"); await p.waitForTimeout(1000);
  await p.click('[data-kapat-tur="haftalik_ozet"]'); await p.waitForTimeout(400); await p.click("[data-evet]"); await p.waitForTimeout(1200);
  console.log("kapat", JSON.stringify(await p.evaluate(() => KB.durum.ben.bildirim)), "kalan dugme", await p.locator("[data-kapat-tur]").count());
  await p.click("[data-neden]"); await p.waitForTimeout(400);
  console.log("neden", await p.locator(".kb-levha-govde").innerText());
  await p.evaluate(() => location.hash = "#/fikstur"); await p.waitForTimeout(1200);
  await p.click("[data-manset]"); await p.waitForTimeout(200);
  console.log("manset", await p.locator(".kb-manset .m.gor").innerText());
  await p.evaluate(() => location.hash = "#/"); await p.waitForTimeout(1200);
  console.log("okundu", await p.evaluate(() => KB_DENEME_VERI.ben.kb_gelen.bilgiler.filter(x => !x.okundu).length));
  console.log(hata.join("\n") || "hata yok"); await b.close();
})();
