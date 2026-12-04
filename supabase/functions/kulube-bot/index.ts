// Kulübe · bot menajerlerin günlük işi (gizli test; kulube-test-hazirlik-plan.md, 4. madde). Yalnız test bayrağı açıkken iş vardır.
// Dakikalık iş (kulube.mac_dk) vakti gelen bot işi varsa bu işlevi dürter. İşlev işleri alır (kbs_bot_al), her bot için kararları
// kulube/bot.js ile verir ve sunucuya uygulatır (kbs_bot_yap; iç işlevler, gerçek menajerle aynı kurallar).
// Yalnız zamanlanmış işin anahtarıyla çağrılır (telefondan çağrılamaz). Yükleme: verify_jwt kapalı; ortamda KULUBE_MAC_ANAHTAR.
// motor.mjs ve bot.mjs kulube/ klasöründeki dosyaların kopyasıdır (sh tools/kulube-surum.sh); elle düzenlenmez.
import K from "./motor.mjs";
import B from "./bot.mjs";

const SB = Deno.env.get("SUPABASE_URL")!;
const SRV = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANAHTAR = Deno.env.get("KULUBE_MAC_ANAHTAR") || "";
const yanit = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });

async function rpc(ad: string, govde: unknown) {
  const r = await fetch(SB + "/rest/v1/rpc/" + ad, {
    method: "POST",
    headers: { apikey: SRV, Authorization: "Bearer " + SRV, "Content-Type": "application/json" },
    body: JSON.stringify(govde),
  });
  return r.json().catch(() => null);
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return yanit({ ok: false, error: "bad" }, 405);
  const auth = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!(ANAHTAR && auth === ANAHTAR)) return yanit({ ok: false, error: "auth" }, 401);
  try {
    const g = await req.json().catch(() => ({}));
    if (g && g.dene === 1) return yanit({ ok: true, mv: K.MV, karar: typeof B.karar === "function" });
    let bot = 0, islem = 0;
    for (let tur = 0; tur < 5; tur++) {
      const al = await rpc("kbs_bot_al", { p_limit: 20 });
      if (!Array.isArray(al) || al.length === 0) break;
      for (const d of al) {
        let k;
        try { k = B.karar(K, d, Math.random); } catch (e) { console.error("bot", d.kulup, String(e)); k = { islemler: [], durum: {} }; }
        const y = await rpc("kbs_bot_yap", { p: { kulup: d.kulup, gun: d.gun, islemler: k.islemler, durum: k.durum } });
        if (y && y.ok) { bot++; islem += y.islem | 0; }
      }
    }
    return yanit({ ok: true, bot, islem });
  } catch (e) {
    console.error(String(e));
    return yanit({ ok: false, error: "sunucu" }, 500);
  }
});
