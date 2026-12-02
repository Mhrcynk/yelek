/* İkimiz servis çalışanı: uygulama kabuğu internetsiz de açılır. Veriler her zaman internetten gelir. */
const C = "ikimiz-v1";
const SHELL = ["./", "app.js?v=1", "app.css?v=1", "../vendor/supabase-2.117.3.js", "icon.svg", "manifest.webmanifest"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); });
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("ikimiz-") && k !== C) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url); if (u.origin !== location.origin) return;
  const page = r.mode === "navigate";
  const key = page ? new URL("./", self.registration.scope).href : r.url;
  // önce internet (4 sn), olmazsa telefondaki kopya
  e.respondWith((async () => {
    const c = await caches.open(C);
    try {
      const net = fetch(r);
      const res = await Promise.race([net, new Promise((_, j) => setTimeout(() => j("t"), 4000))]);
      if (res && res.ok) c.put(key, res.clone());
      return res;
    } catch (_) { return (await c.match(key)) || fetch(r); }
  })());
});
