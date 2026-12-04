/* Kulübe · Gelen kutusu ("Menajer masası", K-GelenB) ve Bildirim ayarları (K-BildirimA). bildirimler-kararlar.md.
   - İşler üstte sarı çerçeveli panoda (yapılana kadar durur); Bilgiler güne göre yardımcı antrenör balonlarında, okununca solar.
   - Sayı rozeti ve kırmızı nokta yok. Her kayıtta "Bunu neden aldım?"; "Bu türü kapat" yalnız telefona giden bir türse
     (4 ayar başlığından birine bağlı); telefona gitmeyen türü kapatan düğme olmaz.
   - Ayarlar: 4 başlık, Büyük manşetler üçlü seçim; değişiklik hemen kaydedilir, hata olursa geri alınır.
   - Gün ve saat yazılmaz ("Pazar 21.00", "23.00–08.00" yok); sessiz saat Yelek'le ortak diye anılır. */
(function () {
"use strict";
const { h, ham } = KB;
const D = KB.durum;
const Z = KB.zaman;
const j = (a, f) => ham(a.map(f).join(""));

// kayıt türü → ayar başlığı (yalnız telefona giden türler)
const AYAR = {
  maclarim: "Maçlarım", transfer: "Transfer ve açık artırma", haftalik_ozet: "Haftalık özet", buyuk_manset: "Büyük manşetler"
};
let TURLER = null;   // kb_bildirim_turleri; gelmezse ad kuralına düşülür
function ayarAnahtar(tur) {
  if (!tur) return null;
  if (TURLER) { const t = TURLER.get(tur); return t && t.telefon && t.ayar ? t.ayar : null; }
  if (/^mac_(bitti|basladi|hatirlat|15)/.test(tur)) return "maclarim";
  if (/teklif|artirma_kazan|artirma_gec/.test(tur)) return "transfer";
  if (tur === "haftalik_ozet") return "haftalik_ozet";
  if (/sezon_acildi|toren|sampiyon/.test(tur)) return "buyuk_manset";
  return null;
}
const NEDEN = {
  sahadan_kart: "Gerçek maç işlenince mevkisine göre en iyi 3 oyuncu sana aday olarak gelir. Seçim bir sonraki gerçek maça kadar açık; seçmezsen 1. aday gelir. Telefona bildirim gitmez.",
  sahadan_kart_otomatik: "Sahadan kart seçimi bir sonraki gerçek maçla kapandı; kural gereği 1. aday kendiliğinden geldi. Kadronda varsa satış fiyatı kasana girer.",
  deger: "Kartlarının değeri her gerçek maçtan sonra oyuncunun notuna göre değişir. Her maç için tek kayıt yazılır. Telefona bildirim gitmez.",
  haftalik_ozet: "Hafta bitince sezondaki herkese haftanın özeti gelir: lig sırası, kazanılan Ter, Meydan kademesi, sponsor hedefleri.",
  mac_geliri: "Her resmî maçtan sonra maç geliri ve sonuç ödülü kasana girer. Telefona bildirim gitmez.",
  meydan_gun: "Sana meydan okunan maçların sonuçları günde tek kayıtta toplanır. Telefona bildirim gitmez.",
  sezon_basladi: "Sezonla ilgili her değişiklik burada ve kampüsteki durum satırında görünür.",
  sezon_bekliyor: "Sezon, en az menajer sayısı tamamlanınca başlar. Sayı tamamlanınca aynı kayıt güncellenir.",
  sezon_ertelendi: "Menajer sayısı başlangıç günü tamamlanmadığı için sezon bir sonraki Pazartesiye kaydı.",
  sezon_dolu: "Sezon en çok 24 menajer alır. Bu sezon dışarıda kaldık; sonraki sezonda öncelik bizde.",
  sponsor: "Haftanın sponsor hedeflerinden biri tuttu; ödülü kasana girdi. Telefona bildirim gitmez."
};
const neden = x => {
  const tur = (x.veri || {}).tur, t = TURLER && TURLER.get(tur);
  const temel = NEDEN[tur] || ((x.veri || {}).kod ? NEDEN.sponsor : "Kulübünle ilgili bu olay gelen kutusuna yazıldı.");
  return t && t.telefon && t.ayar ? `${temel} Telefona da gelir; "${AYAR[t.ayar]}" ayarından kapatılabilir.` : temel;
};

// İş → düğme
function isDugme(x) {
  const t = (x.veri || {}).tur || "";
  if (/sahadan_kart$/.test(t)) return ["Seç", "#/sahadan"];
  if (/plan|kadro/.test(t)) return ["Planı gir", "#/kadro"];
  if (/teklif|artirma/.test(t)) return ["Teklif ver", "#/transfer/artirma"];
  if (/vitrin|paket/.test(t)) return ["Pazara git", "#/transfer"];
  return null;
}
const gunAdi = t => {
  const f = -Z.gunFarki(t);
  return f <= 0 ? "Bugün" : f === 1 ? "Dün" : f < 7 ? Z.gunUzun(t) : Z.ayGun(t);
};
// kupa ve lig ödülü kayıtları töreni açar (toren.js)
const torenLink = x => { const v = x.veri || {};
  return v.tur === "kupa_odul" && v.fikstur ? "#/toren/kupa/" + v.fikstur : v.tur === "lig_odul" ? "#/toren/sezon/" + (v.sira || "") : null; };
const alt = x => h`<span class="alt"><button type="button" class="kb-metin-dug" data-neden="${x.id}">Bunu neden aldım?</button>${ayarAnahtar((x.veri || {}).tur) && (D.ben.bildirim || {})[ayarAnahtar(x.veri.tur)] !== false && (D.ben.bildirim || {})[ayarAnahtar(x.veri.tur)] !== "kapali"
  ? ham(h` · <button type="button" class="kb-metin-dug" data-kapat-tur="${ayarAnahtar(x.veri.tur)}">Bu türü kapat</button>`) : ""}</span>`;

KB.ekran("gelen", {
  async ciz(el, p) {
    const arsiv = p[0] === "arsiv";
    const [g] = await Promise.all([KB.cagir("kb_gelen", { p_arsiv: arsiv }), KB.yenile("ben"), KB.bildirimTurleri().then(m => { TURLER = m; })]);
    const ok = g && g.ok !== false;
    el.classList.add("gunduz");
    const kayitlar = new Map();
    let govde;
    if (!ok) govde = h`<p class="kb-acik">${KB.hataMetni(g)}</p>`;
    else if (arsiv) {
      const a = g.arsiv || [];
      a.forEach(x => kayitlar.set(x.id, x));
      govde = h`<div class="kb-baslik-satir"><span class="kb-baslik">Eski kayıtlar</span><a class="kb-link" href="#/gelen">‹ Masaya dön</a></div>
        ${a.length ? j(a, x => h`<div class="kb-gb soluk"><span class="z">${Z.ayGunKisa(x.zaman)}${x.tur === "is" ? " · iş, tamamlandı" : ""}</span><span class="m">${x.metin}</span>${ham(alt(x))}</div>`)
          : ham('<p class="kb-acik">Eski kayıt yok.</p>')}`;
    } else {
      const isler = g.isler || [], bil = g.bilgiler || [];
      [...isler, ...bil].forEach(x => kayitlar.set(x.id, x));
      const isS = x => { const d = isDugme(x); return h`<div class="kb-is"><span class="kutu" aria-hidden="true"></span>
        <span class="m"><b>${x.metin}</b>${x.veri && x.veri.alt ? ham(h`<span class="kb-kucuk" style="display:block;margin-top:2px">${x.veri.alt}</span>`) : ""}${ham(alt(x))}</span>
        ${d ? ham(h`<a class="kb-btn sari" href="${d[1]}">${d[0]}</a>`) : ""}</div>`; };
      // Bilgiler güne göre
      const gruplar = [];
      for (const x of bil) {
        const ad = gunAdi(x.zaman);
        if (!gruplar.length || gruplar[gruplar.length - 1].ad !== ad) gruplar.push({ ad, l: [] });
        gruplar[gruplar.length - 1].l.push(x);
      }
      govde = h`<div class="kb-baslik">Menajer masası</div>
        <section class="kb-isler" aria-label="İşler"><div class="kb-bolum" style="color:var(--sari)">İşler</div>
          ${isler.length ? j(isler, isS) : ham('<p class="kb-acik" style="padding:6px 0">Şu an yapılacak iş yok.</p>')}</section>
        ${gruplar.length ? j(gruplar, gr => h`<div class="kb-gun-ayrac"><span>${gr.ad}</span></div>
          ${j(gr.l, (x, i) => h`<div class="kb-gb ${x.okundu ? "soluk" : ""}">${i === 0 ? ham('<span class="yz" aria-label="Yardımcı antrenör">YA</span>') : ham('<span class="yz bos" aria-hidden="true"></span>')}
            <div class="b"><span class="m">${x.metin}</span>${torenLink(x) ? ham(h`<a class="kb-link kb-toren-link" href="${torenLink(x)}">Töreni aç ›</a>`) : ""}${ham(alt(x))}</div></div>`)}`) : ham('<p class="kb-acik">Son 7 günde bilgi yok.</p>')}
        <a class="kb-link" href="#/gelen/arsiv">Eski kayıtlar ›</a>`;
    }
    el.innerHTML = h`${ham(await KB.sahne("gunduz", "0 150 390 180", 200))}${ham(KB.ust())}<div class="kb-panel" style="top:110px">${ham(govde)}</div>`;
    el.querySelectorAll("[data-neden]").forEach(b => b.onclick = () => {
      const x = kayitlar.get(+b.dataset.neden);
      KB.levha({ baslik: "Bunu neden aldım?", govde: h`<p class="kb-acik" style="font-size:15px;line-height:1.45">${neden(x)}</p>`,
        alt: '<button type="button" class="kb-btn koyu genis" data-kapat>Tamam</button>' });
    });
    el.querySelectorAll("[data-kapat-tur]").forEach(b => b.onclick = () => turKapat(b.dataset.kapatTur, () => KB.yenidenCiz()));
    // görülen Bilgiler okundu sayılır (bir sonraki açılışta solar)
    if (ok && !arsiv && (g.bilgiler || []).some(x => !x.okundu)) KB.cagir("kb_gelen_okundu", {}).catch(() => {});
  }
});

function turKapat(k, sonra) {
  const manset = k === "buyuk_manset";
  const lv = KB.levha({ baslik: `${AYAR[k]} kapansın mı?`,
    govde: h`<p class="kb-acik" style="font-size:15px;line-height:1.45">${manset ? "Büyük manşetler telefona gelmez." : "Bu başlıktaki bildirimler telefona gelmez."} Kayıtlar gelen kutusunda görünmeye devam eder. İstediğin zaman ayarlardan açabilirsin.</p>`,
    alt: h`<div class="kb-satir" style="gap:10px"><button type="button" class="kb-btn" style="flex:1" data-evet>Kapat</button><button type="button" class="kb-btn koyu" style="flex:1" data-kapat>Vazgeç</button></div>` });
  const e = lv.el.querySelector("[data-evet]");
  e.onclick = () => KB.kilitle(e, async () => {
    const r = await KB.cagir("kb_bildirim_ayar", { p: { [k]: manset ? "kapali" : false } });
    lv.kapat();
    if (!r || r.ok === false) { KB.not(KB.hataMetni(r), "hata"); return; }
    D.ben.bildirim = r.bildirim;
    KB.not(`${AYAR[k]} kapatıldı.`);
    sonra();
  });
}

/* ---------- Bildirim ayarları (K-BildirimA) ---------- */
const BASLIK = [
  ["maclarim", "Maçlarım", "15 dk önce, başladı, bitti"],
  ["transfer", "Transfer ve açık artırma", "Teklifin geçildi, kazandın"],
  ["haftalik_ozet", "Haftalık özet", "Hafta bitince, yalnız sezon içinde"]
];
// sessiz saat ve bugün gönderilen (kb_ben.bildirim_durum); gelmezse yalnız kural cümlesi
function durumKutu(d) {
  if (!d) return h`<div class="kb-kutu-koyu"><p class="kb-acik" style="font-size:14px">Sessiz saatte telefona bildirim gitmez (Yelek ile ortak). Telefona günde en çok 3 bildirim gelir; maç hatırlatmaları sayılmaz.</p>
    <p class="kb-kucuk" style="margin:6px 0 0">Kapattığın başlığın kayıtları gelen kutusunda durur.</p></div>`;
  const sinir = d.gunluk_sinir || 3, n = Math.min(d.bugun || 0, sinir), ss = x => String(x || "").replace(":", ".");
  return h`<div class="kb-kutu-koyu kb-bildirim-durum">
    <div class="kb-satir" style="justify-content:space-between;min-height:30px"><span>Sessiz saat ${ss(d.sessiz && d.sessiz.bas)}–${ss(d.sessiz && d.sessiz.bit)} (Yelek ile ortak)</span></div>
    <div class="kb-satir" style="justify-content:space-between;min-height:30px"><span>${d.oyun_gunu ? "Bu oyun günü" : "Bugün"} gönderilen: ${d.bugun || 0}/${sinir}</span>
      <span class="kb-sinir-cubuk" role="img" aria-label="${d.bugun || 0} / ${sinir}">${ham([...Array(sinir)].map((_, i) => `<i class="${i < n ? "dolu" : ""}"></i>`).join(""))}</span></div>
    <p class="kb-kucuk" style="margin:4px 0 0">Maç hatırlatmaları sınıra sayılmaz. Kapattığın başlığın kayıtları gelen kutusunda durur.</p></div>`;
}
const MANSET = [["kapali", "Kapalı"], ["sezon", "Yalnız sezon açılışı ve töreni"], ["hepsi", "Hepsi"]];
KB.ekran("ayarlar", {
  async ciz(el) {
    await KB.yenile("ben", "sezon");
    const b = Object.assign({ maclarim: true, transfer: true, haftalik_ozet: true, buyuk_manset: "sezon" }, D.ben.bildirim || {});
    el.classList.add("gunduz");
    el.innerHTML = h`${ham(await KB.sahne("gunduz", "0 150 390 180", 200))}${ham(KB.ust())}
      <div class="kb-panel" style="top:140px">
        <div class="kb-baslik">Bildirimler</div>
        <div class="kb-kutu kb-ayarlar">
          ${j(BASLIK, ([k, a, alt]) => h`<div class="kb-ayar"><span class="m" id="ay-${k}"><b>${a}</b><span>${alt}</span></span>
            <button type="button" class="kb-anahtar" role="switch" aria-checked="${b[k] !== false}" aria-labelledby="ay-${k}" data-anahtar="${k}"><span></span></button></div>`)}
          <div class="kb-ayar dik"><span class="m" id="ay-manset"><b>Büyük manşetler</b><span>Kupa ve İkinci kupa şampiyonu "Hepsi"nde</span></span>
            <div class="kb-uclu" role="radiogroup" aria-labelledby="ay-manset">${j(MANSET, ([v, a]) => h`<button type="button" role="radio" aria-checked="${b.buyuk_manset === v}" data-manset="${v}">${a}</button>`)}</div></div>
        </div>
        ${ham(durumKutu(D.ben.bildirim_durum))}
        ${KB.yonetici() ? ham(h`<a class="kb-kutu kb-yon-satir" href="#/sezon"><span class="m"><b>Sezon <span class="kb-rozet" style="background:#FF8A6B;color:var(--lac2);padding:2px 8px">Yalnız yönetici</span></b><span>Başlangıç seç, menajer sayısı, iptal${KB.test() ? ", test paneli" : ""}</span></span><span aria-hidden="true">›</span></a>`) : ""}
        <a class="kb-btn koyu genis" href="#/gelen">Gelen kutusu</a>
      </div>`;
    const kaydet = async (p, geri) => {
      const r = await KB.cagir("kb_bildirim_ayar", { p });
      if (!r || r.ok === false) { KB.not(KB.hataMetni(r), "hata"); geri(); return; }
      D.ben.bildirim = r.bildirim;
    };
    el.querySelectorAll("[data-anahtar]").forEach(s => s.onclick = () => {
      const k = s.dataset.anahtar, yeni = s.getAttribute("aria-checked") !== "true";
      s.setAttribute("aria-checked", yeni);
      kaydet({ [k]: yeni }, () => s.setAttribute("aria-checked", !yeni));
    });
    const r = el.querySelectorAll("[data-manset]");
    r.forEach(x => x.onclick = () => {
      const once = [...r].find(y => y.getAttribute("aria-checked") === "true");
      if (once === x) return;
      r.forEach(y => y.setAttribute("aria-checked", y === x));
      kaydet({ buyuk_manset: x.dataset.manset }, () => r.forEach(y => y.setAttribute("aria-checked", y === once)));
    });
  }
});
})();
