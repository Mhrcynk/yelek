// meydan.js kopyası (ES modülü), sunucudaki Meydan Kralı hesabı (supabase/functions/ult-skor) için. Elle düzenlenmez: sh tools/skor-surum.sh
const module = { exports: {} };
/* Meydan Kralı · saf hesap modülü (DOM yok). Uygulama (app.js) ve sunucu (supabase/functions/ult-skor) aynı dosyayı kullanır;
   böylece haftanın sıralamasını ve kralı sunucu da telefonla birebir aynı hesaplar.
   Sunucu kopyası: meydan.mjs (sh tools/skor-surum.sh ile üretilir, elle düzenlenmez). */
(function (kok) {
  const SR_SURE = 216e5, SINIR = 20;
  // uygulamadaki ultRng ile aynı tohumlu üreteç
  function rng(seed) { let a = 7; for (const c of String(seed)) a = (a * 31 + c.charCodeAt(0)) | 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
  const FMT = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit" });
  function istGun(t) { const o = {}; for (const p of FMT.formatToParts(new Date(t))) o[p.type] = p.value; return o }
  // İstanbul gününe göre ISO hafta: "2026-49"
  function isoWeek(t) { const g = istGun(t); const d = new Date(Date.UTC(+g.year, +g.month - 1, +g.day)); const n = d.getUTCDay() || 7; d.setUTCDate(d.getUTCDate() + 4 - n); const y = new Date(Date.UTC(d.getUTCFullYear(), 0, 1)); return d.getUTCFullYear() + "-" + Math.ceil(((d - y) / 864e5 + 1) / 7) }
  const hafta = (now, o) => isoWeek(now + (o || 0) * 7 * 864e5);
  const baz = k => String(k).split("|").slice(0, 4).join("|"), ayak = k => +(String(k).split("|")[4] || 1);
  // 3. maç berabere biterse seri penaltılarla (kaleci reytingi ve penaltı yeteneği)
  function penSeri(tid, bk, e3, a) {
    const p = e3.p || {}, kl = sn => { try { const c = sn && sn.c && sn.c[0]; return (c && typeof c === "object" && c.r) || 72 } catch (_) { return 72 } };
    const pu = sn => { try { return (sn && sn.c || []).some(c => c && c.y === "penalti") ? .08 : 0 } catch (_) { return 0 } };
    const ha = p.h === a, klA = kl(ha ? p.ka : p.kb), klB = kl(ha ? p.kb : p.ka), R = rng(tid + bk + "pen"),
      pa = Math.min(.94, Math.max(.55, .76 - (klB - 72) * .012) + pu(ha ? p.ka : p.kb)), pb = Math.min(.94, Math.max(.55, .76 - (klA - 72) * .012) + pu(ha ? p.kb : p.ka));
    let A = 0, B = 0, i = 0; const K = []; for (; i < 5; i++) { const x = R() < pa; if (x) A++; if (A > B + (5 - i) || B > A + (4 - i)) { K.push([x, null]); break } const y = R() < pb; if (y) B++; K.push([x, y]); if (A > B + (4 - i) || B > A + (4 - i)) break }
    while (A === B && K.length < 20) { const x = R() < pa, y = R() < pb; if (x) A++; if (y) B++; K.push([x, y]) } if (A === B) A++; return { a: A, b: B, K }
  }
  // biten seriler: ev = ult_meydan olayları, dv = seriyi başlatan (davet eden) kişi
  function seriler(ev, dv, now, tid) {
    const by = {}; for (const e of ev || []) { const bk = baz(e.k); (by[bk] = by[bk] || [])[ayak(e.k) - 1] = e }
    const out = []; for (const [bk, E] of Object.entries(by)) {
      const e1 = E[0]; if (!e1) continue; const pa = e1.a, pb = e1.b;
      const res = [0, 1, 2].map(i => { const e = E[i]; if (!e) return null; return e.h === pa ? { a: e.ga, b: e.gb } : { a: e.gb, b: e.ga } }); let w = 0, l = 0; for (const r of res) if (r) { if (r.a > r.b) w++; else if (r.b > r.a) l++ }
      let son = null; if (E[0] && E[1]) {
        if (w >= 2 || l >= 2) son = w > l ? 1 : -1; else if (E[2] && w !== l) son = w > l ? 1 : -1; else if (E[2]) {
          const da = (dv || {})[bk] || pa, e3 = E[2];
          const P2 = penSeri(tid, bk, { p: { h: e3.h, ka: { c: [{ r: e3.hk || 72, y: e3.hp ? "penalti" : null }] }, kb: { c: [{ r: e3.ok || 72, y: e3.op ? "penalti" : null }] } } }, da); const ga = pa === da ? P2.a : P2.b, gb = pa === da ? P2.b : P2.a; son = ga > gb ? 1 : -1
        }
      }
      if (son == null && !E[2]) { const sn = E[1] || E[0]; if (now >= Date.parse(sn.at) + SR_SURE) { const da = (dv || {})[bk] || pa, ga = res.reduce((t, r) => t + (r ? r.a : 0), 0), gb = res.reduce((t, r) => t + (r ? r.b : 0), 0); son = w !== l ? (w > l ? 1 : -1) : ga !== gb ? (ga > gb ? 1 : -1) : ((rng(tid + bk + "sure")() < .5) === (pa === da) ? 1 : -1) } }
      if (son == null) continue; const [y, m, d] = bk.split("|")[1].split("-").map(Number); const eg = E.find(e => e && e.hs != null && e.os != null) || e1, st = eg.h === pa ? [eg.hs, eg.os] : [eg.os, eg.hs], n = E.filter(Boolean).length;
      out.push({ bk, wk: isoWeek(Date.UTC(y, m - 1, d, 12)), W: son > 0 ? pa : pb, L: son > 0 ? pb : pa, n, g: { [pa]: res.reduce((t, r) => t + (r ? r.a : 0), 0), [pb]: res.reduce((t, r) => t + (r ? r.b : 0), 0) }, st: { [pa]: st[0], [pb]: st[1] }, at: Date.parse(E.filter(Boolean).pop().at) })
    }
    return out
  }
  // ezeli rakip: E = ult_meydan ez satırları; o: 0 bu hafta, <0 önceki haftalar, "tum" tüm zamanlar; aktif(id): misafir olmayan oyuncu mu
  function ezeli(E, pid, o, aktif) {
    const s = o === "tum" ? "" : o < 0 ? "1" : "0"; let b = null; for (const q of E || []) {
      if (q.x !== pid && q.y !== pid) continue; const n = +q["n" + s] || 0, w = +(q.x === pid ? q["wx" + s] : q["wy" + s]) || 0, l = +(q.x === pid ? q["wy" + s] : q["wx" + s]) || 0, op = q.x === pid ? q.y : q.x;
      if (n < 3 || !aktif(op)) continue; const sc = n - Math.abs(w - l); if (!b || sc > b.sc || sc === b.sc && (n > b.n || n === b.n && op < b.op)) b = { op, sc, n }
    } return b ? b.op : null
  }
  // haftanın tablosu: puan (en iyi 20 seri), eşitlikte daha az seri, averaj, önce ulaşan; ödül ve kral en az 3 seri oynayanlardan
  function tablo(S, wk, kral, ezFn, aktif) {
    const T = {}, Pp = id => T[id] = T[id] || { id, p: 0, ps: [], n: 0, w: 0, l: 0, gf: 0, ga: 0, av: 0, sv: 0, dr: 0, t: 0 }; const ezM = {}, ez = id => id in ezM ? ezM[id] : (ezM[id] = ezFn(id)), drG = {};
    for (const s of S.filter(s => s.wk === wk).sort((a, b) => a.at - b.at)) {
      for (const id of [s.W, s.L]) { const x = Pp(id), op = id === s.W ? s.L : s.W; x.n++; x.gf += s.g[id]; x.ga += s.g[op] }
      const w = Pp(s.W), l = Pp(s.L); w.w++; l.l++;
      let pw = 3; if (s.st[s.W] != null && s.st[s.L] != null && +s.st[s.L] - +s.st[s.W] >= 1) pw++; if (kral && s.L === kral) { pw += 2; w.av++ } if (kral && s.W === kral) { pw += 1; w.sv++ }
      { const dW = ez(s.W) === s.L && !drG[s.W]; if (ez(s.W) === s.L) drG[s.W] = 1; if (ez(s.L) === s.W) drG[s.L] = 1; if (dW) { pw += 2; w.dr++ } }
      w.ps.push(pw); w.t = s.at; if (s.n === 3) { l.ps.push(1); l.t = s.at } else l.ps.push(0)
    }
    for (const x of Object.values(T)) x.p = x.ps.sort((a, b) => b - a).slice(0, SINIR).reduce((a, b) => a + b, 0);
    const L = Object.values(T).filter(x => aktif(x.id)), cmp = (a, b) => b.p - a.p || a.n - b.n || (b.gf - b.ga) - (a.gf - a.ga) || a.t - b.t, ok = L.filter(x => x.n >= 3).sort(cmp), bek = L.filter(x => x.n < 3).sort(cmp), tum = L.slice().sort(cmp);
    tum.forEach((x, i) => x.s = i + 1); return { wk, ok, bek, tum, kral }
  }
  const M = { SR_SURE, SINIR, rng, isoWeek, hafta, baz, ayak, penSeri, seriler, ezeli, tablo };
  if (typeof module !== "undefined" && module.exports) module.exports = M; else kok.Meydan = M;
})(typeof window !== "undefined" ? window : globalThis);

export default module.exports;
