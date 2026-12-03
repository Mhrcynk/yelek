/* Kulübe · telefonun canlı maçı izleme kuralları (yapım planı 5. adım; ekranlar 6. adımda bunu kullanır).
   Saf işlev: son okunan maç kaydı (kb_mac) ve şimdiki zaman (ms) → ne zaman yeniden okunacak, sunucu işlevi dürtülecek mi,
   "buradayım" denecek mi. Zaman sunucu saatine göredir (kb_mac.now ile telefon saati arasındaki fark `fark` ile düzeltilir).
   - Lig ve kupa (bölüm 25 sn): asıl ilerletici 5 sn'lik zamanlanmış iştir. Telefon bölüm sınırından 1 sn sonra okur, bölüm gelmediyse
     2 sn'de bir yeniden okur; sınırdan 10 sn geçtiği halde bölüm yazılmadıysa dürter.
   - Canlı Meydan (bölüm 10 sn): o saatlerde 5 sn'lik iş kapalıdır; bölümleri maçtaki iki telefon ilerletir. Her telefon her bölüm
     sınırında (0 – 0,8 sn rastgele gecikmeyle; ikisi aynı anda çağırmasın diye) dürter. İkisi de çıkarsa dakikalık iş kalanı oynatır.
   - Canlı olmayan Meydan: okuyan telefon maçı açar açmaz bir kez dürter; maç tek seferde oynanır.
   - Maç ekranı açıkken 20 sn'de bir "buradayım" (kb_mac_burada). */
(function (root) {
"use strict";
const NABIZ_MS = 20000, GECIKME_MS = 10000, OKU_MS = 2000;

function sinir(m, b) { return Date.parse(m.t0) + b * m.bolum_sn * 1000; }   // b. bölümün başladığı an (ms)
function vade(m, su) {
  if (m.durum === "bitti" || m.durum === "davet") return m.bolum;
  const t0 = Date.parse(m.t0);
  if (su < t0) return 0;
  if (!m.bolum_sn) return 12;
  return Math.min(12, Math.floor((su - t0) / (m.bolum_sn * 1000)) + 1);
}

/* m: son kb_mac cevabı; su: telefon saati (ms); o: {fark: sunucu − telefon (ms), son_nabiz, son_durt, ekranda, rnd (0..1)}
   dönüş: {oku_ms: bu kadar sonra yeniden oku, durt: şimdi dürt, nabiz: şimdi "buradayım" de} */
function karar(m, su, o) {
  o = o || {};
  const s = su + (o.fark || 0);
  const r = { oku_ms: null, durt: false, nabiz: false };
  if (!m || m.durum === "bitti") return r;
  if (o.ekranda && m.taraf >= 0 && (!o.son_nabiz || s - o.son_nabiz >= NABIZ_MS)) r.nabiz = true;
  if (m.durum === "davet") { r.oku_ms = OKU_MS; return r; }
  const due = vade(m, s), yazili = m.bolum;
  if (m.tur === "meydan" && !m.bolum_sn) {                  // canlı olmayan Meydan
    if (yazili < 12 && (!o.son_durt || s - o.son_durt >= GECIKME_MS)) r.durt = true;
    r.oku_ms = 1000;
    return r;
  }
  if (due > yazili) {
    const gec = s - sinir(m, due - 1);
    if (m.canli) {
      // canlı Meydan: bu bölümü telefonlar ilerletir; sınırdan sonra küçük rastgele gecikmeyle dürt
      const bekle = Math.floor((o.rnd == null ? Math.random() : o.rnd) * 800);
      if (gec >= bekle && (!o.son_durt || o.son_durt < sinir(m, due - 1))) r.durt = true;
      else if (gec >= GECIKME_MS && (!o.son_durt || s - o.son_durt >= GECIKME_MS)) r.durt = true;
      r.oku_ms = r.durt ? 1200 : Math.max(100, bekle - gec);
    } else {
      if (gec >= GECIKME_MS && (!o.son_durt || s - o.son_durt >= GECIKME_MS)) r.durt = true;
      r.oku_ms = OKU_MS;
    }
    return r;
  }
  // sıradaki bölüm sınırından 1 sn sonra (canlı Meydan'da hemen) oku
  const sonraki = sinir(m, due) + (m.canli ? 0 : 1000);
  r.oku_ms = Math.max(200, sonraki - s);
  return r;
}

// olayın ekranda gösterileceği an (ms): olayın dakikası bölüm süresine yayılır. Yazılma gecikmesi kadar kayar (en çok bir bölüm).
function gosterimAni(m, olay, yazilma) {
  const bolumDk = 50;                                        // bir bölüm 5 oyun dakikası = 50 (onda bir dakika)
  const b = Math.min(11, Math.floor(olay.dk / bolumDk));
  const sn = m.bolum_sn || 0;
  const bas = Math.max(sinir(m, b), yazilma || 0);
  return bas + Math.floor((olay.dk - b * bolumDk) * sn * 1000 / bolumDk);
}

root.KulubeIzle = { karar, vade, sinir, gosterimAni, NABIZ_MS, GECIKME_MS };
if (typeof module !== "undefined" && module.exports) module.exports = root.KulubeIzle;
})(typeof globalThis !== "undefined" ? globalThis : this);
