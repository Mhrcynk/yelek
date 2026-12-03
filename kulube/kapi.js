/* Kulübe · nötr kapı (yapım planı İlke 8; 6. adım).
   Sayfa adsız ve boş açılır. Oturum yoksa ya da sunucu izin vermezse sade "Sayfa bulunamadı" gösterilir;
   ekranda ve sekme başlığında "Kulübe" adı hiç geçmez.
   İzin verilirse oyunun dosyaları yüklenir. Asıl gizlilik sunucudadır (kb_* işlevleri izinsiz kişiye veri vermez);
   bu kapı yalnız izinsiz kişinin boş bir oyun kabuğu görmesini önler.
   Deneme sayfasında (tools/kulube-ekran-deneme.js) window.KB_DENEME tanımlıdır; o zaman sunucuya hiç gidilmez. */
(function () {
"use strict";
const SB_URL = "https://tnjpxwxfqbhfxsphbqhq.supabase.co";
const SB_KEY = "sb_publishable_ATJ8lPaPBzZEj-4k7Z5Ztw_YGevQCS3";
const SURUM = "1";
// oyunun dosyaları (sırayla yüklenir)
const DOSYALAR = ["ekran.css", "motor.js", "oynat.js", "mac-izle.js", "anlatim.js", "cekirdek.js",
  "ekran/kampus.js", "ekran/kur.js", "ekran/kadro.js", "ekran/mac.js", "ekran/macsonu.js", "ekran/meydan.js",
  "ekran/transfer.js", "ekran/sezon.js", "ekran/fikstur.js", "ekran/gelen.js", "ekran/yakinda.js"];

// izinsiz ya da oturumsuz: sade, adsız "Sayfa bulunamadı"
function geri() {
  document.title = "Sayfa bulunamadı";
  document.getElementById("kok").innerHTML =
    '<div style="font:500 16px/1.5 system-ui,sans-serif;color:#B9D4F5;text-align:center;padding:38vh 24px 0">' +
    '<div style="font-weight:700;font-size:22px;color:#FFFFFF">Sayfa bulunamadı</div>' +
    '<div>Aradığın sayfa burada değil.</div>' +
    '<a href="../" style="display:inline-block;margin-top:16px;min-height:44px;line-height:44px;padding:0 20px;border-radius:12px;background:#17407D;color:#FFFFFF;text-decoration:none;font-weight:600">Ana sayfa</a></div>';
}
function takim() {
  // Yelek'in hatırladığı takım (app.js ile aynı kural): 1 varsayılan, başka takımda x-team başlığı
  try { const s = localStorage.getItem("y_team"); return s !== null && s !== "" ? Math.max(0, +s || 0) : 1; } catch (_) { return 1; }
}
function yukle(dosya) {
  return new Promise((ok, hata) => {
    if (/\.css$/.test(dosya)) {
      const l = document.createElement("link"); l.rel = "stylesheet"; l.href = dosya + "?v=" + SURUM;
      l.onload = ok; l.onerror = hata; document.head.appendChild(l); return;
    }
    const s = document.createElement("script"); s.src = dosya + "?v=" + SURUM; s.async = false;
    s.onload = ok; s.onerror = hata; document.body.appendChild(s);
  });
}
function baglantiYok(tekrar) {
  // adsız, nötr bir yeniden deneme (Kulübe adı geçmez)
  const k = document.getElementById("kok");
  k.innerHTML = '<div style="font:600 16px/1.4 system-ui,sans-serif;color:#D6E6FB;text-align:center;padding:40vh 24px 0">' +
    'Bağlantı kurulamadı.<br><button type="button" style="margin-top:14px;min-height:44px;padding:0 22px;border:0;border-radius:12px;' +
    'background:#FFC21A;color:#3A2500;font:700 16px system-ui,sans-serif">Yeniden dene</button></div>';
  k.querySelector("button").onclick = () => { k.innerHTML = ""; tekrar(); };
}
async function ac() {
  if (window.KB_DENEME) { await baslat(null); return; }
  const t = takim();
  if (!t || !window.supabase) return geri();
  const sb = window.supabase.createClient(SB_URL, SB_KEY, {
    auth: { flowType: "pkce", detectSessionInUrl: false, persistSession: true, autoRefreshToken: true, storageKey: "y_auth" },
    global: { headers: t !== 1 ? { "x-team": String(t) } : {} }
  });
  let oturum = null;
  try { oturum = (await sb.auth.getSession()).data.session; } catch (_) {}
  if (!oturum) return geri();
  // 1) kb_kapi: test bayrağı açıkken izin listesini denetler (Yapım, kulube-test-hazirlik-plan.md §2).
  //    İşlev henüz yoksa (404) bu adım atlanır. 2) kb_ben: üyelik ve kulüp.
  let r;
  try { r = await sb.rpc("kb_kapi"); } catch (_) { return baglantiYok(ac); }
  if (r.error) {
    if (!r.status || r.status >= 500) return baglantiYok(ac);
    if (r.status !== 404) return geri();
  } else if (!r.data || r.data.ok !== true) return geri();
  try { r = await sb.rpc("kb_ben"); } catch (_) { return baglantiYok(ac); }
  if (r.error) {
    // ağ hatası yeniden denenir; sunucunun reddi (işlev yok, izin yok) "Sayfa bulunamadı"
    if (!r.status || r.status >= 500) return baglantiYok(ac);
    return geri();
  }
  if (!r.data || r.data.ok === false) return geri();
  await baslat({ sb, takim: t, oturum, ben: r.data });
}
async function baslat(baglanti) {
  try { for (const d of DOSYALAR) await yukle(d); }
  catch (_) { return baglantiYok(() => baslat(baglanti)); }
  document.title = "Kulübe";
  window.KB.basla(baglanti);
}
ac();
})();
