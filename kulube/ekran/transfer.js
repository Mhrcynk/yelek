/* Kulübe · Transfer ofisi (Arayüz kararı 14): dört sekme Vitrin · Paketler · Artırma · Kartlarım; kart ayrıntısı; Sahadan kart (ayrı ekran).
   Çizimler: K-Transfer, K-TransferSon, K-Paketler, K-Paket, K-PaketKisa, K-Artirma, K-Sat, K-KartDetay, K-SahadanKart.
   - Hazırlık haftasında ve sezon dolu kulüpte Pazar kapalı (açılış tarihi sezon kaydından).
   - Gün ve saat yazılmaz; artırma bitişi kayıttan. Sayılar (paket fiyat merdiveni, kart oranları, artırma adımı) ayar.json'dan.
   - Ter değiştiren her düğme istek numarası gönderir ve cevap gelene kadar kilitlidir. */
(function () {
"use strict";
const { h, ham } = KB;
const D = KB.durum;
const Z = KB.zaman;
const POS = { kaleci: "K", defans: "D", "orta saha": "O", ortasaha: "O", forvet: "F" };
KB.oyuncuMevki = pid => { const p = D.oyuncu.get(pid); return p ? (POS[String(p.pos || "").toLocaleLowerCase("tr-TR")] || "") : ""; };
const SEKME = [["vitrin", "Vitrin"], ["paketler", "Paketler"], ["artirma", "Artırma"], ["kartlar", "Kartlarım"]];
const SAHNE = { vitrin: ["196 202 196 191", 380, 354], paketler: ["196 232 196 121", 240, 214], artirma: ["196 216 196 151", 300, 274], kartlar: ["196 202 196 160", 320, 294] };
const kdAd = k => KB.KADEME[k || 0];
const yuz = (renkKd, ust, sinif) => h`<span class="kb-yuz2 ${sinif || ""}" style="background:${KB.KADEME_RENK[renkKd || 0]}">${ust}</span>`;
const kartBy = () => new Map((D.ben.kartlar || []).map(c => [c.id, c]));
const kadroDurum = id => { const k = D.ben.kadro || {}; return (k.sahada || []).includes(id) ? "kadroda" : (k.yedek || []).includes(id) ? "yedek" : ""; };

KB.ekran("transfer", {
  async ciz(el, p) {
    const sek = SEKME.some(s => s[0] === p[0]) ? p[0] : "vitrin";
    await KB.yenile("ben", "pazar", "sezon");
    const ayar = await KB.ayar();
    const [vb, hh, top] = SAHNE[sek];
    el.classList.add("gece");
    el.innerHTML = h`${ham(await KB.sahne("transfer", vb, hh))}${ham(KB.ust())}
      ${sek === "artirma" ? ham('<div data-ho></div>') : ""}
      <div class="kb-panel" style="top:${top}px" data-panel>
        <nav class="kb-sekmeler" aria-label="Transfer ofisi">${SEKME.map(([k, ad]) => ham(h`<a class="kb-sekme" href="#/transfer/${k}" ${k === sek ? ham('aria-current="page"') : ""}>${ad}</a>`))}</nav>
        <div data-icerik style="display:flex;flex-direction:column;gap:10px"></div>
      </div>`;
    const ic = el.querySelector("[data-icerik]");
    if (KB.sezonDolu() || KB.hazirlik() || !(D.sezon && D.sezon.sezon) || D.sezon.sezon.durum === "bitti") { kapali(ic); return; }
    return ({ vitrin, paketler, artirma, kartlar })[sek](el, ic, ayar);
  }
});

function kapali(ic) {
  const bas = KB.sezonBaslangic();
  const metin = KB.sezonDolu() ? "Sezon dolu; bu sezon Pazar kapalı. Sonraki sezonda yerin hazır."
    : bas && KB.hazirlik() ? `Pazar sezonla birlikte açılır: Sezon ${Z.ayGunDa(bas.slice(0, 10) + "T12:00:00+03:00")} başlıyor.`
    : "Pazar sezon içinde açık.";
  ic.innerHTML = h`<div class="kb-kutu" style="text-align:center;padding:18px 14px"><div class="kb-baslik" style="font-size:18px">Pazar kapalı</div><p class="kb-acik" style="margin-top:6px;font-size:14px">${metin}</p>
    <p class="kb-kucuk" style="margin-top:6px">Ter ve kartlar sezon başında sıfırlandığı için hazırlıkta alım satım yok.</p></div>`;
}

/* ---------- Vitrin ---------- */
function vitrin(el, ic, ayar) {
  const p = D.pazar || {}, v = p.vitrin || {}, a = p.artirma;
  const son = !!v.son_hafta, alindi = !!v.alindi;
  const oran = ((ayar.vitrin || {}).fiyat_yuzde || 125) / 100;
  const satir = c => {
    const m = c.mevki || KB.oyuncuMevki(c.player_id), deger = c.deger != null ? c.deger : Math.round(c.fiyat / oran);
    return h`<div class="kb-kart-satir ${c.kadronda_var ? "soluk" : ""}">
      ${ham(yuz(c.kademe, c.reyting ? KB.reyting(c.reyting) : (KB.MEVKI[m] || "")))}
      <span class="ad"><b>${KB.kisaAd(c.player_id)}</b><span>${[KB.MEVKI_UZUN[m], kdAd(c.kademe), "değeri " + KB.ter(deger)].filter(Boolean).join(" · ")}</span>
        ${son && !c.kadronda_var ? ham('<span class="sari">Sezon sonunda sıfırlanır</span>') : ""}</span>
      ${c.kadronda_var ? ham('<span class="kb-kapali-dug">Kadronda var</span>')
        : ham(h`<button type="button" class="kb-btn" data-al="${c.player_id}" ${alindi || (p.ter || 0) < c.fiyat ? "disabled" : ""}>${KB.ter(c.fiyat)}</button>`)}
    </div>`;
  };
  ic.innerHTML = h`
    ${a && a.durum === "acik" ? ham(h`<a class="kb-ho-serit" href="#/transfer/artirma">${ham(yuz(3, "★"))}<span class="m"><span class="e">HAFTANIN OYUNCUSU</span><b>${KB.kisaAd(a.player_id)} · ${a.en_yuksek ? "teklif " + KB.ter(a.en_yuksek) : "açılış " + KB.ter(a.en_az)}</b></span><span class="s">${Z.gunKisa(a.kapanis)} ${Z.saat(a.kapanis)}'de biter ›</span></a>`) : ""}
    <div class="kb-baslik-satir"><span class="kb-bolum">${son ? v.hafta + ". hafta · Vitrin" : "Bu hafta vitrinde"}</span><span class="kb-kucuk" style="color:${alindi ? "var(--acik)" : "var(--sari)"};font-weight:600">${alindi ? "Bu haftaki alımını yaptın" : "Bu hafta 1 alım hakkın var"}</span></div>
    <div>${(v.kartlar || []).length ? ham(v.kartlar.map(satir).join("")) : ham('<p class="kb-acik">Vitrin henüz kurulmadı.</p>')}</div>
    <p class="kb-kucuk" style="margin:0">${son ? "Sezonun son vitrini." : p.vitrin_sonraki ? `Yeni vitrin ${Z.goreli(p.vitrin_sonraki)} gelir.` : "Yeni vitrin kart gününde gelir."} Sisteme satış değerin yarısıdır.</p>`;
  ic.querySelectorAll("[data-al]").forEach(b => b.onclick = () => KB.kilitle(b, async () => {
    const r = await KB.cagir("kb_vitrin_al", { p_player: b.dataset.al, p_istek: KB.istek() });
    if (!r || r.ok === false) { KB.not(KB.hataMetni(r), "hata"); return; }
    KB.not(`${KB.kisaAd(b.dataset.al)} artık senin.`);
    await KB.yenile("ben", "pazar"); KB.terGuncelle(D.ben.kulup.ter); vitrin(el, ic, ayar);
  }));
}

/* ---------- Paketler ---------- */
function paketFiyat(ayar, n) {
  const p = ayar.paket || { taban: 350, artis_yuzde: 125, yuvarla: 10 };
  return Math.round(p.taban * Math.pow(p.artis_yuzde / 100, n) / p.yuvarla) * p.yuvarla;
}
function paketler(el, ic, ayar) {
  const p = D.pazar || {}, n = p.paket_bu_hafta || 0, fiyat = p.paket_fiyat || paketFiyat(ayar, n);
  const o = ((ayar.kart || {}).oran || [6500, 2700, 800]).map(x => Math.round(x / 100));
  const artis = (((ayar.paket || {}).artis_yuzde || 125) - 100);
  ic.innerHTML = h`
    <div class="kb-kutu kb-satir" style="gap:12px">
      <span class="kb-paket-ikon" aria-hidden="true"><span></span></span>
      <span style="flex:1"><b style="display:block;font-size:17px">Paket</b><span class="kb-kucuk" style="font-size:13px;display:block">${(ayar.paket || {}).kart || 3} oyuncu · her kart için</span><span class="kb-kucuk" style="font-size:13px;display:block">Bronz %${o[0]} · Gümüş %${o[1]} · Altın %${o[2]}</span></span>
      <span style="display:flex;flex-direction:column;align-items:center;gap:4px"><button type="button" class="kb-btn" data-paket ${(p.ter || 0) < fiyat ? "disabled" : ""}>${KB.ter(fiyat)}</button><span class="kb-kucuk">bu haftaki ${n + 1}. alım</span></span>
    </div>
    <div class="kb-kutu-koyu"><div class="kb-bolum">Bu hafta fiyat</div>
      <div class="kb-merdiven">${[0, 1, 2, 3, 4].map(i => ham(h`<span class="${i < n ? "alindi" : i === n ? "sira" : ""}"><span class="e">${i + 1}. paket</span><span class="f">${KB.sayi(paketFiyat(ayar, i))}</span></span>`))}</div>
      <div class="kb-kucuk" style="margin-top:6px">Her alımda %${artis} artar, sınır yok. Hafta başında ${KB.sayi(paketFiyat(ayar, 0))}'ye döner.</div></div>
    <p class="kb-kucuk" style="margin:0">Elinde olan oyuncu çıkarsa kart sisteme satılır, Ter'i kasana döner. Daha iyi kademesi çıkarsa kartın yükselir.</p>`;
  const b = ic.querySelector("[data-paket]");
  b.onclick = () => KB.kilitle(b, async () => {
    const r = await KB.cagir("kb_paket_ac", { p_istek: KB.istek() });
    if (!r || r.ok === false) { KB.not(KB.hataMetni(r), "hata"); return; }
    await KB.yenile("ben", "pazar");
    KB.terGuncelle(r.ter != null ? r.ter : D.ben.kulup.ter);
    paketAcilis(r, () => paketler(el, ic, ayar), () => b.click());
  });
}
// paket açılışı: Altın çıkarsa uzun (K-Paket), değilse kısa (K-PaketKisa) — Arayüz kararı 4
function paketAcilis(r, kapandi, yeniden) {
  const kart = x => {
    const benim = (D.ben.kartlar || []).filter(c => c.player_id === x.player_id).sort((a, b) => b.kademe - a.kademe)[0] || {};
    const o = {};
    for (const k of ["reyting", "mevki", "hiz", "sut", "pas", "deger"]) if (x[k] != null) o[k] = x[k];
    return Object.assign({}, benim, o);
  };
  const uzun = r.kartlar.some(x => x.kademe >= 2 && x.sonuc !== "var");
  const kok = document.querySelector(".kb-cerceve");
  const t = document.createElement("div");
  t.className = "kb-tam";
  const durum = x => x.sonuc === "yeni" ? "Yeni" : x.sonuc === "yukseldi" ? "Yükseldi" : "Sende var";
  const kapat = () => { t.remove(); kapandi(); };
  if (uzun) {
    const b = r.kartlar.filter(x => x.kademe >= 2 && x.sonuc !== "var")[0], c = kart(b), digerleri = r.kartlar.filter(x => x !== b);
    t.innerHTML = h`<div class="kb-tam-ust"><span class="kb-hap">Paket · ${KB.ter(r.fiyat)}</span><button type="button" class="kb-hap" data-gec>Geç ›</button></div>
      <div class="kb-buyuk-kart" style="--k:${KB.KADEME_RENK[b.kademe]}">
        <span class="r">${c.reyting ? KB.reyting(c.reyting) : ""}</span><span class="m">${KB.MEVKI_UZUN[c.mevki] || ""}</span>
        <span class="kd">${kdAd(b.kademe).toLocaleUpperCase("tr-TR")}</span><span class="ad">${KB.kisaAd(b.player_id).toLocaleUpperCase("tr-TR")}</span>
        ${c.hiz ? ham(h`<span class="oz"><span>HIZ <b>${KB.reyting(c.hiz)}</b></span><span>ŞUT <b>${KB.reyting(c.sut)}</b></span><span>PAS <b>${KB.reyting(c.pas)}</b></span></span>`) : ""}
      </div>
      <div class="kb-tam-alt">
        <p class="kb-acik" style="font-size:15px;color:#fff;text-align:center">${b.sonuc === "yukseldi" ? `${KB.kisaAd(b.player_id)} kartın yükseldi` : `${KB.kisaAd(b.player_id)} kadronda yoktu`}${c.deger ? " · Değeri " + KB.ter(c.deger) : ""}</p>
        <div class="kb-satir" style="gap:8px;justify-content:center">${digerleri.map(x => ham(h`<span class="kb-mini-k">${ham(yuz(x.kademe, KB.reyting(kart(x).reyting || 0) || ""))}<span>${KB.kisaAd(x.player_id)}</span><span class="kb-kucuk">${durum(x)}</span></span>`))}</div>
        ${r.iade ? ham(h`<p class="kb-kucuk" style="text-align:center;margin:0">Elinde olan kart sisteme satıldı: +${KB.ter(r.iade)}</p>`) : ""}
        <div class="kb-satir" style="gap:10px"><a class="kb-btn" style="flex:1" href="#/kadro" data-kadro>Kadroya al</a>${c.satilir ? ham(h`<button type="button" class="kb-btn koyu" style="flex:1" data-sat="${c.id}">Sisteme sat · ${KB.ter(Math.floor(c.deger / 2))}</button>`) : ""}</div>
        ${r.sonraki_fiyat ? ham(h`<button type="button" class="kb-btn sari genis" data-yeniden>Sıradaki paket ${KB.ter(r.sonraki_fiyat)} ›</button>`) : ""}
      </div>`;
  } else {
    const yeni = r.kartlar.filter(x => x.sonuc !== "var").length, var1 = r.kartlar.filter(x => x.sonuc === "var");
    t.innerHTML = h`<div class="kb-tam-ust"><span class="kb-hap">Paket · ${KB.ter(r.fiyat)}</span></div>
      <div class="kb-uc-kart">${r.kartlar.map((x, i) => { const c = kart(x); return ham(h`<span class="kb-orta-kart ${x.sonuc === "var" ? "soluk" : ""}" style="--k:${KB.KADEME_RENK[x.kademe]};animation-delay:${i * .25}s"><span class="r">${c.reyting ? KB.reyting(c.reyting) : ""}</span><span class="m">${KB.MEVKI_UZUN[c.mevki || KB.oyuncuMevki(x.player_id)] || ""}</span><span class="ad">${KB.kisaAd(x.player_id).toLocaleUpperCase("tr-TR")}</span><span class="d ${x.sonuc === "var" ? "" : "yeni"}">${durum(x)}</span></span>`); })}</div>
      <div class="kb-tam-alt">
        <p class="kb-acik" style="font-size:15px;color:#fff;text-align:center;line-height:1.4">${yeni ? yeni + " yeni oyuncu kartlarına girdi. " : ""}${var1.map(x => KB.kisaAd(x.player_id)).join(", ")}${var1.length ? ` sende vardı; satış fiyatı kasana döndü: +${KB.ter(r.iade)}.` : ""}</p>
        <button type="button" class="kb-btn genis" data-tamam>Tamam</button>
      </div>`;
  }
  kok.appendChild(t);
  const odak = t.querySelector("[data-tamam],[data-kadro]"); if (odak) odak.focus();
  t.querySelectorAll("[data-tamam],[data-gec]").forEach(b => b.onclick = kapat);
  const kd = t.querySelector("[data-kadro]"); if (kd) kd.onclick = () => t.remove();
  const y = t.querySelector("[data-yeniden]"); if (y) y.onclick = () => { kapat(); setTimeout(yeniden, 50); };
  const s = t.querySelector("[data-sat]"); if (s) s.onclick = () => satisOnay(+s.dataset.sat, () => kapat());
}

/* ---------- Artırma ---------- */
function artirma(el, ic, ayar) {
  const a = (D.pazar || {}).artirma, adim = (ayar.artirma || {}).adim || 25;
  const ho = el.querySelector("[data-ho]");
  if (!a) {
    if (ho) ho.innerHTML = "";
    ic.innerHTML = '<div class="kb-kutu" style="text-align:center"><b style="font-size:17px">Bu hafta açık artırma yok</b><p class="kb-acik" style="margin-top:4px">Haftanın oyuncusu gerçek maçın notlarından çıkar; maç işlenince artırma kart gününde açılır.</p></div>';
    return;
  }
  const ak = a.kart || {}, m = ak.mevki || KB.oyuncuMevki(a.player_id);
  if (ho) ho.innerHTML = h`<div class="kb-ho-buyuk"><span class="yuz">${ham(yuz(3, ak.reyting ? KB.reyting(ak.reyting) : "★", "buyuk"))}<span class="kb-kucuk" style="color:#fff">${[KB.MEVKI_UZUN[m], ak.deger ? "değeri " + KB.ter(ak.deger) : ""].filter(Boolean).join(" · ")}</span></span><span class="ad">${KB.kisaAd(a.player_id).toLocaleUpperCase("tr-TR")}</span><span class="e">HAFTANIN OYUNCUSU</span></div>`;
  const acik = a.durum === "acik" && Date.parse(a.kapanis) > Z.simdi();
  const lider = a.bende != null && a.en_yuksek != null && a.bende >= a.en_yuksek;
  const gecildi = a.bende != null && !lider;
  let teklif = Math.max(a.en_az || 0, 0);
  const ciz2 = () => {
    ic.innerHTML = h`
      <div class="kb-kutu kb-satir" style="justify-content:space-between">
        <span><span class="kb-bolum" style="display:block">${acik ? Z.gunUzun(a.kapanis).toLocaleUpperCase("tr-TR") + " " + Z.saat(a.kapanis) + "'DE BİTER" : "ARTIRMA KAPANDI"}</span>
          ${acik ? ham(h`<span class="kb-sayac" data-sayac>${Z.sayac(a.kapanis)}</span>`) : ""}</span>
        ${gecildi && acik ? ham('<span class="kb-rozet kirmizi">Teklifin geçildi</span>') : lider && acik ? ham('<span class="kb-rozet yesil">En yüksek senin</span>') : ""}
      </div>
      ${acik ? ham(h`
        <div class="kb-kutu-koyu">
          <div class="kb-ozet-satir"><span>En yüksek teklif</span><b>${a.en_yuksek ? KB.ter(a.en_yuksek) : "Henüz yok"}</b></div>
          ${a.bende ? ham(h`<div class="kb-ozet-satir"><span>Senin teklifin</span><b>${KB.ter(a.bende)}</b></div>`) : ""}
          <div class="kb-ozet-satir"><span>En az</span><b>${KB.ter(a.en_az)}</b></div>
        </div>
        ${lider ? ham('<p class="kb-acik">Teklifin önde. Biri geçerse Ter\'in hemen kasana döner.</p>') : ham(h`
        <div class="kb-satir" style="gap:8px"><span style="flex:1"><span class="kb-bolum" style="display:block">Teklifin</span><b style="font-size:22px" data-teklif>${KB.ter(teklif)}</b></span>
          <button type="button" class="kb-btn koyu" data-art="-${adim}" aria-label="${adim} azalt">−${adim}</button><button type="button" class="kb-btn koyu" data-art="100">+100</button><button type="button" class="kb-btn koyu" data-art="250">+250</button></div>
        <div class="kb-satir" style="gap:10px"><span class="kb-kucuk" style="flex:1">Kazanan tek sahibi olur.<br>Kaybedenin Ter'i geri döner.</span><button type="button" class="kb-btn" data-ver ${(D.pazar.ter || 0) < teklif ? "disabled" : ""}>Teklif ver</button></div>`)}`)
      : ham(h`<div class="kb-kutu" style="text-align:center"><b style="font-size:17px">${a.kazanan_benim ? "Kazandın! Kart iki hafta senin." : "Artırma kapandı."}</b></div>`)}`;
    ic.querySelectorAll("[data-art]").forEach(b => b.onclick = () => { teklif = Math.max(a.en_az, teklif + +b.dataset.art); ic.querySelector("[data-teklif]").textContent = KB.ter(teklif); const v = ic.querySelector("[data-ver]"); if (v) v.disabled = (D.pazar.ter || 0) < teklif; });
    const v = ic.querySelector("[data-ver]");
    if (v) v.onclick = () => KB.kilitle(v, async () => {
      const r = await KB.cagir("kb_teklif", { p_artirma: a.id, p_miktar: teklif, p_istek: KB.istek() });
      if (!r || r.ok === false) { KB.not(r && r.error === "dusuk" ? `En az ${KB.ter(r.en_az)} olmalı.` : r && r.error === "zaten_sende" ? "En yüksek teklif zaten senin." : KB.hataMetni(r), "hata"); return; }
      KB.not("Teklifin alındı. Ter'in ayrıldı; geçilirsen hemen döner.");
      await KB.yenile("ben", "pazar"); KB.terGuncelle(D.pazar.ter); artirma(el, ic, ayar);
    });
  };
  ciz2();
  const t = setInterval(() => { const s = ic.querySelector("[data-sayac]"); if (!s) return clearInterval(t); s.textContent = Z.sayac(a.kapanis); }, 1000);
  return () => clearInterval(t);
}

/* ---------- Kartlarım ---------- */
function kartlar(el, ic) {
  const liste = (D.ben.kartlar || []).slice().sort((a, b) => (b.satilir - a.satilir) || b.kademe - a.kademe || b.reyting - a.reyting);
  ic.innerHTML = h`<div class="kb-baslik-satir"><span class="kb-bolum">Sisteme satış</span><span class="kb-kucuk">Değerin yarısı</span></div>
    <div>${liste.map(c => ham(h`<div class="kb-kart-satir ${c.satilir ? "" : "soluk"}">
      <a class="kb-kart-link" href="#/kart/${c.id}">${ham(yuz(c.kademe, KB.reyting(c.reyting)))}<span class="ad"><b>${KB.kisaAd(c.player_id)}</b><span>${c.kaynak === "haftanin" ? "Haftanın oyuncusu" + (c.bitis ? " · " + Z.ayGunKisa(c.bitis) + "'e kadar" : "") : [KB.MEVKI_UZUN[c.mevki], kdAd(c.kademe), kadroDurum(c.id)].filter(Boolean).join(" · ")}</span></span></a>
      ${c.satilir ? ham(h`<button type="button" class="kb-btn cerceve" data-sat="${c.id}" style="color:#fff">Sat · ${KB.ter(Math.floor(c.deger / 2))}</button>`)
        : ham(h`<span class="kb-kapali-dug">${c.kaynak === "baslangic" ? "Başlangıç kartı" : "Satılmaz"}</span>`)}
    </div>`))}</div>
    <p class="kb-kucuk" style="margin:0">Başlangıçtaki 9 Bronz satılamaz. Kadrodaki kartı satarsan kadrodan çıkar.</p>`;
  ic.querySelectorAll("[data-sat]").forEach(b => b.onclick = () => satisOnay(+b.dataset.sat, () => kartlar(el, ic)));
}
function satisOnay(id, sonra) {
  const c = kartBy().get(id);
  if (!c) return;
  const kd = kadroDurum(id);
  const lv = KB.levha({ baslik: `${KB.kisaAd(c.player_id)} satılsın mı?`,
    govde: h`<p class="kb-acik" style="font-size:15px">Kasana ${KB.ter(Math.floor(c.deger / 2))} girer (değerin yarısı).${kd ? " Kart " + (kd === "kadroda" ? "kadrodan" : "yedekten") + " çıkar." : ""}</p>`,
    alt: h`<div class="kb-satir" style="gap:10px"><button type="button" class="kb-btn" style="flex:1" data-evet>Sat · ${KB.ter(Math.floor(c.deger / 2))}</button><button type="button" class="kb-btn koyu" style="flex:1" data-kapat>Vazgeç</button></div>` });
  const e = lv.el.querySelector("[data-evet]");
  e.onclick = () => KB.kilitle(e, async () => {
    const r = await KB.cagir("kb_sat", { p_kart: id, p_istek: KB.istek() });
    lv.kapat();
    if (!r || r.ok === false) { KB.not(KB.hataMetni(r), "hata"); return; }
    KB.not(`${KB.kisaAd(c.player_id)} satıldı.`);
    await KB.yenile("ben", "pazar"); KB.terGuncelle(D.ben.kulup.ter); sonra();
  });
}

/* ---------- Kart ayrıntısı (K-KartDetay) ---------- */
KB.ekran("kart", {
  async ciz(el, p) {
    const id = +p[0];
    await KB.yenile("ben");
    const c = kartBy().get(id);
    if (!c) { KB.git("transfer/kartlar", true); return; }
    const g = await KB.cagir("kb_kart_gecmis", { p_kart: id });
    const ok = g && g.ok !== false;
    const deger = ok ? g.deger : c.deger, bas = ok ? g.baslangic : null;
    const fark = bas ? Math.round((deger - bas) * 100 / bas) : 0;
    const satir = (x, i) => h`<div class="kb-tablo-s"><span>${Z.ayGunKisa(x.mac_tarih + "T12:00:00+03:00")}</span>
      <span>${x.not == null ? "Maç oynamadı" : "Not " + KB.virgul(x.not) + " · mevki ort. " + KB.virgul(x.ort)}</span>
      <span class="${x.degisim > 0 ? "art" : x.degisim < 0 ? "azal" : ""}">${x.degisim > 0 ? "+" : x.degisim < 0 ? "−" : "±"}%${Math.abs(x.degisim || 0)}${x.sinir ? ham(' <span class="kb-sinir">sınır</span>') : ""}</span>
      <span>${KB.sayi(x.deger)}</span></div>`;
    el.classList.add("gece");
    el.innerHTML = h`${ham(await KB.sahne("transfer", "196 202 196 140", 130))}${ham(KB.ust({ geri: "#/transfer/kartlar", geriAd: "Kartlarım" }))}
      <div class="kb-panel" style="top:104px">
        <div class="kb-satir" style="gap:14px">
          <span class="kb-orta-kart" style="--k:${KB.KADEME_RENK[c.kademe]};animation:none;width:96px;flex:none"><span class="r">${KB.reyting(c.reyting)}</span><span class="m">${KB.MEVKI_UZUN[c.mevki]}</span><span class="ad">${KB.kisaAd(c.player_id).toLocaleUpperCase("tr-TR")}</span></span>
          <span style="flex:1"><b style="display:block;font-size:18px">${KB.kisaAd(c.player_id)} · ${kdAd(c.kademe)}</b>
            <span class="kb-kucuk" style="display:block">${[kadroDurum(c.id) && kadroDurum(c.id)[0].toLocaleUpperCase("tr-TR") + kadroDurum(c.id).slice(1), KB.MEVKI[c.mevki]].filter(Boolean).join(" · ")}</span>
            <span class="kb-kucuk" style="display:block;margin-top:6px">Bugünkü değer</span><b style="display:block;font-size:22px;color:#6FE3A4">${KB.ter(deger)}</b>
            ${bas ? ham(h`<span class="kb-kucuk">Sezon başından ${fark >= 0 ? "+" : "−"}%${Math.abs(fark)} · başta ${KB.sayi(bas)}</span>`) : ""}</span>
        </div>
        <div class="kb-tablo">
          <div class="kb-tablo-s bas"><span>Maç</span><span>Mevkisine göre not</span><span>Değişim</span><span>Değer</span></div>
          ${ok && g.haftalar && g.haftalar.length ? ham(g.haftalar.map(satir).join("")) : ham('<p class="kb-acik" style="padding:8px 0">Henüz değer değişimi yok; kart gerçek maçta oynayınca değişir.</p>')}
        </div>
        <p class="kb-kucuk" style="line-height:1.4;margin:0">Değer her hafta oyuncunun Yelek maçındaki notuna göre değişir; not, aynı mevkideki oyuncuların ortalamasıyla kıyaslanır. Haftada en çok %10 artar ya da düşer; sezon boyunca başlangıç değerinin %70'i ile %130'u arasında kalır. Maç oynamayan oyuncunun değeri değişmez.</p>
        ${c.satilir ? ham(h`<button type="button" class="kb-btn genis" data-sat>Sat · ${KB.ter(Math.floor(deger / 2))}</button>`) : ham(h`<span class="kb-kapali-dug" style="text-align:center">${c.kaynak === "baslangic" ? "Başlangıç kartı · satılmaz" : "Satılmaz"}</span>`)}
      </div>`;
    const s = el.querySelector("[data-sat]");
    if (s) s.onclick = () => satisOnay(id, () => KB.git("transfer/kartlar"));
  }
});
KB.virgul = x => (+x).toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/* ---------- Sahadan kart (K-SahadanKart; ayrı ekran, karar 14) ---------- */
KB.ekran("sahadan", {
  async ciz(el) {
    await KB.yenile("ben");
    const s = await KB.cagir("kb_saha");
    const sec = s && s.ok !== false ? (s.secimler || []).find(x => !x.secilen) : null;
    el.classList.add("gece");
    if (!sec) {
      el.innerHTML = h`${ham(KB.ust())}<div class="kb-panel" style="top:120px"><div class="kb-baslik">Sahadan kart</div><p class="kb-acik">Şu an seçilecek kart yok. Gerçek maç işlenince 3 aday gelir.</p><a class="kb-btn koyu genis" href="#/">Kampüse dön</a></div>`;
      return;
    }
    let secili = sec.adaylar[0].player_id;
    const ciz2 = async () => {
      const a = sec.adaylar.find(x => x.player_id === secili);
      el.innerHTML = h`${ham(await KB.sahne("transfer", "196 202 196 140", 280))}${ham(KB.ust())}
        <div class="kb-panel" style="top:254px">
          <div><div class="kb-baslik">Sahadan kart seç</div><p class="kb-acik">${Z.gunUzun(sec.zaman)} maçı · mevkisine göre en iyi 3 oyuncu</p></div>
          <div class="kb-uc-kart" role="radiogroup" aria-label="Adaylar">${sec.adaylar.map((x, i) => ham(h`<button type="button" role="radio" aria-checked="${x.player_id === secili}" class="kb-orta-kart secim ${x.kadronda ? "soluk" : ""} ${x.player_id === secili ? "secili" : ""}" style="--k:${KB.KADEME_RENK[0]}" data-aday="${x.player_id}">
            ${i === 0 ? ham('<span class="ho">Haftanın oyuncusu</span>') : ""}
            <span class="r">${KB.reyting(x.reyting)}</span><span class="m">${KB.MEVKI_UZUN[x.mevki]}</span><span class="ad">${KB.kisaAd(x.player_id).toLocaleUpperCase("tr-TR")}</span>
            <span class="d">${i + 1}.${x.not != null ? " · Not " + KB.virgul(x.not) : ""}</span>
            ${[x.gol ? x.gol + " gol" : "", x.asist ? x.asist + " asist" : "", x.mac_adami ? "maçın adamı" : ""].filter(Boolean).length ? ham(h`<span class="kb-kucuk">${[x.gol ? x.gol + " gol" : "", x.asist ? x.asist + " asist" : "", x.mac_adami ? "maçın adamı" : ""].filter(Boolean).join(" · ")}</span>`) : ""}
            <span class="d ${x.kadronda ? "sari" : "yeni"}">${x.kadronda ? "Kadronda var · +" + KB.ter(x.ter || 0) : "Yeni"}</span></button>`))}</div>
          <p class="kb-kucuk" style="margin:0;line-height:1.4">Kart Bronz gelir. Kadronda aynısı ya da daha iyisi varsa kart Ter'e döner. Seçim bir sonraki gerçek maça kadar açık; seçmezsen 1. aday kendiliğinden gelir.</p>
          <button type="button" class="kb-btn genis" data-sec>Seç: ${KB.kisaAd(a.player_id)}</button>
        </div>`;
      el.querySelectorAll("[data-aday]").forEach(b => b.onclick = () => { secili = b.dataset.aday; ciz2(); });
      const b = el.querySelector("[data-sec]");
      b.onclick = () => KB.kilitle(b, async () => {
        const r = await KB.cagir("kb_saha_sec", { p_match: sec.match, p_player: secili, p_istek: KB.istek() });
        if (!r || r.ok === false) { KB.not(KB.hataMetni(r), "hata"); return; }
        KB.not(a.kadronda ? `${KB.kisaAd(secili)} kadronda vardı; kasana +${KB.ter(a.ter || 0)}.` : `${KB.kisaAd(secili)} artık senin (Bronz).`);
        await KB.yenile("ben"); KB.git("");
      });
    };
    await ciz2();
  }
});
})();
