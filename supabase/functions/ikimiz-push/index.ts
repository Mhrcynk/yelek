// İkimiz bildirim göndericisi. Veritabanındaki ikimiz.push() çağırır (x-push-key ile).
// Yalnızca İkimiz aboneliklerine (ikimiz.push_subs) gönderir; Yelek'in push fonksiyonundan ayrıdır.
import webpush from "npm:web-push@3.6.7";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const rpc = (fn: string, args: unknown) => fetch(`${URL_}/rest/v1/rpc/${fn}`, {
  method: "POST",
  headers: { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" },
  body: JSON.stringify(args),
});

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("no", { status: 405 });
  let b: any;
  try { b = await req.json(); } catch { return new Response("bad", { status: 400 }); }
  const users: string[] = Array.isArray(b.users) ? b.users.filter((u: unknown) => typeof u === "string") : [];
  const r = await rpc("ikimiz_push_ctx", { p_users: users });
  if (!r.ok) return new Response("ctx " + r.status, { status: 500 });
  const { cfg, subs } = await r.json();
  if (!cfg || !cfg.push_key || req.headers.get("x-push-key") !== cfg.push_key) return new Response("forbidden", { status: 403 });
  webpush.setVapidDetails("https://mhrcynk.github.io/yelek/ikimiz/", cfg.vapid_public, cfg.vapid_private);
  const payload = JSON.stringify({
    title: String(b.title || "İkimiz").slice(0, 80), body: String(b.body || "").slice(0, 200),
    url: String(b.url || "./"), tag: b.tag ? String(b.tag) : undefined,
  });
  const dead: string[] = [];
  const errs: string[] = [];
  let sent = 0;
  await Promise.all((subs || []).map(async (s: any) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 6 * 3600, urgency: "high" });
      sent++;
    } catch (e: any) {
      if (e?.statusCode === 404 || e?.statusCode === 410) dead.push(s.endpoint);
      else errs.push(String(e?.statusCode || "") + " " + String(e?.body || e?.message || e).slice(0, 200));
    }
  }));
  if (dead.length) await rpc("ikimiz_push_drop", { p_endpoints: dead });
  return new Response(JSON.stringify({ sent, dead: dead.length, errs }), { headers: { "Content-Type": "application/json" } });
});
