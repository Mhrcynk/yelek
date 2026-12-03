/* Kulübe · deneme sunucusu (yalnız deneme sayfasında; canlı adreste yüklenmez).
   tools/kulube-ekran-veri.js'in yerel Postgres'te gerçek göçlerle ürettiği kb_* cevaplarını verir.
   Saat: verinin anından başlar ve gerçek zamanla ilerler. Değiştiren işlevler (kadro, paket, teklif …)
   ekranların denenebilmesi için basitçe taklit edilir; asıl kurallar sunucu testlerinde sınanır. */
(function () {
"use strict";
const V = window.KB_DENEME_VERI;
const T0 = Date.parse(V.saat), A0 = Date.now();
const simdi = () => new Date(T0 + (Date.now() - A0));
// TSİ ISO yazımı (+03:00)
const iso = d => { const x = new Date(d.getTime() + 3 * 3600e3).toISOString().replace("Z", "+03:00"); return x.replace(/\.\d+/, ""); };
const kopya = x => JSON.parse(JSON.stringify(x));
const yeni = o => Object.assign(kopya(o), o && "now" in o ? { now: iso(simdi()) } : {});
const B = V.ben;

const TAKLIT = {
  kb_ben: () => yeni(B.kb_ben),
  kb_pazar: () => yeni(B.kb_pazar),
  kb_sezon: () => kopya(B.kb_sezon),
  kb_tablo: () => kopya(B.kb_tablo),
  kb_fikstur: () => kopya(B.kb_fikstur),
  kb_saha: () => kopya(B.kb_saha),
  kb_nabiz: () => Object.assign(kopya(B.kb_nabiz), { now: iso(simdi()) }),
  kb_kapi: () => ({ ok: true }),
  kb_gelen: a => yeni(a.p_arsiv ? B.kb_gelen_arsiv : B.kb_gelen),
  kb_gelen_okundu: a => { for (const x of B.kb_gelen.bilgiler || []) if (!a.p_ids || a.p_ids.includes(x.id)) x.okundu = iso(simdi()); return { ok: true }; },
  kb_bildirim_ayar: a => { Object.assign(B.kb_ben.bildirim, a.p || {}); return { ok: true, bildirim: kopya(B.kb_ben.bildirim) }; },
  kb_mansetler: () => kopya(B.kb_mansetler),
  kb_meydan_rakipler: () => kopya(B.kb_meydan_rakipler),
  kb_kart_gecmis: a => kopya((V.kart_gecmis || {})[a.p_kart] || { ok: false, error: "yok" }),
  kb_kulup: a => kopya(V.kulupler[a.p_id] || { ok: false, error: "yok" }),
  kb_mac: a => kopya(V.maclar[a.p_id] || { ok: false, error: "yok" }),
  kb_kulup_ac: a => { B.kb_ben.kulup.ad = a.p_ad; return { ok: true }; },
  kb_kadro: a => {
    B.kb_ben.kadro.sahada = a.p_sahada; B.kb_ben.kadro.yedek = a.p_yedek; B.kb_ben.kadro.plan = a.p_plan;
    B.kb_ben.kadro.guncelleme = iso(simdi());
    return { ok: true };
  }
};
window.KB_DENEME = {
  oyuncular: V.oyuncular,
  sahne: window.KB_DENEME_SAHNE || null,
  veri: V,
  async cagir(fn, args) {
    await new Promise(r => setTimeout(r, 120));   // ağ gecikmesi
    const f = TAKLIT[fn];
    return f ? f(args || {}) : { ok: true, deneme: "taklit yok: " + fn };
  }
};
})();
