// Kulübe · iki tarayıcıyla aynı canlı maç (yapım planı 6. adım, "Bitti sayılır" son maddesi).
// Önce yerel sunucu: PGHOST=/tmp/pg PGPORT=5433 PGUSER=postgres node tools/kulube-yerel.js 8090
// Sonra: node tools/kulube-denetim/iki-tarayici.js [http://localhost:8090]   (CHROME=<yol> isteğe bağlı; ≈ 7 dk)
// Akış: A (Poyraz FK) ve B (Kartal SK) ayrı tarayıcı oturumlarıyla girer. B kampüste ("oyunda"). A Meydan'da B'yi canlı okur →
//   B'nin ekranında davet şeridi çıkar → B kabul eder → ikisi de maç ekranına geçer. A 3. bölümde Taktik'ten tarzı değiştirir →
//   hamle hangi bölüme yazıldıysa o bölümde iki ekranda da aynı dakikada görünmeli. B maç ortasında sayfayı kapatıp yeniden açar →
//   kaldığı yerden (A ile aynı skor, aynı olaylar) izlemeli. Maç sonunda iki ekranda aynı skor.
const path = require("path");
const { chromium } = require(path.join(__dirname, "../../node_modules/playwright"));
const ADR = process.argv[2] || "http://localhost:8090";
const uye = i => "00000000-0000-4000-8000-" + String(i).padStart(12, "0");
const b64 = o => Buffer.from(JSON.stringify(o)).toString("base64url");
const oturum = sub => {
  const exp = Math.floor(Date.now() / 1000) + 86400;
  const tok = b64({ alg: "none", typ: "JWT" }) + "." + b64({ sub, role: "authenticated", exp, aud: "authenticated" }) + ".x";
  return { access_token: tok, token_type: "bearer", expires_in: 86400, expires_at: exp, refresh_token: "yerel", user: { id: sub, aud: "authenticated", role: "authenticated" } };
};
const sql = async (s, kim) => (await fetch(ADR + "/_yerel/sql", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sql: s, kim }) })).json();
const bekle = ms => new Promise(r => setTimeout(r, ms));
const sonuc = [];
const kontrol = (ad, ok, ayrinti) => { sonuc.push({ ad, ok }); console.log((ok ? "GEÇTİ " : "KALDI ") + ad + (ayrinti ? " — " + ayrinti : "")); };

async function tarayici(b, i, ad) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  await c.addInitScript(s => { try { if (!localStorage.getItem("y_auth")) localStorage.setItem("y_auth", s); } catch (_) {} }, JSON.stringify(oturum(uye(i))));
  const p = await c.newPage();
  p.hatalar = []; p.on("pageerror", e => p.hatalar.push(String(e)));
  p.ad = ad;
  return { c, p };
}
// ekrandaki maç durumu: tabela, akış satırları (dakika + metin)
const ekran = p => p.evaluate(() => ({
  tabela: (document.querySelector(".kb-tabela-skor") || {}).textContent || "",
  alt: (document.querySelector(".kb-tabela-alt") || {}).textContent || "",
  satir: [...document.querySelectorAll(".kb-satir-a")].map(x => ({ dk: ((x.querySelector(".dk") || {}).textContent || "").trim(), t: ((x.querySelector(".t") || {}).textContent || "").trim(), c: x.className }))
}));

(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const A = await tarayici(b, 1, "A"), B = await tarayici(b, 2, "B");
  // izinsiz hesap: nötr kapı
  const X = await tarayici(b, 9, "X");
  await X.p.goto(ADR + "/yelek/kulube/"); await X.p.waitForTimeout(2500);
  const xm = await X.p.evaluate(() => document.body.innerText + " | " + document.title);
  kontrol("izinsiz hesap 'Sayfa bulunamadı' görür, 'Kulübe' adı geçmez", /Sayfa bulunamadı/.test(xm) && !/Kulübe/.test(xm), xm.slice(0, 60));
  await X.c.close();

  await B.p.goto(ADR + "/yelek/kulube/#/"); await bekle(4000);   // B önce girer: nabız → "oyunda"
  await A.p.goto(ADR + "/yelek/kulube/#/meydan"); await bekle(4000);
  kontrol("iki menajer de oyuna girdi", await A.p.locator(".kb-panel").count() > 0 && await B.p.locator(".kb-kampus-sahne, .kb-bina, .kb-kose").count() > 0);
  const kB = await sql("select kt_kulup(2)");
  // A, B'yi okur (B oyunda: son 60 sn'de nabız)
  await A.p.locator(`[data-oku="${kB}"]`).click();
  const t0 = Date.now();
  await B.p.locator(".kb-davet [data-kabul]").waitFor({ timeout: 45000 });
  kontrol("canlı Meydan daveti karşı tarafa düştü", true, Math.round((Date.now() - t0) / 1000) + " sn sonra B'nin ekranında şerit");
  await B.p.locator(".kb-davet [data-kabul]").click();
  await Promise.all([A.p.waitForURL(/#\/mac\/\d+/, { timeout: 30000 }), B.p.waitForURL(/#\/mac\/\d+/, { timeout: 30000 })]);
  const idA = +A.p.url().split("/mac/")[1], idB = +B.p.url().split("/mac/")[1];
  kontrol("kabulden sonra ikisi de aynı maç ekranına geçti", idA === idB && idA > 0, `maç ${idA}`);
  const m = (await sql(`select jsonb_build_object('t0', t0, 'bolum_sn', bolum_sn, 'ev', ev, 'dep', dep) from kulube.mac where id = ${idA}`));
  console.log("maç", JSON.stringify(m));
  const bs = m.bolum_sn * 1000, T0 = Date.parse(m.t0);

  // 2. bölüm sürerken A taktik değiştirir (yazılacağı bölüm sunucudan okunur)
  await bekle(Math.max(0, T0 + 1.3 * bs - Date.now()));
  await A.p.locator("[data-mud=taktik]").click();
  await A.p.locator(".kb-levha [data-t]:not([aria-pressed=true])").first().click();
  await A.p.locator(".kb-levha [data-uygula]").click();
  await bekle(1500);
  const g = await sql(`select girdiler from kulube.mac where id = ${idA}`);
  const hm = (g || []).find(x => x.taraf === 0 && x.tur === "ayar");
  kontrol("hamle sunucuya yazıldı", !!hm, hm ? `bölüm ${hm.b}` : JSON.stringify(g));
  const beklenen = A.p.locator(".kb-kucuk", { hasText: "Sıradaki bölümde uygulanacak" });
  kontrol("A'nın ekranında 'Sıradaki bölümde uygulanacak' satırı", await beklenen.count() > 0);

  // hamlenin bölümü bitince: iki ekranda da aynı dakikada plan değişikliği satırı
  await bekle(Math.max(0, T0 + (hm.b + 1) * bs + 6000 - Date.now()));
  const ol = (await sql(`select coalesce(jsonb_agg(e), '[]') from kulube.mac, jsonb_array_elements(olaylar) e where id = ${idA} and e->>'tur' = 'ayar_degisikligi' and (e->>'taraf')::int = 0`));
  const dk = ol[0] ? Math.floor(ol[0].dk / 10) + "'" : null;
  // akış satırları zamana yayılarak gelir (3 sn'de bir satır kadar): 30 sn'ye kadar iki ekranı da bekle
  let sa, sb, eb;
  for (let i = 0; i < 15 && !(sa && sb); i++) {
    const ea = await ekran(A.p); eb = await ekran(B.p);
    sa = ea.satir.find(x => /plan/.test(x.c) && x.dk === dk); sb = eb.satir.find(x => /plan/.test(x.c) && x.dk === dk);
    if (!(sa && sb)) await bekle(2000);
  }
  if (!sb) console.log("B'nin satırları:", JSON.stringify(eb.satir.slice(0, 12)));
  kontrol("hamle doğru bölümde iki ekrana yansıdı", !!(ol[0] && Math.floor(ol[0].dk / 50) === hm.b && sa && sb),
    `olay ${dk} (bölüm ${ol[0] && Math.floor(ol[0].dk / 50)}) · A: "${sa && sa.t}" · B: "${sb && sb.t}"`);

  // B maç ortasında çıkar, 30 sn sonra yeniden girer
  await bekle(Math.max(0, T0 + 6.2 * bs - Date.now()));
  await B.p.close();
  await bekle(30000);
  const B2 = await B.c.newPage(); B2.hatalar = []; B2.on("pageerror", e => B2.hatalar.push(String(e)));
  await B2.goto(ADR + "/yelek/kulube/#/mac/" + idA);
  await bekle(6000);
  // Not: yeni açılan ekran yazılmış bölümleri gecikmesiz gösterir; sürekli izleyen ekran her bölümü geldiği andan itibaren yayar
  // (5. adımın gösterim kuralı). Bu yüzden iki ekran birkaç saniye ayrık olabilir; 15 sn'ye kadar aynı skora ve ≤ 1 dk farka gelmesi beklenir.
  const dakika = e => { const x = /(\d+)\. dakika/.exec(e.alt); return x ? +x[1] : NaN; };
  const skor = e => (/(\d+) – (\d+)/.exec(e.tabela) || []).slice(1).join("-");
  let ea2, eb2, dkA, dkB, skorA, skorB, bekleme = 0;
  for (; bekleme < 15; bekleme++) {
    ea2 = await ekran(A.p); eb2 = await ekran(B2);
    dkA = dakika(ea2); dkB = dakika(eb2); skorA = skor(ea2); skorB = skor(eb2);
    if (skorA === skorB && Math.abs(dkA - dkB) <= 1) break;
    await bekle(1000);
  }
  kontrol("çıkıp giren B kaldığı yerden izliyor (aynı skor, saat farkı ≤ 1 dk)", skorA === skorB && Math.abs(dkA - dkB) <= 1,
    `A ${skorA} ${dkA}' · B ${skorB} ${dkB}' · eşitlenme ${bekleme} sn · B'de ${eb2.satir.length} satır, A'da ${ea2.satir.length}`);
  // akış iki ekranda aynı olaylardan: son 15 satırın dakikaları aynı (metin bakış açısına göre "biz" / rakip adı)
  const ust = e => e.satir.slice(0, 15).map(x => x.dk).join(",");
  // B'nin akışı A'nınkini içerir (A biraz geride olabilir): A'nın son 10 satırının dakikaları B'de aynı sırayla var
  const a10 = ea2.satir.slice(0, 10).map(x => x.dk).join(","), bTum = eb2.satir.map(x => x.dk).join(",");
  kontrol("yeniden girişte B'nin akışı A ile aynı olaylar", bTum.includes(a10), `A: ${ust(ea2)} · B: ${ust(eb2)}`);

  // maç sonu: iki ekranda aynı skor ve sunucuyla aynı
  await bekle(Math.max(0, T0 + 12 * bs + 15000 - Date.now()));
  const son = await sql(`select jsonb_build_object('durum', durum, 'skor', sonuc->'skor') from kulube.mac where id = ${idA}`);
  await bekle(3000);
  const fa = await ekran(A.p), fb = await ekran(B2);
  const s1 = (/(\d+) – (\d+)/.exec(fa.tabela) || []).slice(1).join("-"), s2 = (/(\d+) – (\d+)/.exec(fb.tabela) || []).slice(1).join("-");
  kontrol("maç bitti; iki ekranda ve sunucuda aynı skor", son.durum === "bitti" && s1 === s2 && s1 === (son.skor || []).join("-"), `sunucu ${JSON.stringify(son)} · A ${s1} · B ${s2}`);
  await A.p.screenshot({ path: "/tmp/iki-A.png" }); await B2.screenshot({ path: "/tmp/iki-B.png" });
  const hatalar = [...A.p.hatalar, ...B.p.hatalar, ...B2.hatalar];
  kontrol("sayfa hatası yok", !hatalar.length, hatalar.slice(0, 3).join(" | "));
  console.log(sonuc.every(x => x.ok) ? "\nHEPSİ GEÇTİ (" + sonuc.length + ")" : "\nKALAN: " + sonuc.filter(x => !x.ok).map(x => x.ad).join("; "));
  await b.close();
  process.exit(sonuc.every(x => x.ok) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
