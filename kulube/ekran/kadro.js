/* Kulübe · Kadro ve maç planı (çizim: K-Kadro; Arayüz kararları 11, 13).
   - Saha: oyuncular motorun kendi yerleşim kuralıyla (Kulube.yerlesim) dizilir; mevki dışı oynayan işaretlenir.
     Oyuncuya dokununca yerine girecek kartlar listelenir; yedek kulübesi sağdaki şeritten.
   - Plan: Diziliş · Oyun tarzı · Tempo (motorla aynı adlar).
   - Rakibin son maçı: plan + ilk 7 (mevki ve kademe rengi; reyting ve takım gücü yok). Meydan maçları sayılmaz.
   - Yedek talimatı: en çok 2; dakikayı sunucu belirler.
   - Her değişiklik hemen kaydedilir (kb_kadro). Maç başlayınca kadro kilitlenir. */
(function () {
"use strict";
const { h, ham } = KB;
const D = KB.durum;
const K = () => window.Kulube;

const SATIR_Y = { K: 236, D: 172, O: 102, F: 26 };
const SUTUN_X = { 1: [165], 2: [104, 226], 3: [58, 165, 272], 4: [41, 124, 206, 289] };
const DIZ_GRUP = [["Savunma", ["4-1-1", "3-2-1", "3-1-2"]], ["Dengeli", ["2-3-1", "2-2-2", "1-4-1"]], ["Hücum", ["2-1-3", "1-3-2", "1-2-3"]]];
const TALIMAT = {
  yorgunu_degistir: d => `${d}. dakikadan sonra en yorgun oyuncuyu değiştir`,
  geride_tempo_yuksek: d => `${d}. dakikada gerideysek tempoyu yükselt`,
  onde_tempo_dusuk: d => `${d}. dakikada öndeysek tempoyu düşür`,
  rakibe_gore_tarz: () => "Devre arasında rakibin tarzına göre tarzımı ayarla"
};
// dakika sunucudan gelir; plan henüz kaydedilmemişse liste için motorun bilinen dakikaları
const VARSAYILAN_DK = { yorgunu_degistir: 40, geride_tempo_yuksek: 50, onde_tempo_dusuk: 50, rakibe_gore_tarz: 30 };
const kondRenk = k => k >= 7500 ? "#23C16B" : k >= 5000 ? "#FFB01A" : "#FF5A3C";

KB.ekran("kadro", {
  async ciz(el) {
    await KB.yenile("ben");
    const [mac, kl] = await Promise.all([KB.siradakiMac(), KB.kulupler()]);
    if (mac) await KB.kulupTamamla(kl, [mac.ev, mac.dep]);
    const k = D.ben.kulup;
    const rakipId = mac ? (mac.ev === k.id ? mac.dep : mac.ev) : null;
    const rakip = rakipId ? await KB.cagir("kb_kulup", { p_id: rakipId }) : null;
    const st = {
      kadro: JSON.parse(JSON.stringify(D.ben.kadro || { sahada: [], yedek: [], plan: {} })),
      kartlar: D.ben.kartlar || [], kilit: !!(mac && mac.durum === "oynuyor"), mac, rakip: rakip && rakip.ok !== false ? rakip.kulup : null,
      rakipAd: rakipId ? KB.kulupAd(kl, rakipId) : null
    };
    st.kadro.plan = Object.assign({ dizilis: "2-2-2", tarz: "pas", tempo: "normal", talimatlar: [] }, st.kadro.plan || {});
    el.innerHTML = h`${ham(KB.ust())}<div data-saha></div><div class="kb-panel kb-kadro-panel" style="top:384px" data-panel></div>`;
    ciz(el, st);
  }
});

function kartlarById(st) { return new Map(st.kartlar.map(c => [c.id, c])); }
function kondisyon(id) { const v = (D.ben.kulup.kondisyon || {})[id]; return v == null ? 10000 : v; }
function motorTakim(st) {
  const by = kartlarById(st);
  const ant = D.ben.kulup.antrenman;
  const kart = id => { const c = by.get(id); return c ? KB.antrenmanli(c, ant) : null; };
  return K().takimTemiz({
    ad: D.ben.kulup.ad, sahada: st.kadro.sahada.map(kart).filter(Boolean), yedek: st.kadro.yedek.map(kart).filter(Boolean),
    plan: st.kadro.plan, kondisyon: D.ben.kulup.kondisyon || {}
  });
}
KB.antrenmanli = (c, a) => window.KulubeOynat ? window.KulubeOynat.antrenmanli(c, a) : c;

function ciz(el, st) {
  const t = motorTakim(st);
  const hat = K().yerlesim(t);
  const gucu = Math.round(K().takimGucu(t) / 100);
  const sa = st.kadro.sahada;
  const kondOrt = sa.length ? Math.round(sa.reduce((a, id) => a + kondisyon(id), 0) / sa.length / 100) : 0;
  const eksik = sa.length < 7 || !hat.K.some(y => y.kart);

  // saha
  const jeton = [];
  let gec = 0;
  for (const m of "KDOF") {
    const xs = SUTUN_X[hat[m].length] || SUTUN_X[4];
    hat[m].forEach((y, i) => {
      const x = xs[i] - 32, yy = SATIR_Y[m] + (m === "D" && hat[m].length === 3 && i === 1 ? 8 : 0);
      if (!y.kart) {
        jeton.push(h`<button type="button" class="kb-jeton bos" data-yer="${m}" style="left:${x}px;top:${yy}px;animation-delay:${gec}s" aria-label="Boş yer, oyuncu seç"><span class="yuz">+</span><span class="ad">Boş</span></button>`);
      } else {
        const c = y.kart, kd = kondisyon(c.id);
        jeton.push(h`<button type="button" class="kb-jeton ${y.ceza ? "disi" : ""}" data-kart="${c.id}" style="left:${x}px;top:${yy}px;animation-delay:${gec}s"
          aria-label="${KB.ad(KB.kartAl(st, c.id).player_id)}, ${KB.MEVKI_UZUN[c.mevki]}, kondisyon yüzde ${Math.round(kd / 100)}${y.ceza ? ", mevkisi dışında" : ""}">
          <span class="yuz" style="background:${KB.KADEME_RENK[c.kademe || 0]};border-color:${kondRenk(kd)}">${KB.reyting(c.reyting)}</span>
          <span class="ad">${KB.kisaAd(KB.kartAl(st, c.id).player_id)}</span></button>`);
      }
      gec += 0.2;
    });
  }
  const yedekKartlar = st.kadro.yedek.map(id => KB.kartAl(st, id)).filter(Boolean);
  el.querySelector("[data-saha]").innerHTML = h`
    <div class="kb-saha-cerceve">
      <div class="kb-saha">
        <span class="cz" style="left:8px;right:8px;top:8px;bottom:8px"></span><span class="cz" style="left:8px;right:8px;top:148px;border-width:2.5px 0 0 0"></span>
        <span class="cz" style="left:135px;top:118px;width:60px;height:60px;border-radius:50%"></span>
        <span class="cz" style="left:95px;top:8px;width:140px;height:44px;border-top:0"></span><span class="cz" style="left:95px;bottom:8px;width:140px;height:44px;border-bottom:0"></span>
        ${ham(jeton.join(""))}
      </div>
      <button type="button" class="kb-kulube" data-yedek aria-label="Yedek kulübesi, ${yedekKartlar.length} oyuncu">
        ${yedekKartlar.slice(0, 4).map(c => ham(h`<span style="background:${KB.KADEME_RENK[c.kademe || 0]}"></span>`))}
      </button>
      <button type="button" class="kb-bina kb-kulube-ad" data-yedek><span>Yedek kulübesi</span></button>
    </div>`;

  // panel
  const p = st.kadro.plan;
  const r = st.rakip;
  const rakipPlan = r && r.son_plan && r.son_ilk7 && r.son_ilk7.length;
  const tl = p.talimatlar || [];
  const zayif = sa.map(id => ({ id, k: kondisyon(id) })).sort((a, b) => a.k - b.k)[0];
  let uyari = "";
  if (!st.kilit && zayif && zayif.k < 7000) {
    const c = KB.kartAl(st, zayif.id), aday = enIyiYedek(st, c);
    if (aday) uyari = h`<div class="kb-kutu kb-satir" style="padding:9px 14px"><span style="flex:1;font-size:14px;line-height:1.3"><b style="color:var(--kirmizi-a)">${KB.kisaAd(c.player_id)} %${Math.round(zayif.k / 100)} kondisyonda.</b> Yerine ${KB.kisaAd(aday.player_id)} girsin mi?</span>
      <button type="button" class="kb-btn" data-degistir="${c.id}" data-giren="${aday.id}">Değiştir</button></div>`;
  }
  const pnl = el.querySelector("[data-panel]");
  pnl.innerHTML = h`
    <div class="kb-baslik-satir"><span class="kb-baslik">Maç planı</span><span class="kb-kucuk" style="font-size:13px" data-durum>Güç ${gucu} · Kondisyon %${kondOrt}</span></div>
    ${st.kilit ? ham('<div class="kb-kutu-koyu" style="font-size:14px">Maç sürüyor; kadro maç bitince değişir. Değişiklikler maç ekranından.</div>') : ""}
    ${eksik && !st.kilit ? ham('<div class="kb-kutu-koyu" style="font-size:14px;border-color:#FFB01A">Kadro eksik. Maça kadar tamamlanmazsa sistem en iyi kadroyu kurar.</div>') : ""}
    ${!st.kilit && "KDOF".split("").some(m => hat[m].some(y => y.kart && y.ceza)) ? ham('<div class="kb-kucuk" style="font-size:13px"><span style="background:#8A2A1A;color:#fff;border-radius:6px;padding:0 6px">Kırmızı</span> adlı oyuncu mevkisi dışında oynuyor; biraz zayıf oynar.</div>') : ""}
    <div class="kb-satir" style="gap:8px">
      ${ham(planDug("dizilis", "Diziliş", p.dizilis))}${ham(planDug("tarz", "Oyun tarzı", KB.TARZ[p.tarz]))}${ham(planDug("tempo", "Tempo", KB.TEMPO[p.tempo]))}
    </div>
    <div class="kb-kutu-koyu">
      ${st.rakipAd && st.mac ? ham(h`<span class="kb-kucuk" style="display:block;margin-bottom:2px">Sıradaki maç: ${st.rakipAd} · ${KB.zaman.goreli(st.mac.zaman)}</span>`) : ""}
      ${!st.mac ? ham('<span style="display:block;font-size:15px;font-weight:600">Sıradaki resmî maç yok.</span>')
        : rakipPlan ? ham(h`<span style="display:block;font-size:15px;font-weight:600">Rakibin son maçı: <span style="color:var(--sari)">${r.son_plan.dizilis} · ${KB.TARZ[r.son_plan.tarz] || r.son_plan.tarz}</span></span>
          <div class="kb-satir" style="gap:4px;margin:7px 0 5px">${r.son_ilk7.map(c => ham(KB.minikart(c)))}</div>
          <span class="kb-kucuk" style="display:block">İlk 7 ve plan son maçtan. Rakip değiştirebilir.</span>`)
        : ham('<span style="display:block;font-size:15px;font-weight:600">Rakibin henüz maçı yok.</span>')}
    </div>
    <div>
      <div class="kb-satir" style="justify-content:space-between"><div class="kb-bolum">Yedek talimatı · maça gelemezsen</div><span class="kb-kucuk">${tl.length} / 2</span></div>
      <div style="display:flex;flex-direction:column;gap:6px;margin-top:6px">
        ${[0, 1].map(i => ham(h`<button type="button" class="kb-talimat" data-talimat="${i}" ${st.kilit ? "disabled" : ""}>
          <span class="nokta" aria-hidden="true" style="background:${tl[i] ? "var(--sari)" : "var(--cizgi)"}"></span>
          <span style="flex:1">${tl[i] ? TALIMAT[tl[i].tur](tl[i].dakika || VARSAYILAN_DK[tl[i].tur]) : "Talimat ekle"}</span><span class="ok" aria-hidden="true">›</span></button>`))}
      </div>
    </div>
    ${ham(uyari)}`;

  // olaylar
  el.querySelectorAll("[data-kart],[data-yer]").forEach(b => b.onclick = () => !st.kilit && oyuncuSec(el, st, b.dataset.kart ? +b.dataset.kart : null, b.dataset.yer));
  el.querySelectorAll("[data-yedek]").forEach(b => b.onclick = () => yedekSayfasi(el, st));
  pnl.querySelectorAll("[data-plan]").forEach(b => b.onclick = () => !st.kilit && planSec(el, st, b.dataset.plan));
  pnl.querySelectorAll("[data-talimat]").forEach(b => b.onclick = () => talimatSec(el, st, +b.dataset.talimat));
  const dg = pnl.querySelector("[data-degistir]");
  if (dg) dg.onclick = () => degistir(el, st, +dg.dataset.degistir, +dg.dataset.giren);
}
function planDug(ad, etiket, deger) {
  return h`<button type="button" class="kb-plan-dug" data-plan="${ad}"><span class="e">${etiket}</span><span class="d">${deger}</span></button>`;
}
KB.kartAl = (st, id) => st.kartlar.find(c => c.id === id) || null;
function enIyiYedek(st, cikan) {
  const ad = st.kadro.yedek.map(id => KB.kartAl(st, id)).filter(c => c && kondisyon(c.id) >= 7000);
  ad.sort((a, b) => (b.mevki === cikan.mevki) - (a.mevki === cikan.mevki) || b.reyting - a.reyting);
  return ad[0] || null;
}

// oyuncuya dokununca: yerine girebilecek kartlar (yedek ve kadro dışı), aynı mevki önce
function oyuncuSec(el, st, id, yerMevki) {
  const c = id ? KB.kartAl(st, id) : null;
  const mevki = c ? c.mevki : yerMevki;
  const sahada = new Set(st.kadro.sahada), yedek = new Set(st.kadro.yedek);
  const adaylar = st.kartlar.filter(x => !sahada.has(x.id))
    .sort((a, b) => (b.mevki === mevki) - (a.mevki === mevki) || (yedek.has(b.id) - yedek.has(a.id)) || b.reyting - a.reyting);
  const satir = x => h`<button type="button" class="kb-secenek" data-sec="${x.id}">
      <span class="kb-yuz" style="background:${KB.KADEME_RENK[x.kademe || 0]};border-color:${kondRenk(kondisyon(x.id))}">${KB.reyting(x.reyting)}</span>
      <span><span style="display:block;font-weight:600">${KB.ad(x.player_id)}</span><span class="kb-kucuk">${KB.MEVKI_UZUN[x.mevki]}${yedek.has(x.id) ? " · yedekte" : ""}</span></span>
      <span class="sag">%${Math.round(kondisyon(x.id) / 100)}</span></button>`;
  const lv = KB.levha({
    baslik: c ? KB.kisaAd(c.player_id) + " yerine" : KB.MEVKI_UZUN[mevki] + " seç",
    govde: (adaylar.length ? adaylar.map(satir).join("") : '<p class="kb-acik">Başka kartın yok.</p>') +
      (c ? h`<button type="button" class="kb-btn koyu genis" data-cikar style="margin-top:6px">${KB.kisaAd(c.player_id)} yedeğe geçsin</button>` : "")
  });
  lv.el.querySelectorAll("[data-sec]").forEach(b => b.onclick = () => {
    const gir = +b.dataset.sec;
    const k = st.kadro;
    k.yedek = k.yedek.filter(x => x !== gir);
    if (c) {
      k.sahada = k.sahada.map(x => x === c.id ? gir : x);
      if (yedek.has(gir) && k.yedek.length < 4) k.yedek.push(c.id);
    } else if (k.sahada.length < 7) k.sahada.push(gir);
    lv.kapat(); kaydet(el, st);
  });
  const cx = lv.el.querySelector("[data-cikar]");
  if (cx) cx.onclick = () => {
    const k = st.kadro;
    k.sahada = k.sahada.filter(x => x !== c.id);
    if (k.yedek.length < 4) k.yedek.push(c.id);
    lv.kapat(); kaydet(el, st);
  };
}
function yedekSayfasi(el, st) {
  const sahada = new Set(st.kadro.sahada), yedek = new Set(st.kadro.yedek);
  const liste = st.kartlar.filter(x => !sahada.has(x.id)).sort((a, b) => (yedek.has(b.id) - yedek.has(a.id)) || "KDOF".indexOf(a.mevki) - "KDOF".indexOf(b.mevki) || b.reyting - a.reyting);
  const lv = KB.levha({
    baslik: `Yedek kulübesi · ${st.kadro.yedek.length} / 4`,
    govde: '<p class="kb-acik">Dokununca yedeğe alınır ya da yedekten çıkar. Maçta en çok 4 yedek.</p>' + (liste.length ? liste.map(x => h`<button type="button" class="kb-secenek" data-yd="${x.id}" aria-pressed="${yedek.has(x.id)}" ${st.kilit ? "disabled" : ""}>
      <span class="kb-yuz" style="background:${KB.KADEME_RENK[x.kademe || 0]};border-color:${kondRenk(kondisyon(x.id))}">${KB.reyting(x.reyting)}</span>
      <span><span style="display:block;font-weight:600">${KB.ad(x.player_id)}</span><span class="kb-kucuk">${KB.MEVKI_UZUN[x.mevki]}</span></span>
      <span class="sag">${yedek.has(x.id) ? "Yedekte" : "Ekle"}</span></button>`).join("") : '<p class="kb-acik">Sahada olmayan kartın yok.</p>')
  });
  lv.el.querySelectorAll("[data-yd]").forEach(b => b.onclick = () => {
    const id = +b.dataset.yd, k = st.kadro;
    if (k.yedek.includes(id)) k.yedek = k.yedek.filter(x => x !== id);
    else if (k.yedek.length < 4) k.yedek.push(id);
    else { KB.not("Yedekte en çok 4 oyuncu olur.", "hata"); return; }
    b.setAttribute("aria-pressed", k.yedek.includes(id)); b.querySelector(".sag").textContent = k.yedek.includes(id) ? "Yedekte" : "Ekle";
    lv.el.querySelector(".kb-baslik").textContent = `Yedek kulübesi · ${k.yedek.length} / 4`;
    kaydet(el, st);
  });
}
function planSec(el, st, ad) {
  const p = st.kadro.plan;
  let govde;
  if (ad === "dizilis") govde = DIZ_GRUP.map(([g, ds]) => h`<div class="kb-grup-bas">${g}</div><div class="kb-izgara3">${ds.map(d => ham(h`<button type="button" class="kb-secenek" data-d="${d}" aria-pressed="${p.dizilis === d}">${d}</button>`))}</div>`).join("");
  else if (ad === "tarz") govde = Object.keys(KB.TARZ).map(x => h`<button type="button" class="kb-secenek" data-d="${x}" aria-pressed="${p.tarz === x}">${KB.TARZ[x]}</button>`).join("");
  else govde = Object.keys(KB.TEMPO).map(x => h`<button type="button" class="kb-secenek" data-d="${x}" aria-pressed="${p.tempo === x}">${KB.TEMPO[x]}${x === "yuksek" ? ham('<span class="sag">daha çok yorar</span>') : x === "dusuk" ? ham('<span class="sag">daha az yorar</span>') : ""}</button>`).join("");
  const lv = KB.levha({ baslik: { dizilis: "Diziliş", tarz: "Oyun tarzı", tempo: "Tempo" }[ad], govde });
  lv.el.querySelectorAll("[data-d]").forEach(b => b.onclick = () => { p[ad] = b.dataset.d; lv.kapat(); kaydet(el, st); });
}
function talimatSec(el, st, i) {
  const tl = st.kadro.plan.talimatlar = st.kadro.plan.talimatlar || [];
  const diger = tl[1 - i] && tl[1 - i].tur;
  const govde = Object.keys(TALIMAT).filter(t => t !== diger).map(t => h`<button type="button" class="kb-secenek" data-t="${t}" aria-pressed="${!!(tl[i] && tl[i].tur === t)}">${TALIMAT[t](VARSAYILAN_DK[t])}</button>`).join("") +
    (tl[i] ? '<button type="button" class="kb-btn koyu genis" data-t="" style="margin-top:6px">Talimatı kaldır</button>' : "");
  const lv = KB.levha({ baslik: "Yedek talimatı", govde: '<p class="kb-acik">Maça gelemezsen takım bu talimatla oynar. Her talimat bir kez uygulanır.</p>' + govde });
  lv.el.querySelectorAll("[data-t]").forEach(b => b.onclick = () => {
    const t = b.dataset.t;
    if (t) tl[i] = { tur: t, dakika: VARSAYILAN_DK[t] }; else tl.splice(i, 1);
    st.kadro.plan.talimatlar = tl.filter(Boolean);
    lv.kapat(); kaydet(el, st);
  });
}
function degistir(el, st, cikan, giren) {
  const k = st.kadro;
  k.sahada = k.sahada.map(x => x === cikan ? giren : x);
  k.yedek = k.yedek.map(x => x === giren ? cikan : x);
  kaydet(el, st);
}
// kaydet: ekran hemen güncellenir; sunucu reddederse eski hale döner
let SIRA = 0;
async function kaydet(el, st) {
  const onceki = JSON.parse(JSON.stringify(D.ben.kadro));
  ciz(el, st);
  const n = ++SIRA;
  const r = await KB.cagir("kb_kadro", { p_sahada: st.kadro.sahada, p_yedek: st.kadro.yedek, p_plan: st.kadro.plan });
  if (n !== SIRA) return;
  const dur = el.querySelector("[data-durum]");
  if (!r || r.ok === false) {
    KB.not(KB.hataMetni(r), "hata");
    st.kadro = onceki; ciz(el, st);
    return;
  }
  D.ben.kadro = JSON.parse(JSON.stringify(st.kadro));
  if (r.plan) { st.kadro.plan = r.plan; D.ben.kadro.plan = r.plan; }
  if (dur) { const eski = dur.textContent; dur.textContent = "Kaydedildi ✓"; setTimeout(() => { if (dur.isConnected) dur.textContent = eski; }, 1500); }
}
})();
