/* Kulübe · Kulübünü kur (çizim: K-Kur). kb_kulup_ac(ad).
   Kulüp rengi çizimde var ama sunucu henüz yalnız ad alıyor; renk seçimi sunucu alanı gelince eklenir (Yapım'a iletildi).
   Başlangıç paketi sezon başında sunucudan gelir (kb_kulup_ac da verir). */
(function () {
"use strict";
const { h, ham } = KB;
KB.ekran("kur", {
  async ciz(el) {
    if (KB.durum.ben && KB.durum.ben.kulup) { KB.git("", true); return; }
    el.classList.add("gece");
    el.innerHTML = h`${ham(await KB.sahne("gece2", "40 -112 310 262", 330))}
      <div style="position:absolute;left:0;right:0;top:16px;text-align:center;font-weight:700;font-size:15px;letter-spacing:2px;z-index:2">KULÜBE</div>
      <form class="kb-panel" style="top:300px;gap:14px" novalidate>
        <div class="kb-baslik" style="font-size:24px">Kulübünü kur</div>
        <label class="kb-etiket">KULÜBÜN ADI<input class="kb-girdi" name="ad" type="text" maxlength="24" autocomplete="off" autocapitalize="words" enterkeyhint="done" placeholder="Ör. Poyraz FK" required></label>
        <div class="kb-kutu kb-satir" style="padding:12px 14px">
          <span class="kb-arma" aria-hidden="true" data-arma style="width:44px;height:44px;font-size:16px">?</span>
          <span style="flex:1"><span style="display:block;font-weight:700;font-size:17px" data-onizle>Kulübün</span>
          <span class="kb-kucuk" style="font-size:13px">Arma adından üretilir</span></span>
        </div>
        <p class="kb-acik" style="font-size:14px;color:var(--acik2)">Sezon başında ilk kadron gelir: <b style="color:var(--sari)">9 oyunculuk başlangıç paketi.</b></p>
        <div style="display:flex;justify-content:flex-end"><button class="kb-btn" type="submit" style="padding:0 30px;font-size:17px">Devam</button></div>
      </form>`;
    const f = el.querySelector("form"), g = f.ad;
    g.addEventListener("input", () => {
      el.querySelector("[data-onizle]").textContent = g.value.trim() || "Kulübün";
      el.querySelector("[data-arma]").textContent = KB.arma(g.value) || "?";
    });
    f.addEventListener("submit", e => {
      e.preventDefault();
      const ad = g.value.trim().replace(/\s+/g, " ");
      if (ad.length < 2) { KB.not(KB.hataMetni("ad"), "hata"); g.focus(); return; }
      const b = f.querySelector("button");
      KB.kilitle(b, async () => {
        const r = await KB.cagir("kb_kulup_ac", { p_ad: ad });
        if (!r || r.ok === false) { KB.not(KB.hataMetni(r), "hata"); return; }
        await KB.yenile();
        if (KB.nabizBaslat) KB.nabizBaslat();
        KB.git("");
      });
    });
  }
});
})();
