/* Kulübe · Yönetici: Sezon (çizim: K-SezonAc, K-SezonBekle) + test paneli (kulube-test-hazirlik-plan.md §8).
   Yalnız yöneticiye görünür (kb_sezon.yonetici); başkası bu adrese gelirse kampüse döner, ekranın varlığını görmez.
   Giriş: kulüp rozeti → Ayarlar → "Sezon · Yalnız yönetici".
   - Sezon aç: ay takvimi; yalnız gelecek Pazartesiler seçilebilir. Menajer sayısı kutusu (13 – 24, sayılar kayıttan):
     altındaysa "Sezon, sayı tamamlanınca başlar. N menajer daha gerekiyor."; üstündeyse "İlk 24 menajer girer; N kulüp bir sonraki
     sezonu bekler." Uyarı: "Sayı o Pazartesi tamamlanmazsa sezon, tamamlandıktan sonraki Pazartesi başlar." Açmayı engellemez.
   - Sezon bekliyor / ertelendi / hazırlık: başlangıç, bitiş (kayıttan), menajer kutusu, "Sezonu iptal et".
   - Sezon sürüyor: durum özeti.
   - Test paneli (test bayrağı açıkken): izin listesi, bot sayısı 12 – 24 (kb_test_bot), hızlı test sezonu (kb_test_sezon). */
(function () {
"use strict";
const { h, ham } = KB;
const D = KB.durum;
const Z = KB.zaman;
const AY = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const iki = n => String(n).padStart(2, "0");
const isoGun = (y, a, g) => `${y}-${iki(a)}-${iki(g)}`;
const ogle = g => g + "T12:00:00+03:00";
const ekle = (g, n) => { const d = new Date(Date.parse(g + "T12:00:00Z") + n * 864e5); return d.toISOString().slice(0, 10); };

KB.ekran("sezon", {
  async ciz(el) {
    await KB.yenile("sezon");
    if (!KB.yonetici()) { KB.git("", true); return; }
    const test = await KB.cagir("kb_test_durum");
    const st = { test: test && test.ok !== false ? test : null, secili: null, ay: null, botN: null, hizliGun: null };
    el.classList.add("gece");
    el.innerHTML = h`${ham(await KB.sahne("gece", "40 -34 310 140", 180))}${ham(KB.ust({ geri: "#/ayarlar", geriAd: "Ayarlar" }))}<div class="kb-panel" style="top:124px" data-panel></div>`;
    ciz(el, st);
  }
});

function menajerKutu(z, durumSatiri) {
  const n = z.menajer || 0, az = z.en_az || 13, cok = z.en_cok || 24;
  const uyari = n < az ? `Sezon, sayı tamamlanınca başlar. ${az - n} menajer daha gerekiyor.`
    : n > cok ? `İlk ${cok} menajer girer; ${n - cok} kulüp bir sonraki sezonu bekler.` : "";
  return h`<div class="kb-kutu">
    <div class="kb-satir" style="justify-content:space-between"><span><span style="display:block;font-weight:600;font-size:15px">Kulübü olan menajer</span>
      <span class="kb-kucuk">${durumSatiri} · gerekli ${az} – ${cok}</span></span>
      <span style="font-weight:700;font-size:30px;color:${uyari ? "var(--sari)" : "#6FE3A4"}">${n}</span></div>
    ${uyari ? ham(h`<span class="kb-uyari">${uyari}</span>`) : ""}
  </div>`;
}
function baslik(metin, alt) {
  return h`<div><span style="display:flex;align-items:center;gap:8px;font-weight:700;font-size:20px">${metin}<span class="kb-rozet-yon">Yalnız yönetici</span></span>
    <span class="kb-acik" style="display:block">${alt}</span></div>`;
}

function ciz(el, st) {
  const z = D.sezon || {}, sz = z.sezon;
  const p = el.querySelector("[data-panel]");
  const durum = sz && sz.durum;
  let govde;
  if (durum === "kurulum" || durum === "bekliyor" || durum === "ertelendi") govde = bekleyen(z, sz);
  else if (durum === "suruyor") govde = suren(z, sz);
  else govde = acma(z, sz, st);
  p.innerHTML = govde + testPaneli(st, z);
  baglaAcma(el, st, p);
  const ip = p.querySelector("[data-iptal]");
  if (ip) ip.onclick = () => iptalOnay(el, st);
  baglaTest(el, st, p);
}

function bekleyen(z, sz) {
  const rozet = sz.durum === "bekliyor" ? "Başlamayı bekliyor" : sz.durum === "ertelendi" ? "Başlangıç ileri alındı" : "Hazırlık haftası";
  const bitis = sz.bitis || ekle(sz.baslangic, sz.hizli ? 7 : 55);
  return baslik("Sezon", `${sz.no}. sezon açıldı, henüz başlamadı`) + h`
    <div class="kb-kutu" style="padding:4px 14px 8px">
      <span class="kb-rozet sari" style="margin:8px 0 4px">${rozet}</span>
      <div class="kb-ozet-satir"><span>Başlangıç</span><b>${Z.ayGun(ogle(sz.baslangic))} ${Z.gunKisa(ogle(sz.baslangic))} 00.00</b></div>
      ${sz.ilk_baslangic && sz.ilk_baslangic !== sz.baslangic ? ham(h`<div class="kb-ozet-satir"><span>İlk seçilen</span><b>${Z.ayGun(ogle(sz.ilk_baslangic))}</b></div>`) : ""}
      <div class="kb-ozet-satir"><span>Bitiş</span><b>${Z.ayGun(ogle(bitis))} ${Z.gunKisa(ogle(bitis))}</b></div>
      ${sz.hizli ? ham('<div class="kb-ozet-satir"><span>Takvim</span><b>Hızlı test (1 hafta = 1 gün)</b></div>') : ""}
    </div>
    ${ham(menajerKutu(z, "Şu an"))}
    <p class="kb-acik" style="font-size:12px">Sayı o Pazartesi tamamlanmazsa sezon, tamamlandıktan sonraki Pazartesi başlar. İptal yalnız başlamamış sezonda var; başlamış sezon iptal edilemez.</p>
    <button type="button" class="kb-btn cerceve genis" data-iptal>Sezonu iptal et</button>`;
}
function suren(z, sz) {
  return baslik("Sezon", `${sz.no}. sezon sürüyor`) + h`
    <div class="kb-kutu" style="padding:4px 14px 8px">
      <span class="kb-rozet yesil" style="margin:8px 0 4px">Sürüyor · ${sz.hafta}. hafta</span>
      <div class="kb-ozet-satir"><span>Başladı</span><b>${Z.ayGun(ogle(sz.baslangic))}</b></div>
      <div class="kb-ozet-satir"><span>Bitiş</span><b>${Z.ayGun(ogle(sz.bitis))} ${Z.gunKisa(ogle(sz.bitis))}</b></div>
      <div class="kb-ozet-satir"><span>Menajer</span><b>${z.menajer || 0}${z.dolu ? " · " + z.dolu + " kulüp bekliyor" : ""}</b></div>
      ${sz.hizli ? ham('<div class="kb-ozet-satir"><span>Takvim</span><b>Hızlı test (1 hafta = 1 gün)</b></div>') : ""}
    </div>
    <p class="kb-acik" style="font-size:12px">Süren sezon iptal edilemez. Yeni sezon bu sezon bitince açılır.</p>`;
}
function acma(z, sz, st) {
  const bugun = Z.tr(Z.simdi());
  if (!st.ay) st.ay = { y: bugun.y, a: bugun.ay };
  const { y, a } = st.ay;
  const bugunIso = isoGun(bugun.y, bugun.ay, bugun.g);
  const ilk = new Date(Date.UTC(y, a - 1, 1)).getUTCDay();          // 0 Pazar
  const kay = (ilk + 6) % 7, gunSay = new Date(Date.UTC(y, a, 0)).getUTCDate();
  const hucre = [];
  for (let i = 0; i < kay; i++) hucre.push('<span class="kb-gun bos"></span>');
  for (let g = 1; g <= gunSay; g++) {
    const iso = isoGun(y, a, g), pzt = new Date(Date.UTC(y, a - 1, g)).getUTCDay() === 1, gec = iso < bugunIso;
    const cls = ["kb-gun", iso === bugunIso ? "bugun" : "", pzt && !gec ? "secilir" : "", pzt && gec ? "gecmis" : "", st.secili === iso ? "secili" : ""].join(" ");
    hucre.push(pzt && !gec ? h`<button type="button" class="${cls}" data-gun="${iso}" aria-pressed="${st.secili === iso}">${g}</button>` : h`<span class="${cls}">${g}</span>`);
  }
  const oncekiYok = y === bugun.y && a === bugun.ay;
  const no = sz ? sz.no + 1 : 1;
  const s = st.secili;
  const ozet = s ? h`<div class="kb-kutu kb-satir" style="justify-content:space-between;font-size:15px;font-weight:600"><span>${Z.ayGun(ogle(s))} Pzt 00.00</span><span class="kb-kucuk" style="font-size:13px">8 hafta · ${Z.ayGunDa(ogle(ekle(s, 55)))} biter</span></div>` : "";
  return baslik("Sezon aç", `${no}. sezon · başlangıç Pazartesisini seç`) + h`
    <div class="kb-kutu">
      <div class="kb-satir" style="justify-content:space-between;margin-bottom:8px"><span style="font-weight:700;font-size:16px">${AY[a - 1]} ${y}</span>
        <span class="kb-satir" style="gap:6px"><button type="button" class="kb-ay-ok" data-ay="-1" aria-label="Önceki ay" ${oncekiYok ? "disabled" : ""}>‹</button><button type="button" class="kb-ay-ok" data-ay="1" aria-label="Sonraki ay">›</button></span></div>
      <div class="kb-takvim">${["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"].map((g, i) => ham(h`<span class="kb-gun-ad ${i ? "" : "pzt"}">${g}</span>`))}${ham(hucre.join(""))}</div>
      <span class="kb-kucuk" style="display:block;margin-top:8px">Yalnız Pazartesi seçilebilir; geçmiş gün seçilemez.</span>
    </div>
    ${ham(ozet)}
    ${ham(menajerKutu(z, "Şu an"))}
    <p class="kb-acik" style="font-size:12px">Başlangıç anında kulübü olanlar sezona girer; sonradan gelen bir sonraki sezonu bekler. Sayı o Pazartesi tamamlanmazsa sezon, tamamlandıktan sonraki Pazartesi başlar.</p>
    <button type="button" class="kb-btn genis" data-ac ${s ? "" : "disabled"}>${s ? "Sezonu aç · " + Z.ayGun(ogle(s)) : "Önce bir Pazartesi seç"}</button>
    <p class="kb-kucuk" style="text-align:center;margin:0">Açınca menajerlere başlangıç günü bildirilir.</p>`;
}
function baglaAcma(el, st, p) {
  p.querySelectorAll("[data-gun]").forEach(b => b.onclick = () => { st.secili = b.dataset.gun; ciz(el, st); });
  p.querySelectorAll("[data-ay]").forEach(b => b.onclick = () => {
    let { y, a } = st.ay; a += +b.dataset.ay;
    if (a < 1) { a = 12; y--; } if (a > 12) { a = 1; y++; }
    st.ay = { y, a }; ciz(el, st);
  });
  const ac = p.querySelector("[data-ac]");
  if (ac) ac.onclick = () => KB.kilitle(ac, async () => {
    const r = await KB.cagir("kb_sezon_ac", { p_baslangic: st.secili });
    if (!r || r.ok === false) { KB.not(KB.hataMetni(r), "hata"); return; }
    KB.not(r.uyari === "sezon_dolu" ? `Sezon açıldı. ${r.bekleyecek} kulüp bir sonraki sezonu bekleyecek.` : "Sezon açıldı.");
    await KB.yenile("sezon"); st.secili = null; ciz(el, st);
  });
}
function iptalOnay(el, st) {
  const lv = KB.levha({ baslik: "Sezonu iptal et",
    govde: '<p class="kb-acik" style="font-size:15px">Başlamamış sezon silinir. Menajerlere ikinci bir telefon bildirimi gitmez; gelen kutusuna bilgi düşer.</p>',
    alt: '<div class="kb-satir" style="gap:10px"><button type="button" class="kb-btn cerceve" style="flex:1" data-evet>İptal et</button><button type="button" class="kb-btn koyu" style="flex:1" data-kapat>Vazgeç</button></div>' });
  const e = lv.el.querySelector("[data-evet]");
  e.onclick = () => KB.kilitle(e, async () => {
    const r = await KB.cagir("kb_sezon_iptal");
    lv.kapat();
    if (!r || r.ok === false) { KB.not(KB.hataMetni(r), "hata"); return; }
    KB.not("Sezon iptal edildi.");
    await KB.yenile("sezon"); ciz(el, st);
  });
}

/* ---- test paneli: yalnız test bayrağı açıkken (kb_test_durum cevap veriyorsa) ---- */
function testPaneli(st, z) {
  const t = st.test;
  if (!t) return "";
  const sz = z.sezon, surer = sz && sz.durum === "suruyor";
  const bot = st.botN != null ? st.botN : (t.bot != null ? t.bot : 16);
  if (!st.hizliGun) { const b = Z.tr(Z.simdi()); st.hizliGun = ekle(isoGun(b.y, b.ay, b.g), 1); }
  const izin = Array.isArray(t.izin) ? t.izin : [];
  return h`<div class="kb-test">
    <div class="kb-satir" style="justify-content:space-between"><span style="font-weight:700;font-size:17px">Test paneli</span><span class="kb-rozet sari">Test açık</span></div>
    <div class="kb-ozet-satir"><span>İzin listesi</span><b>${izin.length && izin.every(x => x && (x.ad || typeof x === "string")) ? izin.map(x => x.ad || x).join(", ") : (t.izin_sayi || izin.length || 1) + " kişi"}</b></div>
    ${t.profil ? ham(h`<div class="kb-ozet-satir"><span>Bot profili</span><b>çok ${t.profil.cok} · orta ${t.profil.orta} · az ${t.profil.az}</b></div>`) : ""}
    ${t.sezon ? ham(h`<div class="kb-ozet-satir"><span>Test sezonu</span><b>${t.sezon.no}. sezon · ${t.sezon.durum === "suruyor" ? (t.sezon.hafta ? t.sezon.hafta + ". hafta" : "sürüyor") : t.sezon.durum === "kurulum" ? "hazırlık" : t.sezon.durum}${t.sezon.hizli ? " · hızlı" : ""}${t.sezon.durduruldu ? " · durduruldu" : ""}</b></div>`) : ""}
    ${t.hizli != null ? ham(h`<div class="kb-ozet-satir"><span>Hızlı mod</span><b>${t.hizli ? "Açık" : "Kapalı"}</b></div>`) : ""}
    ${t.dusen != null ? ham(h`<div class="kb-ozet-satir"><span>Düşürülen bildirim (24 sa)</span><b>${t.dusen}</b></div>`) : ""}
    ${t.hata != null ? ham(h`<div class="kb-ozet-satir"><span>İş hataları</span><b style="color:${t.hata ? "var(--kirmizi-a)" : "#6FE3A4"}">${t.hata}</b></div>`) : ""}
    <div class="kb-bolum" style="margin-top:6px">Bot menajer</div>
    <div class="kb-satir" style="gap:8px">
      <button type="button" class="kb-btn koyu" data-bot="-1" aria-label="Bir azalt" ${surer || bot <= 12 ? "disabled" : ""}>−</button>
      <span style="flex:1;text-align:center;font-weight:700;font-size:24px" aria-live="polite">${bot}</span>
      <button type="button" class="kb-btn koyu" data-bot="1" aria-label="Bir artır" ${surer || bot >= 24 ? "disabled" : ""}>+</button>
      <button type="button" class="kb-btn" data-bot-uygula ${surer ? "disabled" : ""}>Uygula</button>
    </div>
    <p class="kb-kucuk" style="margin:0">${surer ? "Sezon sürerken bot sayısı değişmez." : "12 – 24 arası. Azaltınca fazla botlar silinir."}</p>
    <div class="kb-bolum" style="margin-top:6px">Hızlı test sezonu</div>
    <div class="kb-satir" style="gap:8px">
      <input class="kb-girdi" type="date" data-hizli-gun value="${st.hizliGun}" style="flex:1;font-size:16px;min-height:44px;padding:6px 10px;border-width:2px" ${sz && (sz.durum === "kurulum" || sz.durum === "suruyor") ? "disabled" : ""}>
      <button type="button" class="kb-btn sari" data-hizli ${sz && (sz.durum === "kurulum" || sz.durum === "suruyor") ? "disabled" : ""}>Aç</button>
    </div>
    <p class="kb-kucuk" style="margin:0">Herhangi bir gün 00.00'da başlar; 1 oyun haftası = 1 gerçek gün, 8 günde biter.</p>
  </div>`;
}
function baglaTest(el, st, p) {
  p.querySelectorAll("[data-bot]").forEach(b => b.onclick = () => {
    const t = st.test || {}; const n = (st.botN != null ? st.botN : (t.bot != null ? t.bot : 16)) + +b.dataset.bot;
    st.botN = Math.max(12, Math.min(24, n)); ciz(el, st);
  });
  const u = p.querySelector("[data-bot-uygula]");
  if (u) u.onclick = () => KB.kilitle(u, async () => {
    const n = st.botN != null ? st.botN : (st.test.bot != null ? st.test.bot : 16);
    const r = await KB.cagir("kb_test_bot", { p_n: n });
    if (!r || r.ok === false) { KB.not(r && r.error === "sayi" ? "Bot sayısı 12 – 24 olmalı." : r && r.error === "sezon_suruyor" ? "Sezon sürerken değişmez." : KB.hataMetni(r), "hata"); return; }
    st.test.bot = r.bot; st.botN = null;
    KB.not(`Bot sayısı ${r.bot} (${r.profil ? `çok ${r.profil.cok}, orta ${r.profil.orta}, az ${r.profil.az}` : ""}).`);
    await KB.yenile("sezon"); ciz(el, st);
  });
  const g = p.querySelector("[data-hizli-gun]");
  if (g) g.onchange = () => { st.hizliGun = g.value; };
  const hz = p.querySelector("[data-hizli]");
  if (hz) hz.onclick = () => KB.kilitle(hz, async () => {
    const r = await KB.cagir("kb_test_sezon", { p_baslangic: st.hizliGun, p_hizli: true });
    if (!r || r.ok === false) { KB.not(KB.hataMetni(r), "hata"); return; }
    KB.not(`Hızlı test sezonu ${Z.ayGunDa(ogle(st.hizliGun))} başlıyor.`);
    await KB.yenile("sezon"); ciz(el, st);
  });
}
})();
