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
- Duran: `{fx, us, dk, j}`; `fx`: `faul`, `sari`, `kirmizi`, `tac`, `tak`, `deg`, `yor` (`sak:1` sakatlık), `kln` (motor 22: kaleci öne çıktı).
- Motor 22 şut etiketleri (yalnız ekran, özete girmez): `ko` kontra (kendi yarı sahasında top kazanıldıktan sonra 7 sn içinde şut), `kk` kaleciyle karşı karşıya, `bos` boş kale. `play()` ayrıca `uz:[ilk yarı, ikinci yarı]` uzatma dakikası verir.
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
- Güç farkı: takım gücü farkı (`gap`, `str` farkı) pas başarısına, müdahaleye ve şuta `K.gap` ile girer. `K.gap` = 8: +4 güçte zayıf taraf maçların ~%11'ini kazanır.
- Atak zinciri (`zincir`): top aynı oyuncuya geri dönerse zincire ikinci kez yazılmaz; olaylarda kendine pas görünmez (`zinc`, `zkp`).
- Taktik eşleşmesi (`eslesme`, `K.yen`, `K.m`) ve kadro-taktik uyumu (`K.uy`) yalnızca uygulamada etkili: pas hatası, müdahale, kurtarış, kafa.

## Ayar (kalibrasyon)

Hedefler `tests/motor20.js` içinde. Eşit takımlarla 1.200 maç; etkiler 500, taktik çiftleri 400 maçla ölçülür.

| Ölçü | Hedef |
|---|---|
| Maç başı gol | 5–7 |
| Şut | 24–34 |
| İsabet | %40–50 |
| Şut başı xG | 0,18–0,24 |
| Beraberlik | %15–22 |
| Pas isabeti | %72–82 |
| Korner | 3–6,5 |
| Penaltı | 0,15–0,40 (zorla yukarı çekilmez) |
| +4 güçte zayıfın kazanması | %9–14 (hedef %10–12) |
| +1 güçte kazanma | %40–55 |
| Kırmızı kart | 0,02–0,12 |
| Taş-kâğıt-makas çiftleri (Kontra > Hücum > Savunma > Pres > Kontra) | 0,3–1,3 gol |
| Diğer taktik çiftleri | ±0,4 |

Ayar sırası: önce temel ölçüler (`q6` benzeri hızlı ölçüm, 150 maç), sonra taktik düzeltmeleri `K.m` (çift başına 400 maç, kazanç 3–4, birkaç tur), en son tam test. Taktik çiftleri gürültülüdür; tek bir ölçüme göre büyük adım atılmaz.

## Uygulamada hesap

- Motor 20 hesabı yalnız `ultPlanA(kadro, rakip, tohum, sürüm)` üzerinden, arka plan işçisinde yapılır; sonuç kısa süre saklanır (son 6 maç, kopya olarak verilir). Kayıt (`ultCmPay`, `ultKpPay`), gelişim sayımı (`ultEvoMac`), çevrimdışı lig (`ultLig`) ve "Bu Haftanın Maçı" (`ultSonLig`) da bu yolu kullanır.
- Ana iş parçacığı yalnız işçi yüklenemezse ya da hata verirse devreye girer (`ultPlan20`); sonuç aynıdır. Bu yedek hesaplar `ULT_W.ana` ile sayılır, testler 0 bekler.
- Bir maçın hesabı (Node, bu sunucu): ~150–250 ms; telefonda daha uzun. Bu yüzden ana iş parçacığında yapılmaz.
- İşçi, sayfadaki `motor20.js?v=…` adresini aynen yükler; böylece telefondaki eski motorla yeni motor karışmaz.
- Eşzamanlı yollar (canlı maç başlangıcı, hamle, geri sarma, tekrar izleme) `ultPlanCb` ile sonucu bekleyip devam eder.

## Senkron canlı maç

- Canlı maç iki oyunculu ve gerçekten canlı: iki telefon ortak sunucu saatinde ilerler. Lig, Kupa, Süper Kupa, Meydan çağrısı.
- Maç 2 dakikadır (`ULT20` = dakika 2,75 sn, devre arası 10 sn, ekran 2 sn geriden gelir). Hız düğmesi (2x/4x) ve sona sarma yok; `ULT20.dk` değişmez.
- Ekran gösterdiği olayın sunucudaki anına göre akar: geride kalırsa hızlanır, bir olayın gösterimi bir sonraki olayın anını geçmez; devre arası sunucunun devre arası sırasında gösterilir. Ölçüm (iki oturum testi): en çok ~3 sn geride. Önemli an modunda ölçü, önemli an başındaki gecikmedir (bkz. Önemli anlar).
- Maçtan çıkan taraf 60 sn sesini vermezse sunucu günlüğe `ai` girdisi ekler, takımını Maç Planı oynatır; diğer oyuncunun maçı kesintisiz sürer. Geri dönen oyuncu hızlı izleyerek canlıya yetişir.
- Hamleler sunucuya yazılır (`ult_cm_girdi`, `ult_cm.gi`); iki telefon aynı günlükle maçı kurar.
- Bitince `ult-skor` skoru hesaplar ve `ult_cm.sonuc`'a yazar; kayıt bu skorla yapılır. Tohum tuzu (`ult_cm.tuz`) başlama anında açılır.
- Kupa ve Süper Kupa'da berabere biterse penaltı serisi `penSeri` ile; ekrandaki atışlar (`K`) aynı fonksiyondan gelir.
- Kadro kaydı (`ultSnap`) 3 yedek taşır; motor da 3 yedek ve en fazla 3 değişiklik kabul eder.
- Doğrulama: `tests/canli/iki-oturum.js` iki ayrı tarayıcı oturumunu aynı maçta oynatır (aynı anda taktik ve oyuncu değişikliği; bir taraf çıkar, 60 sn sonra yapay zekâ devralır, geri döner). İki ekranın olay listesi, motor özeti, skor, sunucu skoru (`skorHesap`) ve kayda giden skor eşit olmalı.

## Motor 22 (sürüm kuralları)

- `createMatch({..., v})`: kaydın motor sürümü. Motor 22 kuralları yalnız `v>=22` maçlarda işler; 20 ve 21 kayıtları birebir aynı oynar (`tests/motor22.js` sabit özetlerle denetler). `skorHesap` kaydın `mv`'sini motora geçirir.
- Son 10 dakika (31–40): koşu yorgunluğu %35 artar (`K.yorSon`). İlk 30 dakika aynı.
- Kaleci öne çıkar: 38. dakikadan (`K.klDk`) sonra tam 1 farkla geride olan takımın kalecisi top kendilerindeyken orta sahaya kadar çıkar; top kaybedilince geri koşar. Kaleci kalesinden 12 m'den (`K.klBos`) uzaktaysa rakip uzaktan da şut dener (`K.klSut`) ve isabetli şut kurtarılamaz. Fark değişince kaleci yerine döner. Olay: `{fx:"kln"}`.
- Uzatma (yalnız ekran): devredeki gol, değişiklik, kart ve sakatlık sayısından; ilk yarı 1–2, ikinci yarı 1–3 dakika. Ekran devrenin son iç dakikalarını 45+n / 90+n gösterir (`ultDs`); sayısal dakika 45 / 90'da kalır.
- Kalibrasyon (2 Aralık): gol 6,23, +4 kayıp %10,6, penaltı 0,2, beraberlik %16; kaleci öne çıkması maç başına 0,37 (geride olan 20 gol attı, 29 yedi / 300 maç).
- Bitirici kartı (motor 22): fazladan şut isteği yok; isabetli şutta kalecinin kurtarışı `K.bitir` (220) kadar düşer. Etki: +0,21–0,25 gol farkı (motor 21'de −0,14 idi).
- Kırmızı kart (motor 22): eksik kalan takımın her oyuncusunun hücum nitelikleri (şut, pas) eksik kişi başına `K.krAtak` (90) düşer (`eksik()`, yeni giren oyuncuya da geçer). Aynı maçlar motor 21 ile: kırmızıdan sonra attığı gol 172 → 142 (210 maç); yediği 10 dakikada 0,79 → 1,45.
- Özellik denetimi (2 Aralık, gol farkına etkisi): +4 güç +2,7; kimya +3 +1,74; uyum +0,96; duvar +0,70; kaptan +0,57; duran top +0,54; kontracı +0,21; mevkisinde olmayan 1 oyuncu −0,55. Sakatlık: atılan 0,78 → 0,69, yenen 0,79 → 0,98. Yorgunluk: isabet ilk 10 dk %40, son 10 dk %36.
## Motor 23 (3 Aralık)

- Maç içi sakatlık seyrek: motor 22'de maç başına ~1,26 (kendi takımında maçların yarısında), motor 23'te ~0,26 (kendi takımında ~%12). `K.sakat` (28 / 100.000, her 50 adımda takım başına). Yalnız `v>=23`; motor 20–22 kayıtları aynen oynar (`tests/motor23.js` sabit özetlerle denetler).
- Taktik ve oyuncu değişikliği ayrı hak (uygulama ve sunucu `ult_cm_girdi`; motor zaten ayrı sayıyordu: 3 taktik `ham`, değişiklik `degis`/yedek): 3 taktik, değişiklik yedek sayısı kadar (en çok 3). Sakatlık önerisi yalnız değişiklik hakkından, kırmızı kart önerisi yalnız taktik hakkından düşer.
- Panel açılınca çıkacak ve girecek oyuncu seçili gelmez; değişiklik ikisine de dokununca uygulanır.
- Yakınlaşma: faulle başlayan anda (serbest vuruş, penaltı) olayın tarafı faulü yapandır; ekran faule uğrayan takımın hücum ettiği kaleye ve topun yerine (`ps[28]`) yaklaşır. Önceden ters kaleye yaklaşıyordu.

- Sunucu: `ult-skor` motoru yeniden yüklenmeden (ve `tools/skor-surum.sh` ile sabitlenmeden) motor 22 yayına alınmaz; sunucu 22 kaydını eski motorla hesaplarsa skor tutmaz.

## Motor 20 maç ekranı (2 Aralık)

- Maç anlatımı tamamen kaldırıldı (canlı maçta liste yok, "Maç" sekmesi motor 20'de boş; `ULT_AN_SAT` boş döner). Sahanın altında tek satır (`#ulAnE`: önemli anda anın adı, yoksa o anki durum) ve baskı çizgisinin yerinde dakika dakika "Atak baskısı" grafiği (`#ulBg`; 3+ dakika üst üste baskıda "Rakip 3 dakikadır baskıda", bitince "baskı dönemi bitti").
- Aradaki dakikalar küçük harita: bulanıklık yok; saha kararır, oyuncular küçük nokta, üstte "Maç oynanıyor · dk" (`.ulm2.har`).
- Üç hız: açık oyundaki tehlikeli atakta kuruluş normal hızda (beyaz çerçeve, 1×, "Atak kuruluyor · oyuncu"), son pas ve şut yarı hızda ve yakın (`#ulZm.yak`, saha atak yapılan kaleye 1,32 kat yaklaşır). Kare oynatıcıda `r.fr.w` zaman bükümü.
- Etiketler: "Kontra atak", "Kaleciyle karşı karşıya", "Boş kale", "Son dakika · kaleci öne çıktı".
- Ses (varsayılan kapalı, düğme maç başlığında): düdük, gol, kaçan pozisyon, tribün uğultusu; Web Audio ile üretilir, dosya yok.
- Aksiyon kartları (biçim C, `ult20Aks`): gol kartı gibi tam ekran kart; ikon, başlık, oyuncu adı, alt satır. Türler: gol, gol yedik, kurtarış ("Mete kurtardı"), direk, çizgiden döndü, blok, kaçtı, penaltı kaçtı, penaltı, kırmızı kart, kaleci çıktı, sakatlık. Kalan süre 1,1 sn'den azsa kart atlanır; süre en fazla 1,7 sn.
- Oyuncu değişikliği paneli (biçim B, `ult20Pan`): iki sütun; solda "Çıkacak" (enerjiye göre sıralı, `ult20Os`), sağda "Girecek" (yedekler, `ult20Y`). Çıkacağı seç, gireceğe dokun: değişiklik biter.
- Gol kartı (golcü, maçtaki kaçıncı golü, asist, dakika, skor), devre arası özeti (şut, isabet, baskı, korner, kart, maçın adamı adayı; ikinci yarıya kadar ekranda), maç sonu "Maçın adamı" kartı ve kısa özet.
- Sakatlıkta öneri: bizim oyuncumuz sakatlanınca uygun yedekle tek dokunuş değişiklik (`ult20Sak`, normal hamle hakkından düşer). Son 10 dakikada oyuncularda enerji halkası; bizden biri %35'in altına düşünce alt satırda bir kez uyarı.
- Maç sürerken rakip güç hesabı (`ultRkIsit`) bekler (takılmayı önler).

## Önemli anlar (yalnız ekran)

- Motor 20 maç ekranında (canlı, tek taraflı ve izleme) önemsiz olaylar katmanın (`#ulKat`, Motor 22 ekranında küçük harita) altında geçer; önemli anda katman kalkar, saha çerçevesi parlar (`#ulCer`, köşede 0,5×), anın yazısı sahanın hemen altında (`#ulAnE`, "Tehlikeli atak · oyuncu"; yeri hep ayrılı) çıkar, an yarı hızda (`r.yv=2`) oynar. Sahanın üstünde şerit ya da etiket yok (aksiyonu kapatmasın).
- Önemli an: `ult20Onem` (gol, penaltı, direk, çizgiden dönen, isabetli ya da çok net şut, serbest vuruş, korner şutu, kırmızı kart; penaltıya ya da serbest vuruşa giden faul anın başıdır). Maç başına ~11-12 an. Hamle gelince yeniden seçilir.
- Sahneler: serbest vuruşta top faulün yerinde, kullanan başında, üç kişilik duvar; penaltıda top noktada, diğerleri ceza sahası dışında; kırmızı kartta saha kararır ve maçtaki tarafa tek dokunuşla taktik önerisi (`ult20Kr`, normal hamle hakkından düşer); golde "GOL!" yazısından sonra yavaş tekrar (süre yetmezse atlanır). Duvar ve dizilim yalnız görüntüdür, sonucu etkilemez.
- Saat: maç yine 2 dakika. Önemsiz olaylar zaman harcamaz; önemli an bir sonraki önemli anın sunucudaki saatine en fazla `ULT_AN_GEC` (1,5 sn) geride kalacak şekilde sığdırılır. Ekran bu sınırın gerisindeyse an yavaşlatılmaz. Ölçü: önemli an başındaki gecikme.
- Motor, sunucu, `ult-skor` ve kayıtlar değişmez; eski maçlar aynı sonuçla oynar.

## Gol bildirimi

- Varsayılan kapalı. Ayar: Bildirim türleri › "Ultimate · gol". Sunucu (`ult_cm_gol`) yalnız `push_prefs.off` listesinde `ultgol` olan oyuncuya gönderir; bu türde listede olmak AÇIK demektir (diğer türlerin tersi, çünkü bu tür varsayılan kapalıdır).
- Uygulamada bu ayarı yalnız `ultGolBildirim()` okur: ayar ekranı ve maç içi gol uyarısı (`ultGoal`). Eski `golB` bayrağı kaldırıldı.

## Bilinen sınırlar

- Defans kartlarının etkisi forvetinkinden düşük (+12 defans ≈ +0,5 gol farkı, +8 forvet ≈ +1).
- Sunucudaki `ult-skor` motoru sabit bir commite bağlıdır. Motor her değiştiğinde yeniden yüklenmeden canlı skor istemcininkinden ayrılabilir (yayın adımı).
- Pres ile Kontra eşleşmesi hedefin üst sınırına yakın.
- Takım gücü telefonda kurulan kadro kaydından gelir; skor ve sonuç sunucuda değiştirilemez.
