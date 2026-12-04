/* Kulübe · Meydan (çizim: K-Meydan; Arayüz kararları 13 ve Meydan maddeleri; yapım planı 5. adım canlı Meydan).
   - Başlık + günlük hak (5 yuvarlak). Kademe kutusu: kademe ve puan, bir sonraki kademeye kalan; eşikler ayar.json'dan.
   - Rakip listesi (kb_meydan_rakipler): ad, kademe, "oyunda" (kb_nabiz kuralı, son 60 sn), bugünkü sayı ("bugün 1/3"),
     aradaki galibiyet / yenilgi. Takım gücü yok. 3/3 olunca "Oku" yerine soluk "Bugün 3/3". Botların adının yanında "bot".
   - "Oku": rakip oyundaysa canlı davet (60 sn; şerit + geri sayım), değilse maç hemen oynanır ve sonucu açılır.
     Bot hemen kabul ederse (kabul: true, t0) maç ekranı açılır; 5 sn sayacı orada.
   - Hazırlık haftası ve sezon dolu: "Hazırlık maçı · ödülsüz" (puan, Ter ve sponsor sayılmaz).
   - "Sen yokken": bugün bana gelen meydan okumaların günlük özeti (gelen kutusundaki tek kayıt). */
(function () {
"use strict";
const { h, ham } = KB;
const D = KB.durum;
const Z = KB.zaman;
const KADEME = ["Bronz", "Gümüş", "Altın", "Elmas"];
const KADEME_KOD = { bronz: 0, gumus: 1, altin: 2, elmas: 3 };

KB.ekran("meydan", {
  async ciz(el) {
    const [r, ayar, gelen] = await Promise.all([KB.cagir("kb_meydan_rakipler"), KB.ayar(), KB.cagir("kb_gelen", { p_arsiv: false }), KB.yenile("sezon")]);
    if (!r || r.ok === false) { el.innerHTML = KB.ust() + '<div class="kb-panel" style="top:200px"><p class="kb-acik">' + KB.kac(KB.hataMetni(r)) + "</p></div>"; return; }
    const st = { r, ayar, gelen: (gelen && gelen.bilgiler) || [], bekleyen: null };
    el.classList.add("gece");
    el.innerHTML = h`${ham(await KB.sahne("meydan", "96 366 198 203", 380))}${ham(KB.ust())}<div class="kb-panel" style="top:374px" data-panel></div>`;
    ciz(el, st);
    // "oyunda" bilgisi 30 sn'de bir değişir
    const t = setInterval(async () => {
      if (st.bekleyen) return;
      const y = await KB.cagir("kb_meydan_rakipler");
      if (y && y.ok !== false) { st.r = y; ciz(el, st); }
    }, 30000);
    return () => { clearInterval(t); if (st.davetT) clearInterval(st.davetT); };
  }
});

function ciz(el, st) {
  const r = st.r, esik = ((st.ayar.meydan || {}).kademe || [[50], [120], [180], [260]]).map(x => x[0]);
  const enCok = (st.ayar.meydan || {}).en_cok_hak || 5, cift = (st.ayar.meydan || {}).cift || 3;
  const odulsuz = KB.meydanOdulsuz();
  const sz = KB.sezonDurum();
  const puan = r.puan || 0;
  const kd = r.kademe != null ? KADEME_KOD[r.kademe] : -1;
  const sonraki = esik.findIndex(e => puan < e);
  const alt = sonraki === -1 ? 0 : sonraki === 0 ? 0 : esik[sonraki - 1];
  const ust = sonraki === -1 ? esik[esik.length - 1] : esik[sonraki];
  const yuz = sonraki === -1 ? 100 : Math.max(0, Math.min(100, Math.round((puan - alt) * 100 / (ust - alt))));
  const kapanis = odulsuz ? "Ödülsüz" : sz !== "suruyor" ? "Sezon arası · kademe ödülü yok" : (r.kademe_kapanis && Date.parse(r.kademe_kapanis) > Z.simdi() ? `Kademe ${Z.goreli(r.kademe_kapanis)} kapanır` : "Kademe ödülü hafta sonunda");
  const senYokken = st.gelen.filter(x => x.veri && x.veri.tur === "meydan_gun").sort((a, b) => Date.parse(b.zaman) - Date.parse(a.zaman))[0];

  const rakipler = (r.rakipler || []).slice().sort((a, b) => (b.oyunda - a.oyunda) || a.ad.localeCompare(b.ad, "tr"));
  const satir = (x, i) => {
    const dolu = (x.bugun || 0) >= cift;
    const bilgi = [x.kademe ? KADEME[KADEME_KOD[x.kademe]] : "Kademesiz", x.oyunda ? "oyunda" : "", x.bugun ? `bugün ${x.bugun}/${cift}` : ""].filter(Boolean).join(" · ");
    return h`<div class="kb-rakip kb-rise ${dolu ? "soluk" : ""}" style="animation-delay:${Math.min(i, 8) * .05}s">
      <span class="av" aria-hidden="true">${x.ad.slice(0, 2)}${x.oyunda ? ham("<i></i>") : ""}</span>
      <span class="ad"><b>${x.ad}${KB.etiket(x)}</b><span>${bilgi}</span></span>
      <span class="gm" aria-label="Aranızda ${x.galibiyet || 0} galibiyet, ${x.yenilgi || 0} yenilgi"><span class="g">${x.galibiyet || 0} G</span><span class="y">${x.yenilgi || 0} M</span></span>
      ${dolu ? ham(h`<span class="kb-kapali-dug">Bugün ${cift}/${cift}</span>`)
        : ham(h`<button type="button" class="kb-btn" data-oku="${x.kulup}" ${(r.hak || 0) <= 0 || st.bekleyen ? "disabled" : ""}>Oku</button>`)}
    </div>`;
  };
  const p = el.querySelector("[data-panel]");
  p.innerHTML = h`
    <div class="kb-baslik-satir"><span class="kb-baslik">Meydan Okuma</span>
      <span class="kb-hak5" aria-label="${r.hak || 0} hak"><span class="kb-kucuk" style="margin-right:2px">Hak</span>${[...Array(enCok)].map((_, i) => ham(h`<span class="n ${i < (r.hak || 0) ? "dolu" : ""}" aria-hidden="true"></span>`))}</span></div>
    ${odulsuz ? ham(h`<div><span class="kb-etiket-hazirlik">Hazırlık maçı · ödülsüz</span><p class="kb-acik" style="margin-top:6px">${KB.sezonDolu() ? "Sezon dolu; bu sezon hazırlık maçı oynarsın. " : ""}Puan, Ter ve sponsor sayılmaz.</p></div>`)
      : ham(h`<div class="kb-kutu kb-rise" style="display:flex;flex-direction:column;gap:8px">
        <div class="kb-baslik-satir"><span style="font-weight:700;font-size:17px">${kd >= 0 ? KADEME[kd] : "Kademesiz"} · ${puan} puan</span></div>
        <div class="kb-kademe-bar"><span style="width:${yuz}%"></span></div>
        <div class="kb-satir kb-kucuk" style="justify-content:space-between"><span>${sonraki === -1 ? "En üst kademedesin" : `${KADEME[sonraki]}'${sonraki === 1 ? "e" : "a"} ${ust - puan} puan`}</span><span>${kapanis}</span></div>
      </div>`)}
    <div data-davet-yer></div>
    <div>${rakipler.length ? ham(rakipler.map(satir).join("")) : ham('<p class="kb-acik">Henüz rakip yok.</p>')}</div>
    <div class="kb-kucuk">Aynı rakibe günde en çok ${cift} meydan okuma.</div>
    ${senYokken ? ham(h`<div class="kb-kutu kb-satir" style="gap:10px"><span style="flex:1"><span class="kb-bolum" style="display:block">Sen yokken</span><span style="display:block;font-weight:600;font-size:14px">${senYokken.metin.replace(/^Hocam, /, "")}</span></span>${senYokken.veri.son_mac ? ham(h`<a class="kb-btn" href="#/macsonu/${senYokken.veri.son_mac}">İzle</a>`) : ham('<a class="kb-btn" href="#/gelen">Gör</a>')}</div>`) : ""}`;
  p.querySelectorAll("[data-oku]").forEach(b => b.onclick = () => oku(el, st, +b.dataset.oku, b));
  davetCiz(el, st);
}

async function oku(el, st, rakipId, btn) {
  const x = (st.r.rakipler || []).find(k => k.kulup === rakipId) || {};
  await KB.kilitle(btn, async () => {
    const r = await KB.cagir("kb_meydan_oku", { p_rakip: rakipId, p_istek: KB.istek(), p_canli: !!x.oyunda });
    if (!r || r.ok === false) { KB.not(KB.hataMetni(r), "hata"); return; }
    st.r.hak = Math.max(0, (st.r.hak || 0) - 1);
    x.bugun = (x.bugun || 0) + 1;
    if (r.canli && r.t0) { KB.git("mac/" + r.mac); return; }         // rakip hemen kabul etti (ör. çok oynayan bot)
    if (r.canli) { st.bekleyen = { mac: r.mac, ad: x.ad, bitis: r.davet_bitis }; ciz(el, st); bekle(el, st); return; }
    // canlı değil: maç hemen oynanır; sunucu işlevini bir kez dürt, bitince sonucu aç
    KB.durt();
    sonucBekle(r.mac);
  });
}
async function sonucBekle(mac) {
  KB.not("Maç oynanıyor…");
  for (let i = 0; i < 20; i++) {
    const m = await KB.cagir("kb_mac", { p_id: mac });
    if (m && m.durum === "bitti") { KB.git("macsonu/" + mac); return; }
    if (i === 3) KB.durt();
    await KB.bekle(1500);
  }
  KB.not("Sonuç birazdan gelen kutusunda.");
}
// davet gönderildi: rakibin cevabını bekle (60 sn). Kabul → maç ekranı (5 sn sayacı); süre dolar ya da reddederse maç hemen oynanır
function bekle(el, st) {
  if (st.davetT) clearInterval(st.davetT);
  let son = 0;
  st.davetT = setInterval(async () => {
    davetCiz(el, st);
    if (Date.now() - son < 2000) return;
    son = Date.now();
    const m = await KB.cagir("kb_mac", { p_id: st.bekleyen.mac });
    if (!m || m.ok === false) return;
    if (m.durum === "davet" && Date.parse(m.davet_bitis || st.bekleyen.bitis) > Z.simdi()) return;
    const mac = st.bekleyen.mac;
    clearInterval(st.davetT); st.davetT = null; st.bekleyen = null;
    if (m.durum === "davet") { KB.durt(); sonucBekle(mac); return; }   // süre doldu: sunucu hemen oynatır
    if (m.canli && m.durum !== "bitti") KB.git("mac/" + mac);
    else sonucBekle(mac);
  }, 500);
}
function davetCiz(el, st) {
  const y = el.querySelector("[data-davet-yer]");
  if (!y) return;
  if (!st.bekleyen) { y.innerHTML = ""; return; }
  const kalan = Math.max(0, Math.ceil((Date.parse(st.bekleyen.bitis) - Z.simdi()) / 1000));
  const html = h`<div class="kb-davet" style="position:static;animation:none"><span class="m">Davet gitti: <b>${st.bekleyen.ad}</b> kabul ederse canlı oynarsınız<span class="kb-kucuk"> · ${kalan} sn</span></span></div>`;
  if (y.__h !== html) { y.__h = html; y.innerHTML = html; }
}
})();
