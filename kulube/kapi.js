/* Kulübe · nötr kapı (yapım planı İlke 8; 6. adım; 4 Aralık canlı düzeltmesi).
   Sayfa adsız ve boş açılır; sekme başlığı ve ana ekran adı her zaman "Yelek".
   - Oturum yoksa: Yelek'in kendi giriş ekranı (Yelek'in görünümü ve metni; Kulübe adı ve izi yok). iPhone'da ana ekrana eklenen
     uygulama Safari'nin oturumunu görmediği için giriş bu sayfada tamamlanabilmeli: e-postaya gelen kodla (Supabase OTP,
     app.js'teki otpSend / otpVerify ile aynı) ve tarayıcıda Google ile. Ana ekran uygulamasında ve uygulama içi tarayıcılarda
     Google düğmesi yok (yönlendirme uygulamanın dışına çıkabilir); kod her yerde çalışır.
   - Oturum var ama izin listesinde değilse (ya da sunucu izin vermezse): sade "Sayfa bulunamadı".
   İzin verilirse oyunun dosyaları yüklenir. Asıl gizlilik sunucudadır (kb_* işlevleri izinsiz kişiye veri vermez);
   bu kapı yalnız izinsiz kişinin boş bir oyun kabuğu görmesini önler.
   Deneme sayfasında (tools/kulube-ekran-deneme.js) window.KB_DENEME tanımlıdır; o zaman sunucuya hiç gidilmez. */
(function () {
"use strict";
const SB_URL = "https://tnjpxwxfqbhfxsphbqhq.supabase.co";
const SB_KEY = "sb_publishable_ATJ8lPaPBzZEj-4k7Z5Ztw_YGevQCS3";
const SURUM = "3";   // yükleme başına artar (önbellek)
// oyunun dosyaları (sırayla yüklenir)
const DOSYALAR = ["ekran.css", "motor.js", "oynat.js", "mac-izle.js", "anlatim.js", "cekirdek.js",
  "ekran/kampus.js", "ekran/kur.js", "ekran/kadro.js", "ekran/mac.js", "ekran/macsonu.js", "ekran/meydan.js",
  "ekran/transfer.js", "ekran/sezon.js", "ekran/fikstur.js", "ekran/gelen.js", "ekran/yakinda.js",
  "ekran/tesis.js", "ekran/toren.js"];

// izinsiz ya da oturumsuz: sade, adsız "Sayfa bulunamadı"
function geri() {
  document.title = "Sayfa bulunamadı";
  document.getElementById("kok").innerHTML =
    '<div style="font:500 16px/1.5 system-ui,sans-serif;color:#B9D4F5;text-align:center;padding:38vh 24px 0">' +
    '<div style="font-weight:700;font-size:22px;color:#FFFFFF">Sayfa bulunamadı</div>' +
    '<div>Aradığın sayfa burada değil.</div>' +
    '<a href="../" style="display:inline-block;margin-top:16px;min-height:44px;line-height:44px;padding:0 20px;border-radius:12px;background:#17407D;color:#FFFFFF;text-decoration:none;font-weight:600">Ana sayfa</a></div>';
}
// ---------- giriş (oturum yokken): Yelek'in giriş ekranı ----------
const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const inApp = () => /Instagram|FBAN|FBAV|FB_IAB|FBIOS|musical_ly|BytedanceWebview|TikTok|Snapchat|LinkedInApp|Twitter|Line\/|; wv\)/i.test(navigator.userAgent || "");
const esc = t => String(t == null ? "" : t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const G_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.6 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6a5.1 5.1 0 0 1-2.2 3.4v2.8h3.6c2-1.9 3.2-4.7 3.2-8.3z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.4-2.7l-3.6-2.8c-1 .7-2.3 1.1-3.8 1.1-2.9 0-5.4-2-6.3-4.6H2v2.9A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.7 14c-.2-.7-.4-1.4-.4-2.1s.1-1.4.4-2.1V7H2a11 11 0 0 0 0 9.9z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2 7l3.7 2.9C6.6 7.3 9.1 5.4 12 5.4z"/></svg>';
const SVG_MAIL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7l8 6 8-6"/></svg>';
// Yelek'in yedek oturumu (app.js sessionBackup ile aynı biçim): ana ekran uygulaması kapanıp açılınca da oturum geri gelir
function yedekYaz(ses) {
  try { if (ses && ses.refresh_token) localStorage.setItem("y_auth_bk", JSON.stringify({ access_token: ses.access_token, refresh_token: ses.refresh_token, user: ses.user, at: Date.now() })); } catch (_) {}
}
async function yedekten(sb) {
  let bk = null;
  try { bk = JSON.parse(localStorage.getItem("y_auth_bk") || "null"); } catch (_) {}
  if (!bk || !bk.refresh_token) return null;
  try {
    const { data, error } = await sb.auth.setSession({ access_token: bk.access_token, refresh_token: bk.refresh_token });
    if (data && data.session) { yedekYaz(data.session); return data.session; }
    if (error && /invalid|revoked|not found|already used/i.test(error.message || "")) localStorage.removeItem("y_auth_bk");
  } catch (_) {}
  return null;
}
function giris(sb) {
  document.title = "Yelek";
  document.documentElement.classList.add("dk");
  if (!document.querySelector('link[data-yelek-css]')) {
    const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "../app.css"; l.setAttribute("data-yelek-css", "");
    document.head.appendChild(l);
  }
  const google = !isStandalone() && !inApp();
  const o = { email: "", code: "", sent: false, busy: false, msg: "" };
  const kok = document.getElementById("kok");
  const ciz = () => {
    const form = !o.sent
      ? `<form class="otpf" data-f="gonder"><label class="f" for="otpEmail">E-posta adresin<input id="otpEmail" type="email" inputmode="email" autocomplete="email" autocapitalize="off" value="${esc(o.email)}" placeholder="ornek@gmail.com"></label><button class="btn block flmail" type="submit"${o.busy ? " disabled" : ""}>${o.busy ? "Gönderiliyor…" : "Giriş kodu gönder"}</button></form>`
      : `<form class="otpf" data-f="dogrula"><div class="otph"><span class="fwi">${SVG_MAIL}</span><b>E-postana bak</b><p><b>${esc(o.email)}</b> adresine bir giriş kodu gönderdik. Gelmediyse gereksiz klasörüne bak.</p></div><input id="otpCode" class="otpc" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="8" value="${esc(o.code)}" placeholder="Kod" aria-label="Giriş kodu"><button class="btn primary block flbig" type="submit"${o.busy ? " disabled" : ""}>${o.busy ? "Kontrol ediliyor…" : "Giriş yap"}</button></form><div class="otpa"><button class="lnk" type="button" data-a="degistir">E-postayı değiştir</button><form data-f="gonder"><button class="lnk" type="submit"${o.busy ? " disabled" : ""}>Yeni kod gönder</button></form></div>`;
    kok.innerHTML = `<main class="wrap" style="padding-top:max(24px,env(safe-area-inset-top));padding-bottom:32px"><div class="sheet" role="main" style="border-radius:26px;border-bottom:1px solid var(--line2);margin:8vh auto 0;max-height:none;padding:18px 18px 22px">
      <div class="ch"><div><div class="eyebrow">Yelek</div><h2>${o.sent ? "Kodu gir" : "Giriş yap"}</h2></div></div>
      ${o.sent ? "" : `<p class="flsub">${google ? "Şifre yok. Google hesabınla ya da e-postana gelen kodla girersin." : "Şifre yok. E-postana gelen kodla girersin."}</p>`}
      <div class="lgb">${!o.sent && google ? `<button class="btn block lgg" type="button" data-a="google">${G_SVG} Google ile devam et</button><div class="orsep"><span>ya da e-postayla</span></div>` : ""}${form}</div>
      <p class="flmsg" role="status" aria-live="polite" style="margin:10px 0 0;text-align:center;font-size:.875rem;min-height:1.3em;color:var(--muted)">${esc(o.msg)}</p>
      <p class="flpriv">Yöneticin sadece adını, e-postanı ve profil fotoğrafını görür. <a href="../gizlilik.html">Gizlilik</a></p></div></main>`;
    const e = kok.querySelector("#otpEmail"), c = kok.querySelector("#otpCode");
    if (e) e.oninput = () => { o.email = e.value; };
    if (c) { c.oninput = () => { o.code = c.value; }; setTimeout(() => c.focus(), 0); }
    kok.querySelectorAll("form[data-f]").forEach(f => f.onsubmit = ev => { ev.preventDefault(); f.dataset.f === "gonder" ? gonder() : dogrula(); });
    const d = kok.querySelector('[data-a="degistir"]'); if (d) d.onclick = () => { o.sent = false; o.code = ""; o.msg = ""; ciz(); };
    const g = kok.querySelector('[data-a="google"]'); if (g) g.onclick = async () => {
      const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + location.pathname } });
      if (error) { o.msg = "Google ile giriş şu an açık değil"; ciz(); }
    };
  };
  async function gonder() {
    const em = String(o.email || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { o.msg = "Geçerli bir e-posta yaz"; ciz(); return; }
    if (o.busy) return;
    o.busy = true; o.email = em; o.msg = ""; ciz();
    try {
      const { error } = await sb.auth.signInWithOtp({ email: em, options: { shouldCreateUser: true, emailRedirectTo: location.origin + location.pathname } });
      if (error) throw error;
      o.sent = true; o.code = ""; o.msg = "Kod gönderildi";
    } catch (er) { o.msg = /rate|limit|seconds/i.test(er && er.message || "") ? "Çok sık denedin, biraz bekleyip tekrar dene" : "Kod gönderilemedi, tekrar dene"; }
    o.busy = false; ciz();
  }
  async function dogrula() {
    const code = String(o.code || "").replace(/\D/g, "");
    if (code.length < 6) { o.msg = "Kodu yaz"; ciz(); return; }
    if (o.busy) return;
    o.busy = true; o.msg = ""; ciz();
    try {
      const { data, error } = await sb.auth.verifyOtp({ email: o.email, token: code, type: "email" });
      if (error || !data.session) throw error || 0;
      yedekYaz(data.session);
      location.reload();   // oturumla baştan: izin varsa oyun, yoksa "Sayfa bulunamadı"
      return;
    } catch (er) {
      // Supabase yanlış kodda da "expired or is invalid" der: ikisini birden söyle
      o.msg = /expired|invalid/i.test(er && er.message || "") ? "Kod yanlış ya da süresi dolmuş. Tekrar dene ya da yeni kod iste." : "Kod doğrulanamadı, tekrar dene";
    }
    o.busy = false; ciz();
  }
  ciz();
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
  if (!window.supabase) return geri();
  const kodla = /[?&]code=/.test(location.search);   // Google dönüşü (PKCE)
  const sb = window.supabase.createClient(SB_URL, SB_KEY, {
    auth: { flowType: "pkce", detectSessionInUrl: kodla, persistSession: true, autoRefreshToken: true, storageKey: "y_auth" },
    global: { headers: t !== 1 ? { "x-team": String(t) } : {} }
  });
  let oturum = null;
  try { oturum = (await sb.auth.getSession()).data.session; } catch (_) {}
  if (kodla) history.replaceState(null, "", location.pathname + location.hash);
  if (!oturum) oturum = await yedekten(sb);
  if (!oturum) return giris(sb);   // oturum yok: Yelek'in giriş ekranı
  yedekYaz(oturum);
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
  document.title = "Yelek";   // ana ekrana eklenirken de ad nötr kalsın
  window.KB.basla(baglanti);
}
ac();
})();
