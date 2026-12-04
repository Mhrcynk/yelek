// kulube/bot.js kopyası (ES modülü), sunucu için. Elle düzenlenmez: sh tools/kulube-surum.sh
const module = { exports: {} };
/* Kulübe · bot menajerin günlük kararları (gizli test; kulube-test-hazirlik-plan.md, 4. madde).
   Saf işlev; veritabanına dokunmaz. Sunucu işlevi (supabase/functions/kulube-bot) ve yerel testler aynı dosyayı kullanır.
   Kurallar ölçüm programından (tools/kulube-ekonomi.js): profil olasılıkları, vitrin ve sahadan kartta takım gücü artışı,
   açık artırmada kasanın en çok %70'i, tesis ve paket sırası. Kararlar istek olarak döner; sunucu iç işlevlerle uygular
   (gerçek menajerle aynı kurallar; geçersiz istek reddedilir). Kadro ve plan burada yok: maçta motorun planlayıcısı kurar. */
(function (root) {
"use strict";

// çok / orta / az oynayan: günlük Meydan denemesi olasılığı (günde 3 deneme), haftada antrenman günü, vitrin ve sahadan kart
// seçme olasılığı (seçmeyene sahadan kartın birinci adayı kendiliğinden gelir), açık artırmaya girme olasılığı (Claude'un çağrısı)
const PROF = {
  cok: { mey: 0.9, ant: 6, vit: 0.95, saha: 0.95, art: 0.6 },
  orta: { mey: 0.6, ant: 4, vit: 0.75, saha: 0.75, art: 0.35 },
  az: { mey: 0.25, ant: 2, vit: 0.45, saha: 0.45, art: 0.15 },
};
const OZELLIK = ["sut", "pas", "savunma"];

// kartlarla kurulabilecek en güçlü takımın gücü (yüzde bir güç), dizilişler arasında en iyisi
function guc(K, kartlar) {
  let en = 0;
  for (const dz in K.S.DIZILISLER) {
    const [sa] = K.kadroSec(kartlar, dz);
    if (sa.length < 7) continue;
    en = Math.max(en, K.takimGucu(K.takimTemiz({ sahada: sa, yedek: [], plan: { dizilis: dz, tarz: "pas", tempo: "normal" } })));
  }
  return en;
}
// kart eklendiğinde (aynı oyuncunun daha düşük kademesi yerine) takım gücü artışı; elde aynı ya da daha iyisi varsa null
let sahte = 0;
function ekleGuc(K, kartlar, yeni) {
  const var_ = kartlar.find(k => k.player_id === yeni.player_id);
  if (var_ && var_.kademe >= yeni.kademe) return null;
  const k2 = kartlar.filter(k => k !== var_).concat([Object.assign({}, yeni, { id: --sahte })]);
  return guc(K, k2) - guc(K, kartlar);
}

/* d: sunucunun verdiği durum (kulube.bot_durum): {kulup, profil, ter, indirim, tes, sezonda, hafta, hafta_bas, durum, kartlar,
      antrenman, meydan: {hak, cift_sinir, rakipler: [{id, cift}]}, saha: [{match, adaylar: [kart]}], vitrin: {hafta, hak, kartlar: [{player_id, kademe, fiyat, kart}]},
      artirma: [{id, lider_ben, en_az}], paket: [fiyat …], tesis_maliyet, tesis_en_cok}
   r: () → [0, 1)
   dönüş: {islemler: [{tur, …}], durum: {…}} */
function karar(K, d, r) {
  const p = PROF[d.profil] || PROF.az, ops = [], durum = {};
  let ter = d.ter | 0;
  const kartlar = (d.kartlar || []).filter(Boolean);

  // antrenman: haftada ortalama p.ant gün
  if (d.antrenman && r() < p.ant / 7) ops.push({ tur: "antrenman", ozellik: OZELLIK[Math.floor(r() * 3)] });

  // Meydan: günde 3 deneme, her biri p.mey olasılıkla; aynı çift günde en çok cift_sinir
  const m = d.meydan || {}, cift = new Map((m.rakipler || []).map(x => [x.id, x.cift | 0]));
  let hak = m.hak | 0;
  for (let z = 0; z < 3 && hak > 0; z++) {
    if (r() >= p.mey) continue;
    const aday = [...cift].filter(([, n]) => n < (m.cift_sinir || 3)).map(([id]) => id);
    if (!aday.length) break;
    const rk = aday[Math.floor(r() * aday.length)];
    cift.set(rk, cift.get(rk) + 1); hak--;
    ops.push({ tur: "meydan", rakip: rk });
  }

  // sahadan kart: her seçim için bir kez karar; p.saha olasılıkla en çok güç katan aday (eşitse kadroda olup Ter'e dönen);
  // seçmezse süre dolunca birinci aday kendiliğinden gelir
  const karar_ = ((d.durum || {}).saha || []).slice(-10);
  for (const s of d.saha || []) {
    if (karar_.includes(s.match)) continue;
    karar_.push(s.match); durum.saha = karar_;
    if (r() >= p.saha || !s.adaylar || !s.adaylar.length) continue;
    let en = null;
    for (const a of s.adaylar) {
      if (!a) continue;
      const g = ekleGuc(K, kartlar, a), k = [g == null ? 0 : g, g == null ? 1 : 0];
      if (!en || k[0] > en[0] || (k[0] === en[0] && k[1] > en[1])) en = [k[0], k[1], a.player_id];
    }
    if (en) ops.push({ tur: "saha", match: s.match, player: en[2] });
  }

  // açık artırma: lider değilse p.art olasılıkla en küçük teklif, kasanın en çok %70'i
  for (const a of d.artirma || []) {
    if (a.lider_ben || r() >= p.art) continue;
    if (a.en_az <= ter * 0.7) { ops.push({ tur: "teklif", artirma: a.id, miktar: a.en_az }); ter -= a.en_az; }
  }

  // vitrin: haftada bir karar (p.vit olasılıkla); güç artışı / fiyat en iyi olan, artış 5'ten (0,05 güç) büyükse ve fiyat kasanın %70'ini geçmiyorsa
  const v = d.vitrin;
  if (d.sezonda && v && v.hak && (d.durum || {}).vitrin !== v.hafta) {
    durum.vitrin = v.hafta;
    if (r() < p.vit) {
      const sec = [];
      for (const x of v.kartlar || []) {
        const g = x.kart ? ekleGuc(K, kartlar, x.kart) : null;
        if (g != null && g > 5) sec.push([g / x.fiyat, x]);
      }
      sec.sort((a, b) => b[0] - a[0]);
      for (const [, x] of sec) if (x.fiyat <= ter * 0.7) { ops.push({ tur: "vitrin", player: x.player_id }); ter -= x.fiyat; break; }
    }
  }

  // tesis ve paket: haftada bir (haftanın ilk işinde), ölçüm programının sırasıyla
  if (d.sezonda && (d.durum || {}).ekonomi !== d.hafta_bas) {
    durum.ekonomi = d.hafta_bas;
    const h = d.hafta | 0, tes = d.tes || { std: 1, ant: 1, sag: 1 }, mal = d.tesis_maliyet || [], enCok = d.tesis_en_cok || 5;
    const f = Object.keys(tes).reduce((a, b) => tes[b] < tes[a] ? b : a);
    if (tes[f] < enCok) {
      const ml = Math.floor((mal[tes[f] - 1] || 0) * (100 - (d.indirim | 0)) / 100);
      if (ter >= ml && (h >= 5 || ter - ml >= 300) && (r() < 0.5 || h >= 6)) { ops.push({ tur: "tesis", tesis: f }); ter -= ml; tes[f]++; }
    }
    const mn = Math.min(tes.std, tes.ant, tes.sag), fy = d.paket || [];
    for (let k = 0; k < 5 && k < fy.length && h < 8 && ter >= fy[k]; k++) {
      if (k >= 1 && ter < fy[k] + (mn < enCok ? (mal[mn - 1] || 0) * 0.25 : 0)) break;
      ops.push({ tur: "paket" }); ter -= fy[k];
    }
  }
  return { islemler: ops, durum };
}

root.KulubeBot = { karar, guc, ekleGuc, PROF };
if (typeof module !== "undefined" && module.exports) module.exports = root.KulubeBot;
})(typeof globalThis !== "undefined" ? globalThis : this);

export default module.exports;
