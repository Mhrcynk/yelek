// Çarşamba kadrosu: private.kadro_kur'un verdiği tek kullanımlık anahtarla çalışır. Anahtarsız çağrı hiçbir şey okuyamaz ve yazamaz.
// hesap.js, app.js'teki denge hesabının kendisidir (tools/kadro-hesap.js üretir).
import { kadroHesapla } from "./hesap.js";
const U = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const rpc = async (fn: string, a: unknown) => {
  const r = await fetch(`${U}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" }, body: JSON.stringify(a) });
  if (!r.ok) throw new Error(fn + " " + r.status);
  return r.json();
};
const J = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
const UU = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
Deno.serve(async (q: Request) => {
  if (q.method !== "POST") return J({ ok: false }, 405);
  let b: { m?: string; k?: string };
  try { b = await q.json(); } catch { return J({ ok: false }, 400); }
  if (!UU.test(b?.m || "") || !UU.test(b?.k || "")) return J({ ok: false }, 400);
  try {
    const v = await rpc("kadro_veri", { p_id: b.m, p_k: b.k });
    if (!v) return J({ ok: false }, 403);
    let d = null, h: string | null = null;
    try { d = kadroHesapla(v); if (!d) h = "hesap bos"; } catch (e) { h = "hesap " + String((e as Error)?.message || e).slice(0, 200); }
    const r = await rpc("kadro_sonuc", { p_id: b.m, p_k: b.k, p_data: d, p_hata: h });
    return J({ ok: !!r?.ok });
  } catch (e) { console.error(e); return J({ ok: false }, 500); }
});
