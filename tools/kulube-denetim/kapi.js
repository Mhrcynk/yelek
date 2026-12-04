// Kulübe · kapı ve giriş denemesi (4 Aralık canlı düzeltmesi: iPhone ana ekran uygulaması Safari'nin oturumunu görmüyor).
// Önce yerel sunucu: PGHOST=/tmp/pg PGPORT=5433 PGUSER=postgres node tools/kulube-yerel.js 8090
// Sonra: node tools/kulube-denetim/kapi.js [http://localhost:8090]   (yerel katmanda e-posta kodu her zaman 123456)
// Bakılanlar: oturumsuz kişiye Yelek'in giriş ekranı (Kulübe adı ve izi yok); ana ekran uygulamasında Google düğmesi yok, kodla giriş var;
//   kodla giriş sayfadan çıkmadan tamamlanır; izinli kişi oyuna girer, izinsiz kişi "Sayfa bulunamadı" görür; yanlış kod uyarısı;
//   oturum yedeği (y_auth_bk) ile kapanıp açılınca oturum geri gelir; ana ekran adı ve simgesi Yelek; okunurluk.
const path = require("path");
const { chromium } = require(path.join(__dirname, "../../node_modules/playwright"));
const ADR = process.argv[2] || "http://localhost:8090";
const URL0 = ADR + "/yelek/kulube/";
const sonuc = [];
const kontrol = (ad, ok, ayrinti) => { sonuc.push({ ad, ok }); console.log((ok ? "GEÇTİ " : "KALDI ") + ad + (ayrinti ? " — " + ayrinti : "")); };
const bekle = ms => new Promise(r => setTimeout(r, ms));

async function yeni(b, ana) {   // ana: iPhone ana ekran uygulaması gibi (navigator.standalone = true, boş depolama)
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2,
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1" });
  if (ana) await c.addInitScript(() => { Object.defineProperty(navigator, "standalone", { get: () => true }); });
  const p = await c.newPage(); p.hatalar = []; p.on("pageerror", e => p.hatalar.push(String(e)));
  return { c, p };
}
const metin = p => p.evaluate(() => document.body.innerText + " | başlık: " + document.title);
async function kodlaGir(p, eposta, kod) {
  await p.fill("#otpEmail", eposta);
  await p.click('form[data-f="gonder"] button[type=submit]');
  await p.waitForSelector("#otpCode", { timeout: 10000 });
  await p.fill("#otpCode", kod);
  await p.click('form[data-f="dogrula"] button[type=submit]');
}

(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });

  // 1) tarayıcı, oturumsuz
  let { c, p } = await yeni(b, false);
  await p.goto(URL0); await p.waitForSelector("#otpEmail", { timeout: 15000 });
  let m = await metin(p);
  kontrol("oturumsuz: Yelek'in giriş ekranı", /Giriş yap/.test(m) && /Yelek/.test(m) && /Giriş kodu gönder/.test(m));
  kontrol("oturumsuz: 'Kulübe' adı ekranda ve başlıkta yok", !/Kulübe|Kulube/i.test(m + await p.content().then(h => h.replace(/<script[\s\S]*?<\/script>|<!--[\s\S]*?-->/g, "").replace(/src="[^"]*"|href="[^"]*"/g, ""))), m.slice(0, 80));
  kontrol("tarayıcıda Google düğmesi var", await p.locator('[data-a="google"]').count() === 1);
  await p.screenshot({ path: "/tmp/kapi-tarayici.png" });
  await c.close();

  // 2) iPhone ana ekran uygulaması (boş depolama), izinli menajer kodla girer
  ({ c, p } = await yeni(b, true));
  await p.goto(URL0); await p.waitForSelector("#otpEmail", { timeout: 15000 });
  kontrol("ana ekran uygulamasında Google düğmesi yok, kodla giriş var", await p.locator('[data-a="google"]').count() === 0 && await p.locator("#otpEmail").count() === 1);
  await p.screenshot({ path: "/tmp/kapi-ana.png" });
  // ana ekran adı ve simgesi
  const bas = await p.evaluate(async () => ({
    ad: (document.querySelector('meta[name="apple-mobile-web-app-title"]') || {}).content,
    simge: (document.querySelector('link[rel="apple-touch-icon"]') || {}).href,
    man: await fetch(document.querySelector('link[rel="manifest"]').href).then(r => r.json()).catch(() => null)
  }));
  kontrol("ana ekran adı ve simgesi Yelek", bas.ad === "Yelek" && /icon-180\.png/.test(bas.simge || "") && bas.man && bas.man.name === "Yelek" && bas.man.short_name === "Yelek",
    `ad ${bas.ad} · simge ${bas.simge && bas.simge.split("/").pop()} · manifest ${bas.man && bas.man.name}`);
  // yanlış kod
  await kodlaGir(p, "a@yerel.test", "000000"); await bekle(1500);
  kontrol("yanlış kodda uyarı, sayfada kalır", /Kod yanlış ya da süresi dolmuş/.test(await metin(p)) && await p.locator("#otpCode").count() === 1);
  await p.fill("#otpCode", "123456"); await p.click('form[data-f="dogrula"] button[type=submit]');
  await p.waitForSelector(".kb-cerceve", { timeout: 20000 }).catch(() => {});
  await bekle(2500);
  m = await metin(p);
  kontrol("izinli menajer kodla girdi, oyun açıldı (sayfadan çıkmadan)", await p.locator(".kb-cerceve").count() === 1 && p.url().startsWith(URL0), p.url());
  kontrol("oyun açıkken başlık 'Yelek'", (await p.title()) === "Yelek", await p.title());
  const yedek = await p.evaluate(() => !!localStorage.getItem("y_auth_bk"));
  kontrol("oturum yedeği yazıldı (y_auth_bk)", yedek);
  await p.screenshot({ path: "/tmp/kapi-oyun.png" });
  // uygulama kapanıp açılır: oturum durur
  await p.reload(); await p.waitForSelector(".kb-cerceve", { timeout: 20000 }).catch(() => {});
  kontrol("yeniden açılınca oturum duruyor", await p.locator(".kb-cerceve").count() === 1);
  // asıl oturum kaydı silinse de yedekten geri gelir
  await p.evaluate(() => localStorage.removeItem("y_auth")); await p.reload();
  await p.waitForSelector(".kb-cerceve, #otpEmail", { timeout: 20000 }).catch(() => {});
  kontrol("oturum kaydı silinince yedekten geri geliyor", await p.locator(".kb-cerceve").count() === 1);
  const hatalarA = p.hatalar.slice();
  await c.close();

  // 3) izin listesinde olmayan kişi kodla girer → "Sayfa bulunamadı"
  ({ c, p } = await yeni(b, true));
  await p.goto(URL0); await p.waitForSelector("#otpEmail", { timeout: 15000 });
  await kodlaGir(p, "x@yerel.test", "123456");
  await p.waitForFunction(() => /Sayfa bulunamadı/.test(document.body.innerText), null, { timeout: 20000 }).catch(() => {});
  m = await metin(p);
  kontrol("oturumu olan ama izinsiz kişi 'Sayfa bulunamadı' görür, Kulübe adı yok", /Sayfa bulunamadı/.test(m) && !/Kulübe/.test(m), m.slice(0, 60));
  await p.screenshot({ path: "/tmp/kapi-izinsiz.png" });
  const hatalarX = p.hatalar.slice();
  await c.close();

  // 4) giriş ekranının okunurluğu (yazı ≥ 11 px, dokunulan öğe ≥ 40 px yüksek / geniş)
  ({ c, p } = await yeni(b, false));
  await p.goto(URL0); await p.waitForSelector("#otpEmail", { timeout: 15000 });
  const ok1 = await p.evaluate(() => {
    const kucuk = [], dar = [];
    for (const e of document.querySelectorAll("#kok *")) {
      const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
      if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 11) kucuk.push(e.textContent.trim().slice(0, 20));
      if (e.matches("a[href],button,input") && Math.max(r.width, r.height) < 40) dar.push(e.textContent.trim().slice(0, 20) + " " + Math.round(r.width) + "x" + Math.round(r.height));
    }
    return { kucuk, dar };
  });
  kontrol("giriş ekranı okunur", !ok1.kucuk.length && !ok1.dar.length, JSON.stringify(ok1));
  await c.close();

  const hatalar = [...hatalarA, ...hatalarX];
  kontrol("sayfa hatası yok", !hatalar.length, hatalar.slice(0, 3).join(" | "));
  console.log(sonuc.every(x => x.ok) ? "\nHEPSİ GEÇTİ (" + sonuc.length + ")" : "\nKALAN: " + sonuc.filter(x => !x.ok).map(x => x.ad).join("; "));
  await b.close();
  process.exit(sonuc.every(x => x.ok) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
