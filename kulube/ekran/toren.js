/* Kulübe · Sezon töreni ve kupa töreni (K-Toren).
   Adresler: #/toren/kupa/<fikstür> (kupa ya da ikinci kupa finali / 3.'lük maçı) · #/toren/sezon[/<sıra>]
   - Girişler: gelen kutusundaki kupa ve lig ödülü kayıtları ("Töreni aç"). "Geç ›" kampüse döner.
   - Ödüller ayar.json'dan (odul.kupa, odul.kupa2, odul.lig_indirim); lig ödülü bir tesis yükseltmesinde indirim.
   - Gün ve saat yazılmaz. Kayıt bulunamazsa sade bir "tören bulunamadı" kutusu. */
(function () {
"use strict";
const { h, ham } = KB;
const D = KB.durum;
const j = (a, f) => ham(a.map(f).join(""));

// sahne üstüne kupa ve havai fişek (statik; düzen zıplamaz)
const KUPA = `<svg class="kb-toren-kupa" viewBox="0 0 120 130" aria-hidden="true" focusable="false">
  <path d="M30 8h60v30c0 22-13 38-30 38S30 60 30 38z" fill="#FFC21A"/><path d="M36 12h10v28c0 14 6 24 14 30-13-2-24-14-24-30z" fill="#FFE27A"/>
  <path d="M30 18H12c0 18 8 28 22 30M90 18h18c0 18-8 28-22 30" fill="none" stroke="#FFC21A" stroke-width="7" stroke-linecap="round"/>
  <rect x="52" y="74" width="16" height="22" fill="#E0A100"/><rect x="34" y="96" width="52" height="14" rx="3" fill="#FFC21A"/><rect x="28" y="110" width="64" height="12" rx="3" fill="#C98F00"/></svg>`;
const MINI = KUPA.replace('class="kb-toren-kupa"', 'class="kb-toren-mini"');
const FISEK = (x, y, r, renk) => { let s = ""; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; s += `<line x1="${x + Math.cos(a) * r * .35}" y1="${y + Math.sin(a) * r * .35}" x2="${x + Math.cos(a) * r}" y2="${y + Math.sin(a) * r}" stroke="${renk}" stroke-width="3" stroke-linecap="round"/>`; } return s; };
const FISEKLER = `<svg class="kb-toren-fisek" viewBox="0 0 390 300" aria-hidden="true" focusable="false">${FISEK(60, 90, 34, "#FFC21A")}${FISEK(330, 70, 30, "#7FE0F5")}${FISEK(300, 210, 26, "#FFC21A")}${FISEK(95, 220, 22, "#7FE0F5")}</svg>`;

async function sahne(el) {
  el.classList.add("gece");
  return h`${ham(await KB.sahne("gece", "40 -60 310 230", 330))}${ham(FISEKLER)}${ham(KUPA)}
    <div class="kb-ust"><span></span><a class="kb-hap" href="#/">Geç ›</a></div>`;
}
const yok = (el, s) => { el.innerHTML = s + h`<div class="kb-panel" style="top:300px"><div class="kb-kutu"><b>Tören bulunamadı.</b><p class="kb-acik" style="margin-top:4px">Bu tören artık görüntülenemiyor.</p></div><a class="kb-btn koyu genis" href="#/">Kampüse dön</a></div>`; };
const ad = (kl, id) => { const r = kl.get(id) || {}; return r.ad || (r.sistem ? "Sistem takımı" : "Kulüp"); };

/* ---------- kupa töreni ---------- */
async function kupa(el, fid) {
  await KB.yenile("ben");
  const [f, kl, ayar] = await Promise.all([KB.cagir("kb_fikstur"), KB.kulupler(), KB.ayar()]);
  const s = await sahne(el);
  const m = ((f && f.maclar) || []).find(x => String(x.id) === String(fid));
  const ben = D.ben && D.ben.kulup && D.ben.kulup.id;
  if (!m || m.durum !== "bitti" || !m.skor || !["final", "ucunculuk"].includes(m.asama)) return yok(el, s);
  const [a, b] = m.skor;
  const galip = a !== b ? (a > b ? m.ev : m.dep) : m.penalti ? (m.penalti[0] > m.penalti[1] ? m.ev : m.dep) : null;
  const kupaAd = m.tur === "kupa2" ? "İkinci kupa" : "Kupa";
  const od = (ayar.odul || {})[m.tur] || [];
  const derece = m.asama === "final" ? (galip === ben ? 0 : 1) : 2;
  if (ben !== m.ev && ben !== m.dep) return yok(el, s);
  if (m.asama === "ucunculuk" && galip !== ben) return yok(el, s);
  const unvan = (kupaAd + " " + ["şampiyonu", "ikincisi", "üçüncüsü"][derece]).toLocaleUpperCase("tr-TR");
  const ev = m.ev === ben;
  const [bz, rk] = ev ? [a, b] : [b, a];
  const pen = m.penalti ? ` (penaltılar ${ev ? m.penalti[0] : m.penalti[1]}–${ev ? m.penalti[1] : m.penalti[0]})` : "";
  const ne = m.asama === "final" ? "Final" : "3.'lük maçı";
  el.innerHTML = s + h`<div class="kb-panel kb-toren" style="top:300px">
    <span class="kb-toren-unvan">${unvan}</span>
    <div class="kb-toren-ad">${D.ben.kulup.ad}</div>
    <p class="kb-acik kb-toren-alt">${ne}: ${bz} – ${rk} ${ad(kl, ev ? m.dep : m.ev)}${pen}</p>
    <div class="kb-toren-oduller">
      <div class="kb-toren-odul"><span class="kb-toren-para" aria-hidden="true"></span><b>+${KB.ter(od[derece] || 0)}</b><span>Kasana girdi</span></div>
      ${derece === 0 ? ham(h`<a class="kb-toren-odul soluk" href="#/muze">${ham(MINI)}<b>${kupaAd}</b><span>Müzende</span></a>`) : ""}
    </div>
    <a class="kb-btn koyu genis" href="#/fikstur/${m.tur === "kupa2" ? "kupa2" : "kupa"}/${m.asama}">${kupaAd} tablosu</a></div>`;
}

/* ---------- sezon töreni ---------- */
const ODUL_METIN = { 100: "Sonraki tesis yükseltmen ücretsiz", 50: "Sonraki tesis yükseltmen yarı fiyat", 25: "Sonraki tesis yükseltmende %25 indirim" };
async function sezon(el, siraP) {
  await KB.yenile("ben", "sezon");
  const ayar = await KB.ayar();
  const t = await KB.cagir("kb_tablo");
  const s = await sahne(el);
  const ben = D.ben && D.ben.kulup && D.ben.kulup.id;
  const bitti = D.sezon && D.sezon.sezon && D.sezon.sezon.durum === "bitti";
  const tablo = (bitti && t && t.ok !== false && t.tablo) || [];
  const benim = tablo.find(r => r.kulup === ben);
  const sira = (benim && benim.sira) || parseInt(siraP, 10) || null;
  if (!sira) return yok(el, s);
  const ind = ((ayar.odul || {}).lig_indirim || [])[sira - 1];
  const unvan = sira === 1 ? "LİG ŞAMPİYONU" : `LİGİ ${sira}. BİTİRDİN`;
  const ilk3 = tablo.filter(r => r.sira <= 3).sort((x, y) => x.sira - y.sira);
  el.innerHTML = s + h`<div class="kb-panel kb-toren" style="top:300px">
    <span class="kb-toren-unvan ${sira === 1 ? "" : "gumus"}">${unvan}</span>
    <div class="kb-toren-ad">${D.ben.kulup.ad}</div>
    ${benim ? ham(h`<p class="kb-acik kb-toren-alt">${benim.p} puan · ${benim.g} galibiyet · ${benim.a} gol attın</p>`) : ""}
    <div class="kb-toren-oduller">
      ${ind ? ham(h`<a class="kb-toren-odul" href="#/stadyum"><span class="kb-toren-para tesis" aria-hidden="true">Sv</span><b>Tesis ödülü</b><span>${ODUL_METIN[ind] || "%" + ind + " indirim"}</span></a>`) : ""}
      ${sira === 1 ? ham(h`<a class="kb-toren-odul soluk" href="#/muze">${ham(MINI)}<b>Şampiyonluk</b><span>Müzende</span></a>`) : ""}
    </div>
    ${ilk3.length ? ham(h`<div class="kb-kutu-koyu kb-toren-podyum">${j(ilk3, r => h`<div class="${r.kulup === ben ? "ben" : ""}"><b>${r.sira}.</b><span>${r.ad || "Kulüp"}${KB.etiket(r)}</span><span>${r.p} puan</span></div>`)}</div>`) : ""}
    <p class="kb-kucuk" style="margin:0">Ter, kartlar, kadro ve antrenman sıfırlandı; tesis seviyelerin ve müzen seninle kalır. Yeni sezonda yeni başlangıç paketi gelir.</p>
    <a class="kb-btn koyu genis" href="#/fikstur/tum">Son sıralama</a></div>`;
}

KB.ekran("toren", {
  async ciz(el, p) {
    if (p[0] === "kupa") return kupa(el, p[1]);
    return sezon(el, p[1]);
  }
});
})();
