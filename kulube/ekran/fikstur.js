/* Kulübe · Fikstür panosu (çizimler: K-Lig, K-Lig24, K-Kupa, K-Kupa6, K-Agac, K-Agac2, K-Agac16).
   Adresler: #/fikstur (lig) · #/fikstur/kupa[/aşama] · #/fikstur/kupa2[/aşama] · #/fikstur/tum (tüm sıralama ve fikstürüm).
   - Gün ve saat yalnız fikstür kaydından; "Salı ve Perşembe lig" gibi sabit satır yok (hızlı modda yanlış olur).
   - Botların yanında "bot", sistem takımında "sistem" etiketi; sistem takımı sırada sayılmaz.
   - Kupa grup sıralaması ekranda maçlardan hesaplanır (puan, averaj, atılan); sunucu eşitlikte ayrıca aralarındaki maça ve kuraya bakar.
   - Ödüller ayar.json'dan (odul.kupa, odul.kupa2, odul.lig_indirim). */
(function () {
"use strict";
const { h, ham } = KB;
const D = KB.durum;
const Z = KB.zaman;
const HARF = "ABCDEF";
const ASAMA = { ceyrek: "Çeyrek final", yari: "Yarı final", final: "Final", ucunculuk: "3.'lük maçı", on_eleme: "Ön eleme", grup: "Grup" };
const j = (a, f) => ham(a.map(f).join(""));

// ---------- veri ----------
let ON = null;
async function veri() {
  if (ON && Date.now() - ON.t < 20000) return ON;
  const [f, kl, ms] = await Promise.all([KB.cagir("kb_fikstur"), KB.kulupler(), KB.cagir("kb_mansetler")]);
  const T = KB.kulupler._tablo || {};
  ON = { t: Date.now(), maclar: (f && f.ok !== false && f.maclar) || [], kl, tablo: T.tablo || [], sg: T.gruplar || [], manset: (ms && ms.mansetler) || [] };
  return ON;
}
KB.fiksturTazele = () => { ON = null; };
const ad = (id, bot) => {
  if (id == null) return null;
  const r = ON.kl.get(id) || {};
  return ham(h`${r.ad || (r.sistem ? "Sistem takımı" : "Kulüp")}${KB.etiket(r.ad ? r : { bot })}`);
};
const galip = m => {
  if (m.durum !== "bitti" || !m.skor) return null;
  const [a, b] = m.skor;
  if (a !== b) return a > b ? m.ev : m.dep;
  if (m.penalti) return m.penalti[0] > m.penalti[1] ? m.ev : m.dep;
  return null;
};
const kaybeden = m => { const g = galip(m); return g == null ? null : g === m.ev ? m.dep : m.ev; };

// ---------- ortak parçalar ----------
function mansetSerit(liste) {
  if (!liste.length) return "";
  const bir = (m, i) => {
    const bot = m.bot || m.rakip_bot || (m.veri && m.veri.kulup != null && KB.botMu(ON.kl.get(m.veri.kulup)));
    return h`<span class="m ${i ? "" : "gor"}" data-m="${i}"><span class="kb-rozet kirmizi">MANŞET</span><span class="t">${m.metin}${bot ? KB.etiket({ bot: true }) : ""}</span></span>`;
  };
  return h`<button type="button" class="kb-manset" data-manset aria-label="Manşetler, ${liste.length} tane; dokununca sıradaki">
    ${j(liste.slice(0, 8), bir)}<span class="n" aria-hidden="true">${j(liste.slice(0, 8), (_, i) => `<i class="${i ? "" : "on"}"></i>`)}</span></button>`;
}
function mansetBagla(el) {
  const b = el.querySelector("[data-manset]");
  if (!b) return;
  let i = 0;
  const say = b.querySelectorAll("[data-m]").length;
  b.onclick = () => {
    i = (i + 1) % say;
    b.querySelectorAll("[data-m]").forEach((x, k) => x.classList.toggle("gor", k === i));
    b.querySelectorAll(".n i").forEach((x, k) => x.classList.toggle("on", k === i));
  };
}
const ODUL = (o, kupa) => o ? h`<div class="kb-odul">${j(o, (x, i) => h`<span><b class="s${i + 1}">${i + 1}.</b>${KB.ter(x)}${i === 0 && kupa ? " + kupa" : ""}</span>`)}</div>` : "";

// iki satırlı maç kartı (kupa eleme ve ön eleme)
function macKart(m, o) {
  o = o || {};
  const ben = D.ben.kulup.id, g = galip(m), bitti = m.durum === "bitti";
  const satir = (id, bot, gol, yedek) => h`<span class="s ${id != null && id === g ? "gal" : ""} ${id === ben ? "ben" : ""} ${id == null ? "bos" : ""}">
    <span class="a">${id == null ? yedek || "Belli olacak" : ad(id, bot)}</span><span class="g">${bitti ? gol : "–"}</span></span>`;
  const benim = m.ev === ben || m.dep === ben;
  const alt = bitti ? (m.penalti ? `Penaltılar ${m.penalti[0]}-${m.penalti[1]}` : "")
    : m.durum === "oynuyor" ? "Şimdi oynanıyor" : m.zaman ? Z.goreli(m.zaman) : "";
  const ic = h`${o.no ? ham(h`<span class="no">${o.no}</span>`) : ""}${ham(satir(m.ev, m.ev_bot, m.skor && m.skor[0], o.yedekEv))}${ham(satir(m.dep, m.dep_bot, m.skor && m.skor[1], o.yedekDep))}
    ${alt ? ham(h`<span class="z">${alt}</span>`) : ""}`;
  const hedef = benim && m.mac ? (bitti ? "#/macsonu/" + m.mac : m.durum === "oynuyor" ? "#/mac/" + m.mac : "#/kadro") : null;
  return hedef ? h`<a class="kb-eslesme ${o.parla ? "parla" : ""} ${benim ? "benim" : ""}" href="${hedef}">${ham(ic)}</a>`
    : h`<div class="kb-eslesme ${o.parla ? "parla" : ""}">${ham(ic)}</div>`;
}

// ---------- kupa grupları ----------
// sunucunun sıralaması (kb_tablo.gruplar: derece, ana kupaya gidiş, en iyi ikinciler sırası) varsa o; yoksa maçlardan hesaplanır
function gruplar(maclar) {
  if (ON.sg && ON.sg.length) {
    const G = new Map();
    for (const r of ON.sg) { if (!G.has(r.grup)) G.set(r.grup, []); G.get(r.grup).push(Object.assign({}, r, { sunucu: true })); }
    const liste = [...G.entries()].sort((a, b) => a[0] - b[0]).map(([no, sira]) => ({ no, sira,
      bitti: maclar.filter(x => x.tur === "kupa" && x.asama === "grup" && x.grup === no).every(x => x.durum === "bitti") }));
    const gs = liste.length;
    return { gruplar: liste, gs, ikiYer: gs >= 5 ? 8 - gs : gs === 4 ? 4 : 0,
      ikinciler: ON.sg.filter(r => r.ikinci_sira != null).sort((a, b) => a.ikinci_sira - b.ikinci_sira).map(r => liste.find(g => g.no === r.grup).sira.find(x => x.kulup === r.kulup)),
      gider: new Set(ON.sg.filter(r => r.ana_kupa).map(r => r.kulup)) };
  }
  return gruplarHesap(maclar);
}
function gruplarHesap(maclar) {
  const G = new Map();
  for (const m of maclar.filter(x => x.tur === "kupa" && x.asama === "grup")) {
    if (!G.has(m.grup)) G.set(m.grup, new Map());
    const g = G.get(m.grup);
    for (const [id, bot] of [[m.ev, m.ev_bot], [m.dep, m.dep_bot]]) if (!g.has(id)) g.set(id, { kulup: id, bot, sistem: !!(ON.kl.get(id) || {}).sistem, o: 0, g: 0, b: 0, m: 0, a: 0, y: 0, p: 0, xo: 0, xp: 0, xav: 0, xa: 0 });
    if (m.durum !== "bitti" || !m.skor) continue;
    const yaz = (id, at, ye, rak) => {
      const r = g.get(id), pu = at > ye ? 3 : at === ye ? 1 : 0;
      r.o++; r.a += at; r.y += ye; r.p += pu; r[at > ye ? "g" : at === ye ? "b" : "m"]++;
      if (!g.get(rak).sistem) { r.xo++; r.xp += pu; r.xav += at - ye; r.xa += at; }
    };
    yaz(m.ev, m.skor[0], m.skor[1], m.dep); yaz(m.dep, m.skor[1], m.skor[0], m.ev);
  }
  const sonuc = [];
  for (const [no, g] of [...G.entries()].sort((a, b) => a[0] - b[0])) {
    const sira = [...g.values()].sort((a, b) => b.p - a.p || (b.a - b.y) - (a.a - a.y) || b.a - a.a || String((ON.kl.get(a.kulup) || {}).ad).localeCompare(String((ON.kl.get(b.kulup) || {}).ad), "tr"));
    let d = 0; for (const r of sira) r.derece = r.sistem ? null : ++d;
    sonuc.push({ no, sira, bitti: maclar.filter(x => x.tur === "kupa" && x.asama === "grup" && x.grup === no).every(x => x.durum === "bitti") });
  }
  const gs = sonuc.length;
  const mb = (r, k) => r[k] / Math.max(r.xo, 1);
  const ikinciler = sonuc.map(g => g.sira.find(r => r.derece === 2)).filter(Boolean)
    .sort((a, b) => mb(b, "xp") - mb(a, "xp") || mb(b, "xav") - mb(a, "xav") || mb(b, "xa") - mb(a, "xa"));
  const ikiYer = gs >= 5 ? 8 - gs : gs === 4 ? 4 : 0;
  const gider = new Set();
  for (const g of sonuc) for (const r of g.sira) if (r.derece === 1 || (gs === 4 && r.derece === 2)) gider.add(r.kulup);
  if (gs >= 5) ikinciler.slice(0, ikiYer).forEach(r => gider.add(r.kulup));
  return { gruplar: sonuc, gs, ikinciler, ikiYer, gider };
}

KB.ekran("fikstur", {
  async ciz(el, p) {
    await KB.yenile("ben", "sezon");
    const v = await veri();
    const sek = ["kupa", "kupa2", "tum"].includes(p[0]) ? p[0] : "lig";
    el.classList.add("gunduz");
    if (sek === "tum") return tumSiralama(el);
    el.innerHTML = h`${ham(await KB.sahne("gunduz", "-34 112 215 125", 214))}${ham(KB.ust())}
      <div class="kb-panel" style="top:188px">
        ${ham(mansetSerit(v.manset))}
        <nav class="kb-sekmeler" aria-label="Fikstür">${j([["lig", "Lig"], ["kupa", "Kupa"], ["kupa2", "İkinci kupa"]], ([k, a]) => h`<a class="kb-sekme" href="#/fikstur${k === "lig" ? "" : "/" + k}" ${k === sek ? ham('aria-current="page"') : ""}>${a}</a>`)}</nav>
        <div data-icerik style="display:flex;flex-direction:column;gap:10px"></div>
      </div>`;
    mansetBagla(el);
    const ic = el.querySelector("[data-icerik]");
    if (!v.maclar.length) { sezonYok(ic); return; }
    ({ lig, kupa, kupa2: ikinci })[sek](ic, p[1], await KB.ayar());
  }
});

function sezonYok(ic) {
  const bas = KB.sezonBaslangic();
  ic.innerHTML = h`<div class="kb-kutu" style="text-align:center;padding:18px 14px"><div class="kb-baslik" style="font-size:18px">Fikstür henüz yok</div>
    <p class="kb-acik" style="margin-top:6px;font-size:14px">${KB.sezonDolu() ? "Sezon dolu; bu sezon fikstürde yokuz. Hazırlık maçları Meydan'da." : bas ? `Kura sezon başında çekilir: Sezon ${Z.ayGunDa(bas.slice(0, 10) + "T12:00:00+03:00")} başlıyor.` : "Kura sezon başında çekilir."}</p></div>`;
}

/* ---------- Lig (K-Lig) ---------- */
function lig(ic, _, ayar) {
  const ben = D.ben.kulup.id, T = ON.tablo;
  const benim = ON.maclar.filter(m => (m.ev === ben || m.dep === ben) && m.zaman);
  const gelen = benim.filter(m => m.durum !== "bitti").sort((a, b) => Date.parse(a.zaman) - Date.parse(b.zaman));
  // 7 günlük şerit: bugünden itibaren; işaret fikstürden
  const bugun = Z.tr(Z.simdi()).gunNo, sec = gelen[0] ? Z.tr(gelen[0].zaman).gunNo : bugun;
  const gunler = [...Array(7)].map((_, i) => {
    const t = Z.simdi() + i * 864e5, n = Z.tr(t).gunNo, o = benim.filter(m => Z.tr(m.zaman).gunNo === n);
    const isa = o.length > 1 ? o.length + " maç" : o.length ? (o[0].tur === "lig" ? "Lig" : "Kupa") : "";
    return h`<span class="${n === sec ? "sec" : ""} ${isa ? "var" : ""} ${o.length && o[0].tur !== "lig" ? "kupa" : ""}">${Z.gunKisa(t)}${isa ? ham(h`<b>${isa}</b>`) : ""}</span>`;
  });
  const sira = id => (T.find(r => r.kulup === id) || {}).sira;
  const kart = m => {
    const rak = m.ev === ben ? m.dep : m.ev, rbot = m.ev === ben ? m.dep_bot : m.ev_bot;
    const f = Z.gunFarki(m.zaman);
    const rozet = m.durum === "oynuyor" ? ["kirmizi", "Şimdi"] : f <= 0 ? ["kirmizi", Z.tr(m.zaman).sa >= 18 ? "Bu akşam" : "Bugün"] : f === 1 ? ["koyu", "Yarın"] : ["koyu", f + " gün"];
    const ne = m.tur === "lig" ? (sira(rak) ? `Ligde ${sira(rak)}.` : "Lig") : (m.tur === "kupa" ? "Kupa" : "İkinci kupa") + " · " + (m.asama === "grup" ? "Grup " + HARF[m.grup - 1] : ASAMA[m.asama]);
    return h`<a class="kb-sirada ${m.tur !== "lig" ? "kupa" : ""}" href="${m.durum === "oynuyor" && m.mac ? "#/mac/" + m.mac : "#/kadro"}">
      <span class="z"><span>${Z.gunKisa(m.zaman)}</span><b>${Z.saat(m.zaman)}</b></span>
      <span class="r"><b>${rak == null ? "Rakip belli olacak" : ad(rak, rbot)}</b><span>${ne}</span></span>
      <span class="kb-rozet ${rozet[0]}">${rozet[1]}</span></a>`;
  };
  // kısa tablo: ilk 3 + kendi çevresi (Arayüz: kısa tablo değişmez)
  const bi = T.findIndex(r => r.kulup === ben);
  const al = new Set([0, 1, 2]);
  if (bi >= 0) [bi - 1, bi, bi + 1].forEach(i => i >= 0 && i < T.length && al.add(i));
  const kisa = [...al].sort((a, b) => a - b);
  const satirlar = [];
  kisa.forEach((i, k) => {
    if (k && i - kisa[k - 1] > 1) satirlar.push('<div class="kb-lig-s ara" aria-hidden="true">···</div>');
    const r = T[i];
    satirlar.push(h`<div class="kb-lig-s ${r.kulup === ben ? "ben" : ""} ${r.sistem ? "sis" : ""}"><span class="n">${r.sistem ? "" : r.sira}</span><span class="a">${ad(r.kulup, r.bot)}</span><span>${r.o}</span><b>${r.p}</b></div>`);
  });
  const ind = (ayar.odul || {}).lig_indirim || [];
  ic.innerHTML = h`
    ${KB.sezonDolu() ? ham('<div class="kb-kutu"><b>Sezon dolu (24/24)</b><p class="kb-acik" style="margin-top:4px">Bu sezon ligde yokuz; tabloyu buradan izleyebilirsin. Sonraki sezonda yerin hazır.</p></div>') : ""}
    <div class="kb-hafta" aria-label="Önümüzdeki 7 gün">${ham(gunler.join(""))}</div>
    ${gelen.length ? j(gelen.slice(0, 2), kart) : ham('<p class="kb-acik">Bu sezon maçın kalmadı.</p>')}
    <div class="kb-lig-s bas"><span></span><span class="a">Puan durumu</span><span>Maç</span><b>Puan</b></div>
    <div>${ham(satirlar.join(""))}</div>
    <div class="kb-satir" style="justify-content:space-between;flex-wrap:wrap;gap:6px"><a class="kb-link" href="#/fikstur/tum">Tüm sıralama ve fikstür ›</a>
      ${ind[0] ? ham(h`<span class="kb-kucuk">${ind[0] >= 100 ? "Şampiyona 1 ücretsiz tesis seviyesi" : `Şampiyona tesiste %${ind[0]} indirim`}</span>`) : ""}</div>`;
}

/* ---------- Tüm sıralama ve fikstür (K-Lig24) ---------- */
async function tumSiralama(el) {
  const ben = D.ben.kulup.id, T = ON.tablo;
  const benim = ON.maclar.filter(m => m.tur === "lig" && (m.ev === ben || m.dep === ben)).sort((a, b) => (a.tur_no || 0) - (b.tur_no || 0) || Date.parse(a.zaman) - Date.parse(b.zaman));
  const fs = m => {
    const ev = m.ev === ben, rak = ev ? m.dep : m.ev, bitti = m.durum === "bitti";
    const s = bitti ? (ev ? m.skor : [m.skor[1], m.skor[0]]) : null;
    const snc = s ? (s[0] > s[1] ? "G" : s[0] < s[1] ? "M" : "B") : "";
    return h`<a class="kb-fm" href="${bitti && m.mac ? "#/macsonu/" + m.mac : m.durum === "oynuyor" ? "#/mac/" + m.mac : "#/kadro"}">
      <span class="t">${m.tur_no ? m.tur_no + ". tur" : ""}</span><span class="z">${Z.gunKisa(m.zaman)} ${Z.ayGunKisa(m.zaman)}</span>
      <span class="r">${ev ? "" : "@ "}${ad(rak, ev ? m.dep_bot : m.ev_bot)}</span>
      <span class="s ${snc}">${s ? s[0] + "-" + s[1] : m.durum === "oynuyor" ? "Şimdi" : Z.saat(m.zaman)}</span></a>`;
  };
  el.innerHTML = h`${ham(await KB.sahne("gunduz", "-34 160 215 52", 92))}${ham(KB.ust({ geri: "#/fikstur", geriAd: "Lig" }))}
    <div class="kb-panel" style="top:70px" data-panel>
      <div class="kb-baslik" style="font-size:18px">Tüm sıralama</div>
      <div class="kb-lig24" role="table" aria-label="Lig sıralaması">
        <div class="r bas" role="row"><span></span><span class="a">Takım</span><span title="Oynanan">O</span><span title="Averaj">Av</span><b>P</b></div>
        ${j(T, r => h`<div class="r ${r.kulup === ben ? "ben" : ""} ${!r.sistem && r.sira <= 3 ? "odul" : ""} ${r.sistem ? "sis" : ""}" role="row" ${r.kulup === ben ? ham("data-ben") : ""}>
          <span class="n">${r.sistem ? "" : r.sira}</span><span class="a">${ad(r.kulup, r.bot)}</span><span>${r.o}</span><span>${(r.a - r.y > 0 ? "+" : "") + (r.a - r.y)}</span><b>${r.p}</b></div>`)}
      </div>
      <p class="kb-kucuk" style="margin:0;line-height:1.4">Sarı numaralı ilk 3 ödül alır.${T.some(r => r.sistem) ? " Sistem takımı sıralamada sayılmaz." : ""} Herkes ${benim.length || 16} maç oynar${T.length > (benim.length || 16) + 1 ? "; bazı takımlarla karşılaşmazsın" : ""}.</p>
      <div class="kb-bolum" style="margin-top:6px">Fikstürüm</div>
      <div>${j(benim, fs)}</div>
    </div>`;
}
KB.ekranAl("fikstur").sonra = (el, p) => {
  if (p[0] !== "tum") return;
  const b = el.querySelector("[data-ben]"), t = el.querySelector(".kb-lig24");
  if (b && t && b.offsetTop + b.offsetHeight > t.clientHeight) t.scrollTop = b.offsetTop - t.clientHeight / 2;
};

/* ---------- Kupa (K-Kupa, K-Kupa6, K-Agac) ---------- */
function kupa(ic, asama, ayar) {
  const ben = D.ben.kulup.id;
  const K = ON.maclar.filter(m => m.tur === "kupa");
  const G = gruplar(ON.maclar);
  const el = K.filter(m => m.asama !== "grup");
  const by = a => el.filter(m => m.asama === a).sort((x, y) => (x.sira || 0) - (y.sira || 0));
  const sira = ["grup", "ceyrek", "yari", "ucunculuk", "final"];
  const simdiki = !el.length ? "grup" : (sira.slice(1).find(a => by(a).some(m => m.durum !== "bitti")) || "final");
  const a = sira.includes(asama) ? asama : simdiki;
  const siradaki = K.filter(m => (m.ev === ben || m.dep === ben) && m.durum !== "bitti").sort((x, y) => Date.parse(x.zaman) - Date.parse(y.zaman))[0];
  const ust = siradaki ? h`<a class="kb-sirada kupa" href="#/kadro"><span class="z"><span>${Z.gunKisa(siradaki.zaman)}</span><b>${Z.saat(siradaki.zaman)}</b></span>
      <span class="r"><b>${ad(siradaki.ev === ben ? siradaki.dep : siradaki.ev, siradaki.ev === ben ? siradaki.dep_bot : siradaki.ev_bot) || "Rakip belli olacak"}</b><span>${siradaki.asama === "grup" ? "Grup " + HARF[siradaki.grup - 1] + (siradaki.tur_no === 3 ? " · son maç" : "") : ASAMA[siradaki.asama]}</span></span>
      <span class="kb-rozet ${Z.gunFarki(siradaki.zaman) <= 0 ? "kirmizi" : "koyu"}">${Z.gunFarki(siradaki.zaman) <= 0 ? "Bugün" : Z.gunUzun(siradaki.zaman)}</span></a>` : "";
  const cubuk = h`<nav class="kb-asama" aria-label="Kupa aşamaları">${j(sira, s => h`<a href="#/fikstur/kupa/${s}" class="${s === a ? "sec" : ""}" ${s === a ? ham('aria-current="true"') : ""}>${{ grup: "Grup", ceyrek: "Çeyrek", yari: "Yarı", ucunculuk: "3.'lük", final: "Final" }[s]}</a>`)}</nav>`;
  let govde;
  if (a === "grup") govde = grupGorunum(G, ben);
  else if (!el.length) govde = h`<div class="kb-kutu"><b>Eşleşmeler gruplar bitince kurulur.</b><p class="kb-acik" style="margin-top:4px">${G.gs >= 5 ? `${G.gs} grup birincisi ve en iyi ${G.ikiYer} ikinci çeyrek finale çıkar.` : "Her grubun ilk ikisi çeyrek finale çıkar."}</p></div>`;
  else {
    const c = by("ceyrek"), y = by("yari");
    const yedek = (m, sol) => {
      if (m.asama === "yari") { const q = c[(m.sira - 1) * 2 + (sol ? 0 : 1)]; return q ? "Çeyrek " + q.sira + " kazananı" : null; }
      if (m.asama === "final" || m.asama === "ucunculuk") { const q = y[sol ? 0 : 1]; return q ? `Yarı final ${q.sira} ${m.asama === "final" ? "kazananı" : "kaybedeni"}` : null; }
      return null;
    };
    const tamam = (m, sol) => {   // takımı önceki turdan çöz
      const id = sol ? m.ev : m.dep;
      if (id != null) return id;
      if (m.asama === "yari") { const q = c[(m.sira - 1) * 2 + (sol ? 0 : 1)]; return q ? galip(q) : null; }
      const q = y[sol ? 0 : 1]; return q ? (m.asama === "final" ? galip(q) : kaybeden(q)) : null;
    };
    const kart = m => macKart(Object.assign({}, m, { ev: tamam(m, true), dep: tamam(m, false) }), { yedekEv: m.ev_kaynak || yedek(m, true), yedekDep: m.dep_kaynak || yedek(m, false), parla: m.asama === "final" });
    const liste = by(a);
    govde = h`<div class="kb-bolum">${ASAMA[a]}${liste[0] && liste[0].zaman && liste[0].durum !== "bitti" ? " · " + Z.gunKisa(liste[0].zaman) + " " + Z.saat(liste[0].zaman) : ""}</div>
      <div class="kb-eslesmeler ${liste.length > 1 ? "iki" : ""}">${j(liste, kart)}</div>
      ${a === "ucunculuk" || a === "final" ? ham('<p class="kb-kucuk" style="margin:0">Final ve 3.\'lük maçı aynı gün oynanır. İlk 3 ödül alır.</p>') : ""}`;
  }
  ic.innerHTML = h`${ham(ust)}${ham(cubuk)}${ham(govde)}${ham(ODUL((ayar.odul || {}).kupa, true))}`;
}
function grupGorunum(G, ben) {
  const benG = G.gruplar.find(g => g.sira.some(r => r.kulup === ben));
  const buyuk = g => h`<div class="kb-grup-b"><div class="r bas"><span class="a">Grup ${HARF[g.no - 1]}</span><span>O</span><span>G</span><span>B</span><span>M</span><b>P</b></div>
    ${j(g.sira, r => h`<div class="r ${r.kulup === ben ? "ben" : ""} ${r.sistem ? "sis" : ""}"><span class="a"><i class="${G.gider.has(r.kulup) ? "gec" : ""}" aria-hidden="true"></i>${ad(r.kulup, r.bot)}</span><span>${r.o}</span><span>${r.g}</span><span>${r.b}</span><span>${r.m}</span><b>${r.p}</b></div>`)}</div>`;
  const kucuk = g => h`<div class="kb-grup-k ${g === benG ? "benim" : ""}"><div class="bas">Grup ${HARF[g.no - 1]}</div>
    ${j(g.sira, r => h`<div class="r ${r.kulup === ben ? "ben" : ""} ${G.gider.has(r.kulup) ? "gec" : ""} ${r.sistem ? "sis" : ""}"><span class="a">${ad(r.kulup, r.bot)}</span><b>${r.p}</b></div>`)}</div>`;
  const tumu = G.gruplar.every(g => g.bitti);
  if (G.gs <= 4) {
    return h`${benG ? ham(buyuk(benG)) : ""}
      <p class="kb-kucuk" style="margin:0"><i class="kb-nokta" aria-hidden="true"></i> İlk 2 çeyrek finale, diğerleri İkinci kupaya${tumu ? "" : " (maçlar sürüyor, sıra değişebilir)"}.</p>
      <div class="kb-gruplar">${j(G.gruplar.filter(g => g !== benG), kucuk)}</div>`;
  }
  const mb = r => r.sunucu ? null : r.xo ? (r.xp / r.xo).toLocaleString("tr-TR", { maximumFractionDigits: 2 }) : "0";
  return h`<div class="kb-gruplar">${j(G.gruplar, kucuk)}</div>
    <div class="kb-kutu-koyu"><div class="kb-bolum">En iyi ikinciler (${G.ikiYer} yer)</div>
      ${j(G.ikinciler, (r, i) => h`<div class="kb-ikinci ${i < G.ikiYer ? "gec" : ""} ${r.kulup === ben ? "ben" : ""}"><span class="n">${i + 1}.</span><span class="a">${ad(r.kulup, r.bot)} <span class="kb-kucuk">· Grup ${HARF[G.gruplar.find(g => g.sira.includes(r)).no - 1]}</span></span><span class="kb-kucuk">${mb(r) == null ? r.p + " P · " + r.o + " maç" : "maç başı " + mb(r) + " P"}</span></div>`)}
      <p class="kb-kucuk" style="margin:6px 0 0">Eşitlikte averaj. Grupta sistem takımı varsa onunla oynanan maç sayılmaz.</p></div>
    <p class="kb-kucuk" style="margin:0">Sarı çizgililer ana kupaya: ${G.gs} grup birincisi + en iyi ${G.ikiYer} ikinci. Geri kalan takımlar İkinci kupada.${tumu ? "" : " Maçlar sürüyor, sıra değişebilir."}</p>`;
}

/* ---------- İkinci kupa (K-Agac2, K-Agac16) ---------- */
function ikinci(ic, asama, ayar) {
  const K2 = ON.maclar.filter(m => m.tur === "kupa2");
  const odul = ODUL((ayar.odul || {}).kupa2, true);
  if (!K2.length) {
    ic.innerHTML = h`<div class="kb-kutu"><b>İkinci kupa gruplar bitince kurulur.</b><p class="kb-acik" style="margin-top:4px">Ana kupaya çıkamayan herkes burada oynar; grup derecesi iyi olan üst sıraya yerleşir.</p></div>${ham(odul)}`;
    return;
  }
  const by = a => K2.filter(m => m.asama === a).sort((x, y) => (x.sira || 0) - (y.sira || 0));
  const sira = ["on_eleme", "ceyrek", "yari", "final"].filter(a => by(a).length);
  const a = sira.includes(asama) ? asama : (sira.find(s => by(s).some(m => m.durum !== "bitti")) || sira[sira.length - 1]);
  const hafta = s => { const x = by(s).find(m => m.hafta); return x ? x.hafta + ". hafta" : ""; };
  // katılanlar ve çeyrekte bekleyenler (ana kupaya giden 8 dışındaki menajerler)
  const ana = new Set(ON.maclar.filter(m => m.tur === "kupa" && m.asama === "ceyrek").flatMap(m => [m.ev, m.dep]));
  const G = gruplar(ON.maclar);
  const hepsi = G.gruplar.flatMap(g => g.sira).filter(r => !r.sistem && !ana.has(r.kulup));
  const on = by("on_eleme"), onT = new Set(on.flatMap(m => [m.ev, m.dep]));
  const bekleyen = hepsi.filter(r => !onT.has(r.kulup));
  const n = hepsi.length;
  const aciklama = !on.length ? `${n} takım var; ${n < 8 ? "üst sıradakiler çeyrek finali bay geçer." : "herkes çeyrek finalde."}`
    : bekleyen.length ? `${n} takım var, çeyrek finalde 8 yer. Grup derecesi en iyi ${bekleyen.length} takım bekler; kalan ${on.length * 2} takım ön eleme oynar.`
    : `${n} takım var, çeyrek finalde 8 yer: herkes ön eleme oynar, bekleyen yok. Kazanan ${on.length} takım çeyrek finalde.`;
  const cubuk = h`<nav class="kb-asama" aria-label="İkinci kupa aşamaları">${j(sira, s => h`<a href="#/fikstur/kupa2/${s}" class="${s === a ? "sec" : ""}" ${s === a ? ham('aria-current="true"') : ""}><span>${{ on_eleme: "Ön eleme", ceyrek: "Çeyrek", yari: "Yarı", final: "Final" }[s]}</span><small>${hafta(s)}</small></a>`)}</nav>`;
  const liste = a === "final" ? by("final").concat(by("ucunculuk")) : by(a);
  const ilk = liste.find(m => m.durum !== "bitti" && m.zaman);
  ic.innerHTML = h`${ham(cubuk)}
    <div class="kb-bolum">${ASAMA[a]}${ilk ? " · " + Z.gunKisa(ilk.zaman) + " " + Z.saat(ilk.zaman) : ""}${a === "on_eleme" ? " · " + liste.length + " maç" : ""}</div>
    <div class="kb-eslesmeler iki">${j(liste, (m, i) => macKart(m, { no: a === "on_eleme" ? i + 1 : m.asama === "ucunculuk" ? "3.'lük" : null, parla: m.asama === "final", yedekEv: m.ev_kaynak, yedekDep: m.dep_kaynak }))}</div>
    ${a === "on_eleme" && bekleyen.length ? ham(h`<div class="kb-bolum">Çeyrek finalde bekleyenler</div><div class="kb-bekleyen">${j(bekleyen, r => h`<span>${ad(r.kulup, r.bot)}</span>`)}</div>`) : ""}
    ${a === "on_eleme" || a === sira[0] ? ham(h`<p class="kb-kucuk" style="margin:0">${aciklama}</p>`) : ""}
    ${ham(odul)}`;
}
})();
