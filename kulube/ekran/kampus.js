/* Kulübe · Kampüs (çizim: K-Gunduz, K-Gece; Arayüz kararları 1, 2, 6).
   - İki sabit köşe düğmesi: sol altta Maç (geri sayım; maç anında "Maça gir"), sağ altta Yapılacaklar (sayı yok; öndeki işlerin adı).
   - Aynı anda en çok 3 balon; balona dokunmak işi doğrudan açar. Bina adları hep görünür.
   - Durum satırı: sezon bekliyor / sezon şu gün başlıyor (tarih sezon kaydından).
   - Gün ve saat hiçbir yerde sabit değil: maç saati fikstürden, artırma bitişi Pazar kaydından. */
(function () {
"use strict";
const { h, ham, zaman: Z } = KB;
const D = KB.durum;

// tuvaldeki yerleşim (390 × 844 çerçevesinde; etiketlerin üst kenarı)
const YER = {
  stadyum: { x: 195, y: 304 }, fikstur: { x: 74, y: 300 }, antrenman: { x: 100, y: 470 }, transfer: { x: 304, y: 450 },
  meydan: { x: 195, y: 566 }, saglik: { x: 84, y: 694 }, muze: { x: 308, y: 694 }
};
const BALON_YER = { stadyum: { x: 195, y: 66 }, antrenman: { x: 96, y: 352 }, transfer: { x: 302, y: 268 }, meydan: { x: 195, y: 520 }, fikstur: { x: 74, y: 254 } };

// kulüp adları ve bot bilgisi lig tablosundan
KB.kulupler = async function () {
  if (!KB.kulupler._c || Date.now() - KB.kulupler._t > 60000) {
    const t = await KB.cagir("kb_tablo");
    const m = new Map();
    for (const r of (t && t.tablo) || []) m.set(r.kulup, r);
    KB.kulupler._c = m; KB.kulupler._t = Date.now(); KB.kulupler._tablo = t;
  }
  return KB.kulupler._c;
};
KB.kulupAd = (m, id) => (m.get(id) || {}).ad || "Rakip";
// tabloda olmayan kulüpler (hazırlık haftası, sezon dolu, Meydan rakibi) kb_kulup ile tamamlanır
KB.kulupTamamla = async function (m, ids) {
  const eksik = [...new Set(ids.filter(id => id != null && !m.has(id)))];
  await Promise.all(eksik.map(async id => { const r = await KB.cagir("kb_kulup", { p_id: id }); if (r && r.ok !== false && r.kulup) m.set(id, r.kulup); }));
  return m;
};

// sıradaki (ya da süren) resmî maçım
KB.siradakiMac = async function () {
  const f = await KB.cagir("kb_fikstur");
  const ben = D.ben.kulup.id;
  const benim = ((f && f.maclar) || []).filter(m => (m.ev === ben || m.dep === ben) && m.durum !== "bitti" && m.zaman)
    .sort((a, b) => Date.parse(a.zaman) - Date.parse(b.zaman));
  KB.siradakiMac._fikstur = f;
  return benim[0] || null;
};

// yapılacak işler (gelen kutusundaki İşler ile aynı kaynak; sıra = önem)
KB.isler = function () {
  const is = [];
  const p = D.pazar || {}, b = D.ben || {}, k = b.kulup || {};
  const hz = KB.hazirlik();
  // açık İşler (kb_ben.isler; gelen kutusunun İş panosuyla aynı kayıtlar)
  for (const x of b.isler || []) {
    const t = (x.veri && x.veri.tur) || x.kod || "";
    if (/saha/.test(t) || /Sahadan/i.test(x.metin || "")) is.push({ kod: "saha", ad: "Kart seç", git: "sahadan", bina: "transfer", balon: "Seç", renk: "sari", id: x.id });
    else is.push({ kod: "gelen", ad: x.kisa || "İş", git: "gelen", bina: null, metin: x.metin, id: x.id });
  }
  if (!hz && D.sezon && D.sezon.sezon && D.sezon.sezon.durum === "suruyor" && k.antrenman_gun !== Z.tr(Z.simdi()).y + "-" + String(Z.tr(Z.simdi()).ay).padStart(2, "0") + "-" + String(Z.tr(Z.simdi()).g).padStart(2, "0"))
    is.push({ kod: "antrenman", ad: "Çalışma seç", git: "antrenman", bina: "antrenman", balon: "Çalışma seç!", renk: "sari" });
  if (!hz && p.artirma && p.artirma.durum !== "kapandi" && p.artirma.bitis && Date.parse(p.artirma.bitis) > Z.simdi())
    is.push({ kod: "artirma", ad: "Teklif ver", git: "transfer/artirma", bina: "transfer", balon: "Artırma · " + Z.gunKisa(p.artirma.bitis) + " " + Z.saat(p.artirma.bitis), renk: "beyaz" });
  return is;
};

KB.ekran("kampus", {
  async ciz(el) {
    await KB.yenile("ben", "pazar", "sezon");
    const [mac, kl] = await Promise.all([KB.siradakiMac(), KB.kulupler()]);
    if (mac) await KB.kulupTamamla(kl, [mac.ev, mac.dep]);
    const k = D.ben.kulup;
    let canli = null;
    if (mac && mac.durum === "oynuyor") {
      const m = await KB.cagir("kb_mac", { p_id: mac.mac });
      if (m && m.ok !== false) canli = m;
    }
    const gece = !!canli || Z.gece();
    el.classList.toggle("gece", gece);
    const sahne = await KB.sahne(gece ? "gece" : "gunduz", "0 0 390 700", 700);

    // balonlar (en çok 3; önem sırasıyla)
    const balon = [];
    if (mac) {
      const rakip = KB.kulupAd(kl, mac.ev === k.id ? mac.dep : mac.ev);
      if (canli) {
        const s = canli.ozet && canli.ozet.skor || [0, 0];
        const [bz, rk] = mac.ev === k.id ? [s[0], s[1]] : [s[1], s[0]];
        balon.push({ bina: "stadyum", metin: `CANLI · ${KB.kisaAd0(k.ad)} ${bz} – ${rk} ${KB.kisaAd0(rakip)}`, git: "mac/" + mac.mac, renk: "kirmizi" });
      } else if (Z.gunFarki(mac.zaman) === 0) {
        balon.push({ bina: "stadyum", metin: `${Z.goreli(mac.zaman)} · ${rakip}`, git: "kadro", renk: "kirmizi" });
      }
    }
    const isler = KB.isler();
    for (const i of isler) if (i.balon && balon.length < 3 && !balon.some(b => b.bina === i.bina)) balon.push({ bina: i.bina, metin: i.balon, git: i.git, renk: i.renk });

    // durum satırı (sezon bekliyor / hazırlık)
    let durum = "";
    const sz = D.sezon && D.sezon.sezon;
    const zs = D.sezon || {}, EN_AZ = zs.en_az || 13, EN_COK = zs.en_cok || 24, n = zs.menajer || 0;
    const dolu = KB.sezonDolu();
    const gun = sz && sz.baslangic ? Z.ayGunDa(sz.baslangic + "T12:00:00+03:00") : "";
    if (dolu) durum = `Sezon dolu (${EN_COK}/${EN_COK}) · Sonraki sezonda yerin hazır`;
    else if (sz && sz.durum === "bekliyor") durum = `Sezon ${EN_AZ}. menajeri bekliyor (${n}/${EN_AZ})`;
    else if (sz && (sz.durum === "ertelendi" || sz.durum === "kurulum") && gun) durum = `Sezon ${gun} başlıyor`;

    // köşe düğmeleri
    let maqUst, macAlt = "Maç", macGit = "kadro", macCanli = false;
    if (dolu) { maqUst = "Ödülsüz"; macAlt = "Hazırlık maçı"; macGit = "meydan"; }
    else if (canli) {
      const s = canli.ozet && canli.ozet.skor || [0, 0];
      const [bz, rk] = mac.ev === k.id ? [s[0], s[1]] : [s[1], s[0]];
      const dk = Math.min(60, Math.max(0, Math.floor((Z.simdi() - Date.parse(canli.t0)) / ((canli.bolum_sn || 25) * 12 * 1000) * 60)));
      maqUst = `Canlı · ${dk}' · ${bz} – ${rk}`; macAlt = "Maça gir"; macGit = "mac/" + mac.mac; macCanli = true;
    } else if (mac) {
      maqUst = Z.gunFarki(mac.zaman) <= 0 ? `Maça kalan ${Z.sayac(mac.zaman)}` : `${Z.goreli(mac.zaman)}`;
    } else maqUst = sz && sz.durum === "suruyor" ? "Maç kalmadı" : "Sezon arası";
    const isAdi = isler.length ? isler.slice(0, 2).map(i => i.ad).join(" · ") : "Hepsi tamam";

    const sv = n => " · Sv " + (n || 1);
    const bina = (ad, metin, git) => h`<a class="kb-bina" href="#/${git}" style="left:${YER[ad].x}px;top:${YER[ad].y - 6}px"><span>${metin}</span></a>`;
    el.innerHTML = h`
      <div class="kb-kampus-sahne">
        ${ham(sahne)}
        ${balon.map((b, i) => ham(h`<a class="kb-balon ${b.renk}" href="#/${b.git}" style="left:${BALON_YER[b.bina].x}px;top:${BALON_YER[b.bina].y - 6}px"><span style="animation-delay:${i * .3}s">${b.metin}</span></a>`))}
        ${ham(bina("stadyum", "Stadyum" + sv(k.tes_std), "stadyum"))}
        ${ham(bina("fikstur", "Fikstür", "fikstur"))}
        ${ham(bina("antrenman", "Antrenman" + sv(k.tes_ant), "antrenman"))}
        ${ham(bina("transfer", "Transfer", "transfer"))}
        ${ham(bina("meydan", "Meydan", "meydan"))}
        ${ham(bina("saglik", "Sağlık" + sv(k.tes_sag), "saglik"))}
        ${ham(bina("muze", "Müze", "muze"))}
      </div>
      <div class="kb-ust">
        <a class="kb-rozet-kulup" href="#/ayarlar" aria-label="Kulüp ve bildirim ayarları"><span class="kb-arma" aria-hidden="true">${KB.arma(k.ad)}</span>${k.ad}</a>
        <span class="kb-hap kb-ter" data-ter>${ham('<span class="kb-ter-nokta" aria-hidden="true"></span>')}${KB.ter(k.ter)}</span>
      </div>
      ${durum ? ham(h`<div class="kb-durum" role="status">${durum}</div>`) : ""}
      <a class="kb-kose mac ${macCanli ? "canli" : ""}" href="#/${macGit}"><span class="ust" data-mac-ust>${maqUst}</span><span class="alt">${macAlt}</span></a>
      <a class="kb-kose isler" href="#/gelen"><span class="ust">${isAdi}</span><span class="alt">Yapılacaklar</span></a>`;
    olcekle(el);

    // geri sayım her saniye; maç başlayınca kampüs yeniden çizilir
    const t = setInterval(() => {
      const u = el.querySelector("[data-mac-ust]");
      if (!u || !mac || canli) return;
      if (Z.gunFarki(mac.zaman) <= 0) u.textContent = "Maça kalan " + Z.sayac(mac.zaman);
      if (Date.parse(mac.zaman) <= Z.simdi() + 500) { clearInterval(t); KB.yenidenCiz(); }
    }, 1000);
    const r = () => olcekle(el);
    window.addEventListener("resize", r);
    return () => { clearInterval(t); window.removeEventListener("resize", r); };
  }
});

// 390 × 844 çizimini ekrana sığdır (genişliğe göre; çok kısa ekranda yüksekliğe göre)
function olcekle(el) {
  const s = el.querySelector(".kb-kampus-sahne");
  if (!s) return;
  const W = el.clientWidth || 390, H = el.clientHeight || 844;
  const o = Math.min(W / 390, H / 844 * 1.04);
  s.style.transform = `translateX(-50%) scale(${o})`;
}
// kulüp adından arma harfleri ("Poyraz FK" → "PF")
KB.arma = ad => String(ad || "").split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join("").toLocaleUpperCase("tr-TR");
// skor balonunda kısa ad ("Poyraz FK" → "Poyraz")
KB.kisaAd0 = ad => String(ad || "").split(/\s+/)[0];
})();
