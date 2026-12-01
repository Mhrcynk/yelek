# Motor 20 — devir notu

Yelek Ultimate'ın canlı maç motoru. Bu belge motoru devralacak kişi içindir: ne yaptığı, nasıl ayarlandığı, neyi bozmamak gerektiği.

Durum (1 Aralık 2026): kod `motor20-duzelt` dalında, uygulama henüz yayında değil. Sunucu tarafı (göçler, `ult-skor` Edge Function) kurulu ve eski uygulamaya zararsız. Deneme sayfası: `https://mhrcynk.github.io/yelek/deneme-m20/` (gerçek kayıtlara dokunmaz).

## Ne bu

- 30 × 50 m dikey halı saha, 7'ye 7. Topun ve 14 oyuncunun konumu santimetre cinsinden tutulur; maç saniyenin onda biri adımlarla (10 Hz) ilerler.
- Pas, şut, faul, taç, korner ve penaltı oyuncuların gerçek hareketinden çıkar; skor zarla belirlenmez.
- Ofsayt yok. Kart ve sakatlık yalnız o maçın içindedir.
- Aynı tohum ve aynı girdiler her yerde (telefon, işçi, sunucu) aynı maçı verir. Kayıtlı maç kendi `motor_v` sürümüyle açılır; eski maçların skoru değişmez.

## Dosyalar

| Dosya | İş |
|---|---|
| `motor20.js` | Saf motor, DOM yok. `Motor20.createMatch({a,b,seed,inputs,lite,poz}).play()` → `{ev, hash, istat, en}` |
| `motor20.mjs` | Aynı motorun ES modülü kopyası (sunucu için). `sh tools/skor-surum.sh` üretir; elle değiştirilmez. |
| `motor20-worker.js` | Maç hesabını ana iş parçacığının dışında yapar. Uygulama `ultPlanA` / `ultPlanCb` ile çağırır. |
| `app.js` | `ultPlan20` (girdileri kurar), `ultPlanA` (işçiyle, söz döndürür), `ultPlanCb` (bitince devam), canlı ekran `ultTick`, kare oynatıcı `ultAnKare`. |
| `supabase/functions/ult-skor/index.ts` | Senkron maçın skorunu sunucuda aynı motorla hesaplar (`Motor20.skorHesap`). |
| `tests/motor20.js` | Kalibrasyon ve "her kart, her karar etkili" testleri (~22 dk, işçilerle). |
| `tests/canli/adim-motor20.js`, `adim-draft.js`, `adim-senkron.js` | Tarayıcıda uçtan uca akışlar. |
| `tools/deneme-m20.py` | Deneme sayfasını kurar (bellekte depo + sahte sunucu). |

## Kararlılık kuralları (bozulursa maçlar telefonla sunucu arasında ayrışır)

- Motorda yalnız tam sayı. `Math.random`, `Math.pow`, `sin`, `cos`, `exp`, `hypot`, `log` yok. Karekök `isqrt`, bölme `dv`.
- Rastgele sayı üreteci `rng(seed)` (xorshift32, `fnv` ile tohumlanır). Penaltı serisi `penSeri` de aynı üreteci kullanır (`tohum + "pen"`), olasılıklar binde.
- Girdi kuralı: bir hamle yalnız kendi dakikasından sonrasını değiştirir (önceki olaylar aynen kalır). Geç gelen hamlede ekran o dakikaya geri sarar.
- Motor değişince sunucudaki motor da değişmeli: `sh tools/skor-surum.sh` → commit ve push → betiği tekrar çalıştır (Edge Function içindeki commit adresini günceller) → `ult-skor`'u yeniden yükle → `{"dene":1}` ile `{motor:true, yazma:true}` gör.

## Girdiler

Takım (`pack`): `{str, tac, form, uy, ht, pl, oy:[7 oyuncu], yd:[≤3 yedek], in:[hamleler]}`. Oyuncu: `{pid, r, a:[şut, pas, top sürme, savunma, fizik, kalecilik], rol, rl, y (yetenek), cap, k (kimya)}`.

Eksik kayıt koruması: kalede kimse yoksa ve sahada 4'ten az oyuncu varsa boşluklara zayıf tamamlayıcılar (r 50) girer; motor durmaz.

Hamle: `{tip:"tak"|"deg"|"ai", side, dk, t | j+yd, h}`. `ai`: maçtan 60 sn ayrı kalan taraf için Maç Planı o dakikadan yeniden açılır.

## Olaylar (`ev`)

- Atak / şut: `{us, dk, kind:"ak"|"kor"|"pen"|"sv", path, kp, goal, miss, lost, q}`
- Duran: `{fx, us, dk, j}`; `fx`: `faul`, `sari`, `kirmizi`, `tac`, `tak`, `deg`.
- `poz:1` verilince: `ps` = olay anındaki 14 oyuncu + top konumu (%, 30 sayı); `fr` = atağın son ≤6 sn'si, 2 tikte bir kare (her kare 30 sayı). Ekran `fr`'yi kare kare oynatır, ilk %20'de önceki yerden yumuşak geçer.
- Dakika 1–40 (iç dakika). Ekran 1–90'a yayar; devre 21. dakikada.

## Yerleşim (Buckland "Simple Soccer" düzeni)

- Her oyuncunun dizilişte bir evi var; takım topa göre bütün hâlinde kayar. Topa sahip takım genişler ve derinleşir; savunan takım top ile kalesi arasında sıkışır.
- Savunmacı adamını kale tarafından ve ~3 m mesafeyle tutar.
- Topu tutana en yakın orta saha oyuncusu boş pas açısına koşar (destek). Forvetlerden biri son savunmacıya yaslanır, diğeri biraz geride.
- Boştaki topa her takımdan yalnız en yakın oyuncu koşar. Takım arkadaşları en az 4 m ayrı durur. Kaleci top hattında kayar.

## Olayların fiziği (özet)

- Pas: hedefe hızla atılır; yol boyunca rakip topa yetişirse keser. Rakibin kesme yarıçapı savunma niteliğiyle büyür, topun hızıyla küçülür (`K.kes`). Pasın asıl alıcısı topa önceliklidir.
- Şut: kalite mesafe, açı ve baskıdan (`xg`). Kaleci kurtarışı topa yetişme süresinden, onda bir tik çözünürlükte (`K.kurt` tablosu arasında geçiş). Bu çözünürlük önemli: eskiden tek puanlık fark bütün şutlarda sıçrama yapıyordu.
- Müdahale ve faul: ikili mücadele (savunma ↔ top sürme). Kutu içinde faul → penaltı.
- Taktik eşleşmesi (`eslesme`, `K.yen`, `K.m`) ve kadro-taktik uyumu (`K.uy`) yalnızca uygulamada etkili: pas hatası, müdahale, kurtarış, kafa.

## Ayar (kalibrasyon)

Hedefler `tests/motor20.js` içinde. Eşit takımlarla 1.200 maç; etkiler 500, taktik çiftleri 400 maçla ölçülür.

| Ölçü | Hedef |
|---|---|
| Maç başı gol | 5–7 |
| Şut | 24–34 |
| İsabet | %40–52 |
| Şut başı xG | 0,18–0,24 |
| Beraberlik | %14–23 |
| Pas isabeti | %72–82 |
| Korner | 3–6,5 |
| Penaltı | 0,15–0,45 |
| +4 güçte kayıp | %8–20 |
| Taş-kâğıt-makas çiftleri (Kontra > Hücum > Savunma > Pres > Kontra) | 0,3–1,3 gol |
| Diğer taktik çiftleri | ±0,4 |

Ayar sırası: önce temel ölçüler (`q6` benzeri hızlı ölçüm, 150 maç), sonra taktik düzeltmeleri `K.m` (çift başına 400 maç, kazanç 3–4, birkaç tur), en son tam test. Taktik çiftleri gürültülüdür; tek bir ölçüme göre büyük adım atılmaz.

## Uygulamada hesap

- `ultPlanA(kadro, rakip, tohum, sürüm)` maçı arka plan işçisinde hesaplar; sonuç kısa süre saklanır (son 6 maç, kopya olarak verilir).
- İşçi yüklenemezse ya da hata verirse aynı hesap ana iş parçacığında yapılır; sonuç aynıdır.
- İşçi, sayfadaki `motor20.js?v=…` adresini aynen yükler; böylece telefondaki eski motorla yeni motor karışmaz.
- Eşzamanlı yollar (canlı maç başlangıcı, hamle, geri sarma, tekrar izleme) `ultPlanCb` ile sonucu bekleyip devam eder.

## Senkron canlı maç

- Lig, Kupa, Süper Kupa, Meydan çağrısı. Maç sunucu saatine göre 2 dakikada oynanır (`ULT20`), ileri sarma ve hızlandırma yok.
- Hamleler sunucuya yazılır (`ult_cm_girdi`, `ult_cm.gi`); iki telefon aynı günlükle maçı kurar.
- Bitince `ult-skor` skoru hesaplar ve `ult_cm.sonuc`'a yazar; kayıt bu skorla yapılır. Tohum tuzu (`ult_cm.tuz`) başlama anında açılır.
- Kupa ve Süper Kupa'da berabere biterse penaltı serisi `penSeri` ile; ekrandaki atışlar (`K`) aynı fonksiyondan gelir.

## Bilinen sınırlar

- Defans kartlarının etkisi forvetinkinden düşük (+12 defans ≈ +0,4–0,6 gol farkı, +8 forvet ≈ +1).
- Pres ile Kontra eşleşmesi hedefin üst sınırına yakın.
- Takım gücü telefonda kurulan kadro kaydından gelir; skor ve sonuç sunucuda değiştirilemez.
