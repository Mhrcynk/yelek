// Kulübe · maçı sunucuda bölüm bölüm oynatır (yapım planı 5. adım).
// Her çağrıda vakti gelmiş ama yazılmamış bütün bölümleri (her takımdan, her maçtan) oynatır ve yazar; bekleyecek bir şey yoksa hemen döner.
// Çağıranlar: maç akşamları 5 saniyelik zamanlanmış iş, dakikalık iş (yedek), maçı izleyen telefon (dürtme), Meydan'ı başlatan telefon.
// Aynı bölüm iki kez yazılamaz: veritabanı "bölüm hâlâ eskisiyse ve yeni girdi gelmediyse" koşuluyla yazar (kbs_oynat_yaz);
// bu yüzden aynı anda birkaç çağrı gelmesi zararsızdır. Maç her seferinde tohum ve girdilerden baştan oynatılır; sunucu durum tutmaz.
// Yükleme: verify_jwt kapalı (zamanlanmış iş JWT olmayan anahtar gönderir); kimlik aşağıda denetlenir.
// motor.mjs ve oynat.mjs kulube/ klasöründeki dosyaların kopyasıdır (sh tools/kulube-surum.sh); elle düzenlenmez.
import K from "./motor.mjs";
import O from "./oynat.mjs";

const SB = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const SRV = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANAHTAR = Deno.env.get("KULUBE_MAC_ANAHTAR") || "";   // zamanlanmış işlerin gönderdiği anahtar (Vault'taki ile aynı)
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-team",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const yanit = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

async function rpc(ad: string, govde: unknown, anahtar = SRV, ek: Record<string, string> = {}) {
  const r = await fetch(SB + "/rest/v1/rpc/" + ad, {
    method: "POST",
    headers: { apikey: anahtar === SRV ? SRV : ANON, Authorization: "Bearer " + anahtar, "Content-Type": "application/json", ...ek },
    body: JSON.stringify(govde),
  });
  return r.json().catch(() => null);
}

// vakti gelen bölümleri oynat; çakışma olursa (o arada girdi geldi ya da başka çağrı yazdı) en çok 3 tur yeniden dener
async function ilerlet() {
  let yazilan = 0, biten = 0;
  for (let tur = 0; tur < 3; tur++) {
    const al = await rpc("kbs_oynat_al", { p_limit: 40 });
    if (!Array.isArray(al) || al.length === 0) break;
    let cakisma = 0;
    for (const kayit of al) {
      let r;
      try { r = O.isle(K, kayit); } catch (e) { console.error("oynat", kayit.id, String(e)); continue; }
      const y = await rpc("kbs_oynat_yaz", { p: r });
      if (y && y.ok) { yazilan++; if (y.bitti) biten++; } else cakisma++;
    }
    if (!cakisma) break;
  }
  return { yazilan, biten };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return yanit({ ok: false, error: "bad" }, 405);
  try {
    const auth = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    if (!(ANAHTAR && auth === ANAHTAR)) {
      // telefon: oturum açmış onaylı üye olmalı (kb_nabiz üyeliği denetler ve "oyunda" bilgisini tazeler)
      const team = req.headers.get("x-team");
      const n = await rpc("kb_nabiz", {}, auth, team ? { "x-team": team } : {});
      if (!n || !n.ok) return yanit({ ok: false, error: "auth" }, 401);
    }
    const g = await req.json().catch(() => ({}));
    if (g && g.dene === 1) return yanit({ ok: true, mv: K.MV, isle: typeof O.isle === "function" });
    return yanit({ ok: true, ...(await ilerlet()) });
  } catch (e) {
    console.error(String(e));
    return yanit({ ok: false, error: "sunucu" }, 500);
  }
});
