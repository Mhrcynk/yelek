// Kulübe ekran denetimi: önce `node tools/kulube-ekran-deneme.js` (çıktı /tmp/kulube-ekran-deneme.html), sonra `node tools/kulube-denetim/<dosya>.js`. CHROME=<yol> isteğe bağlı.
// fikstür: gerçek deneme verisi + (1) gruplar bitmiş ve eleme kurulmuş 16'lık, (2) 24 kulüplü 6 grup sentetik veri
const { chromium } = require(require("path").join(__dirname, "../../node_modules/playwright"));
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  const hata = []; p.on("pageerror", e => hata.push(String(e))); p.on("console", m => m.type() === "error" && hata.push(m.text()));
  await p.goto("file:///tmp/kulube-ekran-deneme.html#/fikstur"); await p.waitForTimeout(1500);
  await p.screenshot({ path: "/tmp/foto/f-lig.png" });
  // (1) 16'lık: grupları bitir, eleme ekle
  await p.evaluate(() => {
    const B = window.KB_DENEME_VERI.ben, M = B.kb_fikstur.maclar;
    let id = 900, r = (a) => (a * 7 + 3) % 5;
    const gr = M.filter(m => m.tur === "kupa");
    gr.forEach((m, i) => { m.durum = "bitti"; m.skor = [r(i), r(i + 2)]; m.mac = m.mac || 5000 + i; });
    const t = B.kb_tablo.tablo.map(x => x.kulup), ben = B.kb_ben.kulup.id;
    const z = (h) => "2027-03-0" + h + "T21:30:00+03:00";
    const mk = (tur, asama, sira, ev, dep, hafta, bitti, skor, pen) => ({ id: id++, tur, asama, sira, ev, dep, hafta, zaman: z(hafta - 2), durum: bitti ? "bitti" : "bekliyor", skor: bitti ? skor : null, penalti: pen || null, mac: id + 9000, ev_bot: false, dep_bot: false, grup: null, tur_no: null });
    const ana = [t[0], t[5], t[2], ben, t[1], t[6], t[3], t[7]];
    for (let i = 0; i < 4; i++) M.push(mk("kupa", "ceyrek", i + 1, ana[2 * i], ana[2 * i + 1], 4, true, i === 1 ? [2, 2] : [3, 1], i === 1 ? [3, 4] : null));
    M.push(mk("kupa", "yari", 1, t[0], ben, 5, true, [1, 2]));
    M.push(mk("kupa", "yari", 2, null, null, 5, false));
    M.push(mk("kupa", "final", 1, null, null, 7, false));
    M.push(mk("kupa", "ucunculuk", 1, null, null, 7, false));
    const kalan = t.filter(x => !ana.includes(x));
    M.push(mk("kupa2", "ceyrek", 1, kalan[0], kalan[7], 4, true, [2, 0]));
    M.push(mk("kupa2", "ceyrek", 2, kalan[3], kalan[4], 4, false));
    M.push(mk("kupa2", "ceyrek", 3, kalan[1], kalan[6], 4, false));
    M.push(mk("kupa2", "ceyrek", 4, kalan[2], kalan[5], 4, false));
    M.push(mk("kupa2", "yari", 1, null, null, 5, false)); M.push(mk("kupa2", "yari", 2, null, null, 5, false));
    M.push(mk("kupa2", "final", 1, null, null, 7, false)); M.push(mk("kupa2", "ucunculuk", 1, null, null, 7, false));
    B.kb_tablo.gruplar = []; KB.fiksturTazele(); KB.kulupler._c = null;
    location.hash = "#/fikstur/kupa/grup";
  });
  await p.waitForTimeout(1200); await p.screenshot({ path: "/tmp/foto/f-k-grup.png" });
  for (const a of ["yari", "final", "ceyrek"]) { await p.evaluate(a => location.hash = "#/fikstur/kupa/" + a, a); await p.waitForTimeout(900); await p.screenshot({ path: `/tmp/foto/f-k-${a}.png` }); }
  await p.evaluate(() => location.hash = "#/fikstur/kupa2"); await p.waitForTimeout(900); await p.screenshot({ path: "/tmp/foto/f-k2.png" });
  // (2) 24 kulüp, 6 grup, İkinci kupa 16 (8 ön eleme)
  await p.evaluate(() => {
    const B = window.KB_DENEME_VERI.ben, ben = B.kb_ben.kulup.id;
    const adlar = "Çınaraltı Liman Gücü,Akşam Yıldızı,Kartal SK,Dere Boyu,Demir Çelik,Değirmenspor,Bağ Evi,Kuzey Rüzgârı,Sahil Kumu,Poyraz FK,Meşe FK,Fener Feneri,Yıldız Gücü,Yamaç SK,Tepeüstü,Boğaz Gücü,Şimşek FK,Dalga SK,Kale Spor,Çınar FK,Bulut SK,Rüzgâr 07,Bozkurt".split(",");
    const ids = adlar.map((a, i) => (B.kb_tablo.tablo.find(r => r.ad === a) || {}).kulup || 100 + i);
    const ti = ids.indexOf(ben);
    B.kb_tablo.tablo = ids.map((k, i) => ({ kulup: k, ad: adlar[i], bot: k !== ben && i % 3 !== 0, sistem: false, sira: i + 1, o: 6, g: 4 - (i >> 3), b: 1, m: 1, a: 20 - i, y: 8 + (i >> 1), p: 46 - 2 * i }))
      .concat([{ kulup: 999, ad: "Kulübe Karması", sistem: true, bot: false, sira: null, o: 6, g: 2, b: 1, m: 3, a: 9, y: 11, p: 7 }]);
    const M = []; let id = 1;
    for (let g = 1; g <= 6; g++) {
      const u = [0, 1, 2, 3].map(k => ids[(g - 1) + 6 * k] ?? 999);
      const c = [[0, 3], [1, 2], [2, 0], [3, 1], [0, 1], [2, 3]];
      c.forEach(([x, y], i) => M.push({ id: id++, tur: "kupa", asama: "grup", grup: g, tur_no: (i >> 1) + 1, hafta: (i >> 1) + 1, ev: u[x], dep: u[y], zaman: "2027-02-06T21:30:00+03:00", durum: "bitti", skor: [(g + i + x) % 4, (g * 2 + y) % 3], mac: 7000 + id, ev_bot: false, dep_bot: false }));
    }
    for (let i = 0; i < 22; i++) for (let k = 0; k < 1; k++) M.push({ id: id++, tur: "lig", asama: null, tur_no: 7, hafta: 4, ev: ids[i], dep: ids[i + 1], zaman: "2027-02-23T21:30:00+03:00", durum: "bekliyor", skor: null, mac: null });
    const on = ids.slice(8, 24);
    for (let j = 0; j < 8; j++) M.push({ id: id++, tur: "kupa2", asama: "on_eleme", sira: j + 1, hafta: 4, ev: on[j], dep: on[15 - j], zaman: "2027-02-27T21:30:00+03:00", durum: j < 3 ? "bitti" : "bekliyor", skor: j < 3 ? [2, j] : null, penalti: null, mac: 8000 + j });
    for (let j = 0; j < 4; j++) M.push({ id: id++, tur: "kupa2", asama: "ceyrek", sira: j + 1, hafta: 5, ev: null, dep: null, zaman: "2027-03-06T21:30:00+03:00", durum: "bekliyor" });
    B.kb_fikstur.maclar = M;
    B.kb_tablo.gruplar = []; KB.fiksturTazele(); KB.kulupler._c = null;
    location.hash = "#/fikstur/kupa/grup";
  });
  await p.waitForTimeout(1200); await p.screenshot({ path: "/tmp/foto/f-6grup.png", fullPage: false });
  await p.evaluate(() => document.querySelector(".kb-panel").scrollTop = 9999); await p.waitForTimeout(300); await p.screenshot({ path: "/tmp/foto/f-6grup2.png" });
  await p.evaluate(() => location.hash = "#/fikstur/kupa2"); await p.waitForTimeout(900); await p.screenshot({ path: "/tmp/foto/f-k2-16.png" });
  await p.setViewportSize({ width: 375, height: 667 });
  await p.evaluate(() => location.hash = "#/fikstur/tum"); await p.waitForTimeout(1000); await p.screenshot({ path: "/tmp/foto/f-tum24.png" });
  console.log(hata.join("\n") || "hata yok"); await b.close();
})();
