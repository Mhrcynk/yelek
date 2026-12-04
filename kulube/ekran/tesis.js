/* Kulübe · Antrenman sahası, Tesisler (Stadyum, Antrenman sahası, Sağlık merkezi seviyeleri) ve Sponsor hedefleri.
   Çizimler: K-Antrenman, K-Tesis, K-Sponsor; kapalı hâl K-PazarKapali düzeninde.
   Adresler: #/antrenman · #/stadyum (Stadyum yükseltme + sponsor + kadro) · #/tesis/std|ant|sag · #/saglik (= #/tesis/sag) · #/sponsor
   - Hazırlık haftasında, sezon dolu kulüpte ve sezon yokken üçü de kapalı (sunucu da reddeder: hazirlik, sezon_dolu).
   - Sayılar ayar.json'dan (tesis.maliyet, tesis.etki_yuzde, antrenman.artis/tavan, kondisyon.gunluk, gelir, sponsor.odul);
     gün ve saat yazılmaz. Ter harcayan düğme istek numarası gönderir ve cevap gelene kadar kilitlidir.
   - Antrenman kondisyon harcamaz (sunucuda öyle); çizimdeki "Kondisyon −%6" bu yüzden yok. */
(function () {
"use strict";
const { h, ham } = KB;
const D = KB.durum;
const Z = KB.zaman;
const j = (a, f) => ham(a.map(f).join(""));

const TESIS = {
  std: { ad: "Stadyum", yukselt: "Stadyumu yükselt", alan: "tes_std", adres: "#/stadyum" },
  ant: { ad: "Antrenman sahası", yukselt: "Antrenman sahasını yükselt", alan: "tes_ant", adres: "#/tesis/ant" },
  sag: { ad: "Sağlık merkezi", yukselt: "Sağlık merkezini yükselt", alan: "tes_sag", adres: "#/saglik" }
};
// motorun ev avantajı basamakları (motor.js EV_AVANTAJ: 1 → yok … 5 → en büyük)
const SEYIRCI = ["Yok", "Küçük", "Orta", "Büyük", "Çok büyük"];
const OZELLIK = [
  { k: "sut", ad: "Şut", renk: "#FF8A6B", kim: "Gol yollarını açar" },
  { k: "pas", ad: "Pas", renk: "#9C8CFF", kim: "Oyunu kurar, topu tutar" },
  { k: "savunma", ad: "Savunma", renk: "#7FE0F5", kim: "Gol yemeyi zorlaştırır" }
];

const kulup = () => (D.ben && D.ben.kulup) || {};
const sv = t => kulup()[TESIS[t].alan] || 1;
function kapaliMi() {
  return KB.sezonDolu() || KB.hazirlik() || !(D.sezon && D.sezon.sezon) || D.sezon.sezon.durum === "bitti";
}
// K-PazarKapali düzeni: "Kapalı" hapı, başlık, açıklama kutusu
function kapali(ad) {
  const bas = KB.sezonBaslangic();
  const baslik = KB.sezonDolu() ? `${ad} bu sezon kapalı`
    : bas && KB.hazirlik() ? `${ad} ${Z.ayGunDa(bas.slice(0, 10) + "T12:00:00+03:00")} açılır` : `${ad} sezonla açılır`;
  const alt = KB.sezonDolu() ? "Sezon dolu · bu sezon yalnız hazırlık maçı" : KB.hazirlik() ? "Hazırlık haftası · tesis, antrenman ve sponsor hedefleri kapalı" : "Sürmekte olan bir sezon yok";
  const metin = KB.sezonDolu() ? "Sonraki sezonda yerin hazır; tesis seviyelerin seninle kalır."
    : "Ter ve kartlar sezon başında sıfırlandığı için hazırlıkta harcama yok. Tesis seviyelerin seninle kalır.";
  return h`<span class="kb-hap-kapali">Kapalı</span>
    <div><div class="kb-baslik">${baslik}</div><p class="kb-acik" style="margin-top:4px">${alt}</p></div>
    <div class="kb-kutu"><p class="kb-acik" style="font-size:14px;color:var(--acik2)">${metin}</p></div>`;
}

/* ---------- hesaplar (sunucudakiyle aynı: tam sayı bölmesi) ---------- */
const maliyet = (ayar, t) => {
  const s = sv(t), m = ((ayar.tesis || {}).maliyet || [])[s - 1];
  if (m == null) return null;
  return { tam: m, odenecek: Math.trunc(m * (100 - (kulup().indirim || 0)) / 100) };
};
const etki = ayar => (ayar.tesis || {}).etki_yuzde || 10;
// antrenman hızı onda bir birimde (sunucu 20261221: 50, 55, 60, 65, 70); tam kısmı eklenir, kesir sonraki çalışmaya kalır
const calismaHizi = (ayar, seviye) => Math.trunc(((ayar.antrenman || {}).artis || 5) * 10 * (100 + etki(ayar) * (seviye - 1)) / 100);
const onda = x => "+" + (x / 10).toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const kondYuzde = (ayar, seviye) => ((ayar.kondisyon || {}).gunluk || 1200) * (100 + etki(ayar) * (seviye - 1)) / 100 / 100;
const yuzde1 = x => "%" + x.toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const galGelir = (ayar, seviye) => { const g = ayar.gelir || {}; return Math.round(((g.lig || 50) + (g.lig_gal || 40)) * (100 + etki(ayar) * (seviye - 1)) / 100); };
// seviyeye göre satırlar: [ad, şimdi, sonra]
function satirlar(ayar, t, a, b) {
  if (t === "std") return [
    ["Lig galibiyetinde gelir", KB.ter(galGelir(ayar, a)), b && KB.ter(galGelir(ayar, b))],
    ["Bütün maç gelirleri", a > 1 ? "+%" + etki(ayar) * (a - 1) : "Taban", b && "+%" + etki(ayar) * (b - 1)],
    ["Ev maçında seyirci desteği", SEYIRCI[a - 1], b && SEYIRCI[b - 1]]];
  if (t === "ant") return [["Her çalışmada gelişim", onda(calismaHizi(ayar, a)), b && onda(calismaHizi(ayar, b))]];
  return [["Günlük kondisyon toparlanması", yuzde1(kondYuzde(ayar, a)), b && yuzde1(kondYuzde(ayar, b))]];
}
const INDIRIM = { 100: "Lig ödülü: bu yükseltme ücretsiz", 50: "Lig ödülü: yarı fiyat", 25: "Lig ödülü: %25 indirim" };

/* ---------- Tesis (Stadyum, Antrenman sahası, Sağlık merkezi) ---------- */
async function tesisCiz(el, t) {
  await KB.yenile("ben", "sezon", ...(t === "std" ? ["pazar"] : []));
  const ayar = await KB.ayar();
  const T = TESIS[t];
  const sahne = t === "std" ? ["gunduz", "40 -34 310 175", 250] : t === "ant" ? ["gunduz", "8 286 210 135", 250] : ["gunduz", "-6 490 190 122", 250];
  el.innerHTML = h`${ham(await KB.sahne(...sahne))}${ham(KB.ust())}<div class="kb-panel" style="top:226px" data-panel></div>`;
  const p = el.querySelector("[data-panel]");
  const s = sv(t), enCok = (ayar.tesis || {}).en_cok || 5, ust = s >= enCok;
  const diger = Object.keys(TESIS).filter(x => x !== t);
  const digerHtml = h`<div class="kb-bolum" style="margin-top:4px">Diğer tesisler</div>
    <div class="kb-tesis-diger">${j(diger, x => { const m = maliyet(ayar, x); return h`<a href="${TESIS[x].adres}" class="kb-tesis-kisa"><b>${TESIS[x].ad}</b><span>Sv ${sv(x)}${sv(x) < enCok && m ? " · " + KB.ter(m.odenecek) : " · en üstte"}</span></a>`; })}</div>`;
  const ekler = t === "std" ? stadyumEk() : t === "ant" ? '<a class="kb-btn koyu genis" href="#/antrenman">Bugünün çalışması</a>' : "";
  if (kapaliMi()) {
    p.innerHTML = h`${ham(kapali("Tesis yükseltme"))}
      <div class="kb-kutu-koyu kb-tesis-tablo">${j(satirlar(ayar, t, s), ([ad, a]) => h`<div class="kb-tesis-satir"><span>${ad}</span><b>${a}</b></div>`)}</div>
      <p class="kb-kucuk" style="margin:0">${T.ad} şu an seviye ${s}.</p>${ham(ekler)}${ham(digerHtml)}`;
    return;
  }
  const m = maliyet(ayar, t), ter = kulup().ter || 0, ind = kulup().indirim || 0;
  const tablo = h`<div class="kb-tesis-tablo">${j(satirlar(ayar, t, s, ust ? null : s + 1), ([ad, a, b]) =>
    h`<div class="kb-tesis-satir"><span>${ad}</span>${b ? ham(h`<span class="o"><span>${a}</span><span aria-hidden="true">→</span><b>${b}</b></span>`) : ham(h`<b>${a}</b>`)}</div>`)}</div>`;
  p.innerHTML = h`<div class="kb-baslik-satir"><span class="kb-baslik">${ust ? T.ad : T.yukselt}</span><span class="kb-kucuk">${ust ? "Sv " + s + " · en üstte" : ham(h`Sv ${s} <span aria-hidden="true">→</span> Sv ${s + 1}`)}</span></div>
    ${ham(tablo)}
    ${ust ? ham('<p class="kb-acik">Bu tesis en üst seviyede.</p>') : ham(h`<div class="kb-tesis-al">
      <div><span class="kb-bolum">Maliyet</span><div class="kb-tesis-fiyat">${ind ? ham(h`<s>${KB.ter(m.tam)}</s> `) : ""}${m.odenecek ? KB.ter(m.odenecek) : "Ücretsiz"}</div>
        ${ind ? ham(h`<div class="kb-kucuk" style="color:var(--sari);font-weight:600">${INDIRIM[ind] || "Lig ödülü: %" + ind + " indirim"}</div>`) : ""}</div>
      <button type="button" class="kb-btn" data-yukselt ${ter < m.odenecek ? "disabled" : ""}>Yükselt</button></div>
      ${ter < m.odenecek ? ham(h`<p class="kb-kucuk" style="margin:0">Kasanda ${KB.ter(ter)} var; ${KB.ter(m.odenecek - ter)} eksik.</p>`) : ""}`)}
    ${ham(ekler)}${ham(digerHtml)}`;
  const b = p.querySelector("[data-yukselt]");
  if (b) b.onclick = () => KB.kilitle(b, async () => {
    const r = await KB.cagir("kb_tesis", { p_tesis: t, p_istek: KB.istek() });
    if (!r || r.ok === false) { KB.not(KB.hataMetni(r), "hata"); return; }
    KB.not(`${T.ad} seviye ${r.seviye} oldu.`);
    await KB.yenile("ben"); KB.terGuncelle(kulup().ter); tesisCiz(el, t);
  });
}
// Stadyum sayfasının ekleri: sponsor özeti ve kadro
function stadyumEk() {
  const sp = (D.pazar && D.pazar.sponsor) || [];
  const tut = sp.filter(e => e.durum === "tuttu").length;
  return h`<a class="kb-satir-dug" href="#/sponsor"><span><b>Sponsor hedefleri</b><span>${kapaliMi() ? "Sezonla açılır" : sp.length ? `Bu hafta ${tut}/${sp.length} hedef tuttu` : "Bu haftanın hedefleri"}</span></span><span aria-hidden="true">›</span></a>
    <a class="kb-satir-dug" href="#/kadro"><span><b>Kadro ve maç planı</b><span>İlk 7, yedekler, diziliş</span></span><span aria-hidden="true">›</span></a>`;
}
KB.ekran("stadyum", { ciz: el => tesisCiz(el, "std") });
KB.ekran("saglik", { ciz: el => tesisCiz(el, "sag") });
KB.ekran("tesis", { ciz: (el, p) => tesisCiz(el, TESIS[p[0]] ? p[0] : "std") });

/* ---------- Antrenman ---------- */
// sunucunun oyun günü: hızlı test sezonunda gün 7 kat hızlı akar
function oyunGunu() {
  const yerel = KB.zaman.simdi() + 3 * 3600e3;   // İstanbul (yaz saati yok)
  const hizli = !!(D.ben && D.ben.sezon && D.ben.sezon.hizli);
  const gun = hizli ? Math.floor((yerel - Date.UTC(2000, 0, 1)) * 7 / 86400e3) : Math.floor((yerel - Date.UTC(2000, 0, 1)) / 86400e3);
  return new Date(Date.UTC(2000, 0, 1) + gun * 86400e3).toISOString().slice(0, 10);
}
let SECIM = null;
KB.ekran("antrenman", {
  async ciz(el) {
    await KB.yenile("ben", "sezon");
    const ayar = await KB.ayar();
    el.innerHTML = h`${ham(await KB.sahne("gunduz", "8 286 210 135", 250))}${ham(KB.ust())}<div class="kb-panel" style="top:226px" data-panel></div>`;
    const p = el.querySelector("[data-panel]");
    const k = kulup(), s = sv("ant"), a = k.antrenman || { sut: 0, pas: 0, savunma: 0 };
    const tavan = (ayar.antrenman || {}).tavan || 300;
    const top = (a.sut | 0) + (a.pas | 0) + (a.savunma | 0);
    const art = Math.min(tavan - top, Math.floor(((a.kesir | 0) + calismaHizi(ayar, s)) / 10));
    const gelisim = h`<div class="kb-bolum">Bu sezon gelişim</div>
      <div class="kb-ant-liste">${j(OZELLIK, o => h`<div class="kb-ant-satir"><span class="ad">${o.ad}</span>
        <span class="kb-cubuk"><span style="width:${Math.min(100, (a[o.k] | 0) / tavan * 100)}%;background:${o.renk}"></span></span><b>+${a[o.k] | 0}</b></div>`)}</div>
      <p class="kb-kucuk" style="margin:0">Toplam ${top} / ${tavan}. Çalışma bütün oyuncularına işler: seçtiğin özellik ve genel güç birlikte artar.</p>`;
    const baslik = h`<div class="kb-baslik-satir"><span class="kb-baslik">Bugünün çalışması</span><a class="kb-kucuk kb-alti-cizili" href="#/tesis/ant">Antrenman sahası · Sv ${s}</a></div>`;
    if (kapaliMi()) { p.innerHTML = h`${ham(kapali("Antrenman"))}${ham(gelisim)}`; return; }
    const yapildi = k.antrenman_gun && k.antrenman_gun === oyunGunu();
    const dolu = art <= 0;
    if (yapildi || dolu) SECIM = null;
    const kartlar = h`<div class="kb-ant-kartlar" role="radiogroup" aria-label="Çalışma seç">${j(OZELLIK, o => h`<button type="button" role="radio" class="kb-ant-kart" data-oz="${o.k}"
        aria-checked="${SECIM === o.k}" ${yapildi || dolu ? "disabled" : ""}><span class="yuz" style="background:${o.renk}" aria-hidden="true"></span><b>${o.ad}</b><span>${o.kim}</span>${dolu ? "" : ham(h`<span class="art">+${art}</span>`)}</button>`)}</div>`;
    const alt = yapildi ? h`<div class="kb-ant-alt"><span class="kb-kucuk">Bugünün çalışması yapıldı. Yeni oyun gününde yeniden seçebilirsin.</span><button type="button" class="kb-btn" disabled>Yapıldı</button></div>`
      : dolu ? h`<p class="kb-acik">Bu sezonun gelişim sınırına ulaştın (${tavan}).</p>`
      : h`<div class="kb-ant-alt"><span class="kb-kucuk">Günde bir çalışma; seçim oyun günü bitince yenilenir.</span><button type="button" class="kb-btn" data-baslat ${SECIM ? "" : "disabled"}>Çalışmayı başlat</button></div>`;
    p.innerHTML = h`${ham(baslik)}${ham(kartlar)}
      <p class="kb-kucuk" style="margin:0">Kondisyon her gün kendiliğinden toparlanır; Sağlık merkezi hızlandırır.</p>
      ${ham(gelisim)}${ham(alt)}`;
    p.querySelectorAll("[data-oz]").forEach(b => b.onclick = () => {
      SECIM = b.dataset.oz;
      p.querySelectorAll("[data-oz]").forEach(x => x.setAttribute("aria-checked", String(x === b)));
      const bas = p.querySelector("[data-baslat]"); if (bas) bas.disabled = false;
    });
    const bas = p.querySelector("[data-baslat]");
    if (bas) bas.onclick = () => KB.kilitle(bas, async () => {
      if (!SECIM) return;
      const r = await KB.cagir("kb_antrenman", { p_ozellik: SECIM });
      if (!r || r.ok === false) { KB.not(KB.hataMetni(r), "hata"); if (r && r.error === "bugun_yapildi") KB.yenidenCiz(); return; }
      KB.not(`${OZELLIK.find(o => o.k === SECIM).ad} çalışması yapıldı: +${r.artis}.`);
      SECIM = null; KB.yenidenCiz();
    });
  }
});

/* ---------- Sponsor hedefleri ---------- */
const ZOR = { kolay: ["Kolay", "yesil"], orta: ["Orta", "sari"], katilim: ["Katılım", "mor"] };
function ilerleme(e) {
  const il = e.ilerleme | 0, es = e.esik | 0;
  if (e.tip === "lig_toplam_ye") {
    const ms = e.mac_sayisi || 2, mac = e.mac | 0;
    return { oran: mac / ms, metin: mac ? `${il} gol yedik · ${ms - mac > 0 ? ms - mac + " maç kaldı" : "maçlar bitti"}` : `${ms} lig maçı sayılır` };
  }
  if (e.tip === "meydan_gal") return { oran: il / es, metin: `${Math.min(il, es)}/${es} Meydan galibiyeti` };
  if (e.tip === "antrenman") return { oran: il / es, metin: `${Math.min(il, es)}/${es} gün antrenman` };
  return { oran: 0, metin: "Sıradaki lig maçında" };
}
KB.ekran("sponsor", {
  async ciz(el) {
    await KB.yenile("ben", "pazar", "sezon");
    const ayar = await KB.ayar();
    const odul = (ayar.sponsor || {}).odul || 70;
    el.innerHTML = h`${ham(await KB.sahne("gunduz", "40 -34 310 175", 200))}${ham(KB.ust({ geri: "#/stadyum", geriAd: "Stadyum" }))}<div class="kb-panel" style="top:170px" data-panel></div>`;
    const p = el.querySelector("[data-panel]");
    if (kapaliMi()) { p.innerHTML = kapali("Sponsor hedefleri"); return; }
    const sp = (D.pazar && D.pazar.sponsor) || [];
    const bitis = D.pazar && D.pazar.sponsor_bitis ? new Date(Date.parse(D.pazar.sponsor_bitis) - 60e3).toISOString() : null;   // bitiş anı yeni haftanın başı → bir dakika öncesi
    const kart = e => {
      const [zad, zrenk] = ZOR[e.zorluk] || ["Hedef", "mor"];
      const il = ilerleme(e), tut = e.durum === "tuttu", tutmadi = e.durum === "tutmadi";
      return h`<div class="kb-sponsor ${tut ? "tuttu" : ""} ${tutmadi ? "soluk" : ""}">
        <div class="ust"><span class="kb-zor ${zrenk}">${zad}</span><b class="${tut ? "yesil" : ""}">${tut ? ham(h`+${KB.ter(odul)} <span aria-label="tuttu">✓</span>`) : KB.ter(odul)}</b></div>
        <div class="metin">${e.metin}</div>
        <span class="kb-cubuk"><span style="width:${tut ? 100 : Math.min(100, Math.round(il.oran * 100))}%"></span></span>
        <div class="kb-kucuk alt">${tut ? "Tuttu · ödül kasana girdi" : tutmadi ? "Bu hafta tutmadı" : il.metin}</div></div>`;
    };
    p.innerHTML = h`<div class="kb-baslik-satir"><span class="kb-baslik">Sponsor hedefleri</span><span class="kb-kucuk">${bitis ? `Bu hafta · ${Z.gunKisa(bitis)} ${Z.saat(bitis)}'a kadar` : "Bu hafta"}</span></div>
      ${sp.length ? j(sp, kart) : ham('<p class="kb-acik">Bu haftanın hedefleri henüz gelmedi.</p>')}
      <p class="kb-kucuk" style="margin:0">Tutan hedefin ${KB.ter(odul)}'i hemen kasana girer. Yalnız lig maçların ve senin başlattığın Meydan maçların sayılır. Yeni hedefler yeni haftada gelir.</p>`;
  }
});
})();
