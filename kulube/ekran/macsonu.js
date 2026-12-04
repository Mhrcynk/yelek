/* Kulübe · maç sonu (çizim: K-MacSonuKisa, K-MacSonuA, K-MacSonuB; Arayüz kararı 4: önemli anda uzun, sıradan anda kısa).
   - Kısa: skor, ödül tek satırda (miktar + birim, ne oldu, neden oldu), maçın oyuncusu; "Maç raporu" ve "Kampüse dön".
   - Uzun (kupa eleme ve final galibiyeti): kutlama + kasaya girenler; sağ üstte "Geç ›" kısa sürüme atlar.
   - Rapor (#/macsonu/ID/rapor): maçı belirleyen anlar (yüzde ya da şans sayısı yok; karar 9), hat özeti, öneri,
     oyuncu puanı ve kalan kondisyon, sıradaki maç; "Tekrarı izle" maçı tohum ve girdilerden telefonda yeniden üretir.
   - Ödül satırı gelen kutusundaki maç geliri kaydından (sunucunun yazdığı metin); Meydan'da puan ve Ter özeti sunucudan gelince eklenir. */
(function () {
"use strict";
const { h, ham } = KB;
const D = KB.durum;
const Z = KB.zaman;
const RAPOR_HAT = { hucum: "Hücum", bitiris: "Bitiricilik", kurulum: "Oyun kurma", orta_saha: "Orta saha" };
const ONERI = {
  zayif_hat: x => `${RAPOR_HAT[x] || x} zayıf kaldı`,
  tarz: x => `${KB.TARZ[x] || x} daha iyi olabilirdi`,
  kondisyon: () => "Kondisyon düşüktü; rotasyon yap",
  tempo: x => `Tempo: ${KB.TEMPO[x] || x} dene`
};
const kondRenk = k => k >= 7500 ? "#23C16B" : k >= 5000 ? "#FFB01A" : "#FF5A3C";
const not1 = p => (p / 10).toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

KB.ekran("macsonu", {
  async ciz(el, p) {
    const id = +p[0], gorunum = p[1] || "";
    const [m, kl, gelen, f] = await Promise.all([KB.cagir("kb_mac", { p_id: id }), KB.kulupler(), KB.cagir("kb_gelen", { p_arsiv: false }), KB.cagir("kb_fikstur")]);
    if (!m || m.ok === false || m.durum !== "bitti") { KB.git("mac/" + id, true); return; }
    await KB.yenile("ben");
    await KB.kulupTamamla(kl, [m.ev, m.dep]);
    const ben = D.ben.kulup.id, taraf = m.ev === ben ? 0 : m.dep === ben ? 1 : -1, t = taraf < 0 ? 0 : taraf;
    const ad = [m.ev, m.dep].map(k => k === ben ? D.ben.kulup.ad : KB.kulupAd(kl, k));
    const s = m.sonuc, skor = s.skor;
    const sonuc = taraf < 0 ? "BİTTİ" : s.galip === t ? "GALİBİYET" : s.galip === -1 ? "BERABERLİK" : "YENİLGİ";
    const fx = ((f && f.maclar) || []).find(x => x.mac === id) || {};
    const uzun = taraf >= 0 && s.galip === t && m.tur === "kupa" && fx.asama && fx.asama !== "grup";
    const ctx = { m, taraf, t, ad, s, sonuc, fx, kl, gelen: (gelen && gelen.bilgiler) || [] };
    if (gorunum === "rapor") return rapor(el, ctx);
    if (uzun && gorunum !== "kisa") return uzunCiz(el, ctx);
    return kisa(el, ctx);
  }
});

// maçın oyuncusu: maçın en yüksek puanı bizdeyse "MAÇIN OYUNCUSU", değilse takımın en iyisi
function enIyi(c) {
  const pu = c.s.puanlar || {};
  const liste = Object.keys(pu).map(k => ({ taraf: +k.split(":")[0], id: +k.split(":")[1], p: pu[k] })).sort((a, b) => b.p - a.p);
  const biz = liste.find(x => x.taraf === c.t);
  if (!biz) return null;
  const gol = c.m.olaylar.filter(o => o.tur === "gol" && o.taraf === c.t && o.oyuncular[0] === biz.id).length;
  const asist = c.m.olaylar.filter(o => o.tur === "gol" && o.taraf === c.t && o.oyuncular[1] === biz.id).length;
  const kart = (D.ben.kartlar || []).find(k => k.id === biz.id) || {};
  const ozet = [gol ? gol + " gol" : "", asist ? asist + " asist" : ""].filter(Boolean).join(", ");
  return { baslik: liste[0] === biz ? "MAÇIN OYUNCUSU" : "TAKIMIN EN İYİSİ", ad: kart.player_id ? KB.kisaAd(kart.player_id) : "Oyuncu", kart, ozet, puan: biz.p };
}
function gelir(c) {
  const g = c.gelen.find(x => x.veri && x.veri.mac === c.m.id && x.veri.tur === "mac_geliri");
  if (!g) return null;
  const m = /^([+−-]?[\d.]+ Ter)\s*·\s*(.*)$/.exec(g.metin || "");
  return m ? { miktar: m[1], neden: m[2] } : { miktar: "+" + KB.ter(g.veri.ter), neden: g.metin };
}
function ligSira(c) {
  const t = KB.kulupler._tablo && KB.kulupler._tablo.tablo;
  const r = t && t.find(x => x.kulup === D.ben.kulup.id);
  return r && r.sira && c.m.tur === "lig" ? `Ligde ${r.sira}. sıradayız.` : "";
}
const yuzKart = (e, buyuk) => h`<span class="kb-ms-yuz ${buyuk ? "buyuk" : ""}" style="background:${KB.KADEME_RENK[e.kart.kademe || 0]}">${e.kart.reyting ? KB.reyting(e.kart.reyting) : ""}</span>`;
const skorSatir = (c, buyuk) => h`<div class="kb-ms-skor"><span class="ad">${c.ad[0]}</span><span class="sk ${buyuk ? "buyuk" : ""}">${c.s.skor[0]} – ${c.s.skor[1]}</span><span class="ad">${c.ad[1]}</span></div>
  ${c.s.penalti ? ham(h`<div class="kb-kucuk" style="text-align:center">Penaltılar ${c.s.penalti[0]} – ${c.s.penalti[1]}</div>`) : ""}`;
const rozetRenk = c => c.sonuc === "GALİBİYET" ? "sari" : c.sonuc === "YENİLGİ" ? "koyu" : "beyaz";

// Meydan: okuyana puan değişimi, yeni kademe, Ter (sunucu: kb_mac.meydan_ozet); hazırlıkta ödülsüz
function meydanOzet(o) {
  if (o.odulsuz) return h`<div class="kb-kutu kb-rise"><b style="display:block;font-size:16px">Hazırlık maçı · ödülsüz</b><span class="kb-acik">Puan, Ter ve sponsor sayılmaz.</span></div>`;
  const art = o.puan > 0, ps = (art ? "+" : o.puan < 0 ? "−" : "±") + Math.abs(o.puan || 0);
  return h`<div class="kb-kutu kb-rise kb-satir" style="justify-content:space-between;gap:10px">
    <span><span style="display:block;font-weight:700;font-size:18px;color:${art ? "#6FE3A4" : o.puan < 0 ? "var(--kirmizi-a)" : "#fff"}">${o.puan ? ps + " Meydan puanı" : "Meydan puanı değişmedi"}</span>
      <span style="display:block;font-size:14px">${o.yeni_puan} puan · ${({ bronz: "Bronz", gumus: "Gümüş", altin: "Altın", elmas: "Elmas" })[o.kademe] || "Kademesiz"}</span></span>
    ${o.ter ? ham(h`<span style="font-weight:700;font-size:18px;color:#6FE3A4">+${KB.ter(o.ter)}</span>`) : ""}</div>`;
}
async function kisa(el, c) {
  const e = enIyi(c), g = gelir(c);
  el.classList.add("gece");
  el.innerHTML = h`${ham(await KB.sahne("gece", "40 -34 310 175", 220))}${ham(KB.ust())}
    <div class="kb-ms-rozet ${rozetRenk(c)}" style="top:96px">${c.sonuc}</div>
    <div class="kb-panel" style="top:194px;gap:12px">
      ${ham(skorSatir(c, false))}
      ${c.m.meydan_ozet ? ham(meydanOzet(c.m.meydan_ozet)) : ""}
      ${g ? ham(h`<div class="kb-kutu kb-rise"><span style="display:block;font-weight:700;font-size:18px;color:#6FE3A4">${g.miktar}</span><span style="display:block;font-size:14px;line-height:1.35">${g.neden}. ${ligSira(c)}</span></div>`)
        : ligSira(c) ? ham(h`<div class="kb-kutu kb-rise" style="font-size:14px">${ligSira(c)}</div>`) : ""}
      ${e ? ham(h`<div class="kb-kutu kb-satir kb-rise" style="gap:12px">${ham(yuzKart(e))}<span style="flex:1"><span style="display:block;font-size:12px;color:var(--sari);font-weight:600">${e.baslik}</span><span style="display:block;font-weight:600;font-size:16px">${e.ad}${e.ozet ? " · " + e.ozet : ""}</span></span><span style="font-weight:700;font-size:22px;color:#6FE3A4">${not1(e.puan)}</span></div>`) : ""}
      <div class="kb-satir" style="gap:10px"><a class="kb-btn" style="flex:1;min-height:50px;font-size:16px" href="#/macsonu/${c.m.id}/rapor">Maç raporu ›</a><a class="kb-btn koyu" style="flex:1;min-height:50px;font-size:16px" href="#/">Kampüse dön</a></div>
    </div>`;
}
async function uzunCiz(el, c) {
  const e = enIyi(c), g = gelir(c);
  el.classList.add("gece");
  el.innerHTML = h`${ham(await KB.sahne("gece", "40 -112 310 318", 400))}
    ${[[70, 110], [320, 90], [200, 60], [120, 200]].map(([x, y], i) => ham(h`<span class="kb-fisek" aria-hidden="true" style="left:${x}px;top:${y}px;animation-delay:${i * .4}s"></span>`))}
    <div class="kb-ust"><span></span><a class="kb-hap" href="#/macsonu/${c.m.id}/kisa">Geç ›</a></div>
    <div class="kb-ms-rozet sari buyuk" style="top:150px"><span style="display:block;animation:pulse 1.6s ease-in-out infinite">${c.fx.asama === "final" ? "ŞAMPİYON" : "TUR ATLADIK"}</span></div>
    <div class="kb-panel" style="top:374px;gap:12px">
      ${ham(skorSatir(c, true))}
      ${e ? ham(h`<div class="kb-kutu kb-satir kb-rise" style="gap:12px">${ham(yuzKart(e, true))}<span style="flex:1"><span style="display:block;font-size:12px;color:var(--sari);font-weight:600">${e.baslik}</span><span style="display:block;font-weight:700;font-size:18px">${e.ad}${e.ozet ? " · " + e.ozet : ""}</span></span><span style="font-weight:700;font-size:26px;color:#6FE3A4">${not1(e.puan)}</span></div>`) : ""}
      ${g ? ham(h`<div class="kb-rise"><div class="kb-bolum">Kasaya girenler</div><div class="kb-satir" style="justify-content:space-between;min-height:30px;font-size:15px"><span>${g.neden}</span><span style="font-weight:700;color:#6FE3A4">${g.miktar}</span></div></div>`) : ""}
      <div style="display:flex;justify-content:center"><a class="kb-btn" style="padding:0 30px;min-height:50px;font-size:17px" href="#/macsonu/${c.m.id}/rapor">Maç raporu ›</a></div>
    </div>`;
}
async function rapor(el, c) {
  const s = c.s, r = s.rapor || {}, t = c.t;
  const kartAd = new Map((D.ben.kartlar || []).map(k => [k.id, KB.kisaAd(k.player_id)]));
  for (const o of c.m.oyuncular || []) { const v = kartAd.get(o.id); if (!v || v === "Oyuncu") kartAd.set(o.id, KB.oyuncuKisa(o)); }   // rakip oyuncular da adıyla
  const anlar = (r.belirleyen_anlar || []).filter(a => a.tur !== "ayar_degisikligi" || a.taraf === t).slice(0, 5);
  const anMetin = a => {
    const kim = a.oyuncular && a.oyuncular[0] != null ? kartAd.get(a.oyuncular[0]) || "" : "";
    if (a.tur === "gol") return a.taraf === t ? `${kim || "Takım"} golü attı` : kim ? `${c.ad[a.taraf]}: ${kim} golü attı` : `${c.ad[a.taraf]} golü buldu`;
    if (a.tur === "degisiklik") return a.taraf === t ? `Değişiklik: ${kartAd.get(a.oyuncular[0]) || "yedek"} girdi` : `${c.ad[a.taraf]} değişiklik yaptı`;
    if (a.tur === "ayar_degisikligi") return a.ayar === "tarz" ? `${KB.TARZ[a.deger]} tarzına geçtin` : a.ayar === "tempo" ? `Tempoyu ${(KB.TEMPO[a.deger] || "").toLocaleLowerCase("tr-TR")} yaptın` : `Dizilişi ${a.deger} yaptın`;
    if (a.tur === "kurtaris") return a.taraf === t ? `${kim || "Kalecimiz"} kritik kurtarış yaptı` : `${c.ad[a.taraf]} kalecisi kurtardı`;
    const sa = window.KulubeAnlatim.satir(a, { biz: t, ad: c.ad.map(x => KB.kisaAd0(x)), oyuncu: id => kartAd.get(id) || "" });
    return sa ? sa.metin : a.tur;
  };
  const iyi = a => a.kazanan === t || (a.kazanan === -1 && a.taraf === t);
  const pu = s.puanlar || {}, kk = (s.kalanKondisyon || [])[t] || {};
  const bizim = Object.keys(pu).filter(k => +k.split(":")[0] === t).map(k => ({ id: +k.split(":")[1], p: pu[k] })).sort((a, b) => b.p - a.p);
  const kartlar = new Map((D.ben.kartlar || []).map(k => [k.id, k]));
  const hat = (r.hat_ozeti || [])[t] || {};
  const oneri = ((r.oneri || [])[t] || []).map(([tur, x]) => (ONERI[tur] || (() => ""))(x)).filter(Boolean);
  const sira = await KB.siradakiMac();
  const rk = sira ? KB.kulupAd(c.kl, sira.ev === D.ben.kulup.id ? sira.dep : sira.ev) : "";
  el.classList.add("gece");
  el.innerHTML = h`${ham(await KB.sahne("gece", "40 -34 310 175", 220))}${ham(KB.ust())}
    <div class="kb-tabela" style="top:64px"><div class="kb-tabela-skor">${KB.kisaAd0(c.ad[0]).toLocaleUpperCase("tr-TR")} ${s.skor[0]} – ${s.skor[1]} ${KB.kisaAd0(c.ad[1]).toLocaleUpperCase("tr-TR")}</div><div class="kb-tabela-alt">${c.sonuc}</div></div>
    <div class="kb-panel" style="top:194px;gap:12px">
      ${anlar.length ? ham(h`<div><div class="kb-bolum">Maçı ne belirledi</div>${anlar.map((a, i) => ham(h`<div class="kb-an kb-rise" style="animation-delay:${.15 * i}s"><span class="dk ${iyi(a) ? "iyi" : "kotu"}">${Math.floor(a.dk / 10)}'</span><span class="m">${anMetin(a)}</span></div>`))}</div>`) : ""}
      ${Object.keys(hat).length ? ham(h`<div><div class="kb-bolum">Hatlar · bizim payımız</div><div class="kb-istat" style="margin-top:6px">${Object.keys(RAPOR_HAT).filter(k => hat[k] != null).map(k => ham(h`<div class="kb-istat-k"><div class="u"><span class="e">${RAPOR_HAT[k]}</span><span>%${hat[k]}</span></div><div class="cubuk"><span style="width:${hat[k]}%"></span></div></div>`))}</div></div>`) : ""}
      ${oneri.length ? ham(h`<div class="kb-kutu" style="font-size:14px;line-height:1.35"><b style="color:var(--sari)">Not:</b> ${oneri.join(" · ")}</div>`) : ""}
      ${bizim.length ? ham(h`<div><div class="kb-bolum">Oyuncu puanı ve kalan kondisyon</div>${bizim.map(x => { const k = kartlar.get(x.id) || {}; const kd = kk[x.id] == null ? 10000 : kk[x.id]; return ham(h`<div class="kb-oy-satir"><span class="mv">${KB.MEVKI_UZUN[k.mevki] || ""}</span><span class="ad">${k.player_id ? KB.kisaAd(k.player_id) : "Oyuncu"}</span><span class="kd" role="img" aria-label="Kondisyon yüzde ${Math.round(kd / 100)}"><span style="width:${Math.round(kd / 100)}%;background:${kondRenk(kd)}"></span></span><span class="p">${not1(x.p)}</span></div>`); })}</div>`) : ""}
      ${sira ? ham(h`<div class="kb-kutu" style="font-size:14px;line-height:1.3">Sıradaki maç: <b style="color:var(--sari)">${rk} · ${Z.goreli(sira.zaman)}</b>. Kondisyon her gün kendiliğinden toparlanır.</div>`) : ""}
      <div class="kb-satir" style="gap:10px"><a class="kb-btn koyu" style="flex:1" href="#/mac/${c.m.id}/tekrar">Tekrarı izle</a><a class="kb-btn" style="flex:1" href="#/">Kampüse dön</a></div>
    </div>`;
}
})();
