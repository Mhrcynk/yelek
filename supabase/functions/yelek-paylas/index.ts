// Otomatik paylaşım: yalnız bu deponun main dalındaki paylasim.yml işi çağırabilir (GitHub'ın imzalı kimliği, OIDC). Başka çağrı hiçbir şey okuyamaz, yazamaz.
// Eylemler: veri (plan ve çizim verisi) · yukle (video için tek seferlik yükleme adresi) · kap (Instagram'da taslak) · kapdurum · yayin (hikâyeyi yayınlar) · kontrol (hesap bağlı mı)
// Instagram anahtarı: gizli değer INSTAGRAM_ANAHTAR; haftada bir yenilenir, yenisi kasada durur. Anahtar cevapta ve günlükte yer almaz.
import { createRemoteJWKSet, jwtVerify } from "npm:jose@5.9.6";
const U = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, IG = "https://graph.instagram.com", TAKIM = 1, KOVA = "paylasim";
const DEPO = "Mhrcynk/yelek", IS = `${DEPO}/.github/workflows/paylasim.yml@refs/heads/main`;
const ISS = "https://token.actions.githubusercontent.com", JWKS = createRemoteJWKSet(new URL(`${ISS}/.well-known/jwks`));
const J = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
class H extends Error { kod: string; belirsiz: boolean; constructor(k: string, b = false) { super(k); this.kod = k; this.belirsiz = b; } }
const bas = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
// deno-lint-ignore no-explicit-any
const rpc = async (f: string, a: unknown): Promise<any> => { const r = await fetch(`${U}/rest/v1/rpc/${f}`, { method: "POST", headers: bas, body: JSON.stringify(a) }); if (!r.ok) throw new H(`${f} ${r.status}`); return r.json(); };
const iz = async (s: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");

async function kimlik(q: Request) {
  const t = (q.headers.get("Authorization") || "").replace(/^Bearer /, ""); if (!t) return false;
  try { const { payload: p } = await jwtVerify(t, JWKS, { issuer: ISS, audience: "yelek-paylas" });
    return p.repository === DEPO && p.ref === "refs/heads/main" && p.job_workflow_ref === IS && ["schedule", "workflow_dispatch"].includes(String(p.event_name)); } catch { return false; }
}
// Instagram isteği: hata iletisinde anahtar olmasın diye yalnız kod ve kısa ileti alınır
// deno-lint-ignore no-explicit-any
async function ig(yol: string, a: Record<string, string>, t: string, post = false): Promise<any> {
  const u = new URL(IG + yol); let r: Response;
  try {
    if (post) r = await fetch(u, { method: "POST", headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(a), signal: AbortSignal.timeout(60000) });
    else { Object.entries(a).forEach(([k, v]) => u.searchParams.set(k, v)); r = await fetch(u, { headers: { Authorization: `Bearer ${t}` }, signal: AbortSignal.timeout(30000) }); }
  } catch { throw new H("instagram cevap vermedi", true); }
  // deno-lint-ignore no-explicit-any
  let j: any = null; try { j = await r.json(); } catch { /* boş */ }
  if (!r.ok || !j || j.error) throw new H(`instagram ${j?.error?.code ?? r.status} ${String(j?.error?.message ?? "").replaceAll(t, "***").slice(0, 140)}`, r.status >= 500 || !j);
  return j;
}
// Anahtar yalnız takımın kendi hesabına aitse kullanılır (settings.ig): yanlış hesaba paylaşım çıkmaz
async function anahtar(zorla = false) {
  const env = (Deno.env.get("INSTAGRAM_ANAHTAR") || "").trim(), ei = env ? await iz(env) : "";
  if (!env) throw new H("anahtar yok");
  const k = await rpc("pv_oto_anahtar", { p_team: TAKIM, p_env_iz: ei }); if (!k) throw new H("takim");
  const t: string = k.v || env, yas = k.at ? Date.now() - Date.parse(k.at) : Infinity;
  if (k.v && !zorla && yas < 7 * 864e5) return { t, hesap: String(k.hesap || "") };
  const me = await ig("/me", { fields: "user_id,username,account_type" }, t);
  const r = await fetch(`${U}/rest/v1/settings?id=eq.${TAKIM}&select=ig`, { headers: bas }); const s = (await r.json())?.[0]?.ig || "";
  const sade = (x: string) => String(x).trim().toLowerCase().replace(/^.*instagram\.com\//, "").replace(/^@/, "").replace(/[/?#].*$/, "");
  if (!sade(s) || sade(me.username) !== sade(s)) throw new H("anahtar takımın hesabına ait değil");
  let yeni = t;
  if (!k.v || yas >= 7 * 864e5) { // yeni alınmış anahtar 24 saat dolmadan yenilenmez: o zaman eldeki saklanır, sonraki hafta yenilenir
    try { const y = await ig("/refresh_access_token", { grant_type: "ig_refresh_token", access_token: t }, t); if (y.access_token) yeni = String(y.access_token); } catch { if (k.v && yas > 45 * 864e5) console.error("anahtar yenilenemedi"); if (k.v) return { t, hesap: me.username }; }
    await rpc("pv_oto_anahtar", { p_team: TAKIM, p_env_iz: ei, p_yeni: yeni, p_hesap: me.username });
  }
  return { t: yeni, hesap: String(me.username), tur: me.account_type };
}
const sil = async (d: string[]) => { const r = await fetch(`${U}/storage/v1/object/${KOVA}`, { method: "DELETE", headers: bas, body: JSON.stringify({ prefixes: d }) }); if (!r.ok) console.error("sil", r.status); return r.ok; };
// yarım kalan işten arta kalan videolar: bir saatten eski olan silinir
async function eskiler() { try { const r = await fetch(`${U}/storage/v1/object/list/${KOVA}`, { method: "POST", headers: bas, body: JSON.stringify({ prefix: "", limit: 100 }) }); if (!r.ok) return;
  const L = ((await r.json()) as { name: string; created_at: string }[]).filter((x) => DOSYA.test(x.name) && Date.now() - Date.parse(x.created_at) > 36e5).map((x) => x.name); if (L.length) await sil(L); } catch { /* temizlik sonraya kalır */ } }
const DOSYA = /^[0-9a-f-]{36}\.mp4$/, SAYI = /^\d{5,30}$/;
Deno.serve(async (q: Request) => {
  if (q.method !== "POST") return J({ ok: false }, 405);
  if (!await kimlik(q)) return J({ ok: false }, 403);
  // deno-lint-ignore no-explicit-any
  let b: any; try { b = await q.json(); } catch { return J({ ok: false }, 400); }
  try {
    switch (b?.e) {
      case "veri": return J(await rpc("pv_oto_veri", { p_team: TAKIM, p_foto: !!b.foto, p_iz: b.iz || null }));
      case "kontrol": { const a = await anahtar(true); const l = await ig("/me/content_publishing_limit", { fields: "quota_usage" }, a.t).catch(() => null); return J({ ok: true, tur: a.tur ?? null, kullanim: l?.data?.[0]?.quota_usage ?? null }); }
      case "yukle": { await eskiler(); const d = crypto.randomUUID() + ".mp4"; const r = await fetch(`${U}/storage/v1/object/upload/sign/${KOVA}/${d}`, { method: "POST", headers: bas, body: "{}" }); if (!r.ok) throw new H("yükleme adresi " + r.status);
        const j = await r.json(); return J({ ok: true, dosya: d, adres: `${U}/storage/v1${j.url}` }); }
      case "kap": { if (!DOSYA.test(b.dosya || "")) return J({ ok: false }, 400); const a = await anahtar();
        const j = await ig("/me/media", { media_type: "STORIES", video_url: `${U}/storage/v1/object/public/${KOVA}/${b.dosya}` }, a.t, true); return J({ ok: true, kap: String(j.id) }); }
      case "kapdurum": { if (!SAYI.test(b.kap || "")) return J({ ok: false }, 400); const a = await anahtar(); const j = await ig("/" + b.kap, { fields: "status_code" }, a.t); return J({ ok: true, d: j.status_code }); }
      case "sorun": return J(await rpc("pv_oto_sorun", { p_team: TAKIM, p_anah: String(b.a || ""), p_k: String(b.k || ""), p_ts: b.ts || null, p_hata: String(b.h || "").slice(0, 200), p_ad: String(b.ad || "").slice(0, 40) || null }));
      case "sil": { if (!DOSYA.test(b.dosya || "")) return J({ ok: false }, 400); return J({ ok: await sil([b.dosya]) }); }
      case "yayin": { if (!SAYI.test(b.kap || "")) return J({ ok: false }, 400); const a = await anahtar();
        const al = await rpc("pv_oto_al", { p_team: TAKIM, p_anah: b.a, p_k: b.k, p_mid: b.mid || null, p_ts: b.ts, p_iz: b.iz }); if (!al?.ok) return J({ ok: false, error: al?.error || "al" });
        const yaz = (d: string, id: string | null, h: string | null) => rpc("pv_oto_yaz", { p_team: TAKIM, p_anah: b.a, p_durum: d, p_ig: id, p_hata: h, p_ad: String(b.ad || "").slice(0, 40) || null });
        try { const j = await ig("/me/media_publish", { creation_id: b.kap }, a.t, true); await yaz("cikti", String(j.id), null); return J({ ok: true }); }
        catch (e) { const h = e instanceof H ? e : new H("bilinmeyen", true); await yaz(h.belirsiz ? "belirsiz" : "hata", null, h.kod); return J({ ok: false, error: h.belirsiz ? "belirsiz" : "instagram", ileti: h.kod }); } }
      default: return J({ ok: false }, 400);
    }
  } catch (e) { const k = e instanceof H ? e.kod : "sunucu"; console.error(b?.e, k); return J({ ok: false, error: k }, e instanceof H ? 200 : 500); }
});
