// Yelek Ultimate · sunucuda skor (Motor 20 senkron maçlar: Lig, Kupa, Süper Kupa, Meydan çağrısı, Hazırlık)
// İstemci maç bitince {kind,k} gönderir. Fonksiyon maçın sunucu kaydını kullanıcının yetkisiyle okur (ult_cm_durum),
// aynı motorla (motor20.js, uygulamadakiyle aynı dosya) skoru hesaplar ve service_role ile ult_cm.sonuc'a yazar.
// Kayıt (ult_event / ult_ozel_yaz) skoru, kazananı ve penaltıları buradan alır; istemcinin gönderdiği skor geçersizdir.
// Motor, depodaki sabit bir commitin motor20.mjs dosyasından (motor20.js'in ES modülü kopyası) yüklenir.
// Motor değişince: sh tools/skor-surum.sh, depoya gönder, sonra bu fonksiyonu yeniden yükle.
import M from "https://cdn.jsdelivr.net/gh/Mhrcynk/yelek@9c19a7d4679748966fc9f5ceeca34b42b876bd83/motor20.mjs";
const motor = () => M;

const SB = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const SRV = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-team",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const yanit = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return yanit({ ok: false, error: "bad" }, 405);
  try {
    const g = await req.json().catch(() => null);
    // sağlık denetimi: motor indirilebiliyor mu, sunucu yazma yetkisi var mı (veri okumaz, yazmaz)
    if (g && g.dene === 1) {
      const m = motor();
      const t = { c: [0, 1, 2, 3, 4, 5, 6].map((i) => ({ pid: "p" + i, r: 70 })) };
      const s = m.skorHesap({ kind: "ch", k: "dene", a: "a", b: "b", ka: t, kb: t, gi: [], tuz: "x" }, 0);
      const w = await fetch(SB + "/rest/v1/rpc/ult_cm_sonuc_yaz", {
        method: "POST",
        headers: { apikey: SRV, Authorization: "Bearer " + SRV, "Content-Type": "application/json" },
        body: JSON.stringify({ p_team: -1, p_kind: "ch", p_k: "dene", p_s: { ga: 0, gb: 0 } }),
      });
      const o = await w.json().catch(() => null);
      return yanit({ ok: true, motor: typeof s.ga === "number", yazma: o && o.error === "erken" });
    }
    const kind = g && g.kind, k = g && g.k;
    if (!["lig", "kp", "ch", "sk", "hz"].includes(kind) || typeof k !== "string" || !k || k.length > 140) return yanit({ ok: false, error: "bad" }, 400);
    const auth = req.headers.get("authorization") || "";
    const team = req.headers.get("x-team");
    const tid = team && /^\d{1,9}$/.test(team) ? +team : 1;
    const h: Record<string, string> = { apikey: ANON, Authorization: auth, "Content-Type": "application/json" };
    if (team) h["x-team"] = String(tid);
    const r = await fetch(SB + "/rest/v1/rpc/ult_cm_durum", { method: "POST", headers: h, body: JSON.stringify({ p_kind: kind, p_k: k, p_tam: true }) });
    const D = await r.json().catch(() => null);
    if (!D || !D.ok) return yanit({ ok: false, error: (D && D.error) || "yok" });
    if (!(D.mv >= 20) || !Array.isArray(D.gi)) return yanit({ ok: false, error: "eski" });
    if (!D.r2 || !D.ka || !D.kb || !D.tuz) return yanit({ ok: false, error: "erken" });
    const s = motor().skorHesap(D, tid);
    const w = await fetch(SB + "/rest/v1/rpc/ult_cm_sonuc_yaz", {
      method: "POST",
      headers: { apikey: SRV, Authorization: "Bearer " + SRV, "Content-Type": "application/json" },
      body: JSON.stringify({ p_team: tid, p_kind: kind, p_k: k, p_s: s }),
    });
    const o = await w.json().catch(() => null);
    if (!o || !o.ok) return yanit({ ok: false, error: (o && o.error) || "yazilamadi" });
    return yanit({ ok: true, sonuc: o.sonuc });
  } catch (e) {
    return yanit({ ok: false, error: "hata", ayrinti: String(e && (e as Error).message || e).slice(0, 160) }, 500);
  }
});
