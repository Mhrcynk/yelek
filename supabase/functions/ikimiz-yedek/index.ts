// İkimiz haftalık yedeği: yedek anahtarı doğruysa bütün veriyi ve fotoğrafların 1 saatlik indirme adreslerini verir.
// Çağıran: .github/workflows/ikimiz-yedek.yml (anahtar: YELEK_YEDEK_ANAHTAR)
const URL_ = Deno.env.get("SUPABASE_URL")!;
const SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("no", { status: 405 });
  let b: any;
  try { b = await req.json(); } catch { return new Response("bad", { status: 400 }); }
  const r = await fetch(`${URL_}/rest/v1/rpc/ikimiz_backup_export`, { method: "POST", headers: H, body: JSON.stringify({ p_key: String(b.p_key || "") }) });
  if (!r.ok) return new Response("export " + r.status, { status: 500 });
  const data = await r.json();
  if (!data || data.ok !== true) return new Response(JSON.stringify({ ok: false }), { status: 403, headers: { "Content-Type": "application/json" } });
  const paths: string[] = (data.memories || []).map((m: any) => m.path).filter(Boolean);
  let photos: { path: string; url: string }[] = [];
  if (paths.length) {
    const s = await fetch(`${URL_}/storage/v1/object/sign/ikimiz`, { method: "POST", headers: H, body: JSON.stringify({ expiresIn: 3600, paths }) });
    if (!s.ok) return new Response("sign " + s.status, { status: 500 });
    photos = (await s.json()).filter((x: any) => x.signedURL).map((x: any) => ({ path: x.path, url: `${URL_}/storage/v1${x.signedURL}` }));
  }
  return new Response(JSON.stringify({ ...data, photos }), { headers: { "Content-Type": "application/json" } });
});
