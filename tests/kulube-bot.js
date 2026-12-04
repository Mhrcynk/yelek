// Kulübe bot testleri (gizli test hazırlığı, 3. gün): yerel Postgres + gerçek motor, hızlandırılmış saatle. Canlıya bağlanmaz.
// Sunucu işlevlerinin yaptığını aynı dosyalarla burada yapar: kulube-mac (kbs_oynat_al → oynat.isle → kbs_oynat_yaz) ve
// kulube-bot (kbs_bot_al → bot.karar → kbs_bot_yap).
// Çalıştır: sh tools/kulube-sunucu-test.sh. Elle: node tests/kulube-bot.js <veritabanı> (göçleri uygulanmış, boş)
const { spawnSync } = require("child_process");
const K = require("../kulube/motor.js"), O = require("../kulube/oynat.js"), B = require("../kulube/bot.js");
const DB = process.argv[2];
if (!DB) { console.log("kullanım: node tests/kulube-bot.js <veritabanı>"); process.exit(2); }

let gecen = 0;
function ok(c, m) { if (!c) { console.log("BAŞARISIZ: " + m); process.exit(1); } gecen++; console.log("tamam  " + m); }
const uye = i => "00000000-0000-4000-8000-" + String(i).padStart(12, "0");
let SAAT = null, KIM = null;
function q(sql) {
  let on = "";
  if (SAAT) on += `select set_config('kulube.test_saat', '${SAAT}', false);`;
  if (KIM === "servis") on += `select set_config('request.jwt.claims', '{"role":"service_role"}', false);`;
  else if (KIM) on += `select set_config('request.jwt.claims', '{"sub":"${KIM}"}', false); select set_config('request.headers', '{"x-team":"1"}', false); set role authenticated;`;
  const r = spawnSync("psql", ["-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", "-d", DB], { input: on + "\n" + sql, encoding: "utf8" });
  if (r.status) throw new Error(r.stderr + "\n" + sql.slice(0, 300));
  const satir = r.stdout.split("\n").filter(x => x !== "");
  return satir.length ? satir[satir.length - 1] : "";
}
const j = sql => JSON.parse(q(sql) || "null");
const lit = o => "$j$" + JSON.stringify(o) + "$j$::jsonb";
const kanon = x => JSON.stringify(x, (k, v) => v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(a => [a, v[a]])) : v);
const kanonEsit = (a, b) => kanon(a) === kanon(b);
function as(kim, f) { const k = KIM; KIM = kim; try { return f(); } finally { KIM = k; } }
const kb = (kim, sql) => as(kim, () => j("select " + sql));
// nötr kapıya takıldı mı (PGRST 404)
function kapida(kim, sql) { try { as(kim, () => q("select " + sql)); return false; } catch (e) { return /Bulunamadı/.test(String(e)); } }

// rastgele sayı (tekrarlanabilir)
let tohum = 12345;
const r = () => { tohum = (tohum * 1103515245 + 12345) % 2147483648; return tohum / 2147483648; };

function ilerlet() {
  return as("servis", () => {
    let yazilan = 0;
    for (let tur = 0; tur < 3; tur++) {
      const al = j("select public.kbs_oynat_al(100)");
      if (!al.length) break;
      let cak = 0;
      for (const kayit of al) { const y = j(`select public.kbs_oynat_yaz(${lit(O.isle(K, kayit))})`); if (y.ok) yazilan++; else cak++; }
      if (!cak) break;
    }
    return yazilan;
  });
}
const BOT_SONUC = {};
function botIs() {
  return as("servis", () => {
    let n = 0;
    for (let tur = 0; tur < 5; tur++) {
      const al = j("select public.kbs_bot_al(50)");
      if (!al.length) break;
      for (const d of al) {
        const k = B.karar(K, d, r);
        for (const x of k.islemler) BOT_SONUC[x.tur] = (BOT_SONUC[x.tur] || 0);
        const y = j(`select public.kbs_bot_yap(${lit({ kulup: d.kulup, gun: d.gun, islemler: k.islemler, durum: k.durum })})`);
        if (y.ok) n++;
      }
    }
    return n;
  });
}

// ---------- kurulum: yönetici (izin listesinde), üye, ikinci yönetici; 26 oyuncu ----------
q(`insert into public.players (name, pos, attrs, team_id)
   select 'B' || i, p, jsonb_build_object('sut', 58 + i % 17, 'pas', 60 + i % 15, 'def', 59 + i % 16, 'hiz', 61 + i % 14, 'dri', 64, 'fiz', 66,
                                          'ref', 70, 'dal', 69, 'ell', 68, 'ayk', 60, 'poz', 70), 1
   from generate_series(1, 26) i,
        lateral (select case when i <= 2 then 'Kaleci' when i <= 13 then 'Defans' when i <= 21 then 'Orta saha' else 'Forvet' end p) x;
   insert into private.members (user_id, role, status, team_id) values ('${uye(0)}', 'yonetici', 'onayli', 1), ('${uye(1)}', 'uye', 'onayli', 1),
     ('${uye(2)}', 'yonetici', 'onayli', 1);
   update kulube.test set acik = true, izin = array['${uye(0)}']::uuid[];
   -- Yelek'in eski iç maçları (hızlı sezondan önce bitmiş, notlu): 3 maç; notlar oyuncuya ve maça göre değişir
   insert into public.matches (date, state, kind, stats, notes, motm, finished_at, team_id)
   select d, 'bitti', 'ic',
     (select jsonb_object_agg(p.id, jsonb_build_object('g', (hashtext(p.id::text || d) & 3) % 3, 'a', (hashtext(d || p.id::text) & 3) % 2))
        from (select * from public.players where team_id = 1 order by name limit 14 offset i * 4) p),
     (select jsonb_object_agg(p.id, jsonb_build_object('n', round((5 + ((hashtext(p.id::text || d) & 255) / 255.0) * 4.5)::numeric, 1)))
        from (select * from public.players where team_id = 1 order by name limit 14 offset i * 4) p),
     null, (d + time '22:10') at time zone 'Europe/Istanbul', 1
   from (values (0, date '2026-11-02'), (1, date '2026-11-09'), (2, date '2026-11-16')) x(i, d);`);
SAAT = "2026-12-13T12:00:00Z";   // Pazar 15.00 TSİ
ok(kb(uye(0), "public.kb_kulup_ac('Benim Kulübüm')").ok, "listedeki kullanıcı kulübünü kurdu");

// ---------- 1. bot sayısı: yalnız listedeki yönetici, 12 – 24 ----------
ok(kapida(uye(1), "public.kb_test_bot(16)"), "liste dışındaki üye bot ekleyemiyor (nötr cevap)");
ok(kapida(uye(2), "public.kb_test_bot(16)"), "listede olmayan ikinci yönetici bot ekleyemiyor (nötr cevap)");
q(`update kulube.test set izin = array['${uye(0)}', '${uye(1)}']::uuid[]`);
ok(kapida(uye(1), "public.kb_test_bot(16)"), "listedeki ama yönetici olmayan üye bot ekleyemiyor");
q(`update kulube.test set izin = array['${uye(0)}']::uuid[]`);
ok(kb(uye(0), "public.kb_test_bot(11)").error === "sayi" && kb(uye(0), "public.kb_test_bot(25)").error === "sayi", "bot sayısı 12'nin altında ya da 24'ün üstünde olamaz");
let b = kb(uye(0), "public.kb_test_bot(24)");
ok(b.ok && b.bot === 24 && b.profil.cok === 8 && b.profil.orta === 8 && b.profil.az === 8, "24 bot: 8 çok, 8 orta, 8 az");
b = kb(uye(0), "public.kb_test_bot(16)");
ok(b.ok && b.profil.cok === 5 && b.profil.orta === 5 && b.profil.az === 6 && +q("select count(*) from kulube.kulup where bot") === 16,
   "16 bota inildi: 5 çok, 5 orta, 6 az (fazlası silindi)");
ok(+q("select count(*) from kulube.kulup where bot and (user_id is not null or sistem)") === 0 && +q("select count(distinct ad) from kulube.kulup where bot") === 16,
   "botlar Yelek üyesi değil (kullanıcı kimliği yok), adları ayrı");
ok(+q("select count(*) from kulube.adaylar(1)") === 17, "bayrak açıkken botlar menajer sayılıyor (kullanıcı + 16 bot = 17)");
q("update kulube.test set acik = false");
ok(+q("select count(*) from kulube.adaylar(1)") === 1, "bayrak kapalıyken botlar menajer sayılmıyor");
ok(kb(uye(0), "public.kb_meydan_rakipler()").rakipler.every(x => !x.bot), "bayrak kapalıyken Meydan listesinde bot yok");
q("update kulube.test set acik = true");
const rk = kb(uye(0), "public.kb_meydan_rakipler()").rakipler;
ok(rk.length === 16 && rk.every(x => x.bot === true), "Meydan rakip listesinde 16 bot, bot alanıyla");
ok(rk.filter(x => x.oyunda).length === 5, "çok oynayan 5 bot \"oyunda\" görünüyor (canlı daveti kabul eder)");
ok(kb(uye(0), `public.kb_kulup(${rk[0].kulup})`).kulup.bot === true, "kulüp okumasında bot alanı");

const reddi = sql => { try { as(uye(0), () => q("select " + sql)); return false; } catch (e) { return /permission denied/.test(String(e)); } };
ok(reddi("public.kbs_bot_al(5)") && reddi(`public.kbs_bot_yap('{}'::jsonb)`) && reddi(`kulube.bot_ayarla(1, 16)`) && reddi(`kulube.paket_ac(${rk[0].kulup}, gen_random_uuid())`),
   "telefon bot işlerini alamıyor, uygulayamıyor, bot adına işlem yapamıyor");

// ---------- 2. hızlı test sezonu ----------
ok(kapida(uye(1), "public.kb_test_sezon('2026-12-14', true)"), "test sezonunu liste dışındaki açamıyor");
const ts = kb(uye(0), "public.kb_test_sezon('2026-12-14', true)");
ok(ts.ok && ts.hizli && ts.menajer === 17, "listedeki yönetici hızlı test sezonunu açtı (17 menajer)");
ok(kb(uye(0), "public.kb_test_sezon('2026-12-21', true)").error === "sezon_var", "ikinci test sezonu açılamıyor");
const SZ = ts.sezon;

// her kulübe deneme Ter'i (artırma, vitrin, tesis ve paket kararları ilk günden görülsün)
const ekTer = () => q(`select count(kulube.ter(k.id, 1500, 'deneme', null, gen_random_uuid())) from kulube.kulup k where not k.sistem`);
const gunBas = Date.parse("2026-12-13T21:00:00Z");   // 14 Aralık 00.00 TSİ
const an = (gun, dk) => new Date(gunBas + (gun * 1440 + dk) * 60000).toISOString();
let canliMeydan = null, sahaVar = false, artirmaVar = false, SUREN = null;
for (let gun = 0; gun < 8; gun++) {
  for (let dk = 0; dk < 1440; dk += 20) {
    SAAT = an(gun, dk);
    as(null, () => { q("select kulube.tik()"); q("select kulube.mac_dk()"); q("select kulube.bildirim_tik()"); });
    if (gun === 0 && dk === 20) ekTer();
    // 1. gün 10.00: sahadan kart seçimi (gerçek maç işlenmiş gibi) ve bir açık artırma
    if (gun === 1 && dk === 600) {
      q(`insert into kulube.saha_secim (kulup_id, match_id, sezon_id, adaylar)
         select k.id, '11111111-1111-4111-8111-111111111111', ${SZ}, array(select id from public.players where name in ('B3', 'B14', 'B22') order by name)
         from kulube.kulup k where k.bot`);
      q(`select kulube.artirma_ac(${SZ}, (select id from public.players where name = 'B23'), kulube.simdi(), kulube.simdi() + interval '20 hours')`);
      sahaVar = true; artirmaVar = true;
    }
    // 2. gün 15.00: kullanıcı çok oynayan bir bota canlı meydan okur
    if (gun === 2 && dk === 900) {
      const cok = j("select id from kulube.kulup where bot and bot_profil = 'cok' order by id limit 1");
      const az = j("select id from kulube.kulup where bot and bot_profil = 'az' order by id limit 1");
      canliMeydan = kb(uye(0), `public.kb_meydan_oku(${cok}, gen_random_uuid(), true)`);
      const azM = kb(uye(0), `public.kb_meydan_oku(${az}, gen_random_uuid(), true)`);
      ok(canliMeydan.ok && canliMeydan.canli && canliMeydan.kabul === true && canliMeydan.t0, "çok oynayan bot canlı daveti hemen kabul etti (5 sn sonra başlar)");
      ok(azM.ok && !azM.canli, "az oynayan bota canlı davet gitmiyor; maç hemen oynanıyor");
      ok(kb(uye(0), `public.kb_meydan_kabul(${canliMeydan.mac}, false)`).error === "yok", "kullanıcı botun yerine daveti cevaplayamıyor");
      SAAT = new Date(Date.parse(SAAT) + 200000).toISOString();
      ilerlet();
    }
    // 1. gün 12.32: kullanıcının lig maçı sürerken okuma
    if (gun === 1 && dk === 740) {
      SAAT = an(1, 752);
      ilerlet();
      const ml = j(`select to_jsonb(m) from kulube.mac m where m.sezon_id = ${SZ} and m.tur = 'lig' and m.durum = 'oynuyor'
                    and (select id from kulube.kulup where user_id = '${uye(0)}') in (m.ev, m.dep) limit 1`);
      q(`update kulube.test set izin = array['${uye(0)}', '${uye(1)}']::uuid[]`);   // izleyici (listede, maçta değil)
      if (ml) SUREN = { mac: ml, ben: kb(uye(0), `public.kb_mac(${ml.id})`), izle: kb(uye(1), `public.kb_mac(${ml.id})`) };
      q(`update kulube.test set izin = array['${uye(0)}']::uuid[]`);
      SAAT = an(gun, dk);
    }
    ilerlet();
    botIs();
  }
}
SAAT = an(8, 5);
as(null, () => { q("select kulube.tik()"); q("select kulube.mac_dk()"); q("select kulube.bildirim_tik()"); });
ilerlet();
as(null, () => q("select kulube.bildirim_tik()"));

// ---------- bildirim yükü (gizli test: yalnız kullanıcı; bir gerçek gün = bir oyun haftası) ----------
const yuk = j(`select jsonb_build_object(
  'gunluk', (select jsonb_agg(n order by h) from (select oyun_hafta h, count(*) n from kulube.bildirim where user_id = '${uye(0)}' and durum = 'gonderildi' group by 1) z),
  'planli_en_cok', (select max(n) from (select count(*) n from kulube.bildirim where user_id = '${uye(0)}' and durum = 'gonderildi' and sinira group by oyun_gunu) z),
  'sinir_dusen', (select count(*) from kulube.bildirim where neden in ('sinir', 'hafta_sinir')),
  'bot_disi', (select count(*) from kulube.bildirim b join kulube.kulup k on k.id = b.kulup_id where k.bot and b.durum <> 'dustu'),
  'baska', (select count(*) from private.push_kayit p where not p.users <@ array['${uye(0)}']::uuid[]),
  'push', (select count(*) from private.push_kayit),
  'tur', (select jsonb_object_agg(tur, n) from (select tur, count(*) n from kulube.bildirim where user_id = '${uye(0)}' and durum in ('gonderildi', 'birlesti') group by 1) z))`);
console.log("Bildirim yükü (kullanıcı, gün gün):", JSON.stringify(yuk));
ok(yuk.gunluk && yuk.gunluk.length === 8 && yuk.gunluk.every(n => n >= 4 && n <= 10), "hızlı sezonda kullanıcıya her gerçek gün (oyun haftası) 4 – 10 bildirim");
ok(yuk.planli_en_cok <= 3 && yuk.sinir_dusen === 0, "oyun gününde en çok 3 planlı bildirim; hiçbiri sınır yüzünden düşmedi");
ok(yuk.bot_disi === 0 && yuk.baska === 0 && yuk.push > 0, "botlara ve kullanıcı dışındakilere hiç bildirim gitmedi");

// ---------- manşetler (bütün sezon) ----------
const ms = j(`select jsonb_build_object(
  'tur', (select jsonb_object_agg(tur, n) from (select tur, count(*) n from kulube.manset where sezon_id = ${SZ} group by 1) z),
  'gun_en_cok', (select max(n) from (select gun, count(*) n from kulube.manset where sezon_id = ${SZ} and oncelik > 1 group by gun) z),
  'tur_gun', (select max(n) from (select gun, tur, count(*) n from kulube.manset where sezon_id = ${SZ} group by 1, 2) z),
  'sistem', (select count(*) from kulube.manset m where (m.veri->>'kulup_id')::bigint in (select id from kulube.kulup where sistem)),
  'ornek', (select jsonb_agg(metin order by id) from (select * from kulube.manset where sezon_id = ${SZ} order by id limit 6) z))`);
console.log("Manşetler:", JSON.stringify(ms));
ok(ms.gun_en_cok <= 3 && ms.tur_gun === 1 && ms.sistem === 0, "manşet: oyun gününde en çok 3 (öncelik 1 hariç), aynı türden 1; sistem takımı yok");
ok(["sezon_acildi", "kupa_sampiyon", "ikinci_kupa_sampiyon", "lig_sampiyon", "sezon_toren", "kupa_gruplar_bitti", "kupa_finalistler", "haftanin_oyuncusu"].every(t => ms.tur && ms.tur[t] >= 1),
   "hızlı sezonda sezon açılışı, kupa ve İkinci kupa şampiyonu, lig şampiyonu, tören, gruplar, finalistler ve Haftanın oyuncusu manşeti çıktı");
ok(+q("select count(*) from kulube.is_hata") === 0, "zamanlanmış işlerde (bildirim ve manşet dahil) hata yok");

const sz = j(`select to_jsonb(s) from kulube.sezon s where id = ${SZ}`);
ok(sz.durum === "bitti", "hızlı test sezonu 8 günde bitti (kullanıcı + 16 bot)");
ok(+q(`select count(*) from kulube.mac where sezon_id = ${SZ} and tur in ('lig','kupa') and durum <> 'bitti'`) === 0 &&
   +q(`select count(*) from kulube.mac where sezon_id = ${SZ} and tur = 'lig'`) === 17 * 16 / 2 + 8,
   "bütün lig ve kupa maçları oynandı (sistem takımıyla 18 takım, 16 tur)");
ok(+q("select count(*) from kulube.is_hata") === 0, "zamanlanmış işlerde hata yok");
ok(+q(`select count(*) from kulube.kulup k where k.ter <> (select coalesce(sum(miktar),0) from kulube.ter_hareket h where h.kulup_id = k.id)`) === 0,
   "her kulübün (botlar dahil) Ter'i defterle tutarlı");

// botların günlük işi
const isler = j(`select jsonb_build_object('n', count(*), 'yapildi', count(yapildi), 'gun', count(distinct gun), 'bot', count(distinct kulup_id)) from kulube.bot_is where vakit <= kulube.simdi()`);
ok(isler.n === isler.yapildi && isler.bot === 16 && isler.gun >= 55 && isler.n === 16 * isler.gun, `her bot her oyun gününde bir iş yaptı (${isler.n} iş, ${isler.gun} oyun günü)`);
const tur = j(`select jsonb_object_agg(t, n) from (select e->>'tur' t, count(*) filter (where (e->>'ok')::boolean) n
               from kulube.bot_is, jsonb_array_elements(sonuc) e group by 1) z`);
ok(tur.antrenman > 0 && tur.meydan > 0 && tur.paket > 0 && tur.vitrin > 0 && tur.tesis > 0 && tur.saha > 0 && tur.teklif > 0,
   "botlar antrenman, Meydan, paket, vitrin, tesis, sahadan kart ve açık artırma işlemi yaptı: " + JSON.stringify(tur));
const prof = j(`select jsonb_object_agg(bot_profil, n) from (select k.bot_profil, count(*)::numeric / count(distinct k.id) n
                from kulube.mac m join kulube.kulup k on k.id = m.ev and k.bot where m.tur = 'meydan' and m.sezon_id = ${SZ} group by 1) z`);
ok(prof.cok > prof.orta && prof.orta > prof.az, "çok oynayan bot daha çok meydan okuyor: " + JSON.stringify(prof));
ok(+q(`select count(*) from kulube.mac where tur = 'meydan' and dep = (select id from kulube.kulup where user_id = '${uye(0)}') and ev in (select id from kulube.kulup where bot)`) > 0,
   "botlar kullanıcıya da meydan okudu (canlı olmayan)");
const saha = j("select jsonb_build_object('n', count(*), 'secti', count(*) filter (where durum = 'secti')) from kulube.saha_secim where match_id = '11111111-1111-4111-8111-111111111111' and kulup_id in (select id from kulube.kulup where bot)");
ok(saha.n === 16 && saha.secti >= 6 && saha.secti < 16, `botlar sahadan kartta bir kez karar verdi; seçmeyen kendiliğinden kapandı (${saha.secti}/16 seçti)`);
ok(+q("select count(*) from kulube.teklif where kulup_id in (select id from kulube.kulup where bot)") > 0 &&
   +q("select count(*) from kulube.artirma where durum = 'kapandi' and kazanan in (select id from kulube.kulup where bot)") >= 1,
   "botlar açık artırmaya girdi; artırmaları botlar kazandı");
ok(+q(`select count(*) from kulube.teklif t join kulube.kulup k on k.id = t.kulup_id where k.bot and t.miktar > 0`) > 0, "teklifler kayıtlı");

// canlı maçta bot kararları
const lig = j(`select jsonb_build_object('mac', count(*), 'bot', count(*) filter (where exists (select 1 from jsonb_array_elements(m.girdiler) g where (g->>'bot')::boolean)),
               'hamle', (select count(*) from kulube.mac x, jsonb_array_elements(x.girdiler) g where x.sezon_id = ${SZ} and (g->>'bot')::boolean and g->>'tur' <> 'gel'))
               from kulube.mac m where m.sezon_id = ${SZ} and m.tur in ('lig', 'kupa')`);
ok(lig.bot > lig.mac * 0.4 && lig.hamle > 0, `lig ve kupa maçlarında maça gelen botlar karar verdi (${lig.bot}/${lig.mac} maç, ${lig.hamle} hamle)`);
const ornek = j(`select to_jsonb(m) from kulube.mac m where m.sezon_id = ${SZ} and m.tur = 'lig'
                 and exists (select 1 from jsonb_array_elements(m.girdiler) g where (g->>'bot')::boolean and g->>'tur' <> 'gel') order by id limit 1`);
ok(O.tekrar(K, ornek).hash === ornek.sonuc.hash, "bot kararlı maçın tekrarı sunucu sonucuyla aynı (kararlar girdi olarak yazıldı)");
ok(ornek.girdiler.filter(g => g.bot).every(g => g.b >= 0 && g.b < 12), "bot girdileri bölümlere yazıldı");
const cm = j(`select to_jsonb(m) from kulube.mac m where id = ${canliMeydan.mac}`);
ok(cm.durum === "bitti" && cm.canli && cm.girdiler.some(g => g.bot && g.taraf === 1 && g.tur === "gel"), "canlı Meydan bot maçta oynanıp bitti");
ok(O.tekrar(K, cm).hash === cm.sonuc.hash, "canlı Meydan'ın tekrarı da aynı");
const bg = as("servis", () => j(`select public.kbs_oynat_yaz(${lit({ id: ornek.id, eski_bolum: 12, yeni_bolum: 12, girdi_n: 0, bot_girdiler: [{ b: 0, taraf: 0, tur: "ayar", ayar: "tempo", deger: "yuksek", bot: true }] })})`));
ok(bg.ok === false, "biten maça bot girdisi yazılamıyor");

// ---------- eski maç verisiyle "o haftanın gerçek maçı" (08.55) ----------
const eski = j(`select jsonb_agg(jsonb_build_object('hafta', e.hafta, 'kaynak', e.kaynak, 'saat', to_char(e.zaman at time zone 'Europe/Istanbul', 'HH24:MI'),
                 'gun', (e.zaman at time zone 'Europe/Istanbul')::date) order by e.hafta) from kulube.eski_mac e where e.sezon_id = ${SZ}`);
const kaynaklar = j(`select jsonb_agg(id order by finished_at, id) from public.matches where team_id = 1 and finished_at < '2026-12-14'`);
ok(eski.length === 8 && eski.every((e, i) => e.hafta === i + 1 && e.saat >= "08:55" && e.saat <= "09:00"), "her gün 08.55 – 09.00 arasında (kart gününden önce) o haftanın gerçek maçı işlendi (8 oyun haftası; test 20 dk adımla)");
ok(eski.every((e, i) => e.kaynak === kaynaklar[i % 3]), "eski maçlar tarih sırasıyla, bitince baştan (3 maç, 8 hafta)");
ok(+q(`select count(distinct match_id) from kulube.saha_secim where sezon_id = ${SZ} and match_id <> '11111111-1111-4111-8111-111111111111'`) === 8 &&
   +q(`select count(*) from kulube.saha_secim where sezon_id = ${SZ} and match_id in (select olay from kulube.eski_mac)`) === 8 * 17,
   "her eski maçtan sonra 17 menajere sahadan kart seçimi (aynı eski maç ikinci kez işlenince de)");
ok(+q(`select count(*) from kulube.hafta_oyuncu where sezon_id = ${SZ}`) === 8 && +q(`select count(*) from kulube.artirma where sezon_id = ${SZ} and acilis::time <> '00:00'`) >= 7,
   "her hafta Haftanın oyuncusu; artırma kart gününde (09.00) açıldı");
ok(+q(`select count(*) from kulube.deger_gecmis where sezon_id = ${SZ}`) === 8 * 14 && +q(`select count(distinct match_id) from kulube.deger_gecmis where sezon_id = ${SZ}`) === 8,
   "çarpan her hafta oynayan 14 oyuncu için işlendi");
ok(+q(`select count(*) from kulube.saha_mac`) === 0, "hızlı test sezonunda eski maçlar Yelek'in gerçek maçı gibi kaydedilmedi");
ok(q(`select kulube.saha_adaylar(kaynak) = (select adaylar from kulube.saha_secim x where x.match_id = e.olay limit 1) from kulube.eski_mac e where sezon_id = ${SZ} and hafta = 4`) === "t",
   "adaylar kaynak maçın mevki içi notlarıyla");

// ---------- Ekranlar'ın maç istekleri ----------
const benim = j(`select id from kulube.kulup where user_id = '${uye(0)}'`);
const lm = j(`select to_jsonb(m) from kulube.mac m where m.sezon_id = ${SZ} and m.tur = 'lig' and m.ev = ${benim} order by id limit 1`);
const ben = kb(uye(0), `public.kb_mac(${lm.id})`);
ok(ben.oyuncular.length >= 14 && ben.oyuncular.every(x => x.ad && x.player_id && x.mevki && x.kademe != null) &&
   ben.oyuncular.some(x => x.taraf === 0) && ben.oyuncular.some(x => x.taraf === 1), "maç okumasında iki takımın oyuncuları adlarıyla (bitmiş maç)");
ok(ben.oyuncular.every(x => !("reyting" in x) && !("guc" in x)), "oyuncu listesinde güç ve reyting yok");
const olayOyuncu = new Set(ben.olaylar.flatMap(e => (e.oyuncular || []).filter(x => x != null)));
const adli = new Set(ben.oyuncular.map(x => x.id));
ok([...olayOyuncu].every(x => adli.has(x)), "olaylardaki her oyuncunun adı listede var");
ok(!("kondisyon_oyuncu" in ben.ozet) && ben.ozet.kondisyon.length === 2, "özette yalnız iki takımın kondisyon ortalaması (oyuncu kondisyonu çıkarıldı)");
// sürmekte olan maç (1. gün 12.30 lig maçı, 12.32'de okundu): kendi kondisyonu yalnız kendine
ok(SUREN && SUREN.ben.durum === "oynuyor" && SUREN.ben.bolum > 0 && SUREN.ben.bolum < 12, "1. gün 12.32'de kullanıcının lig maçı sürüyor (" + (SUREN && SUREN.ben.bolum) + ". bölüm)");
const tarafim = SUREN.ben.taraf;
const kendiTakim = tarafim === 0 ? SUREN.mac.ev_takim : SUREN.mac.dep_takim;
const kIds = kendiTakim.sahada.concat(kendiTakim.yedek).map(k => String(k.id)).sort();
ok(SUREN.ben.kendi_kondisyon && Object.keys(SUREN.ben.kendi_kondisyon).sort().join() === kIds.join() &&
   Object.values(SUREN.ben.kendi_kondisyon).every(v => v >= 0 && v <= 10000), "kendi oyuncularının anlık kondisyonu geliyor (yalnız kendi takımı)");
ok(kanonEsit(SUREN.ben.kendi_kondisyon, SUREN.mac.ozet.kondisyon_oyuncu[tarafim]), "kondisyon son yazılan bölümdeki değer");
ok(!("kendi_kondisyon" in SUREN.izle) && !JSON.stringify(SUREN.izle).includes("kondisyon_oyuncu") && !JSON.stringify(SUREN.ben.ozet).includes("kondisyon_oyuncu"),
   "izleyene oyuncu kondisyonu gitmiyor; özette yalnız iki takımın ortalaması");
ok(!JSON.stringify(SUREN.ben.rakip).match(/kondisyon|reyting|guc/) && SUREN.ben.oyuncular.length >= 14 &&
   SUREN.ben.oyuncular.every(x => x.ad && !("reyting" in x) && !("guc" in x)), "rakibin kondisyonu, gücü, reytingi gitmiyor; iki takımın adları maç sürerken de var");
// Meydan maç sonu özeti (2. günün canlı Meydan'ı; kullanıcı meydan okudu)
const md = kb(uye(0), `public.kb_mac(${canliMeydan.mac})`);
const mo = md.meydan_ozet;
ok(md.durum === "bitti" && mo && typeof mo.puan === "number" && typeof mo.yeni_puan === "number" && mo.odulsuz === false &&
   mo.ter === (md.sonuc.galip === 0 ? 10 : 0) && mo.galip === (md.sonuc.galip === 0) && (mo.kademe === null || typeof mo.kademe === "string"),
   "meydan okuyana maç sonu özeti: puan değişimi, yeni puan, kademe, Ter " + JSON.stringify(mo));
q(`update kulube.test set izin = array['${uye(0)}', '${uye(1)}']::uuid[]`);
ok(!("meydan_ozet" in kb(uye(1), `public.kb_mac(${canliMeydan.mac})`)), "özet yalnız meydan okuyana (izleyene yok)");
q(`update kulube.test set izin = array['${uye(0)}']::uuid[]`);
ok(+q(`select count(*) from kulube.mac where tur = 'meydan' and durum = 'bitti' and meydan_ozet is null and sezon_id = ${SZ}`) === 0, "her biten Meydan maçının özeti kayıtlı");

// okumalar
const tablo = kb(uye(0), `public.kb_tablo(${SZ})`).tablo;
ok(tablo.filter(x => x.bot).length === 16 && tablo.filter(x => !x.bot && !x.sistem).length === 1, "lig tablosunda 16 bot, bot alanıyla");
const fk = kb(uye(0), `public.kb_fikstur(${SZ})`).maclar;
ok(fk.some(x => x.ev_bot) && fk.some(x => x.dep_bot) && fk.every(x => typeof x.ev_bot === "boolean"), "fikstürde ev_bot / dep_bot alanları");
ok(+q("select count(*) from kulube.gelen_kayit g join kulube.kulup k on k.id = g.kulup_id where k.bot") > 0, "botların gelen kutusu kayıtları sunucuda tutuluyor");

// bayrak kapanınca botlar durur
q("update kulube.test set acik = false");
SAAT = an(9, 30);
const dk = as(null, () => j("select kulube.mac_dk()"));
ok(dk.bot_is === 0 && !dk.bot_durt && as("servis", () => j("select public.kbs_bot_al(50)")).length === 0, "bayrak kapalıyken bot işi yazılmıyor, verilmiyor");
ok(as("servis", () => j(`select kulube.bot_yap(${lit({ kulup: tablo.find(x => x.bot).kulup, gun: "2026-12-30", islemler: [{ tur: "paket" }] })})`)).ok === false,
   "bayrak kapalıyken bot işlem yapamıyor");
ok(kb(uye(0), "public.kb_test_bot(16)").error === "test_kapali", "bayrak kapalıyken bot sayısı değiştirilemiyor");

console.log(`Tamam: Kulübe bot testleri geçti (${gecen} kontrol).`);
