/* Kulübe · ekranların ortak çekirdeği (yapım planı 6. adım).
   - Veri: ekranlar yalnız kb_* işlevlerini KB.cagir ile çağırır. Kaynak gerçek sunucu ya da deneme (window.KB_DENEME).
   - Saat: gün ve saat hiçbir ekranda sabit yazılmaz; hepsi sunucudan gelen kayıttan KB.zaman ile yazılır (düzeltme 3).
     Saat dilimi her zaman Türkiye (telefonun ayarı ne olursa olsun); sunucu saati ile telefon saati arasındaki fark düzeltilir.
   - Geçiş: adres çubuğundaki # ile (#/kadro, #/mac/12 …); bildirime dokununca ilgili ekran açılabilsin diye. */
(function () {
"use strict";
const KB = window.KB = {};
const TZ = "Europe/Istanbul";

/* ---------------- yardımcılar ---------------- */
const KAC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
KB.kac = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => KAC[c]);
// h`...${x}...`: değerler kaçırılır; KB.ham(x) ile sarılan değer olduğu gibi girer
KB.ham = s => ({ __ham: String(s) });
KB.h = (parca, ...d) => parca.reduce((a, p, i) => a + p + (i < d.length ? kat(d[i]) : ""), "");
function kat(x) {
  if (x == null || x === false) return "";
  if (Array.isArray(x)) return x.map(kat).join("");
  if (typeof x === "object" && x.__ham != null) return x.__ham;
  return KB.kac(x);
}
KB.sayi = n => Math.round(+n || 0).toLocaleString("tr-TR");
KB.ter = n => KB.sayi(n) + " Ter";
KB.yuzde = n => "%" + Math.round(+n || 0);
KB.istek = () => (crypto && crypto.randomUUID) ? crypto.randomUUID() :
  "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g, () => (Math.random() * 16 | 0).toString(16));
KB.bekle = ms => new Promise(r => setTimeout(r, ms));

/* ---------------- saat ---------------- */
const fmt = (o) => new Intl.DateTimeFormat("tr-TR", Object.assign({ timeZone: TZ }, o));
const F = {
  parca: fmt({ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false, weekday: "short" }),
  ayGun: fmt({ day: "numeric", month: "long" }),
  ayGunKisa: fmt({ day: "numeric", month: "short" })
};
const GUN_KISA = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];
const GUN_UZUN = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
// Türkiye saatine göre parçalar
function tr(t) {
  const d = new Date(t);
  const o = {};
  for (const p of F.parca.formatToParts(d)) o[p.type] = p.value;
  const gunNo = Math.floor(Date.UTC(+o.year, +o.month - 1, +o.day) / 864e5);   // takvim günü (TSİ)
  return { y: +o.year, ay: +o.month, g: +o.day, sa: +o.hour % 24, dk: +o.minute, hg: new Date(Date.UTC(+o.year, +o.month - 1, +o.day)).getUTCDay(), gunNo };
}
const EK_DA = { Ocak: "ta", Şubat: "ta", Mart: "ta", Nisan: "da", Mayıs: "ta", Haziran: "da", Temmuz: "da", Ağustos: "ta", Eylül: "de", Ekim: "de", Kasım: "da", Aralık: "ta" };
const iki = n => String(n).padStart(2, "0");
let FARK = 0;   // sunucu − telefon (ms)
KB.zaman = {
  ayarla(sunucuSimdi) { if (sunucuSimdi) FARK = Date.parse(sunucuSimdi) - Date.now(); },
  simdi: () => Date.now() + FARK,
  tr,
  saat: t => { const x = tr(t); return iki(x.sa) + "." + iki(x.dk); },
  gunKisa: t => GUN_KISA[tr(t).hg],
  gunUzun: t => GUN_UZUN[tr(t).hg],
  ayGun: t => F.ayGun.format(new Date(t)),
  ayGunKisa: t => F.ayGunKisa.format(new Date(t)),
  // "4 Ocak'ta", "7 Nisan'da", "1 Eylül'de" (bulunma eki ay adına göre)
  ayGunDa: t => { const s = F.ayGun.format(new Date(t)); return s + "'" + (EK_DA[s.split(" ").pop()] || "da"); },
  // takvim günü farkı (TSİ): 0 bugün, 1 yarın …
  gunFarki: t => tr(t).gunNo - tr(KB.zaman.simdi()).gunNo,
  // "Bu akşam 21.30", "Bugün 12.00", "Yarın 21.30", "Çar 21.00", "12 Şub 21.30"
  goreli(t) {
    const f = KB.zaman.gunFarki(t), s = KB.zaman.saat(t);
    if (f === 0) return (tr(t).sa >= 18 ? "Bu akşam " : "Bugün ") + s;
    if (f === 1) return "Yarın " + s;
    if (f > 1 && f < 7) return KB.zaman.gunKisa(t) + " " + s;
    return KB.zaman.ayGunKisa(t) + " " + s;
  },
  // "Bugün", "Yarın", "2 gün", "Geçti"
  kalanGun(t) {
    const f = KB.zaman.gunFarki(t);
    return f <= 0 ? "Bugün" : f === 1 ? "Yarın" : f + " gün";
  },
  // geri sayım "hh:mm:ss"
  sayac(t) {
    const k = Math.max(0, Math.floor((Date.parse(t) - KB.zaman.simdi()) / 1000));
    return iki(Math.floor(k / 3600)) + ":" + iki(Math.floor(k % 3600 / 60)) + ":" + iki(k % 60);
  },
  // "3 dk", "1 sa 20 dk"
  sure(ms) {
    const dk = Math.max(0, Math.ceil(ms / 60000));
    if (dk < 60) return dk + " dk";
    const sa = Math.floor(dk / 60), k = dk % 60;
    if (sa < 24) return sa + " sa" + (k ? " " + k + " dk" : "");
    return Math.floor(sa / 24) + " gün";
  },
  gece: () => { const s = tr(KB.zaman.simdi()).sa; return s >= 18 || s < 7; }
};

/* ---------------- veri ---------------- */
let BAG = null;                 // gerçek sunucu bağlantısı (kapi.js)
const D = KB.durum = { ben: null, pazar: null, sezon: null, oyuncu: new Map() };
KB.deneme = () => !!window.KB_DENEME;

KB.cagir = async function (fn, args) {
  try {
    if (window.KB_DENEME) return await window.KB_DENEME.cagir(fn, args || {});
    const r = await BAG.sb.rpc(fn, args || {});
    if (r.error) return { ok: false, error: r.status >= 500 || !r.status ? "ag" : "sunucu", ayrinti: r.error.message };
    return r.data;
  } catch (e) {
    return { ok: false, error: "ag" };
  }
};
// maçı ilerleten sunucu işlevini dürt (kulube-mac; mac-izle.js kuralıyla). Hata sessizce geçer: asıl ilerletici zamanlanmış iştir.
KB.durt = async function () {
  try {
    if (window.KB_DENEME) return await window.KB_DENEME.cagir("durt", {});
    const r = await BAG.sb.functions.invoke("kulube-mac", { body: {} });
    return r.data;
  } catch (_) { return null; }
};
// sık okunanlar: kb_ben, kb_pazar, kb_sezon
KB.yenile = async function (...adlar) {
  const is = adlar.length ? adlar : ["ben", "pazar", "sezon"];
  const c = await Promise.all(is.map(a => KB.cagir("kb_" + a)));
  is.forEach((a, i) => { if (c[i] && c[i].ok !== false) D[a] = c[i]; });
  const now = (D.ben && D.ben.now) || (D.pazar && D.pazar.now);
  KB.zaman.ayarla(now);
  return D;
};
// Yelek oyuncuları (ad, mevki): kartlar yalnız oyuncu kimliği taşır
KB.oyunculariYukle = async function () {
  try {
    let liste;
    if (window.KB_DENEME) liste = window.KB_DENEME.oyuncular;
    else {
      const r = await BAG.sb.from("players").select("id,name,pos,no,guest");
      liste = r.data || [];
    }
    for (const p of liste) D.oyuncu.set(p.id, p);
  } catch (_) {}
};
KB.ad = id => { const p = D.oyuncu.get(id); return p ? p.name : "Oyuncu"; };
KB.kisaAd = id => KB.ad(id).split(/\s+/)[0];
// maç kaydındaki oyuncu ({player_id, ad}): bilinen oyuncuysa Yelek'teki adı, değilse sunucunun verdiği ad
KB.oyuncuKisa = o => (o.player_id && D.oyuncu && D.oyuncu.get(o.player_id) ? KB.kisaAd(o.player_id) : String(o.ad || "").split(/\s+/)[0]) || "";

/* ---------------- kart ve mevki ---------------- */
KB.KADEME = ["Bronz", "Gümüş", "Altın", "Haftanın oyuncusu"];
KB.KADEME_RENK = ["#E3A877", "#DCE6F2", "#FFC21A", "#FF8A6B"];
KB.MEVKI = { K: "KL", D: "DF", O: "OS", F: "FV" };
KB.MEVKI_UZUN = { K: "Kaleci", D: "Defans", O: "Orta saha", F: "Forvet" };
KB.reyting = r => Math.round((+r || 0) / 100);
KB.TARZ = { baski: "Önde baskı", pas: "Pas oyunu", kontra: "Kontra" };
KB.TARZ_KISA = { baski: "Baskı", pas: "Pas", kontra: "Kontra" };
KB.TEMPO = { dusuk: "Düşük", normal: "Normal", yuksek: "Yüksek" };

/* ---------------- bot, sistem takımı, hazırlık haftası, test ----------------
   Botların görünüş kuralı Mantık'ta; sunucu alanı gelene kadar iki adı da tanır (bot: true ya da tur: "bot").
   Etiket her listede aynı: lig tablosu, fikstür, Meydan, kupa ağacı, manşet. */
KB.botMu = x => !!(x && (x.bot === true || x.tur === "bot" || x.kulup_tur === "bot"));
KB.etiket = x => KB.botMu(x) ? KB.ham('<span class="kb-etiket-bot">bot</span>')
  : (x && x.sistem ? KB.ham('<span class="kb-etiket-bot">sistem</span>') : "");
// kb_sezon alanları (Yapım, 08942fb): sezon.durum = kurulum · bekliyor · ertelendi · suruyor · bitti; yer = sezonda · sezon_dolu · aday · kulup_yok
// hazırlık haftası = sezon açıldı, başlamadı ("kurulum"): Pazar, tesis, antrenman, sponsor kapalı; Meydan ödülsüz
KB.sezonDurum = () => (D.sezon && D.sezon.sezon && D.sezon.sezon.durum) || null;
KB.hazirlik = () => ["kurulum", "bekliyor", "ertelendi"].includes(KB.sezonDurum());
// "sezon dolu": kulübü var ama 24 dolduğu için bu sezona giremedi
KB.sezonDolu = () => !!(D.sezon && D.sezon.yer === "sezon_dolu");
// Meydan'ın ödülsüz olduğu durumlar: hazırlık haftası ya da sezon dolu
KB.meydanOdulsuz = () => KB.hazirlik() || KB.sezonDolu();
KB.sezonBaslangic = () => { const s = D.sezon && D.sezon.sezon; return s && s.baslangic ? s.baslangic + "T00:00:00+03:00" : null; };
KB.yonetici = () => !!(D.sezon && D.sezon.yonetici);
KB.test = () => !!(D.sezon && D.sezon.test);

/* ---------------- hata metinleri ---------------- */
const HATA = {
  ag: "Bağlantı kurulamadı. Biraz sonra yeniden dene.",
  sunucu: "Sunucu bu isteği kabul etmedi.",
  auth: "Oturumun kapanmış. Yelek'ten yeniden giriş yap.",
  ter: "Kasanda yeterli Ter yok.",
  hak: "Hakkın kalmadı.",
  cift_sinir: "Bu rakibe bugün 3 kez meydan okudun.",
  kadronda_var: "Bu oyuncu zaten kadronda.",
  haftalik_hak: "Bu haftaki alımını yaptın.",
  mac_suruyor: "Maç sürüyor; kadro maç bitince değişir.",
  sure_doldu: "Süre doldu.",
  bugun_yapildi: "Bugünün çalışması seçildi.",
  dusuk: "Teklif en az artışın altında.",
  tavan: "Sınıra ulaştın.",
  en_ust: "Tesis en üst seviyede.",
  sezon: "Sürmekte olan bir sezon yok.",
  sezon_var: "Açık ya da süren bir sezon var.",
  pazartesi_degil: "Başlangıç Pazartesi olmalı.",
  gecmis: "Geçmiş bir gün seçilemez.",
  yetki: "Bu işlem yalnız yöneticiye açık.",
  bitti: "Bu iş bitti.",
  baslamadi: "Henüz başlamadı.",
  canli_degil: "Rakip şu an oyunda değil.",
  kapali: "Şu an kapalı.",
  ad: "Kulüp adı 2 – 24 harf olmalı.",
  var: "Zaten bir kulübün var.",
  talimat: "Yedek talimatı geçersiz.",
  plan: "Maç planı geçersiz.",
  kart: "Kart bulunamadı ya da satılamıyor.",
  cakisma: "Önceki sezonla çakışıyor; 8 hafta dolmadan yeni sezon başlamaz.",
  test_kapali: "Test kapalı.",
  sezon_suruyor: "Sezon sürerken değişmez.",
  sezon_dolu: "Sezon dolu; bu sezon yalnız hazırlık maçı.",
  hazirlik: "Hazırlık haftasında kapalı; sezon başlayınca açılır.",
  rakip: "Bu rakibe meydan okunamaz.",
  sayi: "Sayı geçerli değil.",
  yok: "Bulunamadı."
};
KB.hataMetni = c => (c && c.error && HATA[c.error]) || HATA[c] || "İşlem yapılamadı.";

/* ---------------- kısa bildirim (ekranın altında, 3 sn) ---------------- */
KB.not = function (metin, tur) {
  const k = document.querySelector(".kb-cerceve");
  if (!k) return;
  let n = k.querySelector(".kb-not");
  if (!n) { n = document.createElement("div"); n.className = "kb-not"; n.setAttribute("role", "status"); k.appendChild(n); }
  n.textContent = metin; n.dataset.tur = tur || "";
  n.classList.add("gor");
  clearTimeout(KB.not._t);
  KB.not._t = setTimeout(() => n.classList.remove("gor"), 3200);
};
// düğme sunucuya giderken kilitli; boyu değişmez (zıplama olmaz)
KB.kilitle = async function (btn, is) {
  if (btn.disabled) return;
  btn.disabled = true; btn.setAttribute("aria-busy", "true");
  try { return await is(); } finally { btn.disabled = false; btn.removeAttribute("aria-busy"); }
};

/* ---------------- sahne (kampüs çizimi) ---------------- */
const SAHNE = {};
KB.sahne = async function (ad, vb, yukseklik, sinif) {
  if (!SAHNE[ad]) {
    if (window.KB_DENEME && window.KB_DENEME.sahne) SAHNE[ad] = window.KB_DENEME.sahne[ad];
    else SAHNE[ad] = await fetch("sahne/" + ad + ".svg?v=1").then(r => r.text()).catch(() => "");
  }
  const k = D.ben && D.ben.kulup;
  const ad1 = k ? k.ad : "";
  let s = SAHNE[ad] || "";
  s = s.replace("{{ARENA}}", KB.kac((ad1.split(/\s+/)[0] || "").toLocaleUpperCase("tr-TR") + " ARENA"))
       .replace("{{KULUP}}", KB.kac(ad1.toLocaleUpperCase("tr-TR")));
  s = s.replace(/^<svg[^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" class="kb-sahne ${sinif || ""}" viewBox="${vb || "0 0 390 700"}" preserveAspectRatio="xMidYMid slice" style="height:${yukseklik || 700}px" role="img" aria-label="Kulüp kampüsü" focusable="false">`);
  return s;
};

/* ---------------- ortak parçalar ---------------- */
// üst şerit: sol "‹ Kampüs" (ya da verilen geri adresi), sağ Ter
KB.ust = function (o) {
  o = o || {};
  const ter = D.ben && D.ben.kulup ? D.ben.kulup.ter : (D.pazar ? D.pazar.ter : 0);
  return KB.h`<div class="kb-ust">
    ${o.geri === false ? "" : KB.ham(KB.h`<a class="kb-hap" href="${o.geri || "#/"}">‹ ${o.geriAd || "Kampüs"}</a>`)}
    <span class="kb-hap kb-ter" data-ter>${KB.ham('<span class="kb-ter-nokta" aria-hidden="true"></span>')}${KB.ter(ter)}</span>
  </div>`;
};
KB.terGuncelle = function (yeni) {
  if (D.ben && D.ben.kulup) D.ben.kulup.ter = yeni;
  if (D.pazar) D.pazar.ter = yeni;
  document.querySelectorAll("[data-ter]").forEach(e => { e.lastChild.textContent = KB.ter(yeni); });
};
// küçük kart (kademe rengi, mevki ya da reyting, ad)
KB.minikart = function (c, o) {
  o = o || {};
  const renk = KB.KADEME_RENK[c.kademe || 0];
  const ust = o.reyting ? KB.reyting(c.reyting) : KB.MEVKI[c.mevki] || "";
  return KB.h`<span class="kb-minikart ${o.sinif || ""}"><span class="kb-minikart-yuz" style="background:${renk}">${ust}</span><span class="kb-minikart-ad">${KB.kisaAd(c.player_id)}</span></span>`;
};

/* ---------------- alt sayfa (seçim listeleri, onaylar) ----------------
   KB.levha({baslik, govde (HTML), alt (HTML), sinif}) → {el, kapat}. Dışına ya da "Kapat"a dokununca kapanır. */
KB.levha = function (o) {
  const k = document.querySelector(".kb-cerceve");
  const perde = document.createElement("div");
  perde.className = "kb-perde";
  perde.innerHTML = KB.h`<div class="kb-levha ${o.sinif || ""}" role="dialog" aria-modal="true" aria-label="${o.baslik || ""}">
    <div class="kb-levha-bas"><span class="kb-baslik" style="font-size:18px">${o.baslik || ""}</span>
    <button type="button" class="kb-levha-kapat" data-kapat aria-label="Kapat">×</button></div>
    <div class="kb-levha-govde">${KB.ham(o.govde || "")}</div>${o.alt ? KB.ham('<div class="kb-levha-alt">' + o.alt + "</div>") : ""}</div>`;
  const kapat = () => { perde.classList.remove("gor"); setTimeout(() => perde.remove(), 200); document.removeEventListener("keydown", esc); };
  const esc = e => { if (e.key === "Escape") kapat(); };
  perde.addEventListener("click", e => { if (e.target === perde || e.target.closest("[data-kapat]")) kapat(); });
  document.addEventListener("keydown", esc);
  k.appendChild(perde);
  requestAnimationFrame(() => perde.classList.add("gor"));
  const ilk = perde.querySelector("button:not([data-kapat]),a,input");
  if (ilk) setTimeout(() => ilk.focus({ preventScroll: true }), 50);
  return { el: perde.querySelector(".kb-levha"), kapat };
};

/* ---------------- ekranlar ve geçiş ---------------- */
const EKRAN = {};
let SIMDIKI = null, TEMIZLE = null;
KB.ekran = (ad, tanim) => { EKRAN[ad] = tanim; };
KB.ekranAl = ad => EKRAN[ad];
KB.git = (yol, degistir) => {
  const h = "#/" + String(yol || "").replace(/^#?\/?/, "");
  if (degistir) history.replaceState(null, "", h); else location.hash = h;
  if (degistir) ciz();
};
function cozum() {
  const p = (location.hash || "#/").replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  return { ad: p[0] || "kampus", p: p.slice(1) };
}
async function ciz() {
  const { ad, p } = cozum();
  const t = EKRAN[ad] || EKRAN.yakinda;
  const kok = document.querySelector(".kb-cerceve");
  if (TEMIZLE) { try { TEMIZLE(); } catch (_) {} TEMIZLE = null; }
  kok.querySelectorAll(".kb-perde, .kb-tam").forEach(e => e.remove());   // açık levha ve tam ekran katman başka ekrana taşınmaz
  // kulübü olmayan menajer kuruluşa
  if (ad !== "kur" && !(D.ben && D.ben.kulup)) { KB.git("kur", true); return; }
  SIMDIKI = ad;
  const ekran = document.createElement("div");
  ekran.className = "kb-ekran kb-ekran-" + ad;
  try {
    const r = await t.ciz(ekran, p, ad);
    if (SIMDIKI !== ad) return;          // bu arada başka ekrana geçildi
    kok.querySelectorAll(".kb-ekran").forEach(e => e.remove());
    kok.insertBefore(ekran, kok.firstChild);
    if (typeof r === "function") TEMIZLE = r;
    else if (t.sonra) { const s = t.sonra(ekran, p); if (typeof s === "function") TEMIZLE = s; }
    window.scrollTo(0, 0);
  } catch (e) {
    console.error(e);
    kok.querySelectorAll(".kb-ekran").forEach(e2 => e2.remove());
    ekran.innerHTML = KB.ust() + '<div class="kb-panel" style="top:120px"><p class="kb-acik">Bu ekran açılamadı.</p></div>';
    kok.insertBefore(ekran, kok.firstChild);
  }
}
KB.yenidenCiz = ciz;

/* ---------------- sayılar (kulube/ayar.json; sunucuyla aynı dosya) ---------------- */
KB.ayar = async function () {
  if (!KB.ayar._c) KB.ayar._c = window.KB_DENEME ? window.KB_DENEME.ayar : await fetch("ayar.json?v=1").then(r => r.json()).catch(() => ({}));
  return KB.ayar._c;
};

/* ---------------- canlı Meydan davetleri ve "oyunda" (kb_nabiz, 30 sn) ----------------
   Bana gelen davet her ekranın üstünde şerit olur (60 sn; telefona bildirim gitmez). Kabul edince maç ekranı açılır
   (maç 5 sn sonra başlar); süre dolarsa ya da reddedersem maç hemen oynanır, sonucu gelen kutusunda. */
function davetSeridi() {
  const k = document.querySelector(".kb-cerceve");
  if (!k) return;
  let s = k.querySelector(".kb-davet");
  const d = (KB.nabiz.davetler || []).find(x => Date.parse(x.bitis) > KB.zaman.simdi() && !KB.nabiz.cevaplanan.has(x.mac));
  if (!d || /^#\/mac\//.test(location.hash)) { if (s) s.remove(); return; }
  if (!s) { s = document.createElement("div"); s.className = "kb-davet"; s.setAttribute("role", "alert"); k.appendChild(s); }
  const kalan = Math.max(0, Math.ceil((Date.parse(d.bitis) - KB.zaman.simdi()) / 1000));
  if (s.dataset.mac !== String(d.mac)) {
    s.dataset.mac = d.mac;
    s.innerHTML = KB.h`<span class="m"><b>${d.ad}</b> seni canlı Meydan'a çağırıyor<span class="kb-kucuk" data-kalan></span></span>
      <button type="button" class="kb-btn" data-kabul>Kabul</button><button type="button" class="kb-btn koyu" data-ret aria-label="Reddet">Hayır</button>`;
    const cevap = async (kabul, btn) => KB.kilitle(btn, async () => {
      KB.nabiz.cevaplanan.add(d.mac);
      const r = await KB.cagir("kb_meydan_kabul", { p_mac: d.mac, p_kabul: kabul });
      s.remove();
      if (!r || r.ok === false) { KB.not(KB.hataMetni(r), "hata"); return; }
      if (kabul) KB.git("mac/" + d.mac); else KB.not("Maç senin yedek talimatınla oynanacak.");
    });
    s.querySelector("[data-kabul]").onclick = e => cevap(true, e.currentTarget);
    s.querySelector("[data-ret]").onclick = e => cevap(false, e.currentTarget);
  }
  s.querySelector("[data-kalan]").textContent = " · " + kalan + " sn";
}
let NABIZ_T = null;
KB.nabiz = { davetler: [], son: null, dinleyici: new Set(), cevaplanan: new Set() };
async function nabiz() {
  const r = await KB.cagir("kb_nabiz");
  if (r && r.ok !== false) {
    KB.zaman.ayarla(r.now);
    KB.nabiz.davetler = r.davetler || [];
    KB.nabiz.son = r;
    KB.nabiz.dinleyici.forEach(f => { try { f(r); } catch (_) {} });
  }
}
function nabizBaslat() {
  clearInterval(NABIZ_T);
  nabiz();
  // 10 sn: canlı Meydan daveti karşı tarafa en geç ≈ 10 sn içinde düşsün (davet 60 sn açık kalır); "oyunda" kuralı sunucuda 60 sn
  NABIZ_T = setInterval(() => { if (!document.hidden) nabiz(); }, 10000);
  setInterval(davetSeridi, 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) nabiz(); });
}
KB.nabizSimdi = nabiz;

/* ---------------- başlangıç ---------------- */
KB.basla = async function (baglanti) {
  BAG = baglanti;
  const kok = document.getElementById("kok");
  kok.innerHTML = '<div class="kb-cerceve"></div>';
  if (baglanti && baglanti.ben) { D.ben = baglanti.ben; KB.zaman.ayarla(D.ben.now); }
  await Promise.all([KB.yenile(...(D.ben ? ["pazar", "sezon"] : [])), KB.oyunculariYukle()]);
  window.addEventListener("hashchange", ciz);
  ciz();
  if (D.ben && D.ben.kulup) nabizBaslat();
  KB.nabizBaslat = nabizBaslat;
  // telefon bildiriminden açıldıysa (adres ./kulube/?b=<id>#…): "dokunuldu" yazılır ("başladı" kuralı için), adres temizlenir
  try {
    const b = new URLSearchParams(location.search).get("b");
    if (b && /^\d+$/.test(b) && D.ben && D.ben.kulup) {
      KB.cagir("kb_bildirim_acildi", { p_id: +b });
      history.replaceState(null, "", location.pathname + location.hash);
    }
  } catch (_) {}
};
// gelen kutusu kayıt türleri (sunucu: hangisi telefona gider, hangi ayar başlığı kapatır); bir kez okunur
KB.bildirimTurleri = async function () {
  if (!KB.bildirimTurleri._m) {
    const r = await KB.cagir("kb_bildirim_turleri");
    if (r && r.ok !== false && r.turler) KB.bildirimTurleri._m = new Map(r.turler.map(x => [x.tur, x]));
  }
  return KB.bildirimTurleri._m || null;
};
})();
