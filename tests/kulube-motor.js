// Kulübe maç motoru testleri (Python deneme motorunun 36 testinin karşılığı + kararlılık testleri).
// Çalıştır: node tests/kulube-motor.js   (birkaç saniye; gerçek sunucuya bağlanmaz)
const assert = require("assert"), fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const K = require("../kulube/motor.js"), S = K.S;
const O = require("../tools/kulube-olcum-lib.js");
const P = O.HAVUZ;
let gecen = 0; const testler = [];
const test = (ad, f) => testler.push([ad, f]);
const ort = a => a.reduce((x, y) => x + y, 0) / a.length;
const ilk = (m, n, bas = 0) => P.filter(p => p.mevki === m).slice(bas, bas + n);
const kart = (p, kademe = 0) => O.kart(p, kademe);
const kadro321 = (kademe = 0, kk = null) => ilk("K", 1).concat(ilk("D", 3), ilk("O", 2), ilk("F", 1)).map(p => kart(p, p.mevki === "K" && kk !== null ? kk : kademe));
function takim(o = {}) {
  const t = { ad: o.ad || "T", sahada: kadro321(o.kademe || 0, o.kk == null ? null : o.kk), yedek: o.yedek === false ? [] : ilk("D", 1, 3).concat(ilk("F", 1, 1)).map(p => kart(p)),
    plan: { dizilis: o.dizilis || "3-2-1", tarz: o.tarz || "pas", tempo: o.tempo || "normal", talimatlar: o.talimat || [] }, stadyum: o.stadyum || 1 };
  if (o.kond != null) { t.kondisyon = {}; for (const k of t.sahada) t.kondisyon[k.id] = o.kond; }
  return t;
}
const mevkiTakim = (dz, mevkiler) => { const kul = new Set(), ks = []; for (const m of mevkiler) { const p = P.find(x => x.mevki === m && !kul.has(x.id)); kul.add(p.id); ks.push(kart(p)); } return K.takimTemiz({ sahada: ks, plan: { dizilis: dz } }); };
function durum(a, b) { return K._ic.durumKur(a || takim(), b || takim(), "lig"); }

// ---------- kararlılık ----------
test("motorda yalnız tam sayı: Math.random, exp, pow, log, sqrt, ondalık sayı yok", () => {
  const kod = fs.readFileSync(path.join(__dirname, "../kulube/motor.js"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  for (const y of ["Math.random", "Math.exp", "Math.pow", "Math.log", "Math.sqrt", "**"]) assert(!kod.includes(y), y);
  assert(!/[^\w.]\d+\.\d/.test(kod), "ondalık sayı");
});
test("sunucu kopyası (motor.mjs) güncel", () => {
  const once = fs.readFileSync(path.join(__dirname, "../kulube/motor.mjs"), "utf8");
  const bek = "// kulube/motor.js kopyası (ES modülü), sunucu için. Elle düzenlenmez: sh tools/kulube-surum.sh\nconst module = { exports: {} };\n" + fs.readFileSync(path.join(__dirname, "../kulube/motor.js"), "utf8") + "\nexport default module.exports;\n";
  assert.strictEqual(once, bek, "sh tools/kulube-surum.sh çalıştırılmalı");
});
test("sunucu işlevlerinin kopyaları (oynat.mjs, bot.mjs, supabase/functions/kulube-mac/, kulube-bot/) güncel", () => {
  for (const [f, islevler] of [["motor", ["kulube-mac", "kulube-bot"]], ["oynat", ["kulube-mac"]], ["bot", ["kulube-bot"]]]) {
    const bek = `// kulube/${f}.js kopyası (ES modülü), sunucu için. Elle düzenlenmez: sh tools/kulube-surum.sh\nconst module = { exports: {} };\n` + fs.readFileSync(path.join(__dirname, `../kulube/${f}.js`), "utf8") + "\nexport default module.exports;\n";
    assert.strictEqual(fs.readFileSync(path.join(__dirname, `../kulube/${f}.mjs`), "utf8"), bek, "sh tools/kulube-surum.sh çalıştırılmalı");
    for (const i of islevler) assert.strictEqual(fs.readFileSync(path.join(__dirname, `../supabase/functions/${i}/${f}.mjs`), "utf8"), bek, "sh tools/kulube-surum.sh çalıştırılmalı");
  }
});

test("aynı tohum ve girdiler: motor.js ile motor.mjs aynı maçı verir", () => {
  const g = [{ b: 0, taraf: 0, tur: "gel" }, { b: 4, taraf: 0, tur: "ayar", ayar: "tarz", deger: "kontra" }, { b: 9, taraf: 0, tur: "ayar", ayar: "tempo", deger: "yuksek" }];
  const a = takim({ talimat: [{ tur: "yorgunu_degistir", dakika: 40 }] }), b = takim({ tarz: "baski", talimat: [{ tur: "rakibe_gore_tarz", dakika: 30 }] });
  const giris = JSON.stringify({ a, b, g });
  const kod = `import M from ${JSON.stringify("file://" + path.join(__dirname, "../kulube/motor.mjs"))};const x=${giris};const h=[];for(const t of ["lig","kupa","meydan"])for(let i=0;i<20;i++)h.push(M.mac(x.a,x.b,t,"t"+i,{girdiler:x.g}).hash);console.log(h.join(","))`;
  const sunucu = execFileSync(process.execPath, ["--input-type=module", "-e", kod]).toString().trim();
  const h = []; for (const t of ["lig", "kupa", "meydan"]) for (let i = 0; i < 20; i++) h.push(K.mac(a, b, t, "t" + i, { girdiler: g }).hash);
  assert.strictEqual(sunucu, h.join(","));
});
test("bölüm bölüm oynatmak tek seferde oynatmakla aynı", () => {
  const g = [{ b: 2, taraf: 1, tur: "ayar", ayar: "dizilis", deger: "2-2-2" }, { b: 7, taraf: 0, tur: "degisiklik", cikan: P.find(p => p.mevki === "F").id, giren: ilk("F", 1, 1)[0].id }];
  const tek = K.mac(takim(), takim(), "lig", 42, { girdiler: g });
  const bb = K.bolumBolum(takim(), takim(), "lig", 42);
  for (let b = 0; b < 12; b++) bb.adim(g.filter(x => x.b === b));
  assert.strictEqual(bb.bitti().hash, tek.hash);
});
test("hamle yalnız kendi bölümünden sonrasını değiştirir", () => {
  const yok = K.mac(takim(), takim(), "lig", 7);
  const var_ = K.mac(takim(), takim(), "lig", 7, { girdiler: [{ b: 6, taraf: 0, tur: "ayar", ayar: "tarz", deger: "baski" }] });
  const once = o => o.dk < 300;
  assert.deepStrictEqual(yok.olaylar.filter(once), var_.olaylar.filter(once));
  assert.notStrictEqual(yok.hash, var_.hash);
});
test("girdi sayıları ondalıklı gelse de maç tam sayıyla oynanır", () => {
  const a = takim(); a.sahada[0].reyting += 0.4;
  assert.strictEqual(K.mac(a, takim(), "lig", 1).hash, K.mac(takim(), takim(), "lig", 1).hash);
});

// ---------- model ----------
test("havuz dağılımı 2 K, 11 D, 8 O, 5 F", () => { assert.deepStrictEqual("KDOF".split("").map(m => P.filter(p => p.mevki === m).length), [2, 11, 8, 5]); assert.strictEqual(new Set(P.map(p => p.id)).size, 26); });
test("kademe bonusu", () => { const o = P[0]; assert.strictEqual(K.kartGuc(kart(o, 2)), o.reyting + 600); assert.strictEqual(K.kartGuc(kart(o, 3)), o.reyting + 800); });
test("dokuz diziliş, hepsi 6 saha oyuncusu", () => { assert.deepStrictEqual(Object.keys(S.DIZILISLER).sort(), ["1-2-3", "1-3-2", "1-4-1", "2-1-3", "2-2-2", "2-3-1", "3-1-2", "3-2-1", "4-1-1"]); for (const d of Object.values(S.DIZILISLER)) assert.strictEqual(d[0] + d[1] + d[2], 6); });
test("mevki dışı ceza", () => {
  const h = K.yerlesim(mevkiTakim("4-1-1", "KDDDOOF"));
  assert.deepStrictEqual("KDOF".split("").map(m => h[m].length), [1, 4, 1, 1]);
  const c = h.D.filter(y => y.kart.mevki !== "D"); assert.strictEqual(c.length, 1); assert.strictEqual(c[0].ceza, S.MEVKI_DISI_CEZA);
});
test("uygun dizilişte ceza yok", () => { const h = K.yerlesim(mevkiTakim("3-2-1", "KDDDOOF")); for (const m of "KDOF") for (const y of h[m]) assert.strictEqual(y.ceza, 0); });
test("kalecisiz kadro çökmez", () => { const h = K.yerlesim(mevkiTakim("3-2-1", "DDDDOOF")); assert.strictEqual(h.K.length, 1); assert.notStrictEqual(h.K[0].kart.mevki, "K"); assert.strictEqual(h.K[0].ceza, S.KALECI_DISI_CEZA); });
test("eksik kadroda boş yer", () => { const t = mevkiTakim("2-2-2", "KDDOOF"), h = K.yerlesim(t); assert.strictEqual("KDOF".split("").reduce((s, m) => s + h[m].length, 0), 7); assert("KDOF".split("").some(m => h[m].some(y => !y.kart))); assert(K.takimGucu(t) > 0); assert(K.mac(t, takim(), "lig", 3).bolumler === 12); });

// ---------- pozisyon ----------
function say(a, b, tur, n = 3000, tohum = 3) { const R = K.rng(tohum), ya = K._ic.yuzKur(K.takimTemiz(a), 0), yb = K._ic.yuzKur(K.takimTemiz(b), 1); let c = 0; for (let i = 0; i < n; i++) for (const o of K._ic.pozisyon(ya, yb, R, 10, 0, -1).olaylar) if (o.tur === tur && o.taraf === 0) c++; return c / n; }
test("pozisyon: aynı tohum aynı sonuç", () => { const a = K._ic.yuzKur(K.takimTemiz(takim()), 0), b = K._ic.yuzKur(K.takimTemiz(takim()), 1); assert.deepStrictEqual(K._ic.pozisyon(a, b, K.rng(5), 10, 0, -1), K._ic.pozisyon(a, b, K.rng(5), 10, 0, -1)); });
test("pozisyon: her adım kayıtlı", () => { const ol = K._ic.pozisyon(K._ic.yuzKur(K.takimTemiz(takim()), 0), K._ic.yuzKur(K.takimTemiz(takim()), 1), K.rng(1), 10, 0, -1).olaylar; assert.strictEqual(ol[0].tur, "top_kazanma"); assert.strictEqual(ol[0].adim, 1); });
test("güçlü hücum daha çok fırsat bulur", () => assert(say(takim({ kademe: 3 }), takim(), "firsat") > say(takim(), takim(), "firsat") * 1.15));
test("güçlü kaleci daha az gol yer", () => assert(say(takim(), takim({ kk: 3 }), "gol", 6000) < say(takim(), takim({ kk: 0 }), "gol", 6000)));

// ---------- maç ----------
test("maç 60 dakika, 12 bölüm, devre 30'da", () => {
  const s = K.mac(takim(), takim(), "lig", 1);
  assert.strictEqual(s.bolumler, 12); assert.strictEqual(s.olaylar.at(-1).tur, "mac_sonu"); assert.strictEqual(s.olaylar.at(-1).dk, 600);
  assert(s.olaylar.some(o => o.tur === "devre" && o.dk === 300)); assert(s.olaylar.every(o => o.dk >= 0 && o.dk <= 600));
  assert.deepStrictEqual(s.skor, [0, 1].map(t => s.olaylar.filter(o => o.tur === "gol" && o.taraf === t).length));
});
test("aynı tohum aynı maç", () => assert.deepStrictEqual(K.mac(takim(), takim(), "lig", 9).olaylar, K.mac(takim(), takim(), "lig", 9).olaylar));
test("kupada her zaman galip var", () => { for (let i = 0; i < 500; i++) { const s = K.mac(takim(), takim(), "kupa", i); if (s.skor[0] === s.skor[1]) { assert(s.penalti && s.penalti[0] !== s.penalti[1]); } assert([0, 1].includes(s.galip)); } });
test("ligde beraberlik olabilir", () => { let v = false; for (let i = 0; i < 500 && !v; i++) v = K.mac(takim(), takim(), "lig", i).galip === -1; assert(v); });
test("kondisyon sıfırın altına inmez", () => { const s = K.mac(takim({ tempo: "yuksek", tarz: "baski", kond: 500 }), takim(), "lig", 2); for (const v of Object.values(s.kalanKondisyon[0])) assert(v >= 0); });
test("Meydan maçı kondisyon harcamaz, lig maçı harcar", () => { const l = K.mac(takim(), takim(), "lig", 4).kalanKondisyon[0], m = K.mac(takim(), takim(), "meydan", 4).kalanKondisyon[0]; for (const id in m) assert.strictEqual(m[id], 10000); assert(Object.values(l).some(v => v < 10000)); });
test("ev avantajı yalnız ligde", () => {
  assert.deepStrictEqual(K.mac(takim({ stadyum: 5 }), takim(), "kupa", 7).olaylar, K.mac(takim(), takim(), "kupa", 7).olaylar);
  let fark = 0; for (let i = 0; i < 20; i++) fark += K.mac(takim({ stadyum: 5 }), takim(), "lig", i).hash !== K.mac(takim(), takim(), "lig", i).hash;
  assert(fark > 0);
});
test("aynı bölümde karar veren taraf rakibin yeni planını görmez", () => {
  const s = K.mac(takim({ tarz: "kontra", talimat: [{ tur: "rakibe_gore_tarz", dakika: 30 }] }), takim({ tarz: "pas", talimat: [{ tur: "rakibe_gore_tarz", dakika: 30 }] }), "lig", 3);
  assert.strictEqual(s.takimlar[0].plan.tarz, "baski"); assert.strictEqual(s.takimlar[1].plan.tarz, "pas");
});
test("maçtaki menajerin yedek talimatı uygulanmaz", () => {
  const t = () => takim({ yedek: true, talimat: [{ tur: "rakibe_gore_tarz", dakika: 0 }] }), b = () => takim({ tarz: "baski" });
  assert.strictEqual(K.mac(t(), b(), "lig", 5).takimlar[0].plan.tarz, "kontra");
  assert.strictEqual(K.mac(t(), b(), "lig", 5, { girdiler: [{ b: 0, taraf: 0, tur: "gel" }] }).takimlar[0].plan.tarz, "pas");
});

// ---------- müdahale ----------
test("dördüncü müdahale reddedilir", () => { const d = durum(); for (const v of ["yuksek", "dusuk", "normal"]) assert(K.uygula(d, 0, { tur: "ayar", ayar: "tempo", deger: v })); assert.strictEqual(d.hak[0], 0); assert(!K.uygula(d, 0, { tur: "ayar", ayar: "tempo", deger: "yuksek" })); assert.strictEqual(d.takimlar[0].plan.tempo, "normal"); });
test("geçersiz müdahale hak harcamaz", () => { const d = durum(); assert(!K.uygula(d, 0, { tur: "degisiklik", cikan: 999, giren: 998 })); assert(!K.uygula(d, 0, { tur: "ayar", ayar: "dizilis", deger: "5-0-1" })); assert.strictEqual(d.hak[0], 3); });
test("değişiklik yerleri değiştirir", () => { const d = durum(), t = d.takimlar[0], c = t.sahada[1].id, g = t.yedek[0].id; assert(K.uygula(d, 0, { tur: "degisiklik", cikan: c, giren: g })); assert(t.sahada.some(k => k.id === g) && t.yedek.some(k => k.id === c)); assert.strictEqual(d.olaylar.at(-1).tur, "degisiklik"); });
test("yedeksiz talimat hak harcamaz", () => { const d = durum(takim({ yedek: false, talimat: [{ tur: "yorgunu_degistir", dakika: 40 }] })); d.bolum = 8; for (const m of K.talimatMenajeri(d, 0)) K.uygula(d, 0, m); assert.strictEqual(d.hak[0], 3); });
test("müdahale sonraki bölümde etkili (yüksek tempo, pas: bölümde 3,00 kondisyon)", () => {
  const d = durum(), R = K.rng(1); for (let i = 0; i < 6; i++) K._ic.bolumOyna(d, R);
  const once = Object.assign({}, d.takimlar[0].kondisyon); K.uygula(d, 0, { tur: "ayar", ayar: "tempo", deger: "yuksek" }); K._ic.bolumOyna(d, R);
  const id = d.takimlar[0].sahada[0].id; assert.strictEqual(once[id] - d.takimlar[0].kondisyon[id], 300);
});
test("talimat zamanında ve bir kez uygulanır", () => {
  const d = durum(takim({ talimat: [{ tur: "geride_tempo_yuksek", dakika: 50 }] })); d.skor = [0, 1]; d.bolum = 9;
  assert.deepStrictEqual(K.talimatMenajeri(d, 0), []); d.bolum = 10; for (const m of K.talimatMenajeri(d, 0)) K.uygula(d, 0, m);
  assert.strictEqual(d.takimlar[0].plan.tempo, "yuksek"); assert.deepStrictEqual(K.talimatMenajeri(d, 0), []);
});
test("canlı menajer en çok 3 müdahale yapar", () => { for (let i = 0; i < 50; i++) assert(K.mac(takim(), takim(), "lig", i, { menajerler: [K.canliMenajer, null] }).uygulanan.filter(u => u.taraf === 0).length <= 3); });
test("planlayıcı geçerli plan verir; baskıya karşı pas seçmez", () => { const p = K.planci({ dizilis: "2-2-2", tarz: "baski" }, K.takimTemiz(takim())); assert(S.DIZILISLER[p.dizilis] && S.TARZLAR.includes(p.tarz)); assert.notStrictEqual(p.tarz, "pas"); });
test("asistan rakibe göre tarz seçer (kontra baskıyı yener)", () => { const d = durum(takim({ talimat: [{ tur: "rakibe_gore_tarz", dakika: 30 }] }), takim({ tarz: "baski" })); d.bolum = 6; for (const m of K.talimatMenajeri(d, 0)) K.uygula(d, 0, m); assert.strictEqual(d.takimlar[0].plan.tarz, "kontra"); assert.strictEqual(d.hak[0], 2); });
test("taktik değişikliğinde alışma bedeli; tempo getirmez", () => {
  const d = durum(); assert(K.uygula(d, 0, { tur: "ayar", ayar: "tarz", deger: "kontra" })); assert.strictEqual(d.gecis[0], S.GECIS_BOLUM);
  assert(K.uygula(d, 0, { tur: "ayar", ayar: "tempo", deger: "yuksek" })); assert.strictEqual(d.gecis[0], S.GECIS_BOLUM);
  K._ic.bolumOyna(d, K.rng(1)); assert.strictEqual(d.gecis[0], S.GECIS_BOLUM - 1);
});

// ---------- rapor ----------
const rastgele = r => ({ ad: "T", sahada: O.sample(r, O.BY.K, 1).concat(O.sample(r, O.BY.D, 2), O.sample(r, O.BY.O, 2), O.sample(r, O.BY.F, 2)).map(p => kart(p)), yedek: [], plan: { dizilis: "2-2-2", tarz: O.choice(r, S.TARZLAR), tempo: "normal" } });
test("topa sahip olma toplamı 1000, şut ≥ isabetli ≥ gol", () => { const r = O.R(1), s = K.mac(rastgele(r), rastgele(r), "lig", 1), i = K.istatistik(s); assert.strictEqual(i.sahiplik[0] + i.sahiplik[1], 1000); assert(i.sut[0] >= i.isabetli[0] && i.isabetli[0] >= s.skor[0]); });
test("gol atanın puanı ortalamanın üstünde", () => {
  const r = O.R(2), f = [];
  for (let k = 0; k < 300; k++) { const s = K.mac(rastgele(r), rastgele(r), "lig", k), p = K.oyuncuPuanlari(s), atan = new Set(s.olaylar.filter(o => o.tur === "gol" && o.oyuncular.length).map(o => o.taraf + ":" + o.oyuncular[0])); if (atan.size) f.push(ort([...atan].map(i => p[i])) - ort(Object.values(p))); }
  assert(ort(f) > 3);
});
test("oyuncu puanı 3 – 10 arası", () => { const r = O.R(3); for (let k = 0; k < 100; k++) for (const v of Object.values(K.oyuncuPuanlari(K.mac(rastgele(r), rastgele(r), "lig", k)))) assert(v >= 30 && v <= 100); });
test("mevkiler arası puan adaleti (fark en çok 0,3)", () => {
  const r = O.R(4), tot = { K: [], D: [], O: [], F: [] };
  for (let k = 0; k < 1000; k++) { const s = K.mac(rastgele(r), rastgele(r), "lig", k), mev = {}; s.takimlar.forEach((t, ti) => t.sahada.concat(t.yedek).forEach(x => mev[ti + ":" + x.id] = x.mevki)); const p = K.oyuncuPuanlari(s); for (const i in p) tot[mev[i]].push(p[i]); }
  const o = "KDOF".split("").map(m => ort(tot[m])); assert(Math.max(...o) - Math.min(...o) <= 3, o.join(" "));
});
test("raporun anları gerçek olay", () => { const r = O.R(5), s = K.mac(rastgele(r), rastgele(r), "lig", 5), rv = K.raporVerisi(s); for (const o of rv.belirleyen_anlar) assert(s.olaylar.includes(o)); assert.deepStrictEqual(Object.keys(rv.hat_ozeti[0]).sort(), ["bitiris", "hucum", "kurulum", "orta_saha"]); assert(Array.isArray(rv.oneri[0])); });
test("tempo top adımında tartılır", () => {
  const t = tm => K._ic.yuzKur(K.takimTemiz({ sahada: ilk("K", 1).concat(ilk("D", 2), ilk("O", 2), ilk("F", 2)).map(p => kart(p)), plan: { dizilis: "2-2-2", tarz: "pas", tempo: tm } }), 0), b = t("normal");
  assert(K._ic.xTop(t("yuksek"), b) > K._ic.xTop(t("normal"), b) && K._ic.xTop(t("normal"), b) > K._ic.xTop(t("dusuk"), b));
});
test("lojistik tablo simetrik ve tekdüze", () => { assert.strictEqual(K.P(0, 1), 5000); for (let x = -40000; x < 40000; x += 37) { assert(K.P(x + 37, 1) >= K.P(x, 1)); assert.strictEqual(K.P(x, 1) + K.P(-x, 1), 10000); } });

for (const [ad, f] of testler) { try { f(); gecen++; } catch (e) { console.log("✗", ad, "\n ", e.message); process.exit(1); } }
console.log(`Kulübe motoru: ${gecen} test geçti.`);
