// Kulübe ekran denetimi: önce `node tools/kulube-ekran-deneme.js` (çıktı /tmp/kulube-ekran-deneme.html), sonra `node tools/kulube-denetim/<dosya>.js`. CHROME=<yol> isteğe bağlı.
// Kulübe okunurluk + zıplama denetimi: her ekranda görünen yazı ≥ 11 px, dokunulan öğe ≥ 40 px (en az bir kenar 40, diğeri ≥ 32), yatay taşma yok, açılıştan sonra 3 sn yerleşim kayması yok
const { chromium } = require(require("path").join(__dirname, "../../node_modules/playwright"));
const YOL = ["", "kadro", "meydan", "transfer", "transfer/paketler", "transfer/artirma", "transfer/kartlar", "kart/145", "sahadan", "sezon", "fikstur", "fikstur/kupa", "fikstur/kupa2", "fikstur/tum", "gelen", "gelen/arsiv", "ayarlar", "macsonu/154", "macsonu/154/rapor", "macsonu/27", "stadyum", "antrenman", "tesis/ant", "saglik", "sponsor"];
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  let sorun = 0;
  for (const w of [390, 360]) {
    const p = await b.newPage({ viewport: { width: w, height: 780 }, reducedMotion: "reduce" });
    const hata = []; p.on("pageerror", e => hata.push(String(e)));
    await p.goto("file:///tmp/kulube-ekran-deneme.html#/"); await p.waitForTimeout(1500);
    for (const y of YOL) {
      await p.evaluate(y => { location.hash = "#/" + y; }, y); await p.waitForTimeout(1200);
      const r = await p.evaluate(async () => {
        const kucuk = [], dar = [];
        const gorunur = e => { const s = getComputedStyle(e); const b = e.getBoundingClientRect(); return s.visibility !== "hidden" && s.display !== "none" && +s.opacity !== 0 && b.width > 0 && b.height > 0; };
        for (const e of document.querySelectorAll(".kb-cerceve *")) {
          if (e.closest("svg") || e.closest(".kb-deneme-serit")) continue;
          const metin = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
          if (metin && gorunur(e)) { const f = parseFloat(getComputedStyle(e).fontSize); if (f < 11) kucuk.push(e.className + ":" + e.textContent.trim().slice(0, 20) + ":" + f); }
          if (e.matches("a[href],button:not([disabled]),[role=switch],[role=radio]") && gorunur(e)) {
            const b = e.getBoundingClientRect(); const lo = Math.min(b.width, b.height), hi = Math.max(b.width, b.height);
            if (lo < 32 || hi < 40) { if (!e.matches(".kb-metin-dug, .kb-kulube")) dar.push((e.className || e.tagName) + ":" + (e.textContent || "").trim().slice(0, 18) + ":" + Math.round(b.width) + "x" + Math.round(b.height)); }
          }
        }
        const tas = document.querySelector(".kb-cerceve").scrollWidth > document.querySelector(".kb-cerceve").clientWidth + 1;
        let kayma = 0; const po = new PerformanceObserver(l => { for (const x of l.getEntries()) if (!x.hadRecentInput) kayma += x.value; }); po.observe({ type: "layout-shift", buffered: false });
        await new Promise(r => setTimeout(r, 3000)); po.disconnect();
        return { kucuk: [...new Set(kucuk)].slice(0, 4), dar: [...new Set(dar)].slice(0, 4), tas, kayma: Math.round(kayma * 1000) / 1000 };
      });
      if (r.kucuk.length || r.dar.length || r.tas || r.kayma > 0.01) { sorun++; console.log(w, y || "kampus", JSON.stringify(r)); }
    }
    if (hata.length) console.log("HATA", w, hata.join(" | "));
    await p.close();
  }
  console.log(sorun ? sorun + " ekranda not" : "hepsi temiz");
  await b.close();
})();
