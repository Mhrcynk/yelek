/* Kulübe · maç anlatımı (yapım planı 6. adım: "anlatım metinleri, her olay türü için birkaç cümle").
   Motorun olayından ekrandaki satırı kurar. Aynı olay her yerde (canlı, tekrar, maç sonu) aynı cümleyi alır:
   seçim olayın dakikası ve oyuncusundan türetilir, rastgele değildir.
   Olay: {dk: onda bir dakika, tur, taraf, oyuncular: [kart id], adim, kazanan, ayar?, deger?}
   Görünürlük (Arayüz kararları): top kazanma ve kesilen atak satır olmaz, yalnız baskı şeridini oynatır. */
(function () {
"use strict";
const SATIR_YOK = new Set(["top_kazanma", "kesilen_atak"]);
const M = {
  atak: ["{T} atağa kalkıyor", "{T} rakip yarıya yerleşti", "{T} hızlı çıkıyor", "{T} topu ileri taşıyor"],
  firsat: ["{T} ceza sahasına girdi…", "Tehlike! {T} pozisyon buldu…", "{T} kaleye yaklaşıyor…"],
  firsat_kesildi: ["{a} son anda araya girdi", "{a} topu uzaklaştırdı", "{a} pozisyonu bozdu", "{a} kritik müdahale yaptı"],
  korner: ["{T} korner kazandı", "Korner, {T} için"],
  serbest_vurus: ["{T} tehlikeli bölgede serbest vuruş kazandı", "Serbest vuruş, {T} için"],
  sut: ["{a} vurdu…", "{a} şutunu çekti…", "{a} kaleyi yokladı…"],
  direk: ["Direk! Top direkten döndü", "Direkten döndü!"],
  isabetsiz: ["Az farkla dışarı", "Top üstten auta gitti", "{a} çerçeveyi bulamadı"],
  kurtaris: ["{a} kurtardı!", "{a} gole izin vermedi", "Kaleci {a} topu çeldi"],
  gol: ["GOL! {a} ağları sarstı", "GOL! {a} kaleciyi geçti", "GOL! {a} bitirdi"],
  penalti: ["Penaltı! Topun başında {a}"],
  devre: ["Devre arası"],
  mac_sonu: ["Maç bitti"]
};
// oyuncunun adı bilinmiyorsa (rakibin yedekten giren oyuncusu gibi) bu cümleler
const M_ADSIZ = {
  firsat_kesildi: ["{T} savunması araya girdi", "{T} topu uzaklaştırdı"],
  sut: ["{T} vurdu…", "{T} şutunu çekti…"],
  isabetsiz: ["Az farkla dışarı", "Top üstten auta gitti"],
  kurtaris: ["{T} kalecisi kurtardı!", "{T} kalecisi gole izin vermedi"],
  gol: ["GOL! {T} buldu", "GOL! {T} ağları sarstı"],
  penalti: ["Penaltı! {T} kullanacak"]
};
const TARZ_GECTI_BIZ = { baski: "Önde baskıya geçtik", pas: "Pas oyununa geçtik", kontra: "Kontraya geçtik" };
const kucuk = s => s ? s[0].toLocaleLowerCase("tr-TR") + s.slice(1) : s;   // "Poyraz önde baskıya geçti"
const TARZ_GECTI_O = { baski: "Önde baskıya geçti", pas: "Pas oyununa geçti", kontra: "Kontraya geçti" };
const TEMPO_BIZ = { yuksek: "Tempoyu yükselttik", dusuk: "Tempoyu düşürdük", normal: "Tempoyu normale aldık" };
const TEMPO_O = { yuksek: "tempoyu yükseltti", dusuk: "tempoyu düşürdü", normal: "tempoyu normale aldı" };

// o: olay; c: {biz: 0|1|-1, ad: [ev kısa adı, dep kısa adı], oyuncu: kartId → ad}
function satir(o, c) {
  if (SATIR_YOK.has(o.tur)) return null;
  const biz = c.biz >= 0 ? o.taraf === c.biz : o.taraf === 0;
  const T = o.taraf >= 0 ? c.ad[o.taraf] : "";
  const a = o.oyuncular && o.oyuncular[0] != null ? c.oyuncu(o.oyuncular[0], o.taraf) : "";
  let metin, alt = "", tur = biz ? "biz" : "o";
  if (o.tur === "ayar_degisikligi") {
    const kim = c.biz >= 0 && biz;
    if (o.ayar === "tarz") metin = kim ? TARZ_GECTI_BIZ[o.deger] : T + " " + kucuk(TARZ_GECTI_O[o.deger] || "tarzını değiştirdi");
    else if (o.ayar === "tempo") metin = kim ? TEMPO_BIZ[o.deger] : T + " " + TEMPO_O[o.deger];
    else metin = kim ? "Diziliş " + o.deger + " oldu" : T + " dizilişini değiştirdi: " + o.deger;
    if (o.ayar !== "tempo") alt = kim ? "Takım yeni plana alışıyor (10 dk)" : "";
    tur = kim ? "plan" : "rakip-plan";
  } else if (o.tur === "degisiklik") {
    const g = c.oyuncu(o.oyuncular[0], o.taraf), k = c.oyuncu(o.oyuncular[1], o.taraf);
    metin = (c.biz >= 0 && biz ? "" : T + ": ") + `${g} girdi, ${k} çıktı`;
    tur = c.biz >= 0 && biz ? "plan" : tur;
  } else {
    const L = (!a && M_ADSIZ[o.tur]) || M[o.tur] || [o.tur];
    const i = Math.abs((o.dk | 0) * 7 + (o.oyuncular && o.oyuncular[0] | 0) + o.tur.length) % L.length;
    metin = L[i].replace("{T}", T).replace("{a}", a || T);
    if (o.tur === "gol") { tur = "gol"; if (o.oyuncular[1] != null) alt = "Asist: " + c.oyuncu(o.oyuncular[1], o.taraf); }
    if (o.tur === "devre" || o.tur === "mac_sonu") tur = "ara";
  }
  return { dk: Math.min(60, Math.floor(o.dk / 10)), metin, alt, tur, biz };
}
// baskı şeridi: topun bulunduğu bölge, kimin kalesine yakın (0 / 1) ya da orta (-1)
function bolge(o) {
  switch (o.tur) {
    case "top_kazanma": case "kesilen_atak": case "devre": case "mac_sonu": case "degisiklik": case "ayar_degisikligi": return -1;
    case "firsat_kesildi": case "kurtaris": return o.taraf;          // savunanın kendi kalesi önünde
    default: return o.taraf >= 0 ? 1 - o.taraf : -1;               // atak, fırsat, şut, gol, korner …: rakibin kalesi önünde
  }
}
const ANLATIM = { satir, bolge, SATIR_YOK };
if (typeof window !== "undefined") window.KulubeAnlatim = ANLATIM;
if (typeof module !== "undefined" && module.exports) module.exports = ANLATIM;
})();
