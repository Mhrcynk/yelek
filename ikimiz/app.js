/* İkimiz — iki kişilik çift uygulaması.
   Veri: Yelek'in Supabase projesi, ikimiz_ önekli tablolar (bkz. sql/001_ikimiz.sql).
   ?demo=1 ile sunucusuz, örnek verili deneme modu açılır. */
"use strict";
const SB_URL = "https://tnjpxwxfqbhfxsphbqhq.supabase.co";
const SB_KEY = "sb_publishable_ATJ8lPaPBzZEj-4k7Z5Ztw_YGevQCS3";
const DEMO = new URLSearchParams(location.search).has("demo");
const $app = document.getElementById("app");

/* ---------------- küçük yardımcılar ---------------- */
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = n => String(n).padStart(2, "0");
const dkey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseD = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const dayDiff = (a, b) => Math.round((parseD(dkey(b)) - parseD(dkey(a))) / 864e5);
const fDay = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long" });
const fLong = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", weekday: "long" });
const fTime = new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit" });
const fLongY = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric", weekday: "long" });
const fMonth = new Intl.DateTimeFormat("tr-TR", { month: "long", year: "numeric" });
const nf = n => n.toLocaleString("tr-TR");
const fWhen = d => { const k = dayDiff(today0(), d); return (k === 0 ? "bugün" : k === 1 ? "yarın" : fLong.format(d)) + " " + fTime.format(d); };
const when = iso => { const d = new Date(iso), n = dayDiff(d, new Date());
  return n === 0 ? "Bugün" : n === 1 ? "Dün" : fDay.format(d); };
const whenT = iso => { const d = new Date(iso), n = dayDiff(d, new Date());
  return n === 0 ? "bugün " + fTime.format(d) : n === 1 ? "dün" : fDay.format(d); };
const uid4 = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());
const ic = (d, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const P = {
  home: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  mark: "M6 3h12v18l-6-4-6 4z",
  heart: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z",
  cal: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  chat: "M4 5h16v11H9l-5 4z",
  plus: "M12 5v14M5 12h14", x: "M6 6l12 12M18 6L6 18", arrow: "M5 12h14M13 6l6 6-6 6",
  back: "M15 5l-7 7 7 7", lock: "M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3", check: "M5 12l5 5L20 7",
  dice: "M5 5h14v14H5zM9 9h.01M15 15h.01M15 9h.01M9 15h.01", share: "M12 3v12M7 8l5-5 5 5M5 14v6h14v-6",
  bell: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4", fwd: "M9 5l7 7-7 7", list: "M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2", pen: "M4 20h4L19 9l-4-4L4 16zM14 6l4 4", up: "M6 15l6-6 6 6", down: "M6 9l6 6 6-6"
};
const bgHeart = `<svg class="bgHeart" viewBox="0 0 24 24" aria-hidden="true"><path d="${P.heart}"/></svg>`;

/* ---------------- içerik: sorular ve fikirler ---------------- */
const QUESTIONS = [
  "Birlikte geçirdiğimiz en güzel pazar hangisiydi?", "Beni ilk gördüğünde aklından ne geçti?",
  "Son zamanlarda seni en çok ne güldürdü?", "Bu hafta senin için yapabileceğim küçük bir şey ne olurdu?",
  "Birlikte gitmek istediğin bir yer neresi?", "En sevdiğin ortak anımız hangisi?",
  "Benim hangi huyum seni gülümsetiyor?", "Bir gün tamamen senin olsa nasıl geçirirdin?",
  "Bu ay birlikte denemek istediğin yeni bir şey var mı?", "Çocukluğundan sevdiğin bir yemek hangisi?",
  "Kendini en çok ne zaman sevilmiş hissediyorsun?", "Beş yıl sonra bir pazar sabahımızı anlat.",
  "Son zamanlarda seni yoran bir şey var mı?", "Hangi şarkı sana bizi hatırlatıyor?",
  "Birlikte izlediğimiz en iyi film hangisiydi?", "Benden duymayı en çok sevdiğin söz ne?",
  "İlk buluşmamızdan aklında kalan bir ayrıntı ne?", "Hayalindeki tatil nasıl bir şey?",
  "Bu yıl birlikte başardığımız bir şey ne?", "Seni en çok ne rahatlatır?",
  "Evimizde en sevdiğin köşe neresi?", "Bir hafta sonu kaçamağı yapsak nereye giderdik?",
  "Seni şaşırtan bir huyum var mı?", "Hangi küçük şey gününü güzelleştiriyor?",
  "Birlikte öğrenmek istediğin bir şey var mı?", "En unutamadığın doğum günün hangisiydi?",
  "Benimle ilgili hâlâ merak ettiğin bir şey var mı?", "Bugün seni ne mutlu etti?",
  "Birlikte pişirmek istediğin bir yemek var mı?", "Hangi anımızı yeniden yaşamak isterdin?",
  "Sana kendini iyi hissettiren bir iltifat hangisi?", "Bu kış birlikte ne yapalım?",
  "Gelecek yıl için ikimizle ilgili bir dileğin ne?", "En sevdiğin mevsim hangisi, neden?",
  "Beni bir kelimeyle anlat.", "Birlikteyken en çok neyi seviyorsun?"
];
const IDEAS = {
  kucuk: [
    ["Öğle arasında kısa bir mesaj", "Sebepsiz yere “aklıma geldin” yaz. İki dakika sürer."],
    ["Kahvesini sen hazırla", "Sabah ondan önce kalk, kahvesi hazır olsun."],
    ["Küçük bir not bırak", "Çantasına ya da aynaya iki satırlık bir not."],
    ["Bir işini üstlen", "Sıradaki ev işini ona söylemeden sen hallet."],
    ["Telefonsuz yarım saat", "Akşam telefonları bırakıp yalnızca konuşun."],
    ["Eski bir fotoğraf gönder", "Birlikte bir fotoğraf bul, altına bir cümle yaz."],
    ["Açıkça teşekkür et", "Son günlerde yaptığı bir şey için, adını koyarak."],
    ["Uzun bir sarılma", "Gün içinde bir kez, sebep söylemeden."]
  ],
  orta: [
    ["Akşam yemeğini sen hazırla", "Sevdiği yemeği yap, sofrayı güzel kur."],
    ["Evde film gecesi", "Filmi o seçsin; battaniye ve atıştırmalık senden."],
    ["Sürpriz tatlı", "Dönüşte sevdiği tatlıyla gel."],
    ["Akşam yürüyüşü", "Yemekten sonra yarım saat, sahil ya da park."],
    ["Bir demet çiçek", "Yanına iki satırlık bir kart."],
    ["Elle yazılmış mektup", "Neden onu sevdiğini kâğıda yaz."],
    ["Hafta sonu kahvaltısı", "Sabah erken kalk, kahvaltıyı hazırla."]
  ],
  buyuk: [
    ["Baş başa akşam yemeği", "Güzel bir yerde rezervasyon; planın tamamı senden."],
    ["Günübirlik kaçamak", "Sabah yakın bir yere çıkın, akşam dönün."],
    ["İki gecelik tatil", "Her şeyi sen ayarla, ona sadece tarihi söyle."],
    ["İlk buluştuğunuz yer", "Oraya yeniden gidin, o günü konuşun."],
    ["Konser ya da tiyatro", "Sevdiği bir sanatçının etkinliğine bilet al."],
    ["Fotoğraf albümü", "Ortak fotoğraflarınızdan küçük bir albüm bastır."]
  ]
};
const KIND = { istedi: "İstedi", sevdi: "Sevdi", soz: "Söz verdim", sevmedi: "Sevmedi" };
const KIND_LBL = { ...KIND, tarih: "Önemli tarih" };
const KIND_CLS = { istedi: "t-plum", sevdi: "t-plum", soz: "t-rose", sevmedi: "t-ink", tarih: "t-rose" };
const dayIdx = () => Math.floor((today0() - new Date(2026, 0, 1)) / 864e5);
const todayQ = () => QUESTIONS[((dayIdx() % QUESTIONS.length) + QUESTIONS.length) % QUESTIONS.length];

/* ---------------- durum ---------------- */
const S = {
  ready: false, user: null, me: null, couple: null, members: [],
  notes: [], glog: [], days: [], msgs: [], todo: [], mem: [], urls: {},
  q: { mine: false, partner: false, answers: [] },
  ui: { filter: "Hepsi", size: "kucuk", ji: 0, pick: null, note: { kind: "istedi", rem: "yok", ideas: true } },
  auth: { step: "email", email: "", busy: false, err: "" },
  pair: { mode: null, busy: false, err: "", code: "" }
};
const partner = () => S.members.find(m => m.user_id !== S.user?.id) || null;
const pName = () => partner()?.name || "O";
/* Türkçe ekler: Hatice'nin / Mihraç'ın, Hatice'ye / Mihraç'a, Hatice'den / Mihraç'tan */
const lastV = n => (String(n).toLocaleLowerCase("tr").match(/[aeıioöuü](?=[^aeıioöuü]*$)/) || ["e"])[0];
const endsV = n => /[aeıioöuü]$/i.test(String(n).toLocaleLowerCase("tr"));
const back = n => /[aıou]/.test(lastV(n));
const i4 = n => { const v = lastV(n); return /[aı]/.test(v) ? "ı" : /[ou]/.test(v) ? "u" : /[öü]/.test(v) ? "ü" : "i"; };
const gen = n => n + "'" + (endsV(n) ? "n" : "") + i4(n) + "n";
const dat = n => n + "'" + (endsV(n) ? "y" : "") + (back(n) ? "a" : "e");
const abl = n => n + "'" + (/[fstkçşhp]$/i.test(n) ? "t" : "d") + (back(n) ? "a" : "e") + "n";
const myName = () => S.me?.name || "";

/* ---------------- veri katmanı ---------------- */
function supaApi() {
  const sb = window.supabase.createClient(SB_URL, SB_KEY, {
    auth: { storageKey: "ikimiz_auth", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" }
  });
  const ok = ({ data, error }) => { if (error) throw error; return data; };
  const today = () => dkey(new Date());
  return {
    async user() { const { data } = await sb.auth.getSession(); return data.session?.user || null; },
    onAuth(cb) { sb.auth.onAuthStateChange((_e, s) => cb(s?.user || null)); },
    async sendCode(email) { ok(await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: location.origin + location.pathname } })); },
    async verify(email, token) { ok(await sb.auth.verifyOtp({ email, token, type: "email" })); },
    async signOut() { await sb.auth.signOut(); },
    async load(uid) {
      const [mem] = await Promise.all([sb.from("ikimiz_members").select("user_id,couple_id,name")]);
      const members = ok(mem); const me = members.find(m => m.user_id === uid);
      if (!me) return { members: [], me: null };
      const d = today();
      const r = await Promise.all([
        sb.from("ikimiz_couples").select("id,invite_code,wedding_date").maybeSingle(),
        sb.from("ikimiz_notes").select("*").order("created_at", { ascending: false }),
        sb.from("ikimiz_gesture_log").select("*"),
        sb.from("ikimiz_days").select("*").order("day"),
        sb.from("ikimiz_msgs").select("*").order("created_at", { ascending: false }).limit(40),
        sb.from("ikimiz_todo").select("*").order("created_at", { ascending: false }),
        sb.from("ikimiz_memories").select("*").order("created_at", { ascending: false }).limit(60),
        sb.rpc("ikimiz_q_status", { p_date: d }),
        sb.from("ikimiz_answers").select("*").eq("qdate", d)
      ]);
      const [couple, notes, glog, days, msgs, todo, memo, qs, ans] = r.map(ok);
      return { members, me, couple, notes, glog, days, msgs, todo, mem: memo, q: { ...(qs || {}), answers: ans } };
    },
    async create(name) { return ok(await sb.rpc("ikimiz_create", { p_name: name })); },
    async join(code, name) { return ok(await sb.rpc("ikimiz_join", { p_code: code, p_name: name })); },
    async rename(name) { ok(await sb.from("ikimiz_members").update({ name }).eq("user_id", S.user.id)); },
    async setWedding(day) { ok(await sb.from("ikimiz_couples").update({ wedding_date: day }).eq("id", S.couple.id)); },
    async addNote(n) { return ok(await sb.from("ikimiz_notes").insert(n).select().single()); },
    async updNote(id, p) { ok(await sb.from("ikimiz_notes").update(p).eq("id", id)); },
    async delNote(id) { ok(await sb.from("ikimiz_notes").delete().eq("id", id)); },
    async logG(key, status) { ok(await sb.from("ikimiz_gesture_log").upsert({ user_id: S.user.id, key, status, created_at: new Date().toISOString() })); },
    async addDay(d) { return ok(await sb.from("ikimiz_days").insert(d).select().single()); },
    async updDay(id, p) { ok(await sb.from("ikimiz_days").update(p).eq("id", id)); },
    async delDay(id) { ok(await sb.from("ikimiz_days").delete().eq("id", id)); },
    async addMsg(body) { return ok(await sb.from("ikimiz_msgs").insert({ couple_id: S.couple.id, body }).select().single()); },
    async delMsg(id) { ok(await sb.from("ikimiz_msgs").delete().eq("id", id)); },
    async addTodo(t) { return ok(await sb.from("ikimiz_todo").insert({ couple_id: S.couple.id, ...t }).select().single()); },
    async updTodo(id, p) { ok(await sb.from("ikimiz_todo").update(p).eq("id", id)); },
    async delTodo(id) { ok(await sb.from("ikimiz_todo").delete().eq("id", id)); },
    async answer(body) { ok(await sb.from("ikimiz_answers").upsert({ couple_id: S.couple.id, qdate: today(), user_id: S.user.id, body })); },
    async addPhoto(blob) {
      const path = `${S.couple.id}/${uid4()}.jpg`;
      ok(await sb.storage.from("ikimiz").upload(path, blob, { contentType: "image/jpeg" }));
      return ok(await sb.from("ikimiz_memories").insert({ couple_id: S.couple.id, path }).select().single());
    },
    async delPhoto(m) { await sb.storage.from("ikimiz").remove([m.path]); ok(await sb.from("ikimiz_memories").delete().eq("id", m.id)); },
    async updMem(id, p) { ok(await sb.from("ikimiz_memories").update(p).eq("id", id)); },
    live(cb) {
      const ch = sb.channel("ikimiz-" + S.couple.id);
      for (const t of ["ikimiz_msgs", "ikimiz_answers", "ikimiz_todo", "ikimiz_memories", "ikimiz_members", "ikimiz_couples"])
        ch.on("postgres_changes", { event: "*", schema: "public", table: t }, cb);
      ch.subscribe(); return ch;
    },
    async pushKey() { return ok(await sb.rpc("ikimiz_push_key")); },
    async pushSub(j, on) { ok(await sb.rpc("ikimiz_push_subscribe", { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_on: on })); },
    async prefs() { return ok(await sb.rpc("ikimiz_push_prefs")) || []; },
    async prefsSet(off) { ok(await sb.rpc("ikimiz_push_prefs_set", { p_off: off })); },
    async urls(paths) {
      if (!paths.length) return {};
      const data = ok(await sb.storage.from("ikimiz").createSignedUrls(paths, 3600));
      return Object.fromEntries(data.filter(x => x.signedUrl).map(x => [x.path, x.signedUrl]));
    }
  };
}

function demoApi() {
  const me = "u-me", her = "u-her", c = { id: "c1", invite_code: "KALP24", wedding_date: null };
  const ago = (d, h = 10) => { const x = new Date(); x.setDate(x.getDate() - d); x.setHours(h, 0, 0, 0); return x.toISOString(); };
  const inDays = n => { const x = today0(); x.setDate(x.getDate() + n); return dkey(x); };
  const sat = () => { const x = today0(); x.setDate(x.getDate() + ((6 - x.getDay() + 7) % 7 || 7) - 1); x.setHours(18); return x.toISOString(); };
  const db = {
    members: [{ user_id: me, couple_id: "c1", name: "Mihraç" }, { user_id: her, couple_id: "c1", name: "Hatice" }],
    notes: [
      { id: "n1", kind: "soz", body: "Cumartesi annesini birlikte ziyaret edeceğiz.", remind_at: sat(), use_for_ideas: false, done: false, created_at: ago(1) },
      { id: "n2", kind: "istedi", body: "Şu yeni açılan tatlıcıya bir gün gidelim.", remind_at: null, use_for_ideas: true, done: false, created_at: ago(8) },
      { id: "n3", kind: "sevdi", body: "Vitrindeki yeşil atkıyı beğendi, “pahalı” deyip geçti.", remind_at: null, use_for_ideas: true, done: false, created_at: ago(13) },
      { id: "n4", kind: "sevmedi", body: "Kalabalık mekânlarda yemek yemeyi sevmiyor.", remind_at: null, use_for_ideas: false, done: false, created_at: ago(21) }
    ],
    glog: [],
    days: [
      { id: "d2", title: "Hatice'nin doğum günü", day: inDays(71).replace(/^\d{4}/, "1996"), repeat: "yillik" },
      { id: "d3", title: "İlk buluşmamız", day: inDays(140).replace(/^\d{4}/, "2021"), repeat: "yillik" }
    ],
    msgs: [
      { id: "m1", user_id: her, body: "Dün bulaşıkları sen hallettin, fark ettim. Teşekkür ederim.", created_at: ago(0, 8) },
      { id: "m2", user_id: me, body: "Akşam yemeği bende, sen dinlen.", created_at: ago(1, 17) }
    ],
    todo: [
      { id: "t1", added_by: her, assignee: me, title: "Dönüşte ekmek al", due_at: (() => { const x = new Date(); x.setHours(19, 0, 0, 0); return x.toISOString(); })(), done: false, created_at: ago(0, 9) },
      { id: "t2", added_by: me, assignee: her, title: "Kargoyu teslim al", due_at: null, done: false, created_at: ago(1) },
      { id: "t3", added_by: her, assignee: null, title: "Sahilde uzun yürüyüş", due_at: null, done: false, created_at: ago(3) },
      { id: "t4", added_by: me, assignee: me, title: "Faturayı öde", due_at: null, done: true, done_by: me, done_at: ago(1, 12), created_at: ago(2) }
    ],
    mem: [], urls: {},
    ans: [{ user_id: her, body: "Geçen bahar Belgrad Ormanı'ndaki piknik. Hiç acelemiz yoktu.", qdate: dkey(new Date()) }]
  };
  c.wedding_date = inDays(23).replace(/^\d{4}/, String(new Date().getFullYear() - 3));
  let user = sessionStorage.getItem("ikimiz_demo_out") ? null : { id: me, email: "demo@ikimiz" };
  const w = ms => new Promise(r => setTimeout(r, ms));
  const find = (a, id) => a.find(x => x.id === id);
  return {
    async user() { return user; }, onAuth() {},
    async sendCode() { await w(300); }, async verify() { await w(300); user = { id: me }; sessionStorage.removeItem("ikimiz_demo_out"); },
    async signOut() { user = null; sessionStorage.setItem("ikimiz_demo_out", "1"); },
    async load() {
      const mine = db.ans.some(a => a.user_id === me);
      return { members: db.members, me: db.members[0], couple: { ...c }, notes: [...db.notes], glog: [...db.glog], days: [...db.days], msgs: [...db.msgs], todo: [...db.todo], mem: [...db.mem],
        q: { mine, partner: db.ans.some(a => a.user_id !== me), answers: mine ? db.ans : db.ans.filter(a => a.user_id === me) } };
    },
    async create() { return c.invite_code; }, async join() { return true; },
    async rename(name) { db.members[0].name = name; },
    async setWedding(day) { c.wedding_date = day; },
    async addNote(n) { const r = { id: uid4(), done: false, created_at: new Date().toISOString(), ...n }; db.notes.unshift(r); return r; },
    async updNote(id, p) { Object.assign(find(db.notes, id), p); },
    async delNote(id) { db.notes = db.notes.filter(x => x.id !== id); },
    async logG(key, status) { db.glog = db.glog.filter(x => x.key !== key); db.glog.push({ key, status, created_at: new Date().toISOString() }); },
    async addDay(d) { const r = { id: uid4(), ...d }; db.days.push(r); return r; },
    async updDay(id, p) { Object.assign(find(db.days, id), p); },
    async delDay(id) { db.days = db.days.filter(x => x.id !== id); },
    async addMsg(body) { const r = { id: uid4(), user_id: me, body, created_at: new Date().toISOString() }; db.msgs.unshift(r); return r; },
    async delMsg(id) { db.msgs = db.msgs.filter(x => x.id !== id); },
    async addTodo(t) { const r = { id: uid4(), added_by: me, assignee: null, due_at: null, done: false, done_by: null, done_at: null, created_at: new Date().toISOString(), ...t }; db.todo.unshift(r); return r; },
    async updTodo(id, p) { Object.assign(find(db.todo, id), p); },
    async delTodo(id) { db.todo = db.todo.filter(x => x.id !== id); },
    async answer(body) { db.ans = db.ans.filter(a => a.user_id !== me); db.ans.push({ user_id: me, body, qdate: dkey(new Date()) }); },
    async addPhoto(blob) { const path = "demo/" + uid4(); db.urls[path] = URL.createObjectURL(blob); const r = { id: uid4(), path, created_at: new Date().toISOString() }; db.mem.unshift(r); return r; },
    async delPhoto(m) { db.mem = db.mem.filter(x => x.id !== m.id); },
    async updMem(id, p) { Object.assign(find(db.mem, id), p); }, live() {},
    async urls(paths) { return Object.fromEntries(paths.map(p => [p, db.urls[p]])); },
    async pushKey() { return null; }, async pushSub() {}, async prefs() { return db.off || []; }, async prefsSet(off) { db.off = off; }
  };
}

const API = DEMO ? demoApi() : supaApi();

/* ---------------- hesaplar ---------------- */
function nextOcc(d) {
  const base = parseD(d.day), t = today0();
  if (d.repeat === "yok") return d.day;
  if (d.repeat === "aylik") {
    let x = new Date(t.getFullYear(), t.getMonth(), Math.min(base.getDate(), 28));
    if (x < t) x = new Date(t.getFullYear(), t.getMonth() + 1, Math.min(base.getDate(), 28));
    return dkey(x);
  }
  let x = new Date(t.getFullYear(), base.getMonth(), base.getDate());
  if (x < t) x = new Date(t.getFullYear() + 1, base.getMonth(), base.getDate());
  return dkey(x);
}
function upcoming() {
  return S.days.map(d => { const occ = nextOcc(d); return { ...d, occ, left: dayDiff(today0(), parseD(occ)) }; })
    .filter(d => d.left >= 0).sort((a, b) => a.left - b.left);
}
function marriage() {
  const w = S.couple?.wedding_date; if (!w) return null;
  const wd = parseD(w), t = today0(), days = dayDiff(wd, t);
  if (days < 0) return null;
  let y = t.getFullYear() - wd.getFullYear(), m = t.getMonth() - wd.getMonth();
  if (t.getDate() < wd.getDate()) m--; if (m < 0) { y--; m += 12; }
  const occ = nextOcc({ day: w, repeat: "yillik" }), left = dayDiff(t, parseD(occ));
  return { days, y, m, occ, left, nth: parseD(occ).getFullYear() - wd.getFullYear() };
}
const leftTxt = n => n === 0 ? "Bugün" : n === 1 ? "Yarın" : n + " gün";

function remindAt(kind) {
  const x = new Date();
  if (kind === "aksam") { x.setHours(19, 0, 0, 0); if (x < new Date()) x.setDate(x.getDate() + 1); return x.toISOString(); }
  if (kind === "yarin") { const t = today0(); t.setDate(t.getDate() + 1); t.setHours(9); return t.toISOString(); }
  if (kind === "ozelsaat") return S.ui.note.at || null;
  return null;
}
function remindLabel(n) {
  if (n.done) return "Yapıldı";
  if (!n.remind_at) return "";
  const d = new Date(n.remind_at);
  if (d < new Date()) return "Hatırlatıldı: " + fWhen(d);
  return "Hatırlatma: " + fWhen(d);
}
const dueNotes = () => { const end = today0(); end.setDate(end.getDate() + 1);
  return S.notes.filter(n => !n.done && n.remind_at && new Date(n.remind_at) < end); };

const glogMap = () => Object.fromEntries(S.glog.map(g => [g.key, g]));
function ideas() {
  const lg = glogMap(), fresh = k => { const g = lg[k]; return !g || (Date.now() - new Date(g.created_at)) > 30 * 864e5; };
  const fromNotes = S.notes.filter(n => !n.done && n.use_for_ideas !== false && (n.kind === "istedi" || n.kind === "sevdi") && !lg["n:" + n.id])
    .map(n => ({ key: "n:" + n.id, note: n.id, src: fDay.format(new Date(n.created_at)) + " notundan",
      title: n.kind === "istedi" ? "İstediğini gerçekleştir" : "Sevdiği şeyle sürpriz yap", desc: "“" + n.body + "”" }));
  const lib = ["kucuk", "orta"].flatMap(sz => IDEAS[sz].map(([title, desc], i) => ({ key: `l:${sz}:${i}`, src: "Küçük fikir", title, desc }))).filter(x => fresh(x.key));
  const off = lib.length ? dayIdx() % lib.length : 0;
  return [...fromNotes, ...lib.slice(off), ...lib.slice(0, off)];
}

/* ---------------- arayüz parçaları ---------------- */
const TABS = [["bugun", "Bugün", P.home], ["aklimda", "Aklımda", P.mark], ["gorevler", "Görevler", P.list], ["gunler", "Günler", P.cal], ["ikimiz", "İkimiz", P.chat]];
function tabs(on) {
  return `<nav class="tabs" aria-label="Ana menü">${TABS.map(([k, l, d]) => k === on
    ? `<a class="tab on" href="#/${k}" aria-current="page">${ic(d)}${l}</a>`
    : `<a class="tab" href="#/${k}" aria-label="${l}">${ic(d)}</a>`).join("")}</nav>`;
}
function avatars() {
  const p = partner();
  return `<button class="avs" data-a="profile" aria-label="Profil ve ayarlar">
    <span class="av" style="background:var(--plum)">${esc(myName().slice(0, 1).toUpperCase())}</span>
    <span class="av" style="background:${p ? "var(--rose)" : "#E9C3D1"}">${p ? esc(p.name.slice(0, 1).toUpperCase()) : "?"}</span></button>`;
}
const actBtns = (a, b, c) => `<div class="actions">
  <div class="cap"><button class="rb" data-a="${a}" aria-label="Geç">${ic(P.x)}</button>Geç</div>
  <div class="cap"><button class="rb big" data-a="${b[0]}" aria-label="${b[1]}">${ic(P.heart, "fill")}</button>${b[1]}</div>
  <div class="cap"><button class="rb" data-a="${c[0]}" aria-label="${c[1]}">${ic(P.arrow)}</button>${c[1]}</div></div>`;

/* ---------------- bildirimler ---------------- */
const PUSH = { st: "?", off: [], busy: false };
const PUSH_CATS = [["hatirlatma", "Hatırlatmalar", "Notlar, görevler, özel günler"], ["es", "Eşinden gelenler", "Görev, not, yanıt, fotoğraf"],
  ["jest", "Günün jesti", "Her gün 12.30"], ["soru", "Günün sorusu", "Yanıtlamadıysan 21.00"]];
const isIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isApp = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const pushOk = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const b64u = s => { s = s.replace(/-/g, "+").replace(/_/g, "/"); const r = atob(s + "===".slice((s.length + 3) % 4)); return Uint8Array.from(r, c => c.charCodeAt(0)); };
const lsGet = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
async function pushCheck() {
  if (DEMO) { PUSH.st = lsGet("ikimiz_demo_push") ? "acik" : "kapali"; PUSH.off = await API.prefs(); return; }
  if (!pushOk()) { PUSH.st = isIOS() && !isApp() ? "ios" : "yok"; return; }
  if (Notification.permission === "denied") { PUSH.st = "red"; return; }
  try { const r = await navigator.serviceWorker.ready; const sub = await r.pushManager.getSubscription(); PUSH.st = sub ? "acik" : "kapali"; }
  catch (_) { PUSH.st = "kapali"; }
  if (PUSH.st === "acik") {
    PUSH.off = await API.prefs().catch(() => []);
    // abonelik her açılışta sunucuyla eşitlenir (telefon değişse de kaybolmasın)
    try { const r = await navigator.serviceWorker.ready; const sub = await r.pushManager.getSubscription(); if (sub) await API.pushSub(sub.toJSON(), true); } catch (_) {}
  }
}
async function pushOn() {
  if (DEMO) { lsSet("ikimiz_demo_push", "1"); PUSH.st = "acik"; toast("Deneme modu: gerçekte burada izin istenir."); render(); return; }
  if (PUSH.st === "ios") { toast("Önce ana ekrana ekle, sonra oradan aç."); return; }
  if (!pushOk()) { toast("Bu tarayıcı bildirim desteklemiyor."); return; }
  PUSH.busy = true; render();
  try {
    const perm = await Notification.requestPermission();
    if (perm !== "granted") { PUSH.st = perm === "denied" ? "red" : "kapali"; toast(perm === "denied" ? "Bildirim izni kapalı, telefon ayarlarından açabilirsin." : "İzin verilmedi."); return; }
    const reg = await navigator.serviceWorker.ready, key = await API.pushKey();
    const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(key) });
    await API.pushSub(sub.toJSON(), true);
    PUSH.st = "acik"; PUSH.off = await API.prefs().catch(() => []); toast("Bildirimler açık.");
  } catch (e) { console.error(e); toast("Bildirim açılamadı. Biraz sonra tekrar dene."); }
  finally { PUSH.busy = false; render(); if (document.querySelector(".sheetBg")) A.profile(); }
}
async function pushOff() {
  if (DEMO) { localStorage.removeItem("ikimiz_demo_push"); PUSH.st = "kapali"; render(); return; }
  PUSH.busy = true;
  try { const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
    if (sub) { await API.pushSub(sub.toJSON(), false).catch(() => {}); await sub.unsubscribe(); }
    PUSH.st = "kapali"; toast("Bildirimler kapandı.");
  } catch (_) { toast("Kapatılamadı."); } finally { PUSH.busy = false; render(); }
}
function pushCard() {
  if (lsGet("ikimiz_push_skip") || !["kapali", "ios"].includes(PUSH.st)) return "";
  const ios = PUSH.st === "ios";
  return `<section class="card" style="flex-direction:row;align-items:flex-start;gap:12px">
    <span style="width:44px;height:44px;border-radius:50%;background:var(--rose-l);color:var(--rose);display:flex;align-items:center;justify-content:center;flex:none">${ic(P.bell)}</span>
    <div style="display:flex;flex-direction:column;gap:8px;flex:1">
      <p style="font-weight:600">${ios ? "Bildirim için ana ekrana ekle" : "Bildirimleri aç"}</p>
      <p class="sub" style="font-size:13px;line-height:1.45">${ios ? "iPhone'da Safari'nin altındaki Paylaş › Ana Ekrana Ekle. Sonra İkimiz'i oradan aç." : `Hatırlatmalar ve ${esc(abl(pName()))} gelenler telefonuna gelsin.`}</p>
      <div style="display:flex;gap:8px">${ios ? "" : `<button class="btn sm" data-a="pushOn" ${PUSH.busy ? "disabled" : ""}>Aç</button>`}
        <button class="btn sm ghost" data-a="pushSkip">${ios ? "Tamam" : "Sonra"}</button></div></div></section>`;
}
function pushSettings() {
  const st = PUSH.st;
  const head = { acik: "Açık", kapali: "Kapalı", red: "İzin kapalı. Telefon ayarlarından İkimiz'e izin ver.",
    ios: "iPhone'da önce ana ekrana ekleyip oradan açmalısın.", yok: "Bu tarayıcı bildirim desteklemiyor.", "?": "" }[st];
  return `<div class="field"><p class="lbl">Bildirimler</p>
    <div class="card" style="gap:4px">
      <div class="hdr"><p style="font-weight:600">${head}</p>
        ${st === "acik" ? `<button class="link" data-a="pushOff">Kapat</button>` : st === "kapali" ? `<button class="btn sm" data-a="pushOn" ${PUSH.busy ? "disabled" : ""}>Aç</button>` : ""}</div>
      ${st === "acik" ? PUSH_CATS.map(([k, l, d]) => `<label class="steps" style="display:block"><span style="display:flex;align-items:center;gap:12px;min-height:44px">
        <input type="checkbox" data-a="pushCat" data-v="${k}" ${PUSH.off.includes(k) ? "" : "checked"}>
        <span style="display:flex;flex-direction:column"><span style="font-size:14px;font-weight:600">${l}</span><span class="sub" style="font-size:12px">${d}</span></span></span></label>`).join("")
        + `<p class="sub" style="font-size:12px;margin-top:4px">Gece 23.00 ile 08.00 arası bildirim gelmez.</p>` : ""}
    </div></div>`;
}

/* ---------------- ekranlar ---------------- */
function vBugun() {
  const all = ideas(), idea = all.length ? all[S.ui.ji % all.length] : null;
  const myTasks = S.todo.filter(t => !t.done && (t.assignee === S.user.id || !t.assignee)).sort(byDue);
  const due = dueNotes();
  const u = upcoming()[0], mr = marriage();
  const q = S.q;
  const qTxt = !partner() ? "Eşin katılınca başlar" : q.mine && q.partner ? "İkiniz de yazdınız" : q.mine ? `${esc(pName())} bekleniyor` : q.partner ? `${esc(pName())} yanıtladı` : "Henüz yanıt yok";
  return `<main class="screen">
    <header class="hdr"><div><p class="sub" style="font-weight:500">${esc(fLong.format(new Date()))}</p>
      <h1>Merhaba ${esc(myName())}</h1></div>${avatars()}</header>
    ${pushCard()}
    ${due.length ? `<section class="card" style="border:1.5px solid var(--rose)">
      <div class="meta"><span class="t-rose">Unutma</span><span class="t-mute">${due.length > 1 ? due.length + " not" : ""}</span></div>
      <p class="body">${esc(due[0].body)}</p>
      <div style="display:flex;gap:8px"><button class="btn sm" data-a="noteDone" data-id="${due[0].id}">Tamam, hallettim</button>
      <a class="btn sm ghost" href="#/aklimda">Hepsini gör</a></div></section>` : ""}
    <div class="deck"><section class="hero slide">${bgHeart}
      <span class="chip">Bugünün küçük jesti</span>
      ${idea ? `<div style="display:flex;flex-direction:column;gap:8px"><p class="tag" style="color:var(--rose-l)">${esc(idea.src)}</p>
        <h2>${esc(idea.title)}</h2><p class="lead">${esc(idea.desc)}</p></div>`
      : `<div><h2>Bugünlük bu kadar</h2><p class="lead">Aklımda'ya not ekledikçe yeni fikirler gelir.</p></div>`}
    </section></div>
    ${idea ? actBtns("gSkip", ["gDo", "Yaptım"], ["gNext", "Başka fikir"]) : ""}
    ${myTasks.length ? `<section class="card" style="gap:2px"><div class="hdr"><p class="tag t-rose">Görevlerin</p>
      <a href="#/gorevler" class="link" style="display:flex;align-items:center">Hepsi (${myTasks.length})</a></div>
      ${myTasks.slice(0, 3).map(t => taskRow(t, true)).join("")}</section>` : ""}
    <div class="grid2">
      ${mr ? `<a class="stat" href="#/gunler" style="background:var(--plum-l)">
        <span class="tag t-plum">Evlisiniz</span><b>${nf(mr.days)} gün</b>
        <small>${mr.left === 0 ? "Yıl dönümünüz bugün" : `Yıl dönümüne ${mr.left} gün`}</small></a>`
      : `<button class="stat" data-a="wedPick" style="background:var(--plum-l);border:0;text-align:left;font:inherit">
        <span class="tag t-plum">Evliliğiniz</span><b>Tarih ekle</b><small>Kaç gündür evlisiniz?</small></button>`}
      <a class="stat" href="#/ikimiz" style="background:#fff;box-shadow:var(--shadow)">
        <span class="tag t-rose">Günün sorusu</span><b>${q.mine && q.partner ? "Açıldı" : q.partner ? "Sıra sende" : q.mine ? "Yazdın" : "Bugün"}</b>
        <small>${qTxt}</small></a>
    </div>
    ${u && u.left <= 30 ? `<a class="row" href="#/gunler" style="color:var(--ink)"><div><p class="t">${esc(u.title)}</p>
      <p class="s">${esc(fLong.format(parseD(u.occ)))}</p></div><span class="tag t-plum" style="font-size:13px">${leftTxt(u.left)}</span></a>` : ""}
    <a class="btn ghost" href="#/not">${ic(P.plus)} Az önce bir şey söyledi</a>
  </main>${tabs("bugun")}`;
}

function vAklimda() {
  const chips = ["Hepsi", ...Object.values(KIND)];
  const f = S.ui.filter;
  const list = S.notes.filter(n => f === "Hepsi" || KIND_LBL[n.kind] === f);
  return `<main class="screen">
    <header class="hdrCol"><h1>Aklımda</h1><p class="sub" style="display:flex;align-items:center;gap:6px">${ic(P.lock)}Burayı yalnızca sen görürsün</p></header>
    <div class="pills scroll">${chips.map(c => `<button class="pill ${c === f ? "on" : ""}" data-a="filter" data-v="${c}">${c}</button>`).join("")}</div>
    ${list.length ? list.map(n => `<button class="card" data-a="noteMenu" data-id="${n.id}" style="border:0;text-align:left;${n.done ? "opacity:.6" : ""}">
      <div class="meta" style="width:100%"><span class="${KIND_CLS[n.kind]}">${KIND_LBL[n.kind]}</span><span class="t-mute">${when(n.created_at)}</span></div>
      <p class="body">${esc(n.body)}</p>${remindLabel(n) ? `<p class="tag ${n.remind_at && !n.done ? "t-plum" : "t-mute"}">${esc(remindLabel(n))}</p>` : ""}</button>`).join("")
    : `<p class="empty">${f === "Hepsi" ? `${esc(pName())} bir şey istediğinde, sevdiğinde ya da ona bir söz verdiğinde buraya yaz. Sonra sana zamanında hatırlatırım.` : "Bu türde not yok."}</p>`}
  </main>
  <a class="fab" href="#/not" aria-label="Yeni not ekle">${ic(P.plus)}</a>${tabs("aklimda")}`;
}

function vNot() {
  const u = S.ui.note;
  const rems = [["aksam", "Bu akşam"], ["yarin", "Yarın sabah"], ["ozelsaat", u.at ? fWhen(new Date(u.at)) : "Gün ve saat seç"], ["yok", "Hatırlatma yok"]];
  const at = u.rem !== "yok" && remindAt(u.rem);
  return `<main class="screen noTab">
    <button class="back" data-a="back">${ic(P.back)}Vazgeç</button>
    <header class="hdrCol"><h1>Ne dedi?</h1><p class="sub" style="font-size:14px">Duyduğun anda yaz, on saniye sürer.</p></header>
    <div class="field"><label class="lbl" for="nb">${esc(gen(pName()))} söylediği</label>
      <textarea id="nb" class="inp" rows="3" maxlength="1000" placeholder="Örneğin: Kışlık botlarım eskidi, yenisini almam lazım.">${esc(u.body || "")}</textarea></div>
    <div class="field"><p class="lbl">Bu ne?</p><div class="pills">${Object.entries(KIND).map(([k, l]) =>
      `<button class="pill ${u.kind === k ? "on" : ""}" data-a="nKind" data-v="${k}">${l}</button>`).join("")}</div></div>
    <div class="field"><p class="lbl">Ne zaman hatırlatayım?</p><div class="pills">${rems.map(([k, l]) =>
      `<button class="pill ${u.rem === k ? "on" : ""}" data-a="nRem" data-v="${k}">${k === "ozelsaat" ? ic(P.cal) + " " : ""}${esc(l)}</button>`).join("")}</div>
      ${at ? `<p class="sub" style="color:var(--plum-d);font-weight:600">Hatırlatacağım: ${esc(fWhen(new Date(at)))}</p>` : ""}</div>
    <button class="btn" data-a="saveNote" style="margin-top:8px">Aklıma yaz</button>
  </main>`;
}

function vGunler() {
  const up = upcoming(), mr = marriage();
  const giftN = S.notes.filter(n => !n.done && (n.kind === "sevdi" || n.kind === "istedi")).length;
  const rep_ = d => d.repeat === "yillik" ? "her yıl" : d.repeat === "aylik" ? "her ay" : "bir kez";
  return `<main class="screen">
    <header class="hdr"><h1>Özel günler</h1>
      <button class="rb" style="width:44px;height:44px;margin:0;background:var(--ink);color:#fff" data-a="dayNew" aria-label="Özel gün ekle">${ic(P.plus)}</button></header>
    ${mr ? `<div class="deck"><section class="hero plum slide" style="min-height:0">${bgHeart}
        <span class="chip">Evliliğiniz</span>
        <div><p style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap"><span style="font:700 54px/1 var(--serif)">${nf(mr.days)}</span>
          <span class="lead" style="font-size:18px">gündür evlisiniz</span></p>
          <p class="lead" style="margin-top:8px">${mr.y || mr.m ? [mr.y ? mr.y + " yıl" : "", mr.m ? mr.m + " ay" : ""].filter(Boolean).join(", ") : "Yeni evlisiniz"}</p></div>
        <div style="background:rgba(255,255,255,.16);border-radius:18px;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;gap:10px">
          <span style="font-size:14px;font-weight:600">${mr.left === 0 ? mr.nth + ". yıl dönümünüz" : mr.nth + ". yıl dönümünüze"}</span>
          <span style="font:700 20px var(--serif)">${mr.left === 0 ? "Bugün" : mr.left + " gün"}</span></div>
      </section></div>`
    : `<div class="deck"><section class="hero plum">${bgHeart}<span class="chip">Evliliğiniz</span>
        <div><h2>Evlilik tarihinizi ekleyin</h2><p class="lead">Kaç gündür evli olduğunuzu ve yıl dönümünüze kalan günü burada görürsünüz.</p></div>
        <button class="btn" style="background:#fff;color:var(--plum-d)" data-a="wedPick">${ic(P.cal)} Tarihi seç</button></section></div>`}
    <h3 style="font-size:17px;margin-top:4px">Diğer özel günler</h3>
    ${up.length ? up.map(d => `<button class="row" data-a="dayMenu" data-id="${d.id}" style="border:0;text-align:left;font:inherit">
      <div><p class="t">${esc(d.title)}</p><p class="s">${esc(fLong.format(parseD(d.occ)))} · ${rep_(d)}</p></div>
      <span class="tag t-plum" style="font-size:13px;white-space:nowrap">${leftTxt(d.left)}</span></button>`).join("")
    : `<p class="empty">Doğum günü, ilk buluşma gibi günleri ekle. 1 hafta ve 1 gün kala hatırlatırım.</p>`}
    ${giftN ? `<a href="#/aklimda" data-a="filterGo" data-v="Sevdi" style="font-size:14px;font-weight:600;min-height:44px;display:flex;align-items:center">Notlarında ${giftN} hediye fikri var</a>` : ""}
    ${mr ? `<button class="link" data-a="wedPick" style="align-self:flex-start">Evlilik tarihini değiştir</button>` : ""}
  </main>${tabs("gunler")}`;
}

function inviteCard() {
  return `<section class="card" style="border:1.5px dashed var(--rose)">
    <p class="tag t-rose">Eşini davet et</p><h3 style="font-size:19px">Davet kodun: <span style="letter-spacing:.12em">${esc(S.couple?.invite_code || "")}</span></h3>
    <p class="sub" style="font-size:14px;line-height:1.45">Bu adresi telefonunda açsın, giriş yapıp “Davet kodum var” desin.</p>
    <button class="btn sm" data-a="share">${ic(P.share)} Daveti gönder</button></section>`;
}
function vIkimiz() {
  const q = S.q, p = partner();
  const mine = q.answers.find(a => a.user_id === S.user.id), his = q.answers.find(a => a.user_id !== S.user.id);
  return `<main class="screen">
    <header class="hdr"><div class="hdrCol"><h1>İkimiz</h1><p class="sub">Burayı ikiniz de görürsünüz.</p></div>${avatars()}</header>
    ${!p ? inviteCard() : ""}
    <section class="card"><p class="tag t-rose">Günün sorusu</p><h2 style="font-size:20px;line-height:1.3">${esc(todayQ())}</h2>
      ${!q.mine ? `${q.partner ? `<div class="lock">${ic(P.lock)}<p>${esc(pName())} yanıtladı. Sen yazınca açılır.</p></div>` : ""}
        <label class="lbl" for="qa">Senin yanıtın</label>
        <textarea id="qa" class="inp" rows="2" maxlength="1000" placeholder="Bir iki cümle yeter"></textarea>
        <button class="btn" data-a="answer">${q.partner ? "Gönder ve onunkini gör" : "Gönder"}</button>`
      : `<p class="tag t-mute">Sen</p><div class="ans">${esc(mine?.body)}</div>
        ${his ? `<p class="tag t-plum">${esc(pName())}</p><div class="ans" style="background:var(--plum-l)">${esc(his.body)}</div>`
          : `<div class="lock">${ic(P.lock)}<p>${p ? `${esc(pName())} yanıtlayınca ikiniz de görürsünüz.` : "Eşin katılınca o da yanıtlayabilecek."}</p></div>`}`}
    </section>
    <div class="hdr"><h3 style="font-size:17px">Küçük notlar</h3><button class="link" data-a="msgNew">Not bırak</button></div>
    ${S.msgs.length ? S.msgs.map(m => { const me = m.user_id === S.user.id; return `<article class="bubble ${me ? "me" : ""}">
      <div style="display:flex;justify-content:space-between;gap:8px"><p class="body">${esc(m.body)}</p>
      ${me ? `<button class="x" data-a="msgDel" data-id="${m.id}" aria-label="Notu sil">${ic(P.x)}</button>` : ""}</div>
      <p class="tag ${me ? "t-mute" : "t-plum"}">${me ? "Sen" : esc(pName())} · ${whenT(m.created_at)}</p></article>`; }).join("")
    : `<p class="empty">Bir teşekkür, bir “iyi ki varsın”. İlk notu sen bırak.</p>`}
    <div class="hdr"><h3 style="font-size:17px">Anılar</h3><span class="sub">${S.mem.length ? S.mem.length + " fotoğraf" : ""}</span></div>
    <div class="photos">
      <label class="photo add" aria-label="Fotoğraf ekle">${ic(P.plus)}<input type="file" accept="image/*" data-a="photoAdd" class="sr" multiple></label>
      ${S.mem.map(m => `<button class="photo" data-a="photoView" data-id="${m.id}" aria-label="${esc(m.caption || "Fotoğrafı aç")}">${S.urls[m.path] ? `<img src="${esc(S.urls[m.path])}" alt="" loading="lazy">` : ""}</button>`).join("")}
    </div>
  </main>${tabs("ikimiz")}`;
}

const byDue = (a, b) => (a.due_at || "9999").localeCompare(b.due_at || "9999") || b.created_at.localeCompare(a.created_at);
function taskRow(t, compact = false) {
  const me = S.user.id, late = !t.done && t.due_at && new Date(t.due_at) < new Date();
  const from = t.added_by === me ? (t.assignee === me ? "" : "Sen verdin") : `${esc(pName())} verdi`;
  const meta = t.done ? `Tamamlandı${t.done_by ? " · " + (t.done_by === me ? "sen" : esc(pName())) : ""}`
    : [t.due_at ? (late ? "Gecikti · " : "") + esc(fWhen(new Date(t.due_at))) : "", compact && !t.assignee ? "Birlikte" : "", from].filter(Boolean).join(" · ");
  return `<div class="${compact ? "trow" : "row trow"}" ${t.done ? 'style="opacity:.6"' : ""}>
    <label class="tchk"><input type="checkbox" data-a="taskDone" data-id="${t.id}" ${t.done ? "checked" : ""} aria-label="${esc(t.title)}: tamamlandı"></label>
    <button class="tbody" data-a="taskEdit" data-id="${t.id}"><p class="t" ${t.done ? 'style="text-decoration:line-through"' : ""}>${esc(t.title)}</p>
      ${meta ? `<p class="s" ${late ? 'style="color:var(--rose-d);font-weight:600"' : ""}>${meta}</p>` : ""}</button></div>`;
}
function vGorevler() {
  const me = S.user.id, open = S.todo.filter(t => !t.done).sort(byDue);
  const done = S.todo.filter(t => t.done).sort((a, b) => (b.done_at || "").localeCompare(a.done_at || ""));
  const groups = [["Sana", open.filter(t => t.assignee === me)], [partner() ? dat(pName()) : "", open.filter(t => t.assignee && t.assignee !== me)], ["Birlikte", open.filter(t => !t.assignee)]];
  return `<main class="screen">
    <header class="hdrCol"><h1>Görevler</h1><p class="sub">Birbirinize görev verin; bitince haber gelir.</p></header>
    ${open.length ? groups.filter(g => g[1].length).map(([h, list]) => `<h3 style="font-size:17px;margin-top:4px">${esc(h)}</h3>${list.map(t => taskRow(t)).join("")}`).join("")
      : `<p class="empty">Henüz görev yok. Sağ alttaki artıyla ${partner() ? esc(dat(pName())) + " ilk görevi ver" : "ilk görevi ekle"}.</p>`}
    ${done.length ? `<details><summary class="tag t-mute" style="min-height:44px;display:flex;align-items:center;cursor:pointer">Tamamlananlar (${done.length})</summary>
      <div style="display:flex;flex-direction:column;gap:10px">${done.slice(0, 30).map(t => taskRow(t)).join("")}</div></details>` : ""}
  </main>
  <button class="fab" data-a="taskNew" aria-label="Görev ver">${ic(P.plus)}</button>${tabs("gorevler")}`;
}
function dueFor(kind) {
  const x = new Date();
  if (kind === "aksam") { x.setHours(19, 0, 0, 0); if (x < new Date()) x.setDate(x.getDate() + 1); return x.toISOString(); }
  if (kind === "yarin") { const t = today0(); t.setDate(t.getDate() + 1); t.setHours(10); return t.toISOString(); }
  return null;
}
function taskSheet() {
  const dr = S.ui.td, p = partner();
  const whos = [...(p ? [["o", dat(pName())]] : []), ["ben", "Bana"], ["biz", "Birlikte"]];
  const whens = [["yok", "Zamansız"], ["aksam", "Bu akşam"], ["yarin", "Yarın"], ["ozel", dr.when === "ozel" && dr.due ? fWhen(new Date(dr.due)) : "Gün ve saat seç"]];
  sheet(`<h2 style="font-size:22px">${dr.id ? "Görevi düzenle" : "Görev ver"}</h2>
    <div class="field"><label class="lbl" for="tt">Ne yapılacak?</label><input id="tt" class="inp" maxlength="120" value="${esc(dr.title)}" placeholder="Örneğin: Dönüşte ekmek al"></div>
    <div class="field"><p class="lbl">Kime?</p><div class="pills">${whos.map(([k, l]) => `<button class="pill ${dr.who === k ? "on" : ""}" data-a="tdWho" data-v="${k}">${esc(l)}</button>`).join("")}</div></div>
    <div class="field"><p class="lbl">Ne zamana?</p><div class="pills">${whens.map(([k, l]) => `<button class="pill ${dr.when === k ? "on" : ""}" data-a="tdWhen" data-v="${k}">${k === "ozel" ? ic(P.cal) + " " : ""}${esc(l)}</button>`).join("")}</div>
      ${dr.when !== "yok" && dr.due ? `<p class="sub" style="color:var(--plum-d);font-weight:600">Zamanı gelince hatırlatırım: ${esc(fWhen(new Date(dr.due)))}</p>` : ""}</div>
    <button class="btn" data-a="tdSave">${dr.id ? "Kaydet" : dr.who === "o" ? "Görevi gönder" : "Ekle"}</button>
    ${dr.id ? `<button class="link" data-a="tdDel" style="align-self:center">Görevi sil</button>` : ""}`, null, !dr.id && !dr.title);
}

/* ---------------- giriş ve eşleşme ---------------- */
const welcomeArt = `<svg class="big" viewBox="0 0 24 24" aria-hidden="true"><path d="${P.heart}"/></svg><svg class="big2" viewBox="0 0 24 24" aria-hidden="true"><path d="${P.heart}"/></svg>`;
function vLogin() {
  const a = S.auth;
  return `<main class="welcome">${welcomeArt}
    <div style="position:relative;display:flex;flex-direction:column;gap:12px"><h1>İkimiz</h1>
      <p class="lead">Söylediklerini unutma, küçük jestleri kaçırma. Yalnızca ikinize ait küçük bir yer.</p></div>
    ${a.step === "email" ? `<div class="field" style="position:relative"><label class="lbl" for="em">E-posta adresin</label>
        <input id="em" class="inp" type="email" autocomplete="email" inputmode="email" value="${esc(a.email)}" placeholder="ornek@mail.com"></div>
      <button class="btn" data-a="sendCode" ${a.busy ? "disabled" : ""}>${a.busy ? "Gönderiliyor…" : "Giriş kodu gönder"}</button>`
    : `<div class="field" style="position:relative"><label class="lbl" for="cd">${esc(a.email)} adresine gelen kod</label>
        <input id="cd" class="inp" inputmode="numeric" autocomplete="one-time-code" maxlength="10" style="letter-spacing:.3em;font-size:22px;text-align:center" placeholder="••••••"></div>
      <p class="sub" style="position:relative">E-postadaki bağlantıya değil, koda bak. Gelmediyse istenmeyen kutusuna göz at.</p>
      <button class="btn" data-a="verify" ${a.busy ? "disabled" : ""}>${a.busy ? "Kontrol ediliyor…" : "Giriş yap"}</button>
      <button class="link" data-a="authBack" style="align-self:center">Başka adres</button>`}
    ${a.err ? `<p class="t-rose" style="font-size:14px;font-weight:600;position:relative" role="alert">${esc(a.err)}</p>` : ""}
  </main>`;
}
function vPair() {
  const p = S.pair;
  if (p.code) return `<main class="welcome">${welcomeArt}
    <div style="position:relative;display:flex;flex-direction:column;gap:12px"><h1>Hazırsınız</h1>
      <p class="lead">Davet kodunuz aşağıda. Eşin bu adresi açıp giriş yapsın ve “Davet kodum var” desin.</p></div>
    <div class="card" style="align-items:center;position:relative"><p class="tag t-mute">Davet kodu</p>
      <p style="font:700 36px var(--serif);letter-spacing:.14em">${esc(p.code)}</p></div>
    <button class="btn ghost" data-a="share">${ic(P.share)} Daveti gönder</button>
    <button class="btn" data-a="pairDone">Uygulamaya geç</button></main>`;
  return `<main class="welcome">${welcomeArt}
    <div style="position:relative;display:flex;flex-direction:column;gap:12px"><h1>Hoş geldin</h1>
      <p class="lead">Önce adını yaz. Sonra yeni bir başlangıç yap ya da eşinin gönderdiği kodu gir.</p></div>
    <div class="field" style="position:relative"><label class="lbl" for="nm">Adın</label>
      <input id="nm" class="inp" maxlength="40" autocomplete="given-name" placeholder="Adın"></div>
    ${p.mode === "join" ? `<div class="field" style="position:relative"><label class="lbl" for="ic">Davet kodu</label>
        <input id="ic" class="inp" maxlength="6" autocapitalize="characters" style="letter-spacing:.3em;text-transform:uppercase" placeholder="KOD"></div>
      <button class="btn" data-a="join" ${p.busy ? "disabled" : ""}>Katıl</button>
      <button class="link" data-a="pairMode" data-v="" style="align-self:center">Geri</button>`
    : `<button class="btn" data-a="create" ${p.busy ? "disabled" : ""}>Yeni başla</button>
      <button class="btn ghost" data-a="pairMode" data-v="join">Davet kodum var</button>`}
    ${p.err ? `<p class="t-rose" style="font-size:14px;font-weight:600;position:relative" role="alert">${esc(p.err)}</p>` : ""}
  </main>`;
}

/* ---------------- yönlendirme ve çizim ---------------- */
const route = () => (location.hash.replace(/^#\//, "") || "bugun").split("?")[0];
const VIEWS = { bugun: vBugun, aklimda: vAklimda, not: vNot, gorevler: vGorevler, gunler: vGunler, ikimiz: vIkimiz, birlikte: vIkimiz, jestler: vBugun };
function render() {
  const bar = DEMO ? `<div class="demoBar">Deneme modu: veriler kaydedilmez</div>` : "";
  if (!S.ready) { $app.innerHTML = bar + `<main class="welcome" style="justify-content:center;align-items:center">${welcomeArt}<h1 style="position:relative">İkimiz</h1></main>`; return; }
  if (!S.user) { $app.innerHTML = bar + vLogin(); return; }
  if (!S.me || S.pair.code) { $app.innerHTML = bar + vPair(); return; }
  const v = VIEWS[route()] || vBugun;
  $app.innerHTML = bar + v();
}
window.addEventListener("hashchange", () => { document.querySelectorAll(".sheetBg,.viewer").forEach(x => x.remove()); if (route() !== "not") S.ui.note = { kind: "istedi", rem: "yok", ideas: true }; render(); window.scrollTo(0, 0); });

/* ---------------- yükleme ---------------- */
async function loadAll() {
  if (!S.user) return;
  const d = await API.load(S.user.id);
  Object.assign(S, { members: d.members, me: d.me });
  if (d.me) Object.assign(S, { couple: d.couple, notes: d.notes, glog: d.glog, days: d.days, msgs: d.msgs, todo: d.todo, mem: sortMem(d.mem), q: d.q });
  if (d.me && d.couple && !S.live) { try { S.live = API.live(liveRefresh); } catch (_) {} }
  const need = S.mem.map(m => m.path).filter(p => !S.urls[p]);
  if (need.length) API.urls(need).then(u => { Object.assign(S.urls, u); if (route() === "birlikte") render(); }).catch(() => {});
}
const memWhen = m => m.taken_on || m.created_at.slice(0, 10);
const sortMem = a => [...a].sort((x, y) => memWhen(y).localeCompare(memWhen(x)) || y.created_at.localeCompare(x.created_at));
/* canlı güncelleme: eşin bir şey eklediğinde ekran kendiliğinden yenilenir; yazı yazarken ya da alt sayfa açıkken bekler */
let liveT, livePending = false;
function liveRefresh() {
  clearTimeout(liveT);
  liveT = setTimeout(async () => {
    const a = document.activeElement;
    if (document.querySelector(".sheetBg,.viewer") || (a && /INPUT|TEXTAREA/.test(a.tagName) && a.value)) { livePending = true; return; }
    livePending = false;
    const y = window.scrollY;
    try { await loadAll(); lastLoad = Date.now(); render(); window.scrollTo(0, y); } catch (_) {}
  }, 600);
}
async function boot() {
  try { S.user = await API.user(); if (S.user) await loadAll(); }
  catch (e) { console.error(e); toast("Bağlantı kurulamadı, internetini kontrol et."); }
  S.ready = true; render();
  if (S.me) pushCheck().then(render).catch(() => {});
  API.onAuth(async u => { const was = S.user?.id; S.user = u; if (u && u.id !== was) { await loadAll().catch(() => {}); render(); } if (!u && was) render(); });
}
let lastLoad = Date.now();
document.addEventListener("visibilitychange", async () => {
  if (document.visibilityState !== "visible" || !S.user || !S.me || document.querySelector(".sheetBg")) return;
  if (Date.now() - lastLoad < 15000) return; lastLoad = Date.now();
  const a = document.activeElement; if (a && /INPUT|TEXTAREA/.test(a.tagName) && a.value) return;
  try { await loadAll(); render(); } catch (_) {}
});

/* ---------------- geri bildirim ---------------- */
let toastT;
function toast(msg) {
  document.querySelector(".toast")?.remove(); clearTimeout(toastT);
  const t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); t.textContent = msg;
  document.body.appendChild(t); toastT = setTimeout(() => t.remove(), 2600);
}
const errMsg = e => {
  const m = String(e?.message || e || "");
  if (/kod_yok/.test(m)) return "Bu davet kodu bulunamadı.";
  if (/cift_dolu/.test(m)) return "Bu çiftte zaten iki kişi var.";
  if (/zaten_eslesmis/.test(m)) return "Zaten bir çifte bağlısın.";
  if (/expired|invalid/i.test(m)) return "Kod hatalı ya da süresi dolmuş.";
  if (/rate|security purposes/i.test(m)) return "Çok sık denendi, biraz bekleyip tekrar dene.";
  return "Bir şeyler ters gitti. Tekrar dener misin?";
};
async function run(fn, okMsg) {
  try { await fn(); if (okMsg) toast(okMsg); } catch (e) { console.error(e); toast(errMsg(e)); }
  render();
}

/* ---------------- alt sayfalar ---------------- */
function sheet(html, onReady, focus = true) {
  closeSheet();
  const bg = document.createElement("div"); bg.className = "sheetBg";
  bg.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><span class="grab" aria-hidden="true"></span>${html}</div>`;
  bg.addEventListener("click", e => { if (e.target === bg) closeSheet(); });
  document.body.appendChild(bg); onReady && onReady(bg);
  const f = focus && bg.querySelector("input:not([type=checkbox]),textarea"); if (f) setTimeout(() => f.focus(), 60);
}
const closeSheet = () => { document.querySelectorAll(".sheetBg,.viewer").forEach(x => x.remove()); if (livePending) liveRefresh(); };
document.addEventListener("keydown", e => { if (e.key === "Escape") closeSheet(); });
document.addEventListener("focusout", () => { if (livePending) setTimeout(liveRefresh, 50); });

/* ---------------- olaylar ---------------- */
const byId = (a, id) => a.find(x => x.id === id);
async function logGesture(it, status) {
  await API.logG(it.key, status);
  S.glog = S.glog.filter(g => g.key !== it.key); S.glog.push({ key: it.key, status, created_at: new Date().toISOString() });
  if (status === "yapildi" && it.note) { await API.updNote(it.note, { done: true }); const n = byId(S.notes, it.note); if (n) n.done = true; }
}
const A = {
  back: () => history.length > 1 ? history.back() : (location.hash = "#/aklimda"),
  filter: el => { S.ui.filter = el.dataset.v; render(); },
  filterGo: el => { S.ui.filter = el.dataset.v; },
  gNext: () => { S.ui.ji++; render(); },
  gSkip: () => { const all = ideas(); run(() => logGesture(all[S.ui.ji % all.length], "gecildi")); },
  gDo: () => { const all = ideas(); run(() => logGesture(all[S.ui.ji % all.length], "yapildi"), "Ne güzel. Bir sonraki hazır."); },
  nKind: el => { keepNote(); S.ui.note.kind = el.dataset.v; render(); },
  nRem: el => {
    keepNote(); const v = el.dataset.v;
    if (v === "ozelsaat") {
      openPicker({ title: "Ne zaman hatırlatayım?", value: S.ui.note.at ? new Date(S.ui.note.at) : null, time: true, min: new Date(),
        onPick: x => { S.ui.note.at = x.toISOString(); S.ui.note.rem = "ozelsaat"; render(); } });
      return;
    }
    S.ui.note.rem = v; render();
  },
  saveNote: () => {
    keepNote(); const u = S.ui.note, body = (u.body || "").trim();
    if (!body) { toast("Önce ne dediğini yaz."); document.getElementById("nb")?.focus(); return; }
    run(async () => {
      const n = await API.addNote({ kind: u.kind, body, remind_at: remindAt(u.rem), use_for_ideas: u.kind === "istedi" || u.kind === "sevdi" });
      S.notes.unshift(n); S.ui.filter = "Hepsi"; location.hash = "#/aklimda";
    }, "Aklına yazdım.");
  },
  noteDone: el => run(async () => { await API.updNote(el.dataset.id, { done: true }); byId(S.notes, el.dataset.id).done = true; }, "Harika, unutmadın."),
  noteMenu: el => {
    const n = byId(S.notes, el.dataset.id);
    sheet(`<p class="tag ${KIND_CLS[n.kind]}">${KIND_LBL[n.kind]} · ${when(n.created_at)}</p><p class="body" style="font-size:17px">${esc(n.body)}</p>
      <button class="btn" data-a="noteToggle" data-id="${n.id}">${n.done ? "Yapılmadı olarak işaretle" : "Yapıldı olarak işaretle"}</button>
      <button class="btn ghost" data-a="noteEdit" data-id="${n.id}">${ic(P.pen)} Düzenle</button>
      <button class="btn ghost" data-a="noteRemind" data-id="${n.id}">${ic(P.cal)} ${n.remind_at && new Date(n.remind_at) > new Date() ? "Hatırlatmayı değiştir" : "Hatırlatma kur"}</button>
      ${n.remind_at && !n.done ? `<button class="link" data-a="noteNoRem" data-id="${n.id}" style="align-self:center">Hatırlatmayı kaldır</button>` : ""}
      <button class="link" data-a="noteDel" data-id="${n.id}" style="align-self:center">Notu sil</button>`, null, false);
  },
  noteToggle: el => { closeSheet(); const n = byId(S.notes, el.dataset.id); run(async () => { await API.updNote(n.id, { done: !n.done }); n.done = !n.done; }); },
  noteNoRem: el => { closeSheet(); const n = byId(S.notes, el.dataset.id); run(async () => { await API.updNote(n.id, { remind_at: null }); n.remind_at = null; }); },
  noteDel: el => { if (!el.dataset.ok) { el.dataset.ok = "1"; el.textContent = "Emin misin? Dokun, silinsin"; return; }
    closeSheet(); run(async () => { await API.delNote(el.dataset.id); S.notes = S.notes.filter(x => x.id !== el.dataset.id); }, "Silindi."); },
  noteEdit: el => { const n = byId(S.notes, el.dataset.id);
    sheet(`<h2 style="font-size:22px">Notu düzenle</h2>
      <div class="field"><label class="lbl" for="ne">Söylediği</label><textarea id="ne" class="inp" rows="3" maxlength="1000">${esc(n.body)}</textarea></div>
      <div class="field"><p class="lbl">Bu ne?</p><div class="pills">${Object.entries(KIND).map(([k, l]) =>
        `<button class="pill ${n.kind === k ? "on" : ""}" data-a="neKind" data-v="${k}">${l}</button>`).join("")}</div></div>
      <button class="btn" data-a="noteEditSave" data-id="${n.id}">Kaydet</button>`); },
  neKind: el => el.closest(".sheet").querySelectorAll("[data-a=neKind]").forEach(b => b.classList.toggle("on", b === el)),
  noteEditSave: el => {
    const n = byId(S.notes, el.dataset.id), sh = el.closest(".sheet");
    const body = sh.querySelector("#ne").value.trim(), kind = sh.querySelector("[data-a=neKind].on")?.dataset.v || n.kind, use_for_ideas = kind === "istedi" || kind === "sevdi";
    if (!body) { toast("Not boş olamaz."); return; }
    closeSheet(); run(async () => { await API.updNote(n.id, { body, kind, use_for_ideas }); Object.assign(n, { body, kind, use_for_ideas }); }, "Güncellendi.");
  },

  dayNew: () => { S.ui.dd = null; daySheet(null); },
  dayMenu: el => { S.ui.dd = null; daySheet(byId(S.days, el.dataset.id)); },
  dayRep: el => { S.ui.dd.repeat = el.dataset.v; el.closest(".sheet").querySelectorAll("[data-a=dayRep]").forEach(b => b.classList.toggle("on", b === el)); },
  dayDate: () => {
    const dr = S.ui.dd; dr.title = document.getElementById("dt").value;
    openPicker({ title: "Hangi gün?", value: dr.day ? parseD(dr.day) : null, years: true,
      onPick: x => { dr.day = dkey(x); daySheet(); }, onCancel: () => daySheet() });
  },
  daySave: () => {
    const dr = S.ui.dd; dr.title = document.getElementById("dt").value.trim();
    if (!dr.title || !dr.day) { toast(dr.title ? "Tarihini seç." : "Adını yaz."); return; }
    const { id, title, day, repeat } = dr; closeSheet(); S.ui.dd = null;
    run(async () => {
      if (id) { await API.updDay(id, { title, day, repeat }); Object.assign(byId(S.days, id), { title, day, repeat }); }
      else S.days.push(await API.addDay({ title, day, repeat }));
    }, id ? "Güncellendi." : "Eklendi. 1 hafta ve 1 gün kala hatırlatırım.");
  },
  wedPick: () => openPicker({ title: "Evlilik tarihiniz", value: S.couple?.wedding_date ? parseD(S.couple.wedding_date) : null, years: true, max: today0(),
    onPick: x => run(async () => { await API.setWedding(dkey(x)); S.couple.wedding_date = dkey(x); }, "Kaydedildi.") }),
  noteRemind: el => { const n = byId(S.notes, el.dataset.id);
    openPicker({ title: "Ne zaman hatırlatayım?", value: n.remind_at && new Date(n.remind_at) > new Date() ? new Date(n.remind_at) : null, time: true, min: new Date(),
      onPick: x => run(async () => { const v = x.toISOString(); await API.updNote(n.id, { remind_at: v, done: false }); n.remind_at = v; n.done = false; }, "Hatırlatma kuruldu.") }); },
  pkNav: el => { const k = +el.dataset.v; if (PK.ymode) { PK.y0 += k * 16; } else { PK.m += k; if (PK.m < 0) { PK.m = 11; PK.y--; } if (PK.m > 11) { PK.m = 0; PK.y++; } } pkRender(); },
  pkYears: () => { PK.ymode = !PK.ymode; PK.y0 = PK.y - 11; pkRender(); },
  pkY: el => { PK.y = +el.dataset.v; PK.ymode = false; pkRender(); },
  pkDay: el => { PK.sel = el.dataset.v; pkRender(); },
  pkH: el => { PK.h = (PK.h + +el.dataset.v + 24) % 24; pkRender(); },
  pkM: el => { PK.mi = (PK.mi + +el.dataset.v + 60) % 60; pkRender(); },
  pkQ: el => { const [h, m] = el.dataset.v.split(":").map(Number); PK.h = h; PK.mi = m; pkRender(); },
  pkCancel: () => { closeSheet(); PK.onCancel && PK.onCancel(); },
  pkOk: () => {
    if (!PK.sel) { toast("Bir gün seç."); return; }
    const x = parseD(PK.sel); if (PK.time) x.setHours(PK.h, PK.mi, 0, 0);
    if (PK.time && x <= new Date()) { toast("Bu saat geçti, ileri bir saat seç."); return; }
    closeSheet(); PK.onPick(x);
  },
  dayDel: el => { closeSheet(); run(async () => { await API.delDay(el.dataset.id); S.days = S.days.filter(x => x.id !== el.dataset.id); }, "Silindi."); },

  answer: () => {
    const body = document.getElementById("qa").value.trim(); if (!body) { toast("Bir iki cümle yaz."); return; }
    run(async () => { await API.answer(body); await loadAll(); });
  },
  msgNew: () => sheet(`<h2 style="font-size:22px">${esc(dat(pName()))} küçük bir not</h2>
    <textarea id="mb" class="inp" rows="3" maxlength="500" placeholder="Bir teşekkür, bir “iyi ki varsın”…"></textarea>
    <button class="btn" data-a="msgSend">Bırak</button>`),
  msgSend: () => { const b = document.getElementById("mb").value.trim(); if (!b) return; closeSheet();
    run(async () => { S.msgs.unshift(await API.addMsg(b)); }, "Notun bırakıldı."); },
  msgDel: el => run(async () => { await API.delMsg(el.dataset.id); S.msgs = S.msgs.filter(x => x.id !== el.dataset.id); }),

  taskNew: () => { S.ui.td = { id: null, title: "", who: partner() ? "o" : "ben", when: "yok", due: null }; taskSheet(); },
  taskEdit: el => { const t = byId(S.todo, el.dataset.id), me = S.user.id;
    S.ui.td = { id: t.id, title: t.title, who: !t.assignee ? "biz" : t.assignee === me ? "ben" : "o", when: t.due_at ? "ozel" : "yok", due: t.due_at }; taskSheet(); },
  tdWho: el => { S.ui.td.title = document.getElementById("tt").value; S.ui.td.who = el.dataset.v; taskSheet(); },
  tdWhen: el => {
    const dr = S.ui.td; dr.title = document.getElementById("tt").value; const v = el.dataset.v;
    if (v === "ozel") { openPicker({ title: "Ne zamana?", value: dr.due && new Date(dr.due) > new Date() ? new Date(dr.due) : null, time: true, min: new Date(),
      onPick: x => { dr.when = "ozel"; dr.due = x.toISOString(); taskSheet(); }, onCancel: () => taskSheet() }); return; }
    dr.when = v; dr.due = dueFor(v); taskSheet();
  },
  tdSave: () => {
    const dr = S.ui.td; dr.title = document.getElementById("tt").value.trim();
    if (!dr.title) { toast("Ne yapılacağını yaz."); return; }
    const me = S.user.id, assignee = dr.who === "ben" ? me : dr.who === "o" ? partner()?.user_id || me : null;
    const row = { title: dr.title, assignee, due_at: dr.when === "yok" ? null : dr.due };
    const id = dr.id, toO = dr.who === "o"; closeSheet(); S.ui.td = null;
    run(async () => {
      if (id) { await API.updTodo(id, row); Object.assign(byId(S.todo, id), row); }
      else S.todo.unshift(await API.addTodo(row));
    }, id ? "Güncellendi." : toO ? `${dat(pName())} gönderildi.` : "Eklendi.");
  },
  tdDel: el => { if (!el.dataset.ok) { el.dataset.ok = "1"; el.textContent = "Emin misin? Dokun, silinsin"; return; }
    const id = S.ui.td.id; closeSheet(); S.ui.td = null; run(async () => { await API.delTodo(id); S.todo = S.todo.filter(x => x.id !== id); }, "Silindi."); },
  photoView: el => { const m = byId(S.mem, el.dataset.id); closeSheet();
    const v = document.createElement("div"); v.className = "viewer"; v.setAttribute("role", "dialog"); v.setAttribute("aria-label", "Anı");
    v.innerHTML = `<img src="${esc(S.urls[m.path] || "")}" alt="${esc(m.caption || "Anı fotoğrafı")}">
      ${m.caption ? `<p style="color:#fff;font:600 18px/1.35 var(--serif);text-align:center;max-width:420px">${esc(m.caption)}</p>` : ""}
      <p style="color:#FFC2D4;font-size:13px;font-weight:600">${esc(fLongY.format(parseD(memWhen(m))))}</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center">
        <button class="btn sm ghost" data-a="close">Kapat</button>
        <button class="btn sm ghost" data-a="photoEdit" data-id="${m.id}">${ic(P.pen)} ${m.caption ? "Düzenle" : "Açıklama ekle"}</button>
        <button class="btn sm" data-a="photoDel" data-id="${m.id}">Sil</button></div>`;
    v.addEventListener("click", e => { if (e.target === v) { v.remove(); if (livePending) liveRefresh(); } }); document.body.appendChild(v); },
  photoDel: el => { if (!el.dataset.ok) { el.dataset.ok = "1"; el.textContent = "Emin misin?"; return; }
    const m = byId(S.mem, el.dataset.id); closeSheet(); run(async () => { await API.delPhoto(m); S.mem = S.mem.filter(x => x.id !== m.id); }, "Silindi."); },
  photoEdit: el => { const m = byId(S.mem, el.dataset.id); S.ui.md = { id: m.id, caption: m.caption || "", taken_on: m.taken_on || memWhen(m), fresh: false }; memSheet(); },
  mdDate: () => { const md = S.ui.md; md.caption = document.getElementById("mc").value;
    openPicker({ title: "Ne zaman çekildi?", value: parseD(md.taken_on), years: true, max: today0(),
      onPick: x => { md.taken_on = dkey(x); memSheet(); }, onCancel: () => memSheet() }); },
  mdSave: () => { const md = S.ui.md, m = byId(S.mem, md.id); md.caption = document.getElementById("mc").value.trim();
    const p = { caption: md.caption || null, taken_on: md.taken_on }; closeSheet(); S.ui.md = null;
    run(async () => { await API.updMem(m.id, p); Object.assign(m, p); S.mem = sortMem(S.mem); }, "Kaydedildi."); },
  close: () => closeSheet(),
  pushOn: () => pushOn(),
  pushOff: () => { closeSheet(); pushOff(); },
  pushSkip: () => { lsSet("ikimiz_push_skip", "1"); render(); },

  profile: () => { const p = partner();
    sheet(`<h2 style="font-size:22px">${esc(myName())}${p ? " & " + esc(p.name) : ""}</h2>
      ${p ? "" : `<p class="sub" style="font-size:14px">Davet kodun: <b style="letter-spacing:.12em">${esc(S.couple?.invite_code || "")}</b></p><button class="btn" data-a="share">${ic(P.share)} Daveti gönder</button>`}
      <div class="field"><label class="lbl" for="rn">Adın</label><input id="rn" class="inp" maxlength="40" value="${esc(myName())}"></div>
      <button class="btn ghost" data-a="rename">Adımı kaydet</button>
      <div class="field"><p class="lbl">Evlilik tarihiniz</p>
        <button class="inp dateBtn" data-a="wedPick">${S.couple?.wedding_date ? `<span>${esc(fLongY.format(parseD(S.couple.wedding_date)))}</span>` : `<span class="t-mute">Tarih seç</span>`}${ic(P.cal)}</button></div>
      ${pushSettings()}
      <p class="sub" style="line-height:1.5">Ana ekrana eklemek için: iPhone'da Paylaş › Ana Ekrana Ekle, Android'de menü › Ana ekrana ekle.</p>
      <button class="link" data-a="signOut" style="align-self:center">Çıkış yap</button>`, null, false); },
  rename: () => { const v = document.getElementById("rn").value.trim(); if (!v) return; closeSheet();
    run(async () => { await API.rename(v); S.me.name = v; byId2(S.members, S.user.id).name = v; }, "Kaydedildi."); },
  signOut: () => { closeSheet(); run(async () => { await API.signOut(); S.user = null; S.me = null; S.members = []; }); },
  share: async () => {
    const code = S.pair.code || S.couple?.invite_code, url = location.origin + location.pathname;
    const text = `İkimiz için seni bekliyorum. ${url} adresini aç, giriş yap ve “Davet kodum var” deyip ${code} kodunu yaz.`;
    try { if (navigator.share) await navigator.share({ title: "İkimiz", text }); else { await navigator.clipboard.writeText(text); toast("Davet metni kopyalandı."); } } catch (_) {}
  },

  sendCode: () => {
    const em = document.getElementById("em").value.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(em)) { S.auth.err = "Geçerli bir e-posta yaz."; render(); return; }
    Object.assign(S.auth, { email: em, busy: true, err: "" }); render();
    API.sendCode(em).then(() => Object.assign(S.auth, { step: "code", busy: false }))
      .catch(e => Object.assign(S.auth, { busy: false, err: errMsg(e) })).finally(render);
  },
  verify: () => {
    const code = document.getElementById("cd").value.replace(/\D/g, "");
    if (code.length < 6) { S.auth.err = "Kodu eksiksiz yaz."; render(); return; }
    Object.assign(S.auth, { busy: true, err: "" }); render();
    API.verify(S.auth.email, code).then(async () => { S.user = await API.user(); await loadAll(); Object.assign(S.auth, { busy: false, step: "email" }); if (S.me) pushCheck().then(render).catch(() => {}); })
      .catch(e => Object.assign(S.auth, { busy: false, err: errMsg(e) })).finally(render);
  },
  authBack: () => { Object.assign(S.auth, { step: "email", err: "" }); render(); },
  pairMode: el => { S.pair.mode = el.dataset.v || null; S.pair.err = ""; const n = document.getElementById("nm")?.value; render(); if (n) document.getElementById("nm").value = n; },
  create: () => {
    const name = document.getElementById("nm").value.trim(); if (!name) { S.pair.err = "Adını yaz."; render(); return; }
    Object.assign(S.pair, { busy: true, err: "" });
    API.create(name).then(async code => { S.pair.code = code; await loadAll(); })
      .catch(e => { S.pair.err = errMsg(e); }).finally(() => { S.pair.busy = false; render(); });
  },
  join: () => {
    const name = document.getElementById("nm").value.trim(), code = document.getElementById("ic").value.trim();
    if (!name || !code) { S.pair.err = "Adını ve davet kodunu yaz."; render(); return; }
    Object.assign(S.pair, { busy: true, err: "" });
    API.join(code, name).then(() => loadAll()).then(() => { toast("Artık ikinizsiniz."); pushCheck().then(render).catch(() => {}); })
      .catch(e => { S.pair.err = errMsg(e); }).finally(() => { S.pair.busy = false; render(); });
  },
  pairDone: () => { S.pair.code = ""; location.hash = "#/bugun"; render(); pushCheck().then(render).catch(() => {}); }
};
const byId2 = (a, id) => a.find(x => x.user_id === id) || {};
function keepNote() {
  const b = document.getElementById("nb"), c = null;
  if (b) S.ui.note.body = b.value; if (c) S.ui.note.ideas = c.checked;
}
function daySheet(d) {
  const dr = S.ui.dd || (S.ui.dd = { id: d?.id || null, title: d?.title || "", day: d?.day || "", repeat: d?.repeat || "yillik" });
  sheet(`<h2 style="font-size:22px">${dr.id ? "Özel günü düzenle" : "Özel gün ekle"}</h2>
    <div class="field"><label class="lbl" for="dt">Adı</label><input id="dt" class="inp" maxlength="80" value="${esc(dr.title)}" placeholder="Örneğin: ${esc(gen(pName()))} doğum günü"></div>
    <div class="field"><p class="lbl">Tarihi</p>
      <button class="inp dateBtn" data-a="dayDate">${dr.day ? `<span>${esc(fLongY.format(parseD(dr.day)))}</span>` : `<span class="t-mute">Tarih seç</span>`}${ic(P.cal)}</button></div>
    <div class="field"><p class="lbl">Tekrar</p><div class="pills">${[["yillik", "Her yıl"], ["aylik", "Her ay"], ["yok", "Bir kez"]].map(([k, l]) =>
      `<button class="pill ${dr.repeat === k ? "on" : ""}" data-a="dayRep" data-v="${k}">${l}</button>`).join("")}</div></div>
    <button class="btn" data-a="daySave">Kaydet</button>
    ${dr.id ? `<button class="link" data-a="dayDel" data-id="${dr.id}" style="align-self:center">Bu günü sil</button>` : ""}`, null, !dr.title);
}

function memSheet() {
  const md = S.ui.md, m = byId(S.mem, md.id);
  sheet(`<div style="display:flex;gap:14px;align-items:center">
      ${S.urls[m.path] ? `<img src="${esc(S.urls[m.path])}" alt="" style="width:72px;height:72px;border-radius:18px;object-fit:cover;flex:none">` : ""}
      <h2 style="font-size:22px">${md.fresh ? "Bu anıya bir cümle yaz" : "Anıyı düzenle"}</h2></div>
    <div class="field"><label class="lbl" for="mc">Açıklama</label><input id="mc" class="inp" maxlength="120" value="${esc(md.caption)}" placeholder="Örneğin: Kapadokya'da ilk sabah"></div>
    <div class="field"><p class="lbl">Tarihi</p>
      <button class="inp dateBtn" data-a="mdDate"><span>${esc(fLongY.format(parseD(md.taken_on)))}</span>${ic(P.cal)}</button></div>
    <button class="btn" data-a="mdSave">Kaydet</button>
    ${md.fresh ? `<button class="link" data-a="close" style="align-self:center">Şimdilik geç</button>` : ""}`, null, !md.fresh ? false : true);
}

/* ---------------- tarih ve saat seçici (uygulama renklerinde) ---------------- */
const PK = {};
function openPicker(o) {
  const v = o.value ? new Date(o.value) : null;
  const base = v || (o.time ? (() => { const x = new Date(); x.setHours(x.getHours() + 1, 0, 0, 0); return x; })() : o.max && o.max < new Date() ? new Date(o.max) : today0());
  for (const k of Object.keys(PK)) delete PK[k];
  Object.assign(PK, o, { y: base.getFullYear(), m: base.getMonth(), sel: v || o.time ? dkey(base) : null,
    h: base.getHours(), mi: (Math.round(base.getMinutes() / 5) * 5) % 60, ymode: false, y0: base.getFullYear() - 11 });
  sheet(`<div id="pk" style="display:flex;flex-direction:column;gap:12px"></div>`, null, false);
  pkRender();
}
function pkRender() {
  const el = document.getElementById("pk"); if (!el) return;
  const minK = PK.min ? dkey(PK.min) : null, maxK = PK.max ? dkey(PK.max) : null, todayK = dkey(new Date());
  const off = k => (minK && k < minK) || (maxK && k > maxK);
  let grid;
  if (PK.ymode) {
    const ys = Array.from({ length: 16 }, (_, i) => PK.y0 + i);
    grid = `<div class="years">${ys.map(y => `<button class="${y === PK.y ? "on" : ""}" data-a="pkY" data-v="${y}" ${maxK && y > +maxK.slice(0, 4) || minK && y < +minK.slice(0, 4) ? "disabled" : ""}>${y}</button>`).join("")}</div>`;
  } else {
    const first = new Date(PK.y, PK.m, 1), lead = (first.getDay() + 6) % 7, n = new Date(PK.y, PK.m + 1, 0).getDate();
    const cells = Array(lead).fill(`<span></span>`).concat(Array.from({ length: n }, (_, i) => {
      const k = dkey(new Date(PK.y, PK.m, i + 1));
      return `<button class="${k === PK.sel ? "on" : ""} ${k === todayK ? "today" : ""}" data-a="pkDay" data-v="${k}" ${off(k) ? "disabled" : ""} aria-label="${esc(fLongY.format(parseD(k)))}">${i + 1}</button>`;
    }));
    grid = `<div class="cal">${["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"].map(w => `<span class="wd">${w}</span>`).join("")}${cells.join("")}</div>`;
  }
  const hh = pad(PK.h), mm = pad(PK.mi);
  el.innerHTML = `<h2 style="font-size:22px">${esc(PK.title || "Tarih seç")}</h2>
    <div class="pkHead">
      <button class="navb" data-a="pkNav" data-v="-1" aria-label="Önceki">${ic(P.back)}</button>
      <button class="ttl" data-a="pkYears" aria-label="Yıl seç">${PK.ymode ? `${PK.y0} – ${PK.y0 + 15}` : esc(fMonth.format(new Date(PK.y, PK.m, 1)))}<span class="t-rose" style="font:600 12px var(--sans)">${PK.ymode ? "" : "yıl"}</span></button>
      <button class="navb" data-a="pkNav" data-v="1" aria-label="Sonraki">${ic(P.fwd)}</button>
    </div>
    ${grid}
    ${PK.time ? `<div class="timeBox">
        <div class="tcol"><button data-a="pkH" data-v="1" aria-label="Saati artır">${ic(P.up)}</button><b>${hh}</b><button data-a="pkH" data-v="-1" aria-label="Saati azalt">${ic(P.down)}</button></div>
        <b style="font:700 34px var(--serif);color:var(--rose)">:</b>
        <div class="tcol"><button data-a="pkM" data-v="5" aria-label="Dakikayı artır">${ic(P.up)}</button><b>${mm}</b><button data-a="pkM" data-v="-5" aria-label="Dakikayı azalt">${ic(P.down)}</button></div>
      </div>
      <div class="pills scroll" style="justify-content:safe center">${["09:00", "12:30", "18:00", "20:00", "21:30"].map(t =>
        `<button class="pill ${t === hh + ":" + mm ? "on" : ""}" data-a="pkQ" data-v="${t}">${t}</button>`).join("")}</div>` : ""}
    ${PK.sel ? `<p class="sub" style="text-align:center;font-weight:600;color:var(--plum-d)">${esc(fLongY.format(parseD(PK.sel)))}${PK.time ? " · " + hh + ":" + mm : ""}</p>` : ""}
    <div class="pkFoot"><button class="btn ghost" data-a="pkCancel" style="flex:1">Vazgeç</button>
      <button class="btn" data-a="pkOk" style="flex:2" ${PK.sel ? "" : "disabled"}>Seç</button></div>`;
}

document.addEventListener("click", e => {
  const el = e.target.closest("[data-a]"); if (!el || el.tagName === "INPUT") return;
  const f = A[el.dataset.a]; if (!f) return;
  if (el.tagName === "BUTTON") e.preventDefault();
  f(el, e);
});
document.addEventListener("change", e => {
  const el = e.target;
  if (el.dataset?.a === "taskDone") {
    const t = byId(S.todo, el.dataset.id), me = S.user.id;
    const p = el.checked ? { done: true, done_by: me, done_at: new Date().toISOString() } : { done: false, done_by: null, done_at: null };
    run(async () => { await API.updTodo(t.id, p); Object.assign(t, p); },
      el.checked ? (t.added_by !== me ? `Tamamlandı. ${pName()} haber alacak.` : "Tamamlandı.") : "");
  }
  if (el.dataset?.a === "pushCat") {
    const k = el.dataset.v; PUSH.off = el.checked ? PUSH.off.filter(x => x !== k) : [...new Set([...PUSH.off, k])];
    API.prefsSet(PUSH.off).then(() => toast("Kaydedildi.")).catch(() => toast("Kaydedilemedi."));
  }
  if (el.dataset?.a === "photoAdd" && el.files?.length) {
    const files = [...el.files]; el.value = "";
    toast(files.length > 1 ? `${files.length} fotoğraf yükleniyor…` : "Fotoğraf yükleniyor…");
    run(async () => {
      let last = null;
      for (const f of files) {
        const blob = await shrink(f), m = await API.addPhoto(blob);
        S.mem.unshift(m); Object.assign(S.urls, await API.urls([m.path])); last = m;
      }
      S.mem = sortMem(S.mem);
      if (files.length === 1 && last) setTimeout(() => { S.ui.md = { id: last.id, caption: "", taken_on: dkey(new Date()), fresh: true }; memSheet(); }, 50);
    }, files.length > 1 ? "Anılara eklendi." : "");
  }
});
document.addEventListener("keydown", e => {
  if (e.key !== "Enter" || e.shiftKey) return;
  const id = e.target.id, map = { em: "sendCode", cd: "verify", tt: "tdSave", ic: "join" };
  if (map[id]) { e.preventDefault(); A[map[id]](); }
});

async function shrink(file) {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => null);
  if (!bmp) return file;
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  return await new Promise(r => c.toBlob(b => r(b || file), "image/jpeg", 0.85));
}

if ("serviceWorker" in navigator && !DEMO) {
  navigator.serviceWorker.register("sw.js", { scope: "./" }).catch(() => {});
  navigator.serviceWorker.addEventListener("message", e => {
    const d = e.data || {}; if (d.t !== "nav") return;
    const h = new URL(d.url).hash || "#/bugun"; closeSheet(); loadAll().catch(() => {}).then(() => { if (location.hash === h) render(); else location.hash = h; });
  });
}
boot();
