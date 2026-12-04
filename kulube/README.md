# Kulübe · maç motoru

Kulübe'nin maçını hesaplayan motor. Tasarım ve hedefler: Kulübe projesindeki `kulube-mac-motoru-tasarim.md`, `kulube-motor-js-sonuc.md`.

| Dosya | İş |
|---|---|
| `motor.js` | Saf motor, DOM yok. Telefon ve tarayıcı. |
| `motor.mjs` | Sunucu kopyası (ES modülü). `sh tools/kulube-surum.sh` üretir; elle değiştirilmez. |
| `deneme.html` | Motoru gösteren deneme sayfası (kayıt yok). Tek dosya: `node tools/kulube-deneme.js çıkış.html` |

## Kararlılık
`ENGINE_HANDOFF.md`'deki kurallar: motorda yalnız tam sayı, `rng(seed)` (xorshift32 + fnv), bölme `dv`. Adım olasılığı önceden hesaplanmış tam sayı tablosundan okunur. Aynı tohum ve aynı girdiler her yerde aynı maçı (`hash`) verir; `tests/kulube-motor.js` bunu telefon ve sunucu kopyası arasında sınar.

## Birimler
Güç ve özellikler yüzde bir güç (74,5 → 7450) · kondisyon 0 – 10000 · olasılık onbinde · olay dakikası `dk` onda bir dakika (0 – 600) · oyuncu puanı onda bir (65 = 6,5) · topa sahip olma binde.

## Kullanım
```js
const s = Kulube.mac(ev, dep, "lig" | "kupa" | "meydan", tohum, { girdiler });
// s: { skor, penalti, galip, olaylar, kalanKondisyon, uygulanan, hash, ... }
const b = Kulube.bolumBolum(ev, dep, tur, tohum);   // canlı: her bölüm başında
b.adim([{ b: 4, taraf: 0, tur: "ayar", ayar: "tarz", deger: "kontra" }]);
```
Takım: `{ad, stadyum, sahada:[7 kart], yedek:[≤4 kart], plan:{dizilis, tarz, tempo, talimatlar:[{tur, dakika}]}, kondisyon:{id: 0..10000}}`.
Kart: `{id, mevki: K|D|O|F, reyting, sut, pas, savunma, hiz, kalecilik, kademe: 0..3}`.
Girdi: `{b: bölüm 0..11, taraf: 0|1, tur}`; `tur`: `gel` / `git` (menajer maçta mı; yokken yedek talimatı oynar), `degisiklik` (`cikan`, `giren`), `ayar` (`ayar`: dizilis | tarz | tempo, `deger`). Girdi kendi bölümünün başında uygulanır, önceki olaylar değişmez; iki tarafın aynı bölümdeki kararları birlikte uygulanır.

## Araçlar
- `node tools/kulube-olcum.js [2500]`: 15 tasarım hedefi (≈ 40 sn).
- `node tools/kulube-ekonomi.js 24 10`: sayılar denemesi (Meydan 180 / 260, aynı çift günde 3, Vitrin) (≈ 2 dk).
- `node tools/kulube-prova.js <db> <veri.json>`: yerel prova (hızlı sezon, eski maç verisi; veri depoda değil).
- `node tools/kulube-tablo.js` (ve `puan`): sabitler değişince planlayıcı tablosu ve oyuncu puanı tabanı yeniden kurulur.

## Sunucu (2. adım)
- Göç: `migrations/20261204_kulube_tablolar.sql` (canlıya uygulanmadı). Tablolar `kulube` şemasında; telefon yalnız `kb_kulup_ac`, `kb_ben`, `kb_kulup`, `kb_tablo`, `kb_fikstur`, `kb_mac` işlevlerini çağırır.
- Motor kartı sunucuda `kulube.motor_kart(kart_id)` ile kurulur; kart kimliği motordaki `id`'dir. Reyting uygulamadaki `baseOf` ile aynı (`tests/kulube-reyting.js`).
- Testler: `sh tools/kulube-sunucu-test.sh` (yerel Postgres gerekir).

## Ekonomi (3. adım)
- Sayılar tek yerde: `kulube/ayar.json`. Değişince `node tools/kulube-ayar.js` sunucu göçüne işler; `tests/kulube-ayar.js` ikisinin aynı olduğunu denetler.
- Göç: `migrations/20261205_kulube_ekonomi.sql` (canlıya uygulanmadı). Telefonun çağırdıkları: `kb_paket_ac`, `kb_sat`, `kb_vitrin_al`, `kb_tesis`, `kb_teklif`, `kb_kadro`, `kb_antrenman`, `kb_meydan_oku`, `kb_pazar`. Ter değiştirenler bir istek numarası (`p_istek`, uuid) alır; aynı numara ikinci kez gelirse ilk sonuç döner.
- Saate bağlı işlevler 4. adımda `kulube.tik()`'e bağlandı. Meydan maçının sonucu: `kulube.meydan_sonuc` (5. adımda maç bitince).
- Meydan maçı kondisyon harcamaz (`MEYDAN_KOND: 0`, `ayar.json` → `kondisyon.meydan_yuzde`; kullanıcı kararı, 3 Aralık).

## Sezon ve takvim (4. adım)
- Göç: `migrations/20261206_kulube_sezon.sql` (canlıya uygulanmadı).
- Sezonu yönetici açar: `kb_sezon_ac(başlangıç Pazartesisi)`, başlamadan `kb_sezon_iptal()`. Herkes okur: `kb_sezon()`. Yeni sezon kendiliğinden açılmaz.
- Saat: tek zamanlanmış iş dakikada bir `kulube.tik()` (pg_cron, `kulube-tik`). Her iş dönem anahtarıyla bir kez çalışır (`kulube.is_kaydi`); kaçan iş ilk fırsatta yapılır; bir takımın hatası `kulube.is_hata`'ya yazılır, diğerleri sürer.
  - Başlangıç Pazartesisi 00.00: lig (`lig_kur`), kupa grupları (`kupa_kur`), başlangıç paketi, sistem takımı (`sistem_ayarla`), maç kayıtları.
  - Her Pazartesi 00.00: Meydan puanı yarıya, sponsor hedefleri, sezon haftası. Salı 12.00: vitrin, sistem takımının gücü, Haftanın oyuncusu belliyse açık artırma (Çarşamba 21.00'de kapanır). Pazar 21.00: Meydan kademe ödülü ve haftalık özet (gelen kutusu).
  - Her dakika: süresi dolan açık artırma ve Haftanın oyuncusu kartı, kupa ilerlemesi (gruplar bitince ağaç, sonra turlar, final ve 3.'lük ödülü), Yelek'te biten gerçek maçlar (`saha_tara`).
  - 8. haftadan sonraki Pazartesi 00.00: sezon sonu (`sezon_bitir`): lig ödülü, müze, karma sıfırlama.
- Gerçek maç (`saha_tara`): Yelek'te biten iç maçın maç notları yazılınca bir kez işlenir. Her menajere aynı 3 aday (maç notu en yüksek 3; eşitlikte gol + asist, Maçın Adamı, reyting); seçim `kb_saha` / `kb_saha_sec`, kart Bronz, elde varsa değerin yarısı Ter. Seçmeyene bir sonraki gerçek maçta adayların birincisi verilir. Birinci aday Haftanın oyuncusu: Salı 12.00'de (veri sonra gelirse o an) açık artırma, Çarşamba 21.00'de biter.
- Kart değeri çarpanının sınırları `carpan_uygula`'da (haftada ±%10, toplam %70 – %130); performanstan değişimi hesaplayan kural henüz yok.
- Testler: `tests/kulube-sezon.sql` (13'ten 20'ye her menajer sayısıyla hızlandırılmış saatte tam sezon).

## Maç (5. adım)
- Göç: `migrations/20261207_kulube_mac.sql` (canlıya uygulanmadı). Sunucu işlevi: `supabase/functions/kulube-mac/` (canlıya yüklenmedi).
- Bölümü sunucu işlevi oynatır (motor JavaScript): `kbs_oynat_al` vakti gelen maçları verir, `kulube/oynat.js` oynatır, `kbs_oynat_yaz` yazar. Yazma "bölüm hâlâ eskisiyse ve o bölümlere yeni girdi düşmediyse" yapılır; aynı bölüm iki kez yazılamaz. Maç her seferinde tohum ve girdilerden baştan oynatılır (son bölümde ≈ 1 ms); sunucu durum tutmaz.
- Zaman: bölüm b, `t0 + b × bolum_sn`'de başlar. Lig ve kupa 21.30, 25 sn; canlı Meydan 10 sn (davet 60 sn, kabulden 5 sn sonra başlar); canlı olmayan Meydan 0 (hemen). Sayılar `ayar.json` → `mac`.
- Çağıranlar: maç akşamları 5 sn'lik iş (`kulube-mac-5sn`, dakikalık iş `kulube-mac-dk` maç penceresinde açar), dakikalık iş (yedek), telefon (`kulube/mac-izle.js`: lig ve kupada 10 sn gecikmede, canlı Meydan'da her bölüm sınırında dürter).
- Telefonun çağırdıkları: `kb_mac(id, olay_den)`, `kb_mac_hamle`, `kb_mac_burada` (20 sn'de bir; 40 sn sessiz kalan "yok"), `kb_nabiz` (oyunda + davetler), `kb_meydan_oku(rakip, istek, canli)`, `kb_meydan_kabul`. Kendi lig ya da kupa maçı başlayınca `kb_kadro` reddeder.
- Maç sonu (`kulube.mac_bitir`, bir kez): son plan ve ilk 7, kondisyon, maç geliri (Stadyum +%10/seviye), lig maçında sponsor, kupada sonraki tur; Meydan'da Meydan sonucu ve savunanın günlük kaydı.
- Canlıya alırken: işlev JWT denetimi kapalı yüklenir (verify_jwt: false; kimliği kendisi denetler: zamanlanmış işin anahtarı ya da `kb_nabiz` ile üye oturumu). Vault'a `kulube_mac_url` (işlevin adresi) ve `kulube_mac_anahtar`; işlevin ortamına aynı anahtar `KULUBE_MAC_ANAHTAR`. Motor ya da `oynat.js` değişince `sh tools/kulube-surum.sh`.
- Testler: `tests/kulube-mac.js` (gerçek motorla; `tools/kulube-sunucu-test.sh` çağırır).

## Gerçek maç, çarpan ve Ekranlar'ın sunucu işleri
- Göç: `migrations/20261208_kulube_ek.sql` (canlıya uygulanmadı). Testler: `tests/kulube-gercek.sql`.
- Mevki içi not = maç notu − mevki ortalaması (takımın önceki 8 gerçek maçı; mevkide 10'dan az kayıt varsa takım ortalaması, hiç yoksa 7,0; misafir sayılmaz): `kulube.mevki_ort`, `kulube.saha_notlar`. Sahadan kart adayları ve Haftanın oyuncusu buna göre (`saha_adaylar`).
- Çarpan (`carpan_isle`, gerçek maç işlenince): oynayan her oyuncuya değişim = (not − ortalama) × 5, ±10; yeni = eski × (1 + değişim/100), %70 – %130; oynamayan değişmez; sezon başında %100. Geçmiş `deger_gecmis`; kartı değişen menajere maç başına tek Bilgi.
- Geç başlayan sezon: başlangıç Pazartesisi 13 menajer yoksa sezon bekler; sayı o Pazartesi tamamlanırsa hemen, daha sonra tamamlanırsa bir sonraki Pazartesi 00.00'da başlar.
- Gelen kutusu `gelen_kayit` (İş / Bilgi, okundu, İş bitti, 7 gün sonra arşiv): `kb_gelen(arsiv)`, `kb_gelen_okundu(ids)`. Bildirim ayarları: `kb_bildirim_ayar` (`kb_ben` → `bildirim`). Manşetler (son 7 gün): `kb_mansetler`. Meydan rakip listesi: `kb_meydan_rakipler`. Kart değer geçmişi: `kb_kart_gecmis(kart)`.

## Gizli test hazırlığı: test bayrağı, izin listesi, nötr kapı, iç işlevler
- Göç: `migrations/20261209_kulube_test.sql` (canlıya uygulanmadı). Testler: `tests/kulube-test.sql`.
- Test bayrağı `kulube.test` (tek kayıt) göçle **açık** kurulur, izin listesi boş: canlıya yüklendiği an kimse giremez. Yönetici kendini `kb_test_izin('ekle')` ile ekler (liste boşken ilk yönetici; sonra yalnız listedeki yönetici değiştirir; `'cikar'` çıkarır). Bayrağı yalnız açılış silmesi kapatır.
- Her `kb_*` işlevinin ilk satırı `perform kulube.kapi();`: bayrak açıkken listede olmayana hepsi aynı cevabı verir: HTTP 404, `{"code":"404","message":"Bulunamadı"}` (Kulübe adı, işlev adı, sayı yok). Sunucunun kendisi (service_role) geçer. Bayrak kapalıyken kapı bir şey yapmaz. Yeni `kb_*` işlevi yazarken bu satır şart (`tests/kulube-test.sql` denetler).
- Sayfa açılırken `kb_kapi()` → `{ok: true}` girebilir, `{ok: false}` nötr "Sayfa bulunamadı" (`kulube/kapi.js`).
- Ter ve kart değiştiren işlemler kulüp kimliği alan iç işlevlerde (`kulube.paket_ac`, `sat`, `vitrin_al`, `tesis_yukselt`, `teklif_ver`, `kadro_kaydet`, `antrenman_sec`, `meydan_oku`, `meydan_kabul`, `saha_sec`); telefonun `kb_*` işlevi ince kabuk (kapı, üyelik, kendi kulübü). Botlar aynı iç işlevleri sunucudan çağıracak; telefon iç işlevleri çağıramaz.
- Yerel testler: `tools/kulube-sunucu-test.sh` göçlerden sonra bayrağı kapatır (önceki adımların testleri açılıştan sonraki halde koşar); kapı `tests/kulube-test.sql`'de bayrak açıkken denenir. Yerelde `kb_*` çağıran araçlar (ör. deneme verisi) da önce `update kulube.test set acik = false` yapmalı.

## Bot menajerler (gizli test)
- Göç: `migrations/20261212_kulube_bot.sql`. Karar kodu: `kulube/bot.js` (ölçüm programının kuralları). Sunucu işlevi: `supabase/functions/kulube-bot/` (kopyalar `sh tools/kulube-surum.sh`). Test: `tests/kulube-bot.js` (ayrı veritabanında, `tools/kulube-sunucu-test.sh` çağırır).
- Bot, kulüp kaydında `bot` işaretli, `bot_profil` çok / orta / az; Yelek üyesi değil. Menajer sayısına yalnız test bayrağı açıkken sayılır (`kulube.menajer_mi`).
- `kb_test_bot(n)` (12 – 24; yalnız listedeki yönetici, süren sezon yokken), `kb_test_sezon(başlangıç, hızlı)` (hızlı test sezonu herhangi bir gün).
- Günlük iş: dakikalık iş (`kulube.mac_dk`) her bota oyun gününde bir iş yazar (`kulube.bot_is`, günün rastgele bir anı) ve vakti gelen varsa `kulube-bot`'u dürter (Vault: `kulube_bot_url`, anahtar `kulube_mac_anahtar`). İşlev `kbs_bot_al` → `bot.karar` → `kbs_bot_yap`; kararlar iç işlevlerle uygulanır.
- Kadro ve plan: botun kayıtlı kadrosu yok; her maçta motorun planlayıcısı kurar. Canlı maçta maça gelen bot (`kulube.bot_geliyor`) her bölümde motorun canlı menajer kuralıyla karar verir; kararlar `kulube-mac` içinde bölümün girdisi olarak yazılır (`bot: true`).
- Canlı Meydan: çok oynayan bot daveti hemen kabul eder (`kabul: true`). Okumalarda `bot` alanı (`kb_tablo`, `kb_fikstur` → `ev_bot` / `dep_bot`, `kb_kulup`, `kb_meydan_rakipler`).

## Eski maç verisi ve Ekranlar'ın maç istekleri (9 Aralık)
- Göç: `migrations/20261213_kulube_eski_mac.sql`. Hızlı test sezonunda gerçek maç işlenmez; her oyun haftasının 08.55'inde (dakikalık iş, kart gününden önce) bitmiş eski iç maçlardan biri o haftanın gerçek maçı sayılır (`kulube.eski_mac`).
- Eski maçlar bitiş sırasıyla, döngüyle kullanılır (6 maç varsa 7. hafta 1. maça döner). Kaynak maç verisi okunur; Kulübe kayıtları ayrı bir olay kimliğiyle (`md5('kulube-eski:' || sezon || ':' || hafta)`) yazılır, böylece aynı maç ikinci kez kullanıldığında kayıtlar çakışmaz. İşleyiş gerçek maçla aynı: sahadan kart adayları, Haftanın oyuncusu ve artırma, değer çarpanı.
- Göç: `migrations/20261214_kulube_mac_ekran.sql`. `kb_mac` üç alan ekler: `oyuncular` (iki takımın oyuncu listesi; taraf, mevki, kademe; güç yok), `kendi_kondisyon` (maç sürerken yalnız çağıranın tarafının oyuncu kondisyonu), `meydan_ozet` (Meydan maçı bitince yalnız meydan okuyana: galip, puan değişimi, yeni puan, kademe, Ter, ödülsüz).
- Bilinen not: maç bitince `ev_takim` / `dep_takim` tekrar için takım gücünü de taşır; ekranlar bunu göstermez.
- Yerel prova: `node tools/kulube-prova.js <veritabanı> <veri.json> [bot] [başlangıç] [sona]`. Veri dosyası canlıdan yalnız okunarak, adsız hazırlanır ve depoya girmez. `sona`: kullanıcı kulübü botlardan sonra kurulur (24 botla kullanıcı 25. kulüp, "sezon dolu"). `KULUBE_DOKUN=1`: kullanıcı her 15 dk bildirimine dokunur, maçı izlemez (haftalık yükün en kötü satırı). `KULUBE_DURDUR=gün:dakika`: sezon o anda `kb_test_durdur` ile kesilir; ardından durdurma ve silme provası (2 saat zaman akar, yeni sezon açılır, `kb_test_sil`, yedek ve 31 gün sonra temizlik).

## Hazırlık haftası, test paneli, Pazar kartları (10 Aralık)
- Göç: `migrations/20261215_kulube_hazirlik.sql`. Test: `tests/kulube-hazirlik.sql`.
- Hazırlık haftası (sezon `kurulum`da, süren sezon yokken; `kulube.hazirlik`): başlangıç paketi kulüp kurulunca ya da sezon açılınca hemen (tetikleyiciler `kulup_hazirlik`, `sezon_hazirlik`); kadro ve plan açık (`kulube.kart_sezonu`), sezon başında kadro bozulmaz. Pazar, tesis, antrenman kapalı (hata `hazirlik`). Meydan ödülsüz; sezon dolu kulübün Meydan'ı da (`meydan_ozet.odulsuz: true`).
- Test paneli: `kb_test_durum()` (yalnız listedeki yönetici, bayrak açıkken), `kb_test_durdur()` (süren test sezonunu ödülsüz kapatır), `kb_test_sil('Kulübe test verisini sil')` (önce `kulube_yedek_<zaman>` şemasına tam kopya, sonra Kulübe tabloları boşalır, bayrak kapanır; süren sezon varken yapılmaz). Yedek şemaları 30 gün sonra silinir (`kulube.yedek_temizle`, günlük iş).
- Pazar: vitrin, paket ve açık artırma kartlarında motor kartı (reyting ×100, mevki, özellikler) ve `deger`; `kb_pazar.vitrin_sonraki`; `kb_saha` adaylarında `not`, `gol`, `asist`, `mac_adami` (eski maçta kaynak maçtan).

## Mevki ortalaması, okuma düzeltmeleri (6. gün)
- Göç: `migrations/20261216_kulube_ortalama.sql`. Mevki ortalaması (`kulube.mevki_ort`): önceki 8 gerçek maçta o mevkinin kayıtları; 6'dan azsa eksik yerler mevkinin bütün geçmiş ortalamasıyla, geçmiş yoksa bu maçtaki aynı mevkinin ortalamasıyla dolar (Mantık). Takım ortalamasına ve 7,0'a geri düşme yok.
- Reyting bütün okumalarda ×100 (`kb_saha` dahil). `meydan_gun` kaydında `son_mac`; `kademe_kapanis` (`kb_pazar.meydan`, `kb_meydan_rakipler`); `kb_tablo.gruplar` sunucu sıralamasıyla (`kulube.grup_tablo`: oynanan, G / B / M, `ikinci_sira`, `ana_kupa`).

## Bildirimler ve manşetler (7. adım)
- Göçler: `migrations/20261217_kulube_bildirim.sql`, `migrations/20261218_kulube_manset.sql`, `migrations/20261219_kulube_fikstur_kaynak.sql` (`kb_fikstur.ev_kaynak` / `dep_kaynak` okunur metni). Testler: `tests/kulube-bildirim.sql`, `tests/kulube-manset.sql`; hızlı sezonun yükü `tests/kulube-bot.js`'te.
- Her bildirim `kulube.bildirim` kaydına yazılır; dakikalık iş `kulube.bildirim_tik()` (pg_cron `kulube-bildirim`) tek kapıdan gönderir: bot, test bayrağı açıkken izin listesi dışı (`neden = kapi`), ayar, sessiz saat (23.00 – 08.00), günde 3 planlı (oyun günü; "maç bitti" dahil) ve haftada 10 planlı (oyun haftası; yalnız kazandın, haftalık özet, tören, sezon açıldı, büyük manşetler: `kulube.bildirim_haftalik`; maç bildirimleri ve "teklifin geçildi" haftalık sınırla kesilmez, `20261220_kulube_duzeltme.sql`). Aynı dakikada birden çok bildirim kişi başına birleşir. Gönderim Yelek'in `private.push_send`'iyle (etiket `kulube-…`, adres `./kulube/?b=<id>#…`); `ikimiz-push`'a dokunulmaz.
- Olaylar: maça 15 dk, başladı (15 dk bildirimine dokunup şu an uygulamada olmayana), bitti (izlemeyene), teklifin geçildi (30 dk'da 1), kazandın, haftalık özet, sezon töreni (8. hafta, özetle birleşik), sezon açıldı (sessizde ertesi 12.00), kupa / İkinci kupa şampiyonu ("Hepsi").
- Açılış duyurusu: `kulube.duyuru` (28 Aralık 12.00), yalnız bayrak kapalıyken, bütün onaylı üyelere bir kez; açılış silmesinde silinmez.
- Okumalar: `kb_ben.bildirim_durum` (bugün gönderilen, sınırlar, sessiz saat), `kb_bildirim_turleri`, `kb_bildirim_acildi(id)`, `kb_test_durum.dusen`.
- Manşetler: `kulube.manset_yaz(takım, tür, anahtar, öncelik, veri)`; kalıplar `kulube.manset_kaliplari`, Türkçe ekler `kulube.ek`; olaylar `kulube.manset_tara` (dakikalık; geri dönüş yalnız skorla kazanana, penaltıyla geçilen berabere maçta yok), sezon açılışı / kupa şampiyonu / tören tetikleyicilerde. `kb_mansetler`: öncelik, kulüp, bot alanı.

## İkinci yükleme öncesi (4 Aralık, Ekranlar'ın notları)
- Göç: `migrations/20261221_kulube_ek_ekranlar.sql`.
- Antrenman artışı onda bir birimde birikir: Antrenman sahası 1 – 5 → 50, 55, 60, 65, 70 (+5,0 … +7,0 yüzde bir güç); tam kısmı eklenir, kesir `antrenman.kesir`'de kalır (2. seviye +5, +6, +5, +6 …). `kb_antrenman` yanıtında `hiz` (onda bir) ve `kesir`.
- Bildirim adresleri: kupa / İkinci kupa şampiyonu `#/toren/kupa/<fikstür>`, sezon töreni `#/toren/sezon/<sıra>`; birleşik bildirimde tören varsa tören ekranı.
- `kb_pazar.sponsor_bitis`: sponsor hedeflerinin bitiş anı (bu oyun haftasının sonu; hızlı modda ertesi gün 00.00).
