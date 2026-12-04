// kulube/oynat.js kopyası (ES modülü), sunucu için. Elle düzenlenmez: sh tools/kulube-surum.sh
const module = { exports: {} };
/* Kulübe · sunucuda bölüm oynatma çekirdeği (yapım planı 5. adım).
   Saf işlev; veritabanına dokunmaz. Sunucu işlevi (supabase/functions/kulube-mac) ve yerel testler aynı dosyayı kullanır.
   Kural: maç tohum + kilitli takımlar + girdilerden her seferinde baştan oynatılır (motor kararlı olduğu için aynı sonucu verir);
   yalnız yeni yazılacak bölümlerin olayları geri döner. Böylece sunucu bölümler arasında durum tutmaz, çökmeden etkilenmez. */
(function (root) {
"use strict";

// Antrenman artısı (yüzde bir güç): toplamı reytinge ve kaleciliğe, her çalışma kendi özelliğine eklenir.
function antrenmanli(k, a) {
  if (!a) return k;
  const s = (a.sut | 0) + (a.pas | 0) + (a.savunma | 0);
  if (!s) return k;
  return Object.assign({}, k, { reyting: k.reyting + s, kalecilik: k.kalecilik + s,
    sut: k.sut + (a.sut | 0), pas: k.pas + (a.pas | 0), savunma: k.savunma + (a.savunma | 0) });
}

// Sunucunun verdiği ham kulüp verisinden motor takımı: kayıtlı kadro geçerliyse o, değilse (eksik kadro ya da sistem takımı)
// motorun planlayıcısı rakibin son planına göre en iyi kadroyu kurar.
function takimKur(K, ham) {
  const kartlar = (ham.kartlar || []).map(k => antrenmanli(k, ham.antrenman));
  const byId = new Map(kartlar.map(k => [k.id, k]));
  const sa = (ham.sahada || []).map(id => byId.get(id)).filter(Boolean);
  let t;
  if (!ham.sistem && sa.length === 7 && new Set(sa.map(k => k.id)).size === 7 && sa.filter(k => k.mevki === "K").length >= 1) {
    const yd = (ham.yedek || []).map(id => byId.get(id)).filter(k => k && !sa.includes(k)).slice(0, K.S.YEDEK_EN_COK);
    t = { ad: ham.ad, stadyum: ham.stadyum, sahada: sa, yedek: yd, plan: ham.plan || {} };
  } else {
    t = K.planVeKadro(kartlar, ham.rakip_plan || null, ham.ad, ham.stadyum);
    t.otomatik = true;
  }
  t.kondisyon = ham.kondisyon || {};
  const temiz = K.takimTemiz(t);
  temiz.guc = K.takimGucu(temiz);
  if (t.otomatik) temiz.otomatik = true;
  return temiz;
}

const ort = o => { const v = Object.values(o || {}); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : 10000; };

/* kayit: {id, tur ('lig'|'kupa'|'meydan'), tohum, bolum (yazılmış bölüm sayısı), hedef (yazılması gereken bölüm sayısı, en çok 12),
           girdiler, girdi_n, olay_n, ev_takim, dep_takim (kilitliyse), ham: {ev, dep} (kilitli değilse)}
           botlar: [ev, dep] maça gelen bot (yoksa boş)
   dönüş: {id, eski_bolum, girdi_n, yeni_bolum, ev_takim, dep_takim, olaylar (yeni), bot_girdiler (yeni), ozet, sonuc (bittiyse)} */
function isle(K, kayit) {
  const ev = kayit.ev_takim || takimKur(K, kayit.ham.ev);
  const dep = kayit.dep_takim || takimKur(K, kayit.ham.dep);
  const hedef = Math.max(0, Math.min(K.S.BOLUM, kayit.hedef | 0));
  const girdiler = (kayit.girdiler || []).map(g => Object.assign({}, g, { b: g.b | 0, taraf: g.taraf | 0 }));
  const bb = K.bolumBolum(ev, dep, kayit.tur, kayit.tohum, { girdiler });
  // maça gelen bot (kayit.botlar[taraf]): yazılacak her bölümün başında motorun canlı menajer kuralıyla karar verir;
  // kararlar o bölümün girdisi olur (bot: true) ve kayda eklenir, böylece tekrar aynı maçı verir. Yazılmış bölümlere dokunulmaz.
  const botlar = kayit.botlar || [false, false], eski = kayit.bolum | 0, botGirdi = [];
  let son = null;
  for (let i = 0; i < hedef && !son; i++) {
    let ek;
    if ((botlar[0] || botlar[1]) && bb.durum.bolum >= eski) {
      ek = [];
      for (const t of [0, 1]) {
        if (!botlar[t]) continue;
        const b = bb.durum.bolum;
        if (b === 0) ek.push({ b, taraf: t, tur: "gel", bot: true });
        for (const m of K.canliMenajer(bb.durum, t)) ek.push(Object.assign({ b, taraf: t, bot: true }, m));
      }
      botGirdi.push(...ek);
    }
    son = bb.adim(ek && ek.length ? ek : undefined);
  }
  const d = bb.durum;
  const out = { id: kayit.id, eski_bolum: kayit.bolum | 0, girdi_n: kayit.girdi_n | 0, yeni_bolum: d.bolum,
    ev_takim: kayit.ev_takim ? null : ev, dep_takim: kayit.dep_takim ? null : dep,
    olaylar: d.olaylar.slice(kayit.olay_n | 0), bot_girdiler: botGirdi,
    ozet: { skor: d.skor.slice(), hak: d.hak.slice(), burada: d.burada.slice(),
      plan: d.takimlar.map(t => ({ dizilis: t.plan.dizilis, tarz: t.plan.tarz, tempo: t.plan.tempo })),
      sahada: d.takimlar.map(t => t.sahada.map(k => k.id)), yedek: d.takimlar.map(t => t.yedek.map(k => k.id)),
      kondisyon: d.takimlar.map(t => ort(t.kondisyon)),
      kondisyon_oyuncu: d.takimlar.map(t => Object.assign({}, t.kondisyon)),   // sunucu yalnız kendi tarafına verir (kb_mac)
      sahiplik: K.istatistik({ olaylar: d.olaylar }).sahiplik } };
  if (son) {
    out.sonuc = { mv: son.mv, skor: son.skor, penalti: son.penalti, galip: son.galip, hash: son.hash,
      istatistik: K.istatistik(son), puanlar: K.oyuncuPuanlari(son), rapor: K.raporVerisi(son),
      kalanKondisyon: son.kalanKondisyon, uygulanan: son.uygulanan };
  }
  return out;
}

// Tekrar (telefonda, maç bitince): kayıttaki tohum, kilitli takımlar ve girdilerden aynı maç.
function tekrar(K, m) {
  return K.mac(m.ev_takim, m.dep_takim, m.tur, m.tohum, { girdiler: m.girdiler || [] });
}

root.KulubeOynat = { isle, takimKur, antrenmanli, tekrar };
if (typeof module !== "undefined" && module.exports) module.exports = root.KulubeOynat;
})(typeof globalThis !== "undefined" ? globalThis : this);

export default module.exports;
