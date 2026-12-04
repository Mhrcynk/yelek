/* Kulübe · canlı maç (çizim: K-Mac, K-MacTaktik; Arayüz kararları 3, 7, 9, 11, 12; yapım planı 5. adım).
   Sunucu maçı bölüm bölüm oynatır ve yazar; telefon izler. Ne zaman okunacağı, sunucu işlevinin ne zaman dürtüleceği ve
   "buradayım" mac-izle.js'teki kurallarla (KulubeIzle.karar). Olaylar bölüm süresine yayılarak gösterilir (KulubeIzle.gosterimAni).
   - Skor tabelası, baskı şeridi (Kalemiz · Orta saha · Rakip kale), tarz ipucu (yüzde yok), Top % · Şut · Kondisyon (iki takımın ortalaması).
   - Anlatım akışı: bizim satırlar solda mavi şeritli, rakibinkiler sağda kırmızı şeritli; plan değişikliği sarı (+ alışma notu).
   - Üç sabit müdahale düğmesi (Oyuncu · Taktik · Tempo), tek havuzdan 3 hak; yedek talimatının zamanı gelince ilgili düğme parlar.
   - Maça geç giren ya da ekranı kapatıp açan o ana kadar yazılmış her şeyi alır ve saat neredeyse oradan izler.
   - Canlı Meydan: maç kabulden 5 sn sonra başlar; başlamasına 10 sn kala büyük sayaç. */
(function () {
"use strict";
const { h, ham } = KB;
const D = KB.durum;
const Z = KB.zaman;
const I = () => window.KulubeIzle;
const A = () => window.KulubeAnlatim;
const BOLUM_DK = 50;   // bir bölüm 5 oyun dakikası (onda bir dakika)

const UST = { "baski>pas": 1, "pas>kontra": 1, "kontra>baski": 1 };
const TARZ_YONELME = { baski: "baskıya", pas: "pas oyununa", kontra: "kontraya" };
const TARZ_BIZIM = { baski: "baskımıza", pas: "pas oyunumuza", kontra: "kontramıza" };
const DIZ_GRUP = [["Savunma", ["4-1-1", "3-2-1", "3-1-2"]], ["Dengeli", ["2-3-1", "2-2-2", "1-4-1"]], ["Hücum", ["2-1-3", "1-3-2", "1-2-3"]]];
const TALIMAT_DUG = { yorgunu_degistir: ["oyuncu", "Talimat: yorgunu değiştir"], geride_tempo_yuksek: ["tempo", "Talimat: tempo"], onde_tempo_dusuk: ["tempo", "Talimat: tempo"], rakibe_gore_tarz: ["taktik", "Talimat: tarz"] };

KB.ekran("mac", {
  async ciz(el, p) {
    const id = +p[0];
    const ilk = await KB.cagir("kb_mac", { p_id: id });
    if (!ilk || ilk.ok === false) {
      el.innerHTML = KB.ust() + '<div class="kb-panel" style="top:140px"><p class="kb-acik">Maç bulunamadı.</p></div>';
      return;
    }
    const tekrarMi = p[1] === "tekrar" && ilk.durum === "bitti";
    if (ilk.durum === "bitti" && !tekrarMi) { KB.git("macsonu/" + id, true); return; }
    const kl = await KB.kulupTamamla(await KB.kulupler(), [ilk.ev, ilk.dep]);
    let st;
    if (tekrarMi) {
      // tekrar: maç tohum, kilitli takımlar ve girdilerden telefonda yeniden üretilir; 10 sn'lik bölümlerle (≈ 2 dk) oynatılır
      const tk = window.KulubeOynat.tekrar(window.Kulube, ilk);
      const m = Object.assign({}, ilk, { olaylar: [], t0: new Date(Z.simdi() + 2500).toISOString(), bolum_sn: 10, durum: "tekrar", taraf: -2 });
      st = yeniDurum(m, kl);
      st.taraf = ilk.ev === D.ben.kulup.id ? 0 : ilk.dep === D.ben.kulup.id ? 1 : -1;
      st.olaylar = tk.olaylar.slice(); st.tekrar = true;
      st.uyusmaz = ilk.sonuc && tk.hash !== ilk.sonuc.hash;
    } else st = yeniDurum(ilk, kl);
    el.classList.add("gece");
    el.innerHTML = h`${ham(await KB.sahne("gece", "40 -92 310 238", 300))}
      ${ham(KB.ust())}
      <div class="kb-tabela" data-tabela></div>
      <div class="kb-gol" data-gol hidden></div>
      <div class="kb-sayac-buyuk" data-sayac hidden></div>
      <div class="kb-panel kb-mac-panel" style="top:274px">
        <div data-serit></div>
        <div data-ipucu></div>
        <div class="kb-istat" data-istat></div>
        <div class="kb-akis" data-akis role="log" aria-live="polite" aria-label="Maç anlatımı"></div>
        <div data-mudahale></div>
      </div>`;
    st.el = el;
    return baslat(st);
  }
});

function yeniDurum(m, kl) {
  const ben = D.ben.kulup.id;
  const taraf = m.taraf != null ? m.taraf : (m.ev === ben ? 0 : m.dep === ben ? 1 : -1);
  const ad = [m.ev, m.dep].map(k => k === ben ? D.ben.kulup.ad : (m.rakip && m.rakip.ad) || KB.kulupAd(kl, k));
  const st = { m, taraf, ad, kisa: ad.map(x => KB.kisaAd0(x)), olaylar: [], yazilma: [], gosterilen: 0, satirlar: [],
    son_nabiz: 0, son_durt: 0, gelGonderildi: false, golGoster: null, kartAd: new Map(), bekleyen: [], kapandi: false };
  for (const c of D.ben.kartlar || []) st.kartAd.set(c.id, KB.kisaAd(c.player_id));
  birlestir(st, m, true);
  return st;
}
function birlestir(st, m, ilk) {
  const yeni = m.olaylar || [];
  const s = Z.simdi();
  for (const o of yeni) {
    const b = Math.min(11, Math.floor(o.dk / BOLUM_DK));
    // ilk açılışta yazılmış bölümler gecikmesiz; sonra gelen bölüm gelişine göre yayılır
    if (st.yazilma[b] == null) st.yazilma[b] = ilk ? 0 : s;
    st.olaylar.push(o);
  }
  const eski = st.m;
  st.m = Object.assign({}, eski, m, { olaylar: undefined });
  if (m.rakip && m.rakip.sahada) for (const c of m.rakip.sahada) st.kartAd.set(c.id, KB.kisaAd(c.player_id));
  // iki takımın oyuncuları (sunucu, takımlar kilitlenince): kart kimliği → kısa ad
  for (const o of m.oyuncular || []) { const v = st.kartAd.get(o.id); if (!v || v === "Oyuncu") st.kartAd.set(o.id, KB.oyuncuKisa(o)); }
  if (m.olay_n != null) st.olay_n = m.olay_n;
}
function oyuncuAdi(st) { return id => st.kartAd.get(id) || ""; }
// kendi oyuncunun anlık kondisyonu (0 – 10 000; yalnız maç sürerken, yalnız kendi tarafı)
const kond = (st, id) => { const k = st.m.kendi_kondisyon; const v = k && (k[id] != null ? k[id] : k[String(id)]); return v == null ? null : +v; };
const YORGUN = 7500;   // sahadaki oyuncu bunun altına düşünce "yorgun": Oyuncu düğmesi parlar (maç içinde ≈ 25 puan düşer; kadro uyarısı %70)

function baslat(st) {
  let okumaT = null, ciziT = null, bitti = false;
  const oku = async () => {
    if (bitti || st.kapandi) return;
    const r = await KB.cagir("kb_mac", { p_id: st.m.id, p_olay_den: st.olay_n || 0 });
    if (r && r.ok !== false) { KB.zaman.ayarla(r.now); birlestir(st, r, false); }
    planla();
  };
  const planla = () => {
    clearTimeout(okumaT);
    if (st.kapandi || st.tekrar) return;
    const k = I().karar(st.m, Date.now(), { fark: Z.simdi() - Date.now(), son_nabiz: st.son_nabiz, son_durt: st.son_durt, ekranda: !document.hidden });
    if (k.nabiz) { st.son_nabiz = Z.simdi(); KB.cagir("kb_mac_burada", { p_mac: st.m.id, p_var: true }); }
    if (k.durt) { st.son_durt = Z.simdi(); KB.durt(); }
    if (st.m.durum === "bitti") { bitti = true; return; }
    okumaT = setTimeout(oku, Math.max(150, k.oku_ms == null ? 2000 : k.oku_ms));
  };
  const goruntu = () => { try { ciz(st); } catch (e) { console.error(e); } };
  const gorunurluk = () => {
    if (document.hidden) KB.cagir("kb_mac_burada", { p_mac: st.m.id, p_var: false });
    else { st.son_nabiz = 0; oku(); }
  };
  document.addEventListener("visibilitychange", gorunurluk);
  goruntu();
  planla();
  ciziT = setInterval(goruntu, 250);
  return () => {
    st.kapandi = true;
    clearTimeout(okumaT); clearInterval(ciziT);
    document.removeEventListener("visibilitychange", gorunurluk);
    if (st.taraf >= 0 && st.m.durum !== "bitti") KB.cagir("kb_mac_burada", { p_mac: st.m.id, p_var: false });
  };
}

// şu an ekranda gösterilecek olaylar ve oyun dakikası
function gorunen(st) {
  const s = Z.simdi(), m = st.m;
  const n = st.olaylar.filter(o => I().gosterimAni(m, o, st.yazilma[Math.min(11, Math.floor(o.dk / BOLUM_DK))]) <= s).length;
  // saat: son yazılmış bölümün içinde ilerler, yazılmamış bölüme geçmez
  let dk = 0;
  if ((m.durum === "bitti" || m.durum === "tekrar") && n >= st.olaylar.length && s > I().sinir(m, 12)) dk = 60;
  else if (m.bolum_sn && st.olaylar.length) {
    const bSaat = Math.max(0, Math.min(11, Math.floor((s - Date.parse(m.t0)) / (m.bolum_sn * 1000))));
    const b = Math.min(bSaat, Math.min(11, Math.floor(st.olaylar[st.olaylar.length - 1].dk / BOLUM_DK)));
    const bas = Math.max(I().sinir(m, b), st.yazilma[b] || 0);
    dk = Math.min((b + 1) * 5, b * 5 + Math.max(0, (s - bas) / (m.bolum_sn * 1000) * 5));
  }
  return { n, dk: Math.floor(dk) };
}

function ciz(st) {
  const el = st.el, m = st.m, s = Z.simdi();
  const { n, dk } = gorunen(st);
  const gos = st.olaylar.slice(0, n);
  const skor = [0, 0];
  for (const o of gos) if (o.tur === "gol" && o.taraf >= 0) skor[o.taraf]++;
  const basladi = Date.parse(m.t0) <= s && m.durum !== "bekliyor" && m.durum !== "davet";
  const bitti = (m.durum === "bitti" || (m.durum === "tekrar" && s > I().sinir(m, 12))) && n >= st.olaylar.length;

  // tabela
  const kalan = Date.parse(m.t0) - s;
  let alt;
  if (bitti) alt = ham('<span>MAÇ BİTTİ</span>');
  else if (!basladi) alt = ham(h`<span>Başlamasına ${Z.sayac(m.t0)}</span>`);
  else if (st.tekrar) alt = ham(h`<span>TEKRAR · ${dk}. dakika</span>`);
  else alt = ham(h`<span class="kb-canli-nokta" aria-hidden="true"></span>CANLI · ${dk}. dakika`);
  const tab = h`<div class="kb-tabela-skor">${st.kisa[0].toLocaleUpperCase("tr-TR")} ${skor[0]} – ${skor[1]} ${st.kisa[1].toLocaleUpperCase("tr-TR")}</div><div class="kb-tabela-alt">${alt}</div>`;
  esit(el.querySelector("[data-tabela]"), tab);

  // büyük sayaç (canlı Meydan'da kabulden sonraki 5 sn hazırlık; her maçta son 10 sn)
  const sy = el.querySelector("[data-sayac]");
  if (!basladi && kalan > 0 && kalan <= 10000) { sy.hidden = false; esit(sy, h`<span class="n">${Math.ceil(kalan / 1000)}</span><span class="e">Maç başlıyor</span>`); }
  else sy.hidden = true;

  // gol kutusu (yeni gol 4 sn)
  const sonGol = [...gos].reverse().find(o => o.tur === "gol");
  const gk = el.querySelector("[data-gol]");
  if (sonGol && (st.golGoster == null || st.golGoster.o !== sonGol)) st.golGoster = { o: sonGol, t: s };
  if (st.golGoster && s - st.golGoster.t < 4000 && !bitti) {
    const o = st.golGoster.o, bizim = st.taraf >= 0 ? o.taraf === st.taraf : o.taraf === 0;
    gk.hidden = false; gk.classList.toggle("rakip", !bizim);
    esit(gk, h`<div class="b">GOL!</div><div class="a">${oyuncuAdi(st)(o.oyuncular[0]) || st.kisa[o.taraf]} · ${Math.floor(o.dk / 10)}'</div>`);
  } else gk.hidden = true;

  // baskı şeridi
  const biz = st.taraf >= 0 ? st.taraf : 0;
  const sonB = [...gos].reverse().find(o => A().bolge(o) !== -1 || o.tur === "top_kazanma" || o.tur === "kesilen_atak");
  const bolge = sonB ? A().bolge(sonB) : -1;
  const z = bolge === -1 ? 1 : bolge === biz ? 0 : 2;
  const adlar = ["Kalemiz", "Orta saha", "Rakip kale"];
  const sritAd = st.taraf >= 0 ? adlar : [st.kisa[0] + " kalesi", "Orta saha", st.kisa[1] + " kalesi"];
  esit(el.querySelector("[data-serit]"), h`<div class="kb-serit" role="img" aria-label="Top: ${sritAd[z]}">${[0, 1, 2].map(i => ham(h`<span class="b"><span class="cubuk ${i === z ? "aktif" : ""}">${i === z && basladi && !bitti ? ham('<span class="top" aria-hidden="true"></span>') : ""}</span><span class="ad ${i === z ? "aktif" : ""}">${sritAd[i]}</span></span>`))}</div>`);

  // tarz ipucu (yalnız oyuncuya; eşitse satır yok)
  const plan = m.ozet && m.ozet.plan;
  let ip = "";
  if (plan && st.taraf >= 0 && basladi && !bitti) {
    const bz = plan[st.taraf].tarz, rk = plan[1 - st.taraf].tarz;
    if (UST[bz + ">" + rk]) ip = h`<div class="kb-ipucu iyi"><span class="e">TARZ</span><span>${KB.TARZ_KISA[bz]}, ${TARZ_YONELME[rk]} karşı avantajlı</span></div>`;
    else if (UST[rk + ">" + bz]) ip = h`<div class="kb-ipucu kotu"><span class="e">TARZ</span><span>${KB.TARZ_KISA[rk]}, ${TARZ_BIZIM[bz]} karşı tehlikeli</span></div>`;
  }
  esit(el.querySelector("[data-ipucu]"), ip);

  // istatistik: Top % · Şut · Kondisyon (iki takımın ortalaması; karar 12)
  const oz = m.ozet || {};
  const sut = [0, 0];
  for (const o of gos) if ((o.tur === "sut" || o.tur === "penalti") && o.taraf >= 0) sut[o.taraf]++;
  // tabela sırasıyla (ev solda); bizim pay mavi, rakibinki kırmızı
  const evBiz = st.taraf !== 1;
  const bar = (et, a, b, pay) => h`<div class="kb-istat-k"><div class="u"><span>${a}</span><span class="e">${et}</span><span>${b}</span></div><div class="cubuk ${evBiz ? "" : "ters"}"><span style="width:${pay}%"></span></div></div>`;
  let top = oz.sahiplik ? [Math.round(oz.sahiplik[0] / 10), 100 - Math.round(oz.sahiplik[0] / 10)] : [50, 50];
  if (st.tekrar) { const tk = [0, 0]; for (const o of gos) if (o.tur === "top_kazanma" && o.kazanan >= 0) tk[o.kazanan]++; const t2 = tk[0] + tk[1]; if (t2) top = [Math.round(tk[0] * 100 / t2), 100 - Math.round(tk[0] * 100 / t2)]; }
  const kd = oz.kondisyon ? oz.kondisyon.map(x => Math.round(x / 100)) : [100, 100];
  esit(el.querySelector("[data-istat]"), basladi ? [
    bar("Top %", top[0], top[1], top[0]),
    bar("Şut", sut[0], sut[1], sut[0] + sut[1] ? Math.round(sut[0] * 100 / (sut[0] + sut[1])) : 50),
    bar("Kondisyon", kd[0], kd[1], Math.round(kd[0] * 100 / ((kd[0] + kd[1]) || 1)))].join("") : "");

  // anlatım akışı (en yeni üstte); yalnız yeni satırlar eklenir
  if (n !== st.gosterilen) {
    const c = { biz: st.taraf, ad: st.kisa, oyuncu: (id) => oyuncuAdi(st)(id) };
    const akis = el.querySelector("[data-akis]");
    const bos = akis.querySelector(".kb-akis-bos"); if (bos && n) { bos.remove(); akis.__html = null; }
    for (let i = st.gosterilen; i < n; i++) {
      const sa = A().satir(st.olaylar[i], c);
      if (!sa) continue;
      const d = document.createElement("div");
      d.className = "kb-satir-a " + sa.tur + (sa.biz ? " biz" : " o");
      d.innerHTML = h`<span class="dk">${sa.dk}'</span><span class="m"><span class="t">${sa.metin}</span>${sa.alt ? ham(h`<span class="alt">${sa.alt}</span>`) : ""}</span>`;
      akis.insertBefore(d, akis.firstChild);
    }
    while (akis.children.length > 60) akis.lastChild.remove();
    st.gosterilen = n;
  }
  if (!basladi && !el.querySelector("[data-akis]").children.length)
    esit(el.querySelector("[data-akis]"), h`<p class="kb-acik kb-akis-bos" style="padding:6px 2px">Başlama: ${Z.goreli(m.t0)}. ${st.taraf >= 0 && m.tur !== "meydan" ? "Plan ve kadro başlangıca kadar değişebilir." : ""}</p>`);

  mudahale(st, bitti, basladi, dk);
}

// üç sabit düğme; uygun anda parlar, yer değiştirmez
function mudahale(st, bitti, basladi, dk) {
  const kok = st.el.querySelector("[data-mudahale]");
  if (bitti) {
    esit(kok, h`<div class="kb-satir" style="gap:8px"><a class="kb-btn genis" href="#/macsonu/${st.m.id}">Maç sonu</a></div>`);
    return;
  }
  if (st.tekrar) { esit(kok, st.uyusmaz ? '<p class="kb-kucuk" style="color:var(--kirmizi-a)">Tekrar sunucudaki sonuçla uyuşmuyor; durumu bildir.</p>' : '<p class="kb-kucuk">Tekrar: maç kayıttaki tohum ve hamlelerle yeniden oynatılıyor.</p>'); return; }
  if (st.taraf < 0) { esit(kok, '<p class="kb-kucuk">İzleyici olarak izliyorsun.</p>'); return; }
  if (!basladi) {
    esit(kok, st.m.tur !== "meydan" ? '<a class="kb-btn koyu genis" href="#/kadro">Maç planı ve kadro</a>' : "");
    return;
  }
  const hak = st.m.hak != null ? st.m.hak : 3;
  const p = (st.m.ozet && st.m.ozet.plan && st.m.ozet.plan[st.taraf]) || {};
  const parla = {};
  const tl = (st.m.takim && st.m.takim.plan && st.m.takim.plan.talimatlar) || [];
  for (const t of tl) {
    const [dug, neden] = TALIMAT_DUG[t.tur] || [];
    if (dug && dk >= (t.dakika || 0) - 5 && dk <= (t.dakika || 0) + 5) parla[dug] = neden;
  }
  if (!parla.oyuncu && (st.m.kendi_yedek || []).length) {
    const yor = (st.m.kendi_sahada || []).map(id => [id, kond(st, id)]).filter(x => x[1] != null && x[1] < YORGUN).sort((a, b) => a[1] - b[1])[0];
    if (yor) parla.oyuncu = `${st.kartAd.get(yor[0]) || "Bir oyuncu"} yorgun`;
  }
  const noktalar = [0, 1, 2].map(i => h`<span class="nokta ${i < hak ? "dolu" : ""}" aria-hidden="true"></span>`).join("");
  const dug = (ad, baslik, alt) => h`<button type="button" class="kb-mud ${parla[ad] ? "parla" : ""}" data-mud="${ad}" ${hak <= 0 ? "disabled" : ""}>
    <span class="b">${baslik}</span><span class="a ${parla[ad] ? "sari" : ""}">${parla[ad] || alt}</span></button>`;
  const bek = st.bekleyen.length ? h`<div class="kb-kucuk" style="margin-top:6px">Sıradaki bölümde uygulanacak: ${st.bekleyen.join(" · ")}</div>` : "";
  const html = h`<div class="kb-satir" style="justify-content:space-between;margin-bottom:6px"><div class="kb-bolum">Müdahale</div>
      <span class="kb-hak">${ham(noktalar)}${hak} hak</span></div>
    <div class="kb-satir" style="gap:8px">${ham(dug("oyuncu", "Oyuncu", "Değişiklik"))}${ham(dug("taktik", "Taktik", (p.dizilis || "") + " · " + (KB.TARZ_KISA[p.tarz] || "")))}${ham(dug("tempo", "Tempo", KB.TEMPO[p.tempo] || ""))}</div>${ham(bek)}`;
  if (esit(kok, html)) kok.querySelectorAll("[data-mud]").forEach(b => b.onclick = () => ({ oyuncu: oyuncuPanel, taktik: taktikPanel, tempo: tempoPanel })[b.dataset.mud](st));
}

async function hamle(st, hamleler, etiket, lv) {
  for (const hm of hamleler) {
    const r = await KB.cagir("kb_mac_hamle", { p_mac: st.m.id, p_hamle: hm, p_istek: KB.istek() });
    if (!r || r.ok === false) { KB.not(KB.hataMetni(r), "hata"); break; }
    st.m.hak = r.hak;
  }
  st.bekleyen.push(etiket);
  setTimeout(() => { st.bekleyen = st.bekleyen.filter(x => x !== etiket); }, (st.m.bolum_sn || 25) * 1000 + 3000);
  lv.kapat();
}
function oyuncuPanel(st) {
  const sa = st.m.kendi_sahada || [], yd = st.m.kendi_yedek || [];
  const kart = id => (D.ben.kartlar || []).find(c => c.id === id) || { id, mevki: "", reyting: 0, kademe: 0 };
  let cikan = null;
  const satir = (id, ad) => { const c = kart(id); return h`<button type="button" class="kb-secenek" data-${ad}="${id}"><span class="kb-yuz" style="background:${KB.KADEME_RENK[c.kademe || 0]}">${KB.reyting(c.reyting)}</span><span><span style="display:block;font-weight:600">${st.kartAd.get(id) || "Oyuncu"}</span><span class="kb-kucuk">${KB.MEVKI_UZUN[c.mevki] || ""}${kond(st, id) != null ? ham(h` · <span style="color:${kond(st, id) < YORGUN ? "var(--kirmizi-a)" : "inherit"}">kondisyon %${Math.round(kond(st, id) / 100)}</span>`) : ""}</span></span></button>`; };
  const lv = KB.levha({ baslik: "Oyuncu değişikliği",
    govde: yd.length ? '<div class="kb-grup-bas">Çıkacak oyuncu</div>' + sa.map(id => satir(id, "c")).join("") + '<div class="kb-grup-bas" data-g hidden>Girecek oyuncu</div><div data-girenler hidden>' + yd.map(id => satir(id, "g")).join("") + "</div>"
      : '<p class="kb-acik">Yedek kulübende oyuncu yok.</p>',
    alt: '<button type="button" class="kb-btn genis" data-uygula disabled>Uygula · 1 hak</button>' });
  let giren = null;
  const tazele = () => {
    lv.el.querySelectorAll("[data-c]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.c === cikan));
    lv.el.querySelectorAll("[data-g]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.g === giren));
    lv.el.querySelector("[data-girenler]") && (lv.el.querySelector("[data-girenler]").hidden = cikan == null);
    const g = lv.el.querySelector(".kb-grup-bas[data-g]"); if (g) g.hidden = cikan == null;
    lv.el.querySelector("[data-uygula]").disabled = !(cikan && giren);
  };
  lv.el.querySelectorAll("[data-c]").forEach(b => b.onclick = () => { cikan = +b.dataset.c; tazele(); });
  lv.el.querySelectorAll("button[data-g]").forEach(b => b.onclick = () => { giren = +b.dataset.g; tazele(); });
  const u = lv.el.querySelector("[data-uygula]");
  u.onclick = () => KB.kilitle(u, () => hamle(st, [{ tur: "degisiklik", cikan, giren }], `${st.kartAd.get(giren)} girer`, lv));
}
function taktikPanel(st) {
  const p = (st.m.ozet && st.m.ozet.plan && st.m.ozet.plan[st.taraf]) || {};
  const rk = (st.m.ozet && st.m.ozet.plan && st.m.ozet.plan[1 - st.taraf]) || {};
  let diz = p.dizilis, tarz = p.tarz;
  const govde = () => h`
    ${rk.tarz ? ham(h`<div class="kb-satir-a o rakip-plan"><span class="dk"></span><span class="m"><span class="t">${st.kisa[1 - st.taraf]}: ${rk.dizilis} · ${KB.TARZ[rk.tarz]}</span></span></div>`) : ""}
    <div class="kb-grup-bas">DİZİLİŞ</div>
    ${DIZ_GRUP.map(([g, ds]) => ham(h`<div class="kb-satir" style="gap:6px"><span class="kb-kucuk" style="width:62px">${g}</span>${ds.map(d => ham(h`<button type="button" class="kb-secenek kb-mini" data-d="${d}" aria-pressed="${d === diz}">${d}${d === p.dizilis ? ham('<span class="simdi">şimdiki</span>') : ""}</button>`))}</div>`))}
    <div class="kb-grup-bas">OYUN TARZI</div>
    <div class="kb-satir" style="gap:6px">${Object.keys(KB.TARZ).map(x => ham(h`<button type="button" class="kb-secenek kb-mini" data-t="${x}" aria-pressed="${x === tarz}">${KB.TARZ[x]}${x === p.tarz ? ham('<span class="simdi">şimdiki</span>') : ""}</button>`))}</div>
    ${tarz && rk.tarz && UST[tarz + ">" + rk.tarz] ? ham(h`<div class="kb-ipucu iyi"><span class="e">TARZ</span><span>${KB.TARZ_KISA[tarz]}, ${TARZ_YONELME[rk.tarz]} karşı avantajlı</span></div>`) : ""}
    ${tarz && rk.tarz && UST[rk.tarz + ">" + tarz] ? ham(h`<div class="kb-ipucu kotu"><span class="e">TARZ</span><span>${KB.TARZ_KISA[rk.tarz]}, ${TARZ_BIZIM[tarz]} karşı tehlikeli</span></div>`) : ""}
    <p class="kb-acik" style="color:var(--sari)">Değişince takım 10 dk biraz zayıf oynar. Tempo ve oyuncu değişikliğinde bu olmaz.</p>`;
  const lv = KB.levha({ baslik: "Taktik", govde: govde(), alt: '<div class="kb-satir" style="gap:10px"><button type="button" class="kb-btn" style="flex:1" data-uygula>Uygula</button><button type="button" class="kb-btn koyu" data-kapat>Vazgeç</button></div>' });
  const u = lv.el.querySelector("[data-uygula]");
  const bagla = () => {
    const n = (diz !== p.dizilis) + (tarz !== p.tarz);
    const hak = st.m.hak != null ? st.m.hak : 3;
    u.textContent = n ? `Uygula · ${n} hak` : "Uygula";
    u.disabled = !n || n > hak;
    lv.el.querySelectorAll("[data-d]").forEach(b => b.onclick = () => { diz = b.dataset.d; lv.el.querySelector(".kb-levha-govde").innerHTML = govde(); bagla(); });
    lv.el.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { tarz = b.dataset.t; lv.el.querySelector(".kb-levha-govde").innerHTML = govde(); bagla(); });
  };
  bagla();
  u.onclick = () => KB.kilitle(u, () => {
    const hm = [], et = [];
    if (diz !== p.dizilis) { hm.push({ tur: "ayar", ayar: "dizilis", deger: diz }); et.push(diz); }
    if (tarz !== p.tarz) { hm.push({ tur: "ayar", ayar: "tarz", deger: tarz }); et.push(KB.TARZ[tarz]); }
    return hamle(st, hm, et.join(", "), lv);
  });
}
function tempoPanel(st) {
  const p = (st.m.ozet && st.m.ozet.plan && st.m.ozet.plan[st.taraf]) || {};
  let sec = p.tempo;
  const lv = KB.levha({ baslik: "Tempo",
    govde: Object.keys(KB.TEMPO).map(x => h`<button type="button" class="kb-secenek" data-t="${x}" aria-pressed="${x === sec}">${KB.TEMPO[x]}${x === p.tempo ? ham('<span class="sag">şimdiki</span>') : x === "yuksek" ? ham('<span class="sag">daha çok yorar</span>') : ""}</button>`).join(""),
    alt: '<button type="button" class="kb-btn genis" data-uygula disabled>Uygula · 1 hak</button>' });
  const u = lv.el.querySelector("[data-uygula]");
  lv.el.querySelectorAll("[data-t]").forEach(b => b.onclick = () => {
    sec = b.dataset.t;
    lv.el.querySelectorAll("[data-t]").forEach(x => x.setAttribute("aria-pressed", x.dataset.t === sec));
    u.disabled = sec === p.tempo;
  });
  u.onclick = () => KB.kilitle(u, () => hamle(st, [{ tur: "ayar", ayar: "tempo", deger: sec }], "Tempo " + KB.TEMPO[sec].toLocaleLowerCase("tr-TR"), lv));
}
// içerik aynıysa dokunma (her 250 ms çizimde gereksiz yeniden kurulum ve zıplama olmasın); değiştiyse true
function esit(el, html) {
  if (!el) return false;
  if (el.__html === html) return false;
  el.__html = html; el.innerHTML = html;
  return true;
}
})();
