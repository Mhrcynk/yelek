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

/* ---- canlı maç taklidi ----
   Araç sıradaki maçı yerelde gerçek sunucu kuralıyla başlattı ve kilitli kaydı verdi (V.canli). Burada maç sayfa açıldıktan
   20 sn sonra başlar; vakti gelen bölümler aynı tohum, aynı takımlar ve gelen hamlelerle motorda oynatılır (sunucunun yaptığı). */
const C = V.canli;
let EM = null;
function em() {
  if (!C || !window.Kulube) return null;
  if (!EM) {
    const k = C.kayit;
    EM = { k, t0: T0 + 20000, bs: k.bolum_sn * 1000, girdi: [], taraf: C.kb_mac.taraf, gel: false,
           b: window.Kulube.bolumBolum(k.ev_takim, k.dep_takim, k.tur, k.tohum, { girdiler: [] }), yazilma: [] };
  }
  const su = simdi().getTime();
  const vade = su < EM.t0 ? 0 : Math.min(12, Math.floor((su - EM.t0) / EM.bs) + 1);
  while (EM.b.durum.bolum < vade && !EM.b.bitti()) {
    const bb = EM.b.durum.bolum;
    EM.b.adim(EM.girdi.filter(g => g.b === bb));
    EM.yazilma[bb] = su;
  }
  EM.vade = vade;
  return EM;
}
function emDurum(e) { return e.b.bitti() ? "bitti" : simdi().getTime() < e.t0 ? "bekliyor" : "oynuyor"; }
function emMac(e, olayDen) {
  const d = e.b.durum, t = e.taraf, durum = emDurum(e);
  const o = { ok: true, id: e.k.id, tur: e.k.tur, ev: e.k.ev, dep: e.k.dep, zaman: iso(new Date(e.t0)), mv: e.k.mv, t0: iso(new Date(e.t0)),
    bolum_sn: e.k.bolum_sn, canli: false, davet_bitis: null, durum, bolum: d.bolum, sira: e.vade, now: iso(simdi()), taraf: t, burada: e.gel };
  if (durum === "bekliyor") return o;
  const tk = [0, 0]; for (const x of d.olaylar) if (x.tur === "top_kazanma" && x.kazanan >= 0) tk[x.kazanan]++;
  const top = tk[0] + tk[1] || 1;
  const ort = kd => { const v = Object.values(kd); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : 10000; };
  Object.assign(o, { olay_n: d.olaylar.length, olaylar: kopya(d.olaylar.slice(Math.max(0, olayDen || 0))),
    ozet: { skor: d.skor.slice(), hak: d.hak.slice(), plan: d.takimlar.map(x => ({ dizilis: x.plan.dizilis, tarz: x.plan.tarz, tempo: x.plan.tempo })),
            burada: d.burada.slice(), sahiplik: [Math.round(tk[0] * 1000 / top), 1000 - Math.round(tk[0] * 1000 / top)], kondisyon: d.takimlar.map(x => ort(x.kondisyon)) } });
  if (durum === "bitti") {
    const s = e.b.bitti();
    return Object.assign(o, { tohum: e.k.tohum, sonuc: kopya(s), bitis: iso(simdi()), ev_takim: e.k.ev_takim, dep_takim: e.k.dep_takim, girdiler: kopya(e.girdi) });
  }
  const bek = e.girdi.filter(g => g.taraf === t && (g.tur === "ayar" || g.tur === "degisiklik") && g.b >= d.bolum).length;
  const kendi = d.takimlar[t];
  return Object.assign(o, { takim: kopya(C.kb_mac.takim), kendi_sahada: kendi.sahada.map(k => k.id), kendi_yedek: kendi.yedek.map(k => k.id),
    hak: Math.max(0, d.hak[t] - bek), rakip: kopya(C.kb_mac.rakip), girdiler: kopya(e.girdi.filter(g => g.taraf === t || g.b < d.bolum)) });
}

const TAKLIT = {
  kb_ben: () => yeni(B.kb_ben),
  kb_pazar: () => yeni(B.kb_pazar),
  // yönetici görünümü deneme sayfasında açık (sezon ekranı ve test paneli denensin diye)
  kb_sezon: () => Object.assign(kopya(B.kb_sezon), { yonetici: true }),
  kb_test_durum: () => V.yonetici.kb_test_durum || { ok: true, acik: true, izin: [{ ad: "Mihraç Yanık" }], bot: 12, hizli: false, dusen: 0, hata: 0, deneme: true },
  kb_test_bot: a => (a.p_n < 12 || a.p_n > 24) ? { ok: false, error: "sayi" } : B.kb_sezon.sezon && B.kb_sezon.sezon.durum === "suruyor" ? { ok: false, error: "sezon_suruyor" } : { ok: true, bot: a.p_n, profil: { cok: Math.round(a.p_n / 3), orta: Math.round(a.p_n / 3), az: a.p_n - 2 * Math.round(a.p_n / 3) } },
  kb_tablo: () => kopya(B.kb_tablo),
  kb_fikstur: () => {
    const f = kopya(B.kb_fikstur), e = em();
    if (e) for (const m of f.maclar) if (m.mac === e.k.id) { m.zaman = iso(new Date(e.t0)); m.durum = emDurum(e); if (m.durum === "bitti") m.skor = e.b.durum.skor.slice(); }
    return f;
  },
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
  kb_mac: a => { const e = em(); if (e && a.p_id === e.k.id) return emMac(e, a.p_olay_den); return kopya(V.maclar[a.p_id] || { ok: false, error: "yok" }); },
  kb_mac_burada: a => {
    const e = em(); if (!e || a.p_mac !== e.k.id) return { ok: true };
    const b = Math.max(e.vade || 0, e.b.durum.bolum);
    if (a.p_var && !e.gel) { e.girdi.push({ b, taraf: e.taraf, tur: "gel" }); e.gel = true; }
    if (!a.p_var && e.gel) { e.girdi.push({ b, taraf: e.taraf, tur: "git" }); e.gel = false; }
    return { ok: true, b };
  },
  kb_mac_hamle: a => {
    const e = em(); if (!e || a.p_mac !== e.k.id) return { ok: false, error: "yok" };
    if (e.b.bitti()) return { ok: false, error: "bitti" };
    const d = e.b.durum, t = e.taraf, b = Math.max(e.vade || 0, d.bolum);
    const bek = e.girdi.filter(g => g.taraf === t && (g.tur === "ayar" || g.tur === "degisiklik") && g.b >= d.bolum).length;
    if (d.hak[t] - bek <= 0) return { ok: false, error: "hak" };
    if (b >= 12) return { ok: false, error: "bitti" };
    e.girdi.push(Object.assign({ b, taraf: t }, a.p_hamle)); e.gel = true;
    return { ok: true, b, hak: d.hak[t] - bek - 1 };
  },
  durt: () => ({ ok: true }),
  // Meydan: canlı değilse yerelde oynanmış Meydan maçının sonucu açılır (taklit); rakip oyundaysa davet 8 sn sonra kabul edilir gibi
  kb_meydan_oku: a => {
    const r = B.kb_meydan_rakipler, x = (r.rakipler || []).find(k => k.kulup === a.p_rakip);
    if ((r.hak || 0) <= 0) return { ok: false, error: "hak" };
    if (x && (x.bugun || 0) >= 3) return { ok: false, error: "cift_sinir" };
    r.hak--; if (x) x.bugun = (x.bugun || 0) + 1;
    const mey = Object.keys(V.maclar).find(k => V.maclar[k].tur === "meydan");
    if (a.p_canli) return { ok: true, mac: +mey, canli: true, davet_bitis: iso(new Date(simdi().getTime() + 60000)) };
    return { ok: true, mac: +mey, canli: false };
  },
  kb_kulup_ac: a => { B.kb_ben.kulup.ad = a.p_ad; return { ok: true }; },
  kb_kadro: a => {
    B.kb_ben.kadro.sahada = a.p_sahada; B.kb_ben.kadro.yedek = a.p_yedek; B.kb_ben.kadro.plan = a.p_plan;
    B.kb_ben.kadro.guncelleme = iso(simdi());
    return { ok: true };
  }
};
window.KB_DENEME = {
  oyuncular: V.oyuncular,
  ayar: window.KB_DENEME_AYAR || {},
  sahne: window.KB_DENEME_SAHNE || null,
  veri: V,
  async cagir(fn, args) {
    await new Promise(r => setTimeout(r, 120));   // ağ gecikmesi
    const f = TAKLIT[fn];
    return f ? f(args || {}) : { ok: true, deneme: "taklit yok: " + fn };
  }
};
})();
