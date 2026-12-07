// Yelek Ultimate · sunucuda skor (Motor 20 senkron maçlar: Lig, Kupa, Süper Kupa, Meydan çağrısı, Hazırlık, Draft) ve Meydan Kralı
// İstemci maç bitince {kind,k} gönderir. Fonksiyon maçın sunucu kaydını kullanıcının yetkisiyle okur (ult_cm_durum),
// aynı motorla (motor20.js, uygulamadakiyle aynı dosya) skoru hesaplar ve service_role ile ult_cm.sonuc'a yazar.
// Kayıt (ult_event / ult_ozel_yaz) skoru, kazananı ve penaltıları buradan alır; istemcinin gönderdiği skor geçersizdir.
// Motor, depodaki sabit bir commitin motor20.mjs dosyasından (motor20.js'in ES modülü kopyası) yüklenir.
// Motor değişince: sh tools/skor-surum.sh, depoya gönder, sonra bu fonksiyonu yeniden yükle.
import M from "https://cdn.jsdelivr.net/gh/Mhrcynk/yelek@9c19a7d4679748966fc9f5ceeca34b42b876bd83/motor20.mjs";
// Meydan Kralı hesabı: uygulamadaki meydan.js ile aynı dosya (meydan.mjs kopyası), aynı commit
import MY from "https://cdn.jsdelivr.net/gh/Mhrcynk/yelek@df1b3f9406bfe0b9f32b48be0a26a8ad3388827d/meydan.mjs";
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
      return yanit({ ok: true, motor: typeof s.ga === "number", meydan: typeof MY.tablo === "function", yazma: o && o.error === "erken" });
    }
    // Meydan Kralı: geçen haftanın birincisini sunucu hesaplar ve onur kaydına yazar (pazartesi 12.00 TSİ'den sonra, bir kez)
    if (g && g.mk === 1) {
      const auth = req.headers.get("authorization") || "";
      const team = req.headers.get("x-team");
      const tid = team && /^\d{1,9}$/.test(team) ? +team : 1;
      const h: Record<string, string> = { apikey: ANON, Authorization: auth, "Content-Type": "application/json" };
      if (team) h["x-team"] = String(tid);
      const [mr, pr, onr] = await Promise.all([
        fetch(SB + "/rest/v1/rpc/ult_meydan", { method: "POST", headers: h, body: "{}" }).then((r) => r.json()).catch(() => null),
        fetch(SB + "/rest/v1/players?select=id,guest", { headers: h }).then((r) => r.json()).catch(() => null),
        fetch(SB + "/rest/v1/rpc/ult_onur", { method: "POST", headers: h, body: "{}" }).then((r) => r.json()).catch(() => null),
      ]);
      // Bakım 1 · B-A-2: oyuncu listesi team_id süzgeci olmadan okunur. Üyeler team_id sütununu okuyamıyor (sütun yetkisi yok),
      // süzgeç 403 veriyordu ve Meydan Kralı hiç yazılmıyordu. Takım zaten satır kuralıyla (x-team başlığı) süzülüyor.
      if (!mr || !mr.ok) return yanit({ ok: false, error: "yok" });
      if (!Array.isArray(pr)) return yanit({ ok: false, error: "oyuncu" });
      const now = Date.now();
      const ist = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Istanbul", weekday: "short", hour: "2-digit", hourCycle: "h23" }).formatToParts(new Date(now)).map((p) => [p.type, p.value]));
      if (ist.weekday === "Mon" && +ist.hour < 12) return yanit({ ok: false, error: "erken" });
      const aktifS = new Set(pr.filter((p: { guest: boolean }) => !p.guest).map((p: { id: string }) => p.id));
      const aktif = (id: string) => aktifS.has(id);
      const ON: { k: string; p: string }[] = Array.isArray(onr) ? onr : [];
      const S = MY.seriler(mr.ev, mr.dv, now, tid);
      const kc: Record<string, unknown> = {};
      const kral = (o: number): string | null => { if (o <= -2) { const r = ON.find((x) => x.k === "mk|" + MY.hafta(now, o - 1)); if (r) return r.p } const t = tablo(o - 1); return t.ok[0] ? t.ok[0].id : null };
      // deno-lint-ignore no-explicit-any
      const tablo = (o: number): any => { const key = "t" + o; if (kc[key]) return kc[key]; return kc[key] = MY.tablo(S, MY.hafta(now, o), o > -3 ? kral(o) : null, (id: string) => MY.ezeli(mr.ez, id, o, aktif), aktif) };
      const wk = MY.hafta(now, -1), t = tablo(-1);
      if (!t.ok[0]) return yanit({ ok: true, yok: true, wk });
      const sz = g.sz != null && /^\d{1,3}$/.test(String(g.sz)) ? +g.sz : null;
      const w = await fetch(SB + "/rest/v1/rpc/ult_onur_srv", {
        method: "POST",
        headers: { apikey: SRV, Authorization: "Bearer " + SRV, "Content-Type": "application/json" },
        body: JSON.stringify({ p_team: tid, p_k: "mk|" + wk, p_p: t.ok[0].id, p_bilgi: { sz, puan: t.ok[0].p, uc: t.ok.slice(0, 3).map((x: { id: string }) => x.id) } }),
      });
      const o = await w.json().catch(() => null);
      return yanit({ ok: !!(o && o.ok), wk, p: o && o.p, uc: t.ok.slice(0, 3).map((x: { id: string }) => x.id) });
    }
    const kind = g && g.kind, k = g && g.k;
    if (!["lig", "kp", "ch", "sk", "hz", "dr"].includes(kind) || typeof k !== "string" || !k || k.length > 140) return yanit({ ok: false, error: "bad" }, 400);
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
