/* Kulübe · henüz yapılmamış binalar (14 Aralık'tan sonra: tesis, sponsor, tören, antrenman, sağlık, müze).
   Kampüste görünürler; dokununca kısa bir "yakında" paneli açılır. Bilinmeyen adres de buraya düşer. */
(function () {
"use strict";
const { h } = KB;
const AD = { stadyum: "Stadyum", antrenman: "Antrenman sahası", saglik: "Sağlık merkezi", muze: "Müze", tesis: "Tesis yükseltme", sponsor: "Sponsor hedefleri" };
KB.ekran("yakinda", {
  async ciz(el, p, ad) {
    const baslik = AD[ad] || "Bu sayfa";
    el.innerHTML = h`${KB.ham(await KB.sahne("gunduz", "40 -34 310 175", 230))}${KB.ham(KB.ust())}
      <div class="kb-panel" style="top:200px">
        <div class="kb-yakinda">
          <div class="kb-baslik">${baslik}</div>
          <p class="kb-acik">Bu bölüm yakında açılıyor.</p>
          ${ad === "stadyum" ? KB.ham('<a class="kb-btn genis" href="#/kadro">Kadro ve maç planı</a>') : ""}
          ${ad === "ayarlar" && KB.yonetici() ? KB.ham('<a class="kb-btn sari genis" href="#/sezon">Sezon · yalnız yönetici</a>') : ""}
          <a class="kb-btn koyu genis" href="#/">Kampüse dön</a>
        </div>
      </div>`;
  }
});
for (const a of Object.keys(AD)) KB.ekran(a, { ciz: (el, p) => KB.ekranAl("yakinda").ciz(el, p, a) });
})();
